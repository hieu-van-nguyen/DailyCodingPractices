//go:build ignore

// This problem was asked by Uber.
//
// On election day, a voting machine writes data in the form (voter_id,
// candidate_id) to a text file.
//
// Write a program that reads this file as a stream and returns the top 3
// candidates at any given time.
//
// If you find a voter voting more than once, report this as fraud.

package main

import (
	"bufio"
	"cmp"
	"errors"
	"fmt"
	"math/rand"
	"os"
	"path/filepath"
	"slices"
	"strings"
)

// Standing is one entry of the leaderboard: a candidate and their counted votes.
type Standing[C comparable] struct {
	Candidate C
	Votes     int
}

// Vote is a parsed vote line.
type Vote struct {
	Voter     string
	Candidate string
}

// Update is what the stream reports after one vote: the current top candidates and the voter caught cheating, if
// any (nil when the vote counted).
type Update struct {
	Top             []Standing[string]
	FraudulentVoter *string
}

// VoteCounter tallies votes one at a time and always knows the current leaders.
//
// A map records which voters have already voted, and another holds each candidate's votes. A voter's FIRST
// vote is the one that counts; any later vote from the same voter (for the same candidate or a different one)
// is ignored and the voter is reported as fraud.
//
// The top-k list is kept up to date incrementally instead of re-sorting every candidate after each vote.
// Counts only ever go UP, and only the candidate who just received a vote changed, so the new leaders are the
// old leaders plus, possibly, that one candidate. Updating therefore touches at most k + 1 candidates:
// O(k log k) per vote, independent of how many candidates there are.
//
// Ranking: more votes first; equal votes go to the candidate who received their first counted vote
// earlier in the stream (this needs nothing of the candidate ids except that they can be map keys).
//
// Time Complexity: O(k log k) per vote (k = 3 by default), O(1) for a repeat voter
// Space Complexity: O(voters + candidates)
type VoteCounter[V, C comparable] struct {
	k       int
	votes   map[V]C   // voter -> candidate of the counted vote
	counts  map[C]int // candidate -> votes
	order   map[C]int // candidate -> position of first counted vote
	leaders []C       // up to k candidates, best first
	fraud   []V       // one entry per extra vote
}

func newVoteCounter[V, C comparable](k int) *VoteCounter[V, C] {
	return &VoteCounter[V, C]{
		k:      k,
		votes:  map[V]C{},
		counts: map[C]int{},
		order:  map[C]int{},
	}
}

// NewDefaultVoteCounter returns a counter that tracks the top 3.
func NewDefaultVoteCounter[V, C comparable]() *VoteCounter[V, C] {
	return newVoteCounter[V, C](3)
}

// NewVoteCounter returns a counter that tracks the top k; k < 1 is an error.
func NewVoteCounter[V, C comparable](k int) (*VoteCounter[V, C], error) {
	if k < 1 {
		return nil, errors.New("k must be at least 1")
	}
	return newVoteCounter[V, C](k), nil
}

// rank orders candidates: more votes first, then earlier first counted vote.
func (vc *VoteCounter[V, C]) rank(a, b C) int {
	if c := cmp.Compare(vc.counts[b], vc.counts[a]); c != 0 {
		return c
	}
	return cmp.Compare(vc.order[a], vc.order[b])
}

// Cast registers one vote. Returns true if it counted, false if it was fraud (and so ignored).
func (vc *VoteCounter[V, C]) Cast(voter V, candidate C) bool {
	if _, voted := vc.votes[voter]; voted {
		vc.fraud = append(vc.fraud, voter)
		return false
	}
	vc.votes[voter] = candidate
	if _, known := vc.counts[candidate]; !known {
		vc.counts[candidate] = 0
		vc.order[candidate] = len(vc.order)
	}
	vc.counts[candidate]++

	if slices.Contains(vc.leaders, candidate) {
		slices.SortStableFunc(vc.leaders, vc.rank)
	} else if len(vc.leaders) < vc.k {
		vc.leaders = append(vc.leaders, candidate)
		slices.SortStableFunc(vc.leaders, vc.rank)
	} else if vc.rank(candidate, vc.leaders[len(vc.leaders)-1]) < 0 {
		vc.leaders[len(vc.leaders)-1] = candidate
		slices.SortStableFunc(vc.leaders, vc.rank)
	}
	return true
}

// Top returns the current leaders as a list of (candidate, votes), best first.
func (vc *VoteCounter[V, C]) Top() []Standing[C] {
	result := make([]Standing[C], 0, len(vc.leaders))
	for _, candidate := range vc.leaders {
		result = append(result, Standing[C]{candidate, vc.counts[candidate]})
	}
	return result
}

// FraudEvents returns one entry per extra vote, in the order they were cast.
func (vc *VoteCounter[V, C]) FraudEvents() []V {
	return slices.Clone(vc.fraud)
}

// FraudulentVoters returns each voter caught at least once, in the order they were first caught.
func (vc *VoteCounter[V, C]) FraudulentVoters() []V {
	seen := map[V]struct{}{}
	result := []V{}
	for _, voter := range vc.fraud {
		if _, dup := seen[voter]; !dup {
			seen[voter] = struct{}{}
			result = append(result, voter)
		}
	}
	return result
}

// ParseVote reads "voter_id,candidate_id" (surrounding spaces ignored). Both ids stay as strings.
// A malformed line is an error.
func ParseVote(line string) (Vote, error) {
	parts := strings.Split(line, ",")
	for i := range parts {
		parts[i] = strings.TrimSpace(parts[i])
	}
	if len(parts) != 2 || parts[0] == "" || parts[1] == "" {
		return Vote{}, fmt.Errorf("malformed vote line: '%s'", line)
	}
	return Vote{parts[0], parts[1]}, nil
}

// LineIterator is a lazy source of lines (the counterpart of Java's Iterator<String>).
type LineIterator interface {
	HasNext() bool
	Next() string
}

// SliceLines iterates over a slice of lines.
type SliceLines struct {
	lines []string
	pos   int
}

// NewSliceLines wraps lines in a LineIterator.
func NewSliceLines(lines []string) *SliceLines { return &SliceLines{lines: lines} }

// HasNext reports whether another line remains.
func (s *SliceLines) HasNext() bool { return s.pos < len(s.lines) }

// Next returns the next line.
func (s *SliceLines) Next() string {
	line := s.lines[s.pos]
	s.pos++
	return line
}

// StreamProcessor consumes the vote stream line by line (blank lines are skipped) and yields, after EVERY vote,
// an Update (top candidates, fraudulent voter or nil), where the voter is set only if that very line was a
// repeat vote. It is a lazy iterator over any LineIterator (the counterpart of the Python generator), so a
// file is read lazily and never loaded into memory as a whole. A malformed line makes HasNext report true
// and Next return the parse error (Go's HasNext cannot throw).
type StreamProcessor struct {
	lines   LineIterator
	counter *VoteCounter[string, string]
	pending *Update
	err     error
}

// ProcessStream creates a StreamProcessor over lines that tracks the top k; k < 1 is an error.
func ProcessStream(lines LineIterator, k int) (*StreamProcessor, error) {
	counter, err := NewVoteCounter[string, string](k)
	if err != nil {
		return nil, err
	}
	return &StreamProcessor{lines: lines, counter: counter}, nil
}

func (p *StreamProcessor) advance() {
	for p.pending == nil && p.err == nil && p.lines.HasNext() {
		line := p.lines.Next()
		if strings.TrimSpace(line) == "" {
			continue
		}
		vote, err := ParseVote(line)
		if err != nil {
			p.err = err
			return
		}
		counted := p.counter.Cast(vote.Voter, vote.Candidate)
		update := Update{Top: p.counter.Top()}
		if !counted {
			voter := vote.Voter
			update.FraudulentVoter = &voter
		}
		p.pending = &update
	}
}

// HasNext reports whether another update (or a parse error) is available.
func (p *StreamProcessor) HasNext() bool {
	p.advance()
	return p.pending != nil || p.err != nil
}

// Next returns the next update; it fails on a malformed line or when the stream is exhausted.
func (p *StreamProcessor) Next() (Update, error) {
	p.advance()
	if p.err != nil {
		err := p.err
		p.err = nil
		return Update{}, err
	}
	if p.pending == nil {
		return Update{}, errors.New("no such element")
	}
	result := *p.pending
	p.pending = nil
	return result, nil
}

// ProcessFile does the same, reading the text file at path as a stream: each line is read, processed and
// handed to consumer before the next one is read.
func ProcessFile(path string, k int, consumer func(Update)) error {
	file, err := os.Open(path)
	if err != nil {
		return err
	}
	defer file.Close()
	counter, err := NewVoteCounter[string, string](k)
	if err != nil {
		return err
	}
	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		line := scanner.Text()
		if strings.TrimSpace(line) == "" {
			continue
		}
		vote, err := ParseVote(line)
		if err != nil {
			return err
		}
		counted := counter.Cast(vote.Voter, vote.Candidate)
		update := Update{Top: counter.Top()}
		if !counted {
			voter := vote.Voter
			update.FraudulentVoter = &voter
		}
		consumer(update)
	}
	return scanner.Err()
}

// TopFromScratch is an independent oracle: recount a whole prefix of the stream from nothing and sort.
func TopFromScratch(votes []Vote, k int) []Standing[string] {
	firstVote := map[string]string{}
	order := map[string]int{}
	for _, vote := range votes {
		if _, seen := firstVote[vote.Voter]; !seen {
			firstVote[vote.Voter] = vote.Candidate
			if _, known := order[vote.Candidate]; !known {
				order[vote.Candidate] = len(order)
			}
		}
	}
	counts := map[string]int{}
	for _, candidate := range firstVote {
		counts[candidate]++
	}
	ranked := make([]string, 0, len(counts))
	for candidate := range counts {
		ranked = append(ranked, candidate)
	}
	slices.SortFunc(ranked, func(a, b string) int {
		if c := cmp.Compare(counts[b], counts[a]); c != 0 {
			return c
		}
		return cmp.Compare(order[a], order[b])
	})
	result := []Standing[string]{}
	for _, candidate := range ranked[:min(k, len(ranked))] {
		result = append(result, Standing[string]{candidate, counts[candidate]})
	}
	return result
}

// --- Test Suite ---

var failures int

func check(number int, ok bool, description string) {
	status := "PASS"
	if !ok {
		status = "FAIL"
		failures++
	}
	fmt.Printf("Test %d: %s | %s\n", number, status, description)
}

func standing(candidate string, votes int) Standing[string] {
	return Standing[string]{candidate, votes}
}

func optString(p *string) string {
	if p == nil {
		return "null"
	}
	return *p
}

func main() {
	lines := []string{"1,a", "2,a", "3,b", "4,c", "5,b", "6,a", "7,d", "8,d", "9,d", "10,d"}
	var snapshots [][]Standing[string]
	stream, _ := ProcessStream(NewSliceLines(lines), 3)
	for stream.HasNext() {
		update, _ := stream.Next()
		snapshots = append(snapshots, update.Top)
	}
	ok := slices.Equal(snapshots[2], []Standing[string]{standing("a", 2), standing("b", 1)}) &&
		slices.Equal(snapshots[5], []Standing[string]{standing("a", 3), standing("b", 2), standing("c", 1)}) &&
		slices.Equal(snapshots[len(snapshots)-1], []Standing[string]{standing("d", 4), standing("a", 3), standing("b", 2)})
	check(1, ok, fmt.Sprintf("the top 3 is correct after every vote, not only at the end | Got: %v",
		snapshots[len(snapshots)-1]))

	counter := NewDefaultVoteCounter[string, string]()
	counter.Cast("v1", "a")
	r1 := counter.Cast("v1", "a")
	r2 := counter.Cast("v1", "b")
	r3 := counter.Cast("v2", "b")
	results := []bool{r1, r2, r3}
	check(2, slices.Equal(results, []bool{false, false, true}) &&
		slices.Equal(counter.Top(), []Standing[string]{standing("a", 1), standing("b", 1)}),
		fmt.Sprintf("a repeat vote is ignored, even for a different candidate | Got: %v, %v", results, counter.Top()))
	check(3, slices.Equal(counter.FraudulentVoters(), []string{"v1"}) &&
		slices.Equal(counter.FraudEvents(), []string{"v1", "v1"}),
		"the voter is reported as fraud (once in the voter list, twice in the event log)")

	var flagged []*string
	stream, _ = ProcessStream(NewSliceLines([]string{"1,a", "2,b", "1,c", "3,a", "2,b"}), 3)
	for stream.HasNext() {
		update, _ := stream.Next()
		flagged = append(flagged, update.FraudulentVoter)
	}
	one, two := "1", "2"
	wantFlagged := []*string{nil, nil, &one, nil, &two}
	flaggedText := make([]string, len(flagged))
	for i, f := range flagged {
		flaggedText[i] = optString(f)
	}
	check(4, slices.EqualFunc(flagged, wantFlagged, func(a, b *string) bool {
		if a == nil || b == nil {
			return a == b
		}
		return *a == *b
	}), fmt.Sprintf("the stream reports fraud on exactly the offending lines | Got: %v", flaggedText))

	counter = NewDefaultVoteCounter[string, string]()
	tieVotes := [][2]string{{"1", "x"}, {"2", "y"}, {"3", "y"}, {"4", "x"}}
	for _, vote := range tieVotes {
		counter.Cast(vote[0], vote[1])
	}
	check(5, slices.Equal(counter.Top(), []Standing[string]{standing("x", 2), standing("y", 2)}),
		fmt.Sprintf("a tie goes to the candidate who got their first vote earlier | Got: %v", counter.Top()))

	check(6, len(NewDefaultVoteCounter[string, string]().Top()) == 0, "before any vote there are no leaders")

	counter = NewDefaultVoteCounter[string, string]()
	allTied := [][2]string{{"1", "a"}, {"2", "b"}, {"3", "c"}, {"4", "d"}}
	for _, vote := range allTied {
		counter.Cast(vote[0], vote[1])
	}
	var leaders []string
	for _, s := range counter.Top() {
		leaders = append(leaders, s.Candidate)
	}
	check(7, slices.Equal(leaders, []string{"a", "b", "c"}),
		"with all candidates tied, a latecomer does not displace the leaders")

	var accepted []string
	for _, bad := range []string{"1", "1,2,3", ",a", "1,"} {
		if _, err := ParseVote(bad); err == nil {
			accepted = append(accepted, bad)
		}
	}
	check(8, len(accepted) == 0, fmt.Sprintf("malformed lines raise an error | Accepted: %v", accepted))

	// Seed 117 kept from Java; the stream differs but the assertions are structural.
	rng := rand.New(rand.NewSource(117))
	var votes []Vote
	for i := 0; i < 600; i++ {
		voter := fmt.Sprint(rng.Intn(400) + 1)
		votes = append(votes, Vote{voter, fmt.Sprintf("c%d", rng.Intn(12)+1)})
	}
	var badPrefixes []int
	frauds := 0
	folder, err := os.MkdirTemp("", "votes")
	if err != nil {
		panic(err)
	}
	path := filepath.Join(folder, "votes.txt")
	func() {
		defer os.RemoveAll(folder)
		var text strings.Builder
		for i, vote := range votes {
			if i > 0 {
				text.WriteString("\n")
			}
			text.WriteString(vote.Voter + "," + vote.Candidate)
		}
		text.WriteString("\n\n")
		if err := os.WriteFile(path, []byte(text.String()), 0o600); err != nil {
			panic(err)
		}
		index := 0
		err := ProcessFile(path, 3, func(update Update) {
			if update.FraudulentVoter != nil {
				frauds++
			}
			if !slices.Equal(update.Top, TopFromScratch(votes[:index+1], 3)) {
				badPrefixes = append(badPrefixes, index)
			}
			index++
		})
		if err != nil {
			panic(err)
		}
	}()
	votersSeen := map[string]struct{}{}
	for _, vote := range votes {
		votersSeen[vote.Voter] = struct{}{}
	}
	ok = len(badPrefixes) == 0 && frauds == len(votes)-len(votersSeen) && frauds > 50
	check(9, ok, fmt.Sprintf("a 600-vote file read as a stream: after every vote the top 3 equals a recount from scratch, and "+
		"%d repeat votes are flagged | Bad prefixes: %v", frauds, badPrefixes[:min(3, len(badPrefixes))]))

	if _, err := NewVoteCounter[string, string](0); err != nil {
		check(10, true, "k < 1 raises an error")
	} else {
		check(10, false, "k = 0 | Expected: error")
	}

	if failures > 0 {
		os.Exit(1)
	}
}
