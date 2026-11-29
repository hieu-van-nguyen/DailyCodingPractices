//go:build ignore

// This problem was asked by Quora.
//
// You are given a list of (website, user) pairs that represent users visiting
// websites. Come up with a program that identifies the top k pairs of
// websites with the greatest similarity.
//
// For example, suppose k = 1, and the list of tuples is:
//
// [('a', 1), ('a', 3), ('a', 5),
//  ('b', 2), ('b', 6),
//  ('c', 1), ('c', 2), ('c', 3), ('c', 4), ('c', 5)
//  ('d', 4), ('d', 5), ('d', 6), ('d', 7),
//  ('e', 1), ('e', 3), ('e': 5), ('e', 6)]
// Then a reasonable similarity metric would most likely conclude that a and e
// are the most similar, so your program should return [('a', 'e')]
//
// (In Go a (website, user) tuple is a Visit and a returned pair of websites is a Pair.)

package main

import (
	"cmp"
	"errors"
	"fmt"
	"math/big"
	"math/rand"
	"os"
	"slices"
	"sort"
	"strings"
)

// Visit is one (website, user) row.
type Visit[S comparable, U comparable] struct {
	Site S
	User U
}

// Pair is a pair of websites, always (smaller name, larger name).
type Pair[S cmp.Ordered] struct {
	First  S
	Second S
}

// Compare orders pairs by first name, then second name.
func (p Pair[S]) Compare(other Pair[S]) int {
	if byFirst := cmp.Compare(p.First, other.First); byFirst != 0 {
		return byFirst
	}
	return cmp.Compare(p.Second, other.Second)
}

func (p Pair[S]) String() string {
	return fmt.Sprintf("('%v', '%v')", p.First, p.Second)
}

// Fraction is an exact non-negative-denominator fraction in lowest terms (plays the role of Python's Fraction).
type Fraction struct {
	r *big.Rat
}

// FractionZero is the fraction 0.
var FractionZero = Fraction{big.NewRat(0, 1)}

// FractionOf builds numerator/denominator in lowest terms; the denominator must be positive.
func FractionOf(numerator, denominator int64) (Fraction, error) {
	if denominator <= 0 {
		return Fraction{}, errors.New("denominator must be positive")
	}
	return Fraction{big.NewRat(numerator, denominator)}, nil
}

// Compare returns -1, 0 or +1 as f is less than, equal to or greater than other.
func (f Fraction) Compare(other Fraction) int {
	return f.r.Cmp(other.r)
}

// Equal reports whether the two fractions have the same value.
func (f Fraction) Equal(other Fraction) bool {
	return f.r.Cmp(other.r) == 0
}

func (f Fraction) String() string {
	if f.r.IsInt() {
		return f.r.Num().String()
	}
	return f.r.Num().String() + "/" + f.r.Denom().String()
}

// Similarity is the Jaccard similarity of two user sets: |intersection| / |union| (0 for two empty sets), as an exact Fraction.
func Similarity[U comparable](usersA, usersB map[U]struct{}) Fraction {
	union := map[U]struct{}{}
	for u := range usersA {
		union[u] = struct{}{}
	}
	for u := range usersB {
		union[u] = struct{}{}
	}
	if len(union) == 0 {
		return FractionZero
	}
	intersection := 0
	for u := range usersA {
		if _, ok := usersB[u]; ok {
			intersection++
		}
	}
	f, _ := FractionOf(int64(intersection), int64(len(union)))
	return f
}

// TopSimilarWebsites returns the k most similar pairs of websites.
//
// The chosen metric is Jaccard similarity of the websites' sets of users: shared users divided by all users
// of either site. It rewards overlap but not sheer size (a huge site that merely contains a small one's
// users is not "the same"), and it gives a and e 3/4 in the prompt's example, the top pair, as the prompt
// expects. Ratios are exact fractions, so ties are exact, never decided by rounding.
//
// To avoid comparing every pair of sites, build user -> sites and, for each user, count one shared
// visit for every pair of sites that user visited. That yields |intersection| for every pair that overlaps
// at all, and |union| = |A| + |B| - |intersection|. Pairs with no shared user have similarity 0 and are
// only used, in alphabetical order, if fewer than k overlapping pairs exist.
//
// Ranking: highest similarity first; ties go to the alphabetically smaller pair. Each pair is returned as
// (smaller name, larger name). Repeated (website, user) rows count once. k <= 0 returns an empty slice, and
// k larger than the number of pairs returns all of them. Site names must be ordered.
//
// (The prompt's sample list has typos: a missing comma after ('c', 5) and ('e': 5) written with a colon.
// They are read as ('c', 5), ('e', 5).)
//
// Time Complexity: O(sum over users of (sites per user)^2 + P log P) for P overlapping pairs
// Space Complexity: O(P + visits)
func TopSimilarWebsites[S cmp.Ordered, U comparable](visits []Visit[S, U], k int) []Pair[S] {
	result := []Pair[S]{}
	if k <= 0 {
		return result
	}

	usersOf := map[S]map[U]struct{}{}
	sitesOf := map[U]map[S]struct{}{}
	for _, visit := range visits {
		if usersOf[visit.Site] == nil {
			usersOf[visit.Site] = map[U]struct{}{}
		}
		usersOf[visit.Site][visit.User] = struct{}{}
		if sitesOf[visit.User] == nil {
			sitesOf[visit.User] = map[S]struct{}{}
		}
		sitesOf[visit.User][visit.Site] = struct{}{}
	}

	shared := map[Pair[S]]int{}
	for _, siteSet := range sitesOf {
		sites := make([]S, 0, len(siteSet))
		for s := range siteSet {
			sites = append(sites, s)
		}
		slices.Sort(sites)
		for i := 0; i < len(sites); i++ {
			for j := i + 1; j < len(sites); j++ {
				shared[Pair[S]{sites[i], sites[j]}]++
			}
		}
	}

	type scored struct {
		score Fraction
		pair  Pair[S]
	}
	var all []scored
	for pair, count := range shared {
		union := len(usersOf[pair.First]) + len(usersOf[pair.Second]) - count
		f, _ := FractionOf(int64(count), int64(union))
		all = append(all, scored{f, pair})
	}
	sort.Slice(all, func(a, b int) bool {
		if byScore := all[b].score.Compare(all[a].score); byScore != 0 {
			return byScore < 0
		}
		return all[a].pair.Compare(all[b].pair) < 0
	})
	for i := 0; i < len(all) && i < k; i++ {
		result = append(result, all[i].pair)
	}

	if len(result) < k { // fill with zero-overlap pairs, alphabetically
		names := make([]S, 0, len(usersOf))
		for s := range usersOf {
			names = append(names, s)
		}
		slices.Sort(names)
	fill:
		for i := 0; i < len(names); i++ {
			for j := i + 1; j < len(names); j++ {
				pair := Pair[S]{names[i], names[j]}
				if _, ok := shared[pair]; !ok {
					result = append(result, pair)
					if len(result) == k {
						break fill
					}
				}
			}
		}
	}
	return result
}

// TopSimilarWebsitesBruteForce is an independent oracle: score every pair of sites with plain set operations and sort.
func TopSimilarWebsitesBruteForce[S cmp.Ordered, U comparable](visits []Visit[S, U], k int) []Pair[S] {
	usersOf := map[S]map[U]struct{}{}
	for _, visit := range visits {
		if usersOf[visit.Site] == nil {
			usersOf[visit.Site] = map[U]struct{}{}
		}
		usersOf[visit.Site][visit.User] = struct{}{}
	}
	names := make([]S, 0, len(usersOf))
	for s := range usersOf {
		names = append(names, s)
	}
	slices.Sort(names)
	type scored struct {
		score Fraction
		pair  Pair[S]
	}
	var all []scored
	for i := 0; i < len(names); i++ {
		for j := i + 1; j < len(names); j++ {
			all = append(all, scored{Similarity(usersOf[names[i]], usersOf[names[j]]), Pair[S]{names[i], names[j]}})
		}
	}
	sort.Slice(all, func(a, b int) bool {
		if byScore := all[b].score.Compare(all[a].score); byScore != 0 {
			return byScore < 0
		}
		return all[a].pair.Compare(all[b].pair) < 0
	})
	result := []Pair[S]{}
	for i := 0; i < len(all) && i < max(k, 0); i++ {
		result = append(result, all[i].pair)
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

func v(site string, user int) Visit[string, int] {
	return Visit[string, int]{site, user}
}

func pairs(names ...string) []Pair[string] {
	result := []Pair[string]{}
	for i := 0; i < len(names); i += 2 {
		result = append(result, Pair[string]{names[i], names[i+1]})
	}
	return result
}

func showPairs(ps []Pair[string]) string {
	parts := make([]string, len(ps))
	for i, p := range ps {
		parts[i] = p.String()
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	visits := []Visit[string, int]{v("a", 1), v("a", 3), v("a", 5),
		v("b", 2), v("b", 6),
		v("c", 1), v("c", 2), v("c", 3), v("c", 4), v("c", 5),
		v("d", 4), v("d", 5), v("d", 6), v("d", 7),
		v("e", 1), v("e", 3), v("e", 5), v("e", 6)}

	result := TopSimilarWebsites(visits, 1)
	check(1, slices.Equal(result, pairs("a", "e")), "prompt example, k = 1 | Expected: [('a', 'e')], Got: "+showPairs(result))

	result = TopSimilarWebsites(visits, 3)
	check(2, slices.Equal(result, pairs("a", "e", "a", "c", "c", "e")), "k = 3: a-e (3/4), a-c (3/5), c-e (1/2) | Got: "+showPairs(result))

	users := map[string]map[int]struct{}{}
	for _, visit := range visits {
		if users[visit.Site] == nil {
			users[visit.Site] = map[int]struct{}{}
		}
		users[visit.Site][visit.User] = struct{}{}
	}
	scores := []Fraction{Similarity(users["a"], users["e"]), Similarity(users["a"], users["c"]), Similarity(users["c"], users["e"])}
	f34, _ := FractionOf(3, 4)
	f35, _ := FractionOf(3, 5)
	f12, _ := FractionOf(1, 2)
	check(3, scores[0].Equal(f34) && scores[1].Equal(f35) && scores[2].Equal(f12),
		fmt.Sprintf("the Jaccard scores worked out by hand | Got: [%v, %v, %v]", scores[0], scores[1], scores[2]))

	result = TopSimilarWebsites(visits, 100)
	distinct := map[Pair[string]]struct{}{}
	for _, p := range result {
		distinct[p] = struct{}{}
	}
	check(4, len(result) == 10 && len(distinct) == 10 && slices.Equal(result[:3], pairs("a", "e", "a", "c", "c", "e")),
		"k above the number of pairs returns all 10, best first | Got: "+showPairs(result))

	check(5, len(TopSimilarWebsites(visits, 0)) == 0 && len(TopSimilarWebsites(visits, -2)) == 0, "k <= 0 gives no pairs")
	check(6, len(TopSimilarWebsites([]Visit[string, int]{}, 3)) == 0 &&
		len(TopSimilarWebsites([]Visit[string, int]{v("a", 1)}, 3)) == 0,
		"fewer than two websites gives no pairs")

	result = TopSimilarWebsites([]Visit[string, int]{v("a", 1), v("b", 1), v("c", 1)}, 3)
	check(7, slices.Equal(result, pairs("a", "b", "a", "c", "b", "c")), "identical audiences tie: alphabetical order | Got: "+showPairs(result))

	result = TopSimilarWebsites([]Visit[string, int]{v("x", 1), v("y", 2), v("z", 3)}, 2)
	check(8, slices.Equal(result, pairs("x", "y", "x", "z")), "no shared users: zero-similarity pairs fill in alphabetically | Got: "+showPairs(result))

	result = TopSimilarWebsites([]Visit[string, int]{v("a", 1), v("a", 1), v("b", 1), v("b", 1), v("a", 2)}, 1)
	check(9, slices.Equal(result, pairs("a", "b")), "repeated (site, user) rows count once")

	var bigAudience []Visit[string, int]
	for u := 0; u < 100; u++ {
		bigAudience = append(bigAudience, v("big", u))
	}
	bigAudience = append(bigAudience, v("small", 1), v("small", 2), v("twin1", 500), v("twin1", 501), v("twin2", 500), v("twin2", 501))
	result = TopSimilarWebsites(bigAudience, 1)
	check(10, slices.Equal(result, pairs("twin1", "twin2")),
		"a small site inside a huge one is less similar than two sites with identical audiences | Got: "+showPairs(result))

	rng := rand.New(rand.NewSource(109))
	bad := 0
	for round := 0; round < 500; round++ {
		siteCount := rng.Intn(6) + 1
		rows := rng.Intn(21)
		var data []Visit[string, int]
		for i := 0; i < rows; i++ {
			site := string(rune('a' + rng.Intn(siteCount)))
			data = append(data, v(site, rng.Intn(8)+1))
		}
		k := rng.Intn(18) - 1
		if !slices.Equal(TopSimilarWebsites(data, k), TopSimilarWebsitesBruteForce(data, k)) {
			bad++
		}
	}
	check(11, bad == 0, fmt.Sprintf("500 seeded random visit logs match scoring every pair directly | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
