//go:build ignore

// This problem was asked by Nest.
//
// Create a basic sentence checker that takes in a stream of characters and
// determines whether they form valid sentences. If a sentence is valid, the
// program should print it out.
//
// We can consider a sentence valid if it conforms to the following rules:
//
// The sentence must start with a capital letter, followed by a lowercase
// letter or a space.
// All other characters must be lowercase letters, separators (,,;,:) or
// terminal marks (.,?,!, and the interrobang U+203D).
// There must be a single space between each word.
// The sentence must end with a terminal mark immediately following a word.

package main

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"math/rand"
	"os"
	"regexp"
	"slices"
	"strings"
	"unicode"
)

const (
	terminalMarks = ".?!\u203D"
	separators    = ",;:"
)

// sentencePattern is the grammar as a regular expression, kept as an independent oracle for IsValidSentence: a
// capital letter that is followed by lowercase letters, or by a space when it is a one-letter word; then any
// number of (optional separator, single space, lowercase word); then the terminal mark. Go's RE2 has no
// look-ahead, so the Java "(?= )" branch is written as the equivalent " [a-z]+" branch.
var sentencePattern = regexp.MustCompile(`^[A-Z](?:[a-z]+| [a-z]+)(?:[,;:]? [a-z]+)*[.?!\x{203D}]$`)

// IsValidSentence is true if text (ending with its terminal mark) satisfies every rule. This is a hand-written
// linear-time scan of the same grammar as sentencePattern.
//
// Time Complexity: O(n)
// Space Complexity: O(n) for the rune conversion
func IsValidSentence(text string) bool {
	chars := []rune(text)
	n := len(chars)
	if n < 2 || chars[0] < 'A' || chars[0] > 'Z' {
		return false
	}
	i := 1
	start := i
	for i < n && isLower(chars[i]) {
		i++
	}
	if i == start && !(i < n && chars[i] == ' ') {
		return false // a capital must be followed by a lowercase letter or a space
	}
	for {
		if i == n-1 && strings.ContainsRune(terminalMarks, chars[i]) {
			return true
		}
		if i < n && strings.ContainsRune(separators, chars[i]) {
			i++
		}
		if i >= n || chars[i] != ' ' {
			return false
		}
		i++
		wordStart := i
		for i < n && isLower(chars[i]) {
			i++
		}
		if i == wordStart {
			return false
		}
	}
}

func isLower(c rune) bool {
	return c >= 'a' && c <= 'z'
}

// isSpace is Python's str.isspace() equivalent for the characters that matter here (Java: isWhitespace ||
// isSpaceChar || U+0085).
func isSpace(c rune) bool {
	return unicode.IsSpace(c) || unicode.In(c, unicode.Z) || (c >= 0x1C && c <= 0x1F)
}

// ErrNoSuchElement is returned by Next when an iterator is exhausted.
var ErrNoSuchElement = errors.New("no such element")

// RuneIterator is a one-shot stream of characters.
type RuneIterator interface {
	HasNext() bool
	Next() (rune, error)
}

// SentenceIterator lazily yields each valid sentence as soon as its terminal mark arrives; it never reads past
// that mark.
type SentenceIterator struct {
	characters RuneIterator
	pending    string
	hasPending bool
}

// ValidSentences reads a stream of characters (consumed one at a time) and yields each valid sentence as soon
// as its terminal mark arrives; the returned iterator is lazy and never reads past that mark.
//
// The stream is cut into candidate sentences at every terminal mark; whitespace between candidates is skipped.
// A candidate that breaks a rule is simply discarded (and the checker carries on with what follows it). Text
// that never reaches a terminal mark is not a sentence and is not yielded. Only one candidate is held in memory
// at a time.
//
// Time Complexity: O(total characters)
// Space Complexity: O(length of the longest candidate)
func ValidSentences(characters RuneIterator) *SentenceIterator {
	return &SentenceIterator{characters: characters}
}

// HasNext reports whether another valid sentence is available (reading the stream as needed).
func (it *SentenceIterator) HasNext() bool {
	if !it.hasPending {
		it.pending, it.hasPending = it.advance()
	}
	return it.hasPending
}

// Next returns the next valid sentence or ErrNoSuchElement.
func (it *SentenceIterator) Next() (string, error) {
	if !it.HasNext() {
		return "", ErrNoSuchElement
	}
	result := it.pending
	it.pending, it.hasPending = "", false
	return result, nil
}

func (it *SentenceIterator) advance() (string, bool) {
	var buffer strings.Builder
	for it.characters.HasNext() {
		c, _ := it.characters.Next()
		if buffer.Len() == 0 && isSpace(c) {
			continue
		}
		buffer.WriteRune(c)
		if strings.ContainsRune(terminalMarks, c) {
			candidate := buffer.String()
			buffer.Reset()
			if IsValidSentence(candidate) {
				return candidate, true
			}
		}
	}
	return "", false
}

// stringRunes is a RuneIterator over text that is already in memory; if counter is non-nil it counts the
// characters handed out.
type stringRunes struct {
	chars   []rune
	index   int
	counter *int
}

func (s *stringRunes) HasNext() bool {
	return s.index < len(s.chars)
}

func (s *stringRunes) Next() (rune, error) {
	if s.index >= len(s.chars) {
		return 0, ErrNoSuchElement
	}
	if s.counter != nil {
		*s.counter++
	}
	c := s.chars[s.index]
	s.index++
	return c, nil
}

// ValidSentencesOf is the convenience overload for text that is already in memory.
func ValidSentencesOf(text string) *SentenceIterator {
	return ValidSentences(&stringRunes{chars: []rune(text)})
}

// CheckStream prints each valid sentence from the stream to out, as the prompt asks.
func CheckStream(characters RuneIterator, out io.Writer) {
	sentences := ValidSentences(characters)
	for sentences.HasNext() {
		s, _ := sentences.Next()
		fmt.Fprintln(out, s)
	}
}

// CheckStreamString prints each valid sentence from the text to standard output.
func CheckStreamString(text string) {
	CheckStream(&stringRunes{chars: []rune(text)}, os.Stdout)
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

func collect(it *SentenceIterator) []string {
	var result []string
	for it.HasNext() {
		s, _ := it.Next()
		result = append(result, s)
	}
	return result
}

// listString mimics Java's List.toString().
func listString(list []string) string {
	return "[" + strings.Join(list, ", ") + "]"
}

// show escapes non-ASCII and control characters so the output does not depend on the console encoding.
func show(text string) string {
	var sb strings.Builder
	sb.WriteString("'")
	for _, c := range text {
		if c == '\n' {
			sb.WriteString("\\n")
		} else if c < 32 || c > 126 {
			sb.WriteString(fmt.Sprintf("\\u%04X", c))
		} else {
			sb.WriteRune(c)
		}
	}
	sb.WriteString("'")
	return sb.String()
}

func main() {
	texts := []string{
		"Hello world.",
		"hello world.",  // must start with a capital
		"Hello  world.", // two spaces
		"Hello world",   // never terminated
		"Hello, world!",
		"Hello world .", // the mark must follow a word directly
		"Is it? Yes it is!",
		"bad one. Good one.",
		"Ok\u203D",
		"I am here.",   // a one-letter first word, then a space
		"A.",           // a capital must be followed by a lowercase letter or a space
		"Hello World.", // a capital inside a sentence
		"One; two: three, four.",
		"Hi.Bye.",
		"Hello world.\nSecond line here!",
		"Hello1 world.", // digits are not allowed
		"Hello ,world.", // a separator belongs right after a word
		"Wait... what.", // "Wait." is a sentence; ".." and " what." are not
	}
	expecteds := [][]string{
		{"Hello world."}, {}, {}, {}, {"Hello, world!"}, {}, {"Is it?", "Yes it is!"}, {"Good one."}, {"Ok\u203D"},
		{"I am here."}, {}, {}, {"One; two: three, four."}, {"Hi.", "Bye."},
		{"Hello world.", "Second line here!"}, {}, {}, {"Wait."},
	}

	testNumber := 0
	for i := range texts {
		testNumber++
		result := collect(ValidSentencesOf(texts[i]))
		expected := expecteds[i]
		check(testNumber, slices.Equal(result, expected), show(texts[i])+" | Expected: "+show(listString(expected))+
			", Got: "+show(listString(result)))
	}

	testNumber++
	streamText := "Streams work. So do generators!"
	oneShot := &stringRunes{chars: []rune(streamText)}
	ok := slices.Equal(collect(ValidSentences(oneShot)), []string{"Streams work.", "So do generators!"})
	check(testNumber, ok, "the input may be a one-shot iterator of characters")

	testNumber++
	var captured bytes.Buffer
	source := &stringRunes{chars: []rune("First one. second one. Third one?")}
	CheckStream(source, &captured)
	expectedOutput := "First one." + "\n" + "Third one?" + "\n"
	check(testNumber, captured.String() == expectedOutput, "CheckStream prints only the valid sentences")

	testNumber++
	read := 0
	iterator := ValidSentences(&stringRunes{chars: []rune("Early one. Late"), counter: &read})
	first, _ := iterator.Next()
	check(testNumber, first == "Early one." && read == len("Early one."),
		fmt.Sprintf("a sentence is yielded as soon as its mark arrives, without reading further | Read %d characters", read))

	testNumber++
	rng := rand.New(rand.NewSource(1234))
	tokens := []string{"A", "I", "Hi", "ab", "a", "x", " ", " ", ", ", "; ", ".", "?", "!", "\u203D", "B", ",", "1"}
	bad := 0
	valid := 0
	for round := 0; round < 20000; round++ {
		var sb strings.Builder
		length := rng.Intn(9)
		for i := 0; i < length; i++ {
			sb.WriteString(tokens[rng.Intn(len(tokens))])
		}
		text := sb.String()
		fast := IsValidSentence(text)
		if fast {
			valid++
		}
		if fast != sentencePattern.MatchString(text) {
			bad++
		}
	}
	check(testNumber, bad == 0 && valid > 30, fmt.Sprintf("20000 seeded random strings: the linear scan agrees with the "+
		"regular-expression grammar (%d valid) | Bad: %d", valid, bad))

	testNumber++
	longSentence := "Many" + strings.Repeat(" word", 200_000) + "."
	check(testNumber, len(collect(ValidSentencesOf(longSentence))) == 1,
		"a 200000-word sentence is validated without stack overflow")

	if failures > 0 {
		os.Exit(1)
	}
}
