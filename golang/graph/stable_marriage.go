//go:build ignore

// This problem was asked by Amazon.
//
// The stable marriage problem is defined as follows:
//
// Suppose you have N men and N women, and each person has ranked their
// prospective opposite-sex partners in order of preference.
//
// For example, if N = 3, the input could be something like this (in Go, a
// Prefs value mapping each person's name to the slice of names they rank, best
// first, remembering the order the people were listed in):
//
//	guyPreferences = {
//	    "andrew":  ["caroline", "abigail", "betty"],
//	    "bill":    ["caroline", "betty", "abigail"],
//	    "chester": ["betty", "caroline", "abigail"],
//	}
//
//	galPreferences = {
//	    "abigail":  ["andrew", "bill", "chester"],
//	    "betty":    ["bill", "andrew", "chester"],
//	    "caroline": ["bill", "chester", "andrew"]
//	}
//
// Write an algorithm that pairs the men and women together in such a way that
// no two people of opposite sex would both rather be with each other than
// with their current partners.
package main

import (
	"errors"
	"fmt"
	"maps"
	"math/rand"
	"os"
	"slices"
)

// Pair is a (man, woman) pair.
type Pair[M, W comparable] struct {
	Man   M
	Woman W
}

// Prefs is an insertion-ordered map from a person to the ranking (best first)
// of the other side. Keys keeps the order people were added in (Java
// LinkedHashMap).
type Prefs[K, V comparable] struct {
	Keys  []K
	Lists map[K][]V
}

// NewPrefs returns an empty Prefs.
func NewPrefs[K, V comparable]() *Prefs[K, V] {
	return &Prefs[K, V]{Lists: map[K][]V{}}
}

// Put sets (or replaces) the ranking of key.
func (p *Prefs[K, V]) Put(key K, list []V) {
	if _, ok := p.Lists[key]; !ok {
		p.Keys = append(p.Keys, key)
	}
	p.Lists[key] = list
}

func sameSet[T comparable](items []T, keys []T) bool {
	a := map[T]struct{}{}
	for _, x := range items {
		a[x] = struct{}{}
	}
	b := map[T]struct{}{}
	for _, x := range keys {
		b[x] = struct{}{}
	}
	return maps.Equal(a, b)
}

func validate[M, W comparable](guyPreferences *Prefs[M, W], galPreferences *Prefs[W, M]) error {
	guys := guyPreferences.Keys
	gals := galPreferences.Keys
	if len(guys) != len(gals) {
		return errors.New("there must be as many men as women")
	}
	for _, prefs := range guyPreferences.Lists {
		if len(prefs) != len(gals) || !sameSet(prefs, gals) {
			return errors.New("each man must rank every woman exactly once")
		}
	}
	for _, prefs := range galPreferences.Lists {
		if len(prefs) != len(guys) || !sameSet(prefs, guys) {
			return errors.New("each woman must rank every man exactly once")
		}
	}
	return nil
}

// StableMatching is the Gale-Shapley algorithm. Every free man proposes to the
// woman he likes best among those he has not yet proposed to. A woman who is
// free accepts; one who is engaged keeps whichever of her current partner and
// the new proposer she ranks higher and releases the other, who becomes free
// and proposes to his next choice. Women only ever trade up, men only ever
// work down their lists, and nobody proposes to the same woman twice, so it
// ends after at most N^2 proposals with everyone paired.
//
// The result is stable: a man m and woman w who prefer each other to their
// partners cannot exist, because m must have proposed to w before reaching his
// partner, and w would only have turned him down (or later dropped him) for
// someone she likes better than m. It is also the best stable outcome for the
// proposing side: every man gets the best partner he could have in ANY stable
// matching (and every woman the worst she could).
//
// Both preference maps must be complete: N men, N women, and each list a
// ranking of the whole other side (an error is returned otherwise). Free men
// are processed in the listed order of the Prefs.
//
// Returns a map {man to woman}.
//
// Time Complexity: O(N^2)
// Space Complexity: O(N^2) for the rank tables
func StableMatching[M, W comparable](guyPreferences *Prefs[M, W], galPreferences *Prefs[W, M]) (map[M]W, error) {
	if err := validate(guyPreferences, galPreferences); err != nil {
		return nil, err
	}
	rank := map[W]map[M]int{}
	for gal, prefs := range galPreferences.Lists {
		positions := map[M]int{}
		for position, guy := range prefs {
			positions[guy] = position
		}
		rank[gal] = positions
	}
	nextProposal := map[M]int{}
	for _, guy := range guyPreferences.Keys {
		nextProposal[guy] = 0
	}
	fiance := map[W]M{} // woman -> man she is engaged to
	free := slices.Clone(guyPreferences.Keys)
	for len(free) > 0 {
		guy := free[0]
		free = free[1:]
		next := nextProposal[guy]
		gal := guyPreferences.Lists[guy][next]
		nextProposal[guy] = next + 1
		if current, engaged := fiance[gal]; !engaged {
			fiance[gal] = guy
		} else if rank[gal][guy] < rank[gal][current] {
			free = append(free, current)
			fiance[gal] = guy
		} else {
			free = append(free, guy)
		}
	}
	result := map[M]W{}
	for gal, guy := range fiance {
		result[guy] = gal
	}
	return result, nil
}

// BlockingPairs returns every (man, woman) pair who are NOT matched but each
// prefer the other to their own partner. A matching is stable exactly when
// there are none. A man missing from the matching returns an error (Java
// NoSuchElementException).
func BlockingPairs[M, W comparable](matching map[M]W, guyPreferences *Prefs[M, W], galPreferences *Prefs[W, M]) ([]Pair[M, W], error) {
	partnerOfGal := map[W]M{}
	for guy, gal := range matching {
		partnerOfGal[gal] = guy
	}
	var pairs []Pair[M, W]
	for _, guy := range guyPreferences.Keys {
		prefs := guyPreferences.Lists[guy]
		partner, ok := matching[guy]
		if !ok {
			return nil, fmt.Errorf("no partner for %v", guy)
		}
		cut := slices.Index(prefs, partner)
		if cut < 0 {
			return nil, fmt.Errorf("partner of %v is not on his list", guy)
		}
		for _, gal := range prefs[:cut] { // women he likes better than his partner
			herPrefs := galPreferences.Lists[gal]
			herPartnerIndex := -1
			if herPartner, found := partnerOfGal[gal]; found {
				herPartnerIndex = slices.Index(herPrefs, herPartner)
			}
			if slices.Index(herPrefs, guy) < herPartnerIndex {
				pairs = append(pairs, Pair[M, W]{guy, gal})
			}
		}
	}
	return pairs, nil
}

// AllStableMatchings is an independent oracle: try every one-to-one assignment
// (small N only) and keep those with no blocking pair.
func AllStableMatchings[M, W comparable](guyPreferences *Prefs[M, W], galPreferences *Prefs[W, M]) []map[M]W {
	guys := slices.Clone(guyPreferences.Keys)
	gals := slices.Clone(galPreferences.Keys)
	var result []map[M]W
	permute(guys, gals, nil, make([]bool, len(gals)), guyPreferences, galPreferences, &result)
	return result
}

func permute[M, W comparable](guys []M, gals []W, order []W, used []bool,
	guyPreferences *Prefs[M, W], galPreferences *Prefs[W, M], result *[]map[M]W) {
	if len(order) == len(gals) {
		matching := map[M]W{}
		for i, guy := range guys {
			matching[guy] = order[i]
		}
		if pairs, err := BlockingPairs(matching, guyPreferences, galPreferences); err == nil && len(pairs) == 0 {
			*result = append(*result, matching)
		}
		return
	}
	for i := range gals {
		if !used[i] {
			used[i] = true
			permute(guys, gals, append(order, gals[i]), used, guyPreferences, galPreferences, result)
			used[i] = false
		}
	}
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

// prefs builds a preference map from rows of the form {name, best, ..., worst}.
func prefs(rows ...[]string) *Prefs[string, string] {
	p := NewPrefs[string, string]()
	for _, row := range rows {
		p.Put(row[0], slices.Clone(row[1:]))
	}
	return p
}

func invert[A, B comparable](m map[A]B) map[B]A {
	inverse := map[B]A{}
	for k, v := range m {
		inverse[v] = k
	}
	return inverse
}

func randomPreferences(owners, others []string, rng *rand.Rand) *Prefs[string, string] {
	p := NewPrefs[string, string]()
	for _, owner := range owners {
		shuffled := slices.Clone(others)
		rng.Shuffle(len(shuffled), func(i, j int) { shuffled[i], shuffled[j] = shuffled[j], shuffled[i] })
		p.Put(owner, shuffled)
	}
	return p
}

func names(prefix string, n int) []string {
	out := make([]string, n)
	for i := range out {
		out[i] = fmt.Sprintf("%s%d", prefix, i)
	}
	return out
}

func containsMatching(list []map[string]string, target map[string]string) bool {
	for _, m := range list {
		if maps.Equal(m, target) {
			return true
		}
	}
	return false
}

func noBlocking(matching map[string]string, g, w *Prefs[string, string]) bool {
	pairs, err := BlockingPairs(matching, g, w)
	return err == nil && len(pairs) == 0
}

func main() {
	guys := prefs(
		[]string{"andrew", "caroline", "abigail", "betty"},
		[]string{"bill", "caroline", "betty", "abigail"},
		[]string{"chester", "betty", "caroline", "abigail"})
	gals := prefs(
		[]string{"abigail", "andrew", "bill", "chester"},
		[]string{"betty", "bill", "andrew", "chester"},
		[]string{"caroline", "bill", "chester", "andrew"})

	result, _ := StableMatching(guys, gals)
	expected := map[string]string{"andrew": "abigail", "bill": "caroline", "chester": "betty"}
	check(1, maps.Equal(result, expected),
		fmt.Sprintf("prompt example (Caroline prefers Bill to Andrew, so Andrew falls back to Abigail) | Expected: %v, Got: %v", expected, result))

	stable := AllStableMatchings(guys, gals)
	check(2, noBlocking(result, guys, gals) && containsMatching(stable, result),
		fmt.Sprintf("no pair prefers each other to their partners, and exhaustive search agrees it is stable (%d stable matching(s) exist)", len(stable)))

	// A classic instance with two stable matchings: each side's favourites differ.
	guys2 := prefs([]string{"a", "x", "y"}, []string{"b", "y", "x"})
	gals2 := prefs([]string{"x", "b", "a"}, []string{"y", "a", "b"})
	menFirst, _ := StableMatching(guys2, gals2)
	womenProposing, _ := StableMatching(gals2, guys2)
	womenFirst := invert(womenProposing)
	expectedMen := map[string]string{"a": "x", "b": "y"}
	expectedWomen := map[string]string{"a": "y", "b": "x"}
	check(3, maps.Equal(menFirst, expectedMen) && maps.Equal(womenFirst, expectedWomen) && len(AllStableMatchings(guys2, gals2)) == 2,
		fmt.Sprintf("with two stable matchings the proposing side gets its favourites (swap the roles to favour the women) | Men propose: %v, women propose: %v", menFirst, womenFirst))

	nobody, nobodyErr := StableMatching(NewPrefs[string, string](), NewPrefs[string, string]())
	check(4, nobodyErr == nil && len(nobody) == 0, "nobody to pair")
	single, _ := StableMatching(prefs([]string{"a", "x"}), prefs([]string{"x", "a"}))
	check(5, maps.Equal(single, map[string]string{"a": "x"}), "a single couple")

	badCases := [][2][][]string{
		{{{"a", "x", "y"}, {"b", "x", "y"}}, {{"x", "a", "b"}}},                  // unequal sizes
		{{{"a", "x"}}, {{"x", "a"}, {"y", "a"}}},                                 //
		{{{"a", "x"}, {"b", "x", "y"}}, {{"x", "a", "b"}, {"y", "a", "b"}}},      // a man ranks only one woman
		{{{"a", "x", "x"}, {"b", "y", "x"}}, {{"x", "a", "b"}, {"y", "a", "b"}}}, // a repeated name
		{{{"a", "x", "z"}, {"b", "y", "x"}}, {{"x", "a", "b"}, {"y", "a", "b"}}}, // an unknown woman
		{{{"a", "x", "y"}, {"b", "y", "x"}}, {{"x", "a", "a"}, {"y", "a", "b"}}}, //
	}
	accepted := 0
	for _, badCase := range badCases {
		if _, err := StableMatching(prefs(badCase[0]...), prefs(badCase[1]...)); err == nil {
			accepted++
		}
	}
	check(6, accepted == 0,
		fmt.Sprintf("incomplete, mismatched or inconsistent preference lists return an error (Java: IllegalArgumentException) | Accepted: %d", accepted))

	rng := rand.New(rand.NewSource(140))
	bad := 0
	multiple := 0
	for round := 0; round < 400; round++ {
		n := 1 + rng.Intn(6)
		men := names("m", n)
		women := names("w", n)
		g := randomPreferences(men, women, rng)
		w := randomPreferences(women, men, rng)
		matching, _ := StableMatching(g, w)
		every := AllStableMatchings(g, w)
		if len(every) > 1 {
			multiple++
		}
		womanToMan := invert(matching)
		manOptimal := true
		womanPessimal := true
		for _, other := range every {
			otherWomanToMan := invert(other)
			for _, m := range men {
				manOptimal = manOptimal && slices.Index(g.Lists[m], matching[m]) <= slices.Index(g.Lists[m], other[m])
			}
			for _, x := range women {
				womanPessimal = womanPessimal && slices.Index(w.Lists[x], womanToMan[x]) >= slices.Index(w.Lists[x], otherWomanToMan[x])
			}
		}
		matchedMen := slices.Collect(maps.Keys(matching))
		matchedWomen := slices.Collect(maps.Values(matching))
		if !sameSet(matchedMen, men) || !sameSet(matchedWomen, women) ||
			!noBlocking(matching, g, w) || !containsMatching(every, matching) || !manOptimal || !womanPessimal {
			bad++
		}
	}
	check(7, bad == 0 && multiple > 30,
		fmt.Sprintf("400 seeded random markets (N up to 6): a complete matching, no blocking pair, in the exhaustive list, best possible for every man and worst for every woman (%d markets have several stable matchings) | Bad: %d", multiple, bad))

	n := 300
	men := names("m", n)
	women := names("w", n)
	g := randomPreferences(men, women, rng)
	w := randomPreferences(women, men, rng)
	big, _ := StableMatching(g, w)
	check(8, len(big) == n && noBlocking(big, g, w),
		"300 men and 300 women: a stable matching of everyone in O(N^2)")

	worstG := NewPrefs[string, string]()
	worstW := NewPrefs[string, string]()
	for i := 0; i < n; i++ {
		guyList := make([]string, 0, n)
		galList := make([]string, 0, n)
		for j := 0; j < n; j++ {
			guyList = append(guyList, fmt.Sprintf("w%d", (i+j)%n))
			galList = append(galList, fmt.Sprintf("m%d", ((i-j)%n+n)%n)) // floorMod
		}
		worstG.Put(fmt.Sprintf("m%d", i), guyList)
		worstW.Put(fmt.Sprintf("w%d", i), galList)
	}
	cyclic, _ := StableMatching(worstG, worstW)
	check(9, len(cyclic) == n && noBlocking(cyclic, worstG, worstW),
		"cyclic preferences (many proposals needed) are still resolved and stable")

	if failures > 0 {
		os.Exit(1)
	}
}
