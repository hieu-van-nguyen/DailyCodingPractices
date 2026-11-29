//go:build ignore

// This problem was asked by Amazon.
//
// At a popular bar, each customer has a set of favorite drinks, and will
// happily accept any drink among this set. For example, in the following
// situation, customer 0 will be satisfied with drinks 0, 1, 3, or 6.
//
// preferences = {
//     0: [0, 1, 3, 6],
//     1: [1, 4, 7],
//     2: [2, 4, 7, 5],
//     3: [3, 2, 5],
//     4: [5, 8]
// }
//
// A lazy bartender working at this bar is trying to reduce his effort by
// limiting the drink recipes he must memorize. Given a dictionary input such
// as the one above, return the fewest number of drinks he must learn in order
// to satisfy all customers.
//
// For the input above, the answer would be 2, as drinks 1 and 5 will satisfy
// everyone.

package main

import (
	"cmp"
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// FewestDrinks solves minimum set cover: choose the fewest drinks so every
// customer likes at least one chosen drink. The problem is NP-hard in general,
// so this is an exact branch-and-bound search that is fast on realistic bar
// sizes.
//   - Take the uncovered customer with the FEWEST liked drinks: some drink they
//     like must be chosen, so branch over exactly those drinks (a small
//     branching factor). Choosing one covers every customer who likes it.
//   - Prune a branch when it cannot beat the best answer found so far: even if
//     every further drink covered as many customers as the best single drink
//     can, the customers still uncovered would need at least
//     ceil(uncovered / best single coverage) more drinks.
//   - The search starts from a greedy cover, which supplies a good bound
//     immediately.
//
// Returns the chosen drinks as a slice sorted by their natural order (one
// optimal choice; its size is the answer). With no customers it is the empty
// slice. Returns an error if some customer likes no drink at all, since nobody
// can satisfy them. Customers may be any comparable type (fmt.Sprint of the
// customer breaks ties between equally picky customers); drinks must be
// ordered.
//
// Time Complexity: exponential in the worst case, O(d^k) for answer size k
// Space Complexity: O(customers + drinks)
func FewestDrinks[C comparable, D cmp.Ordered](preferences map[C][]D) ([]D, error) {
	customersOf := map[D]map[C]struct{}{}
	for _, customer := range sortedCustomers(preferences) {
		liked := preferences[customer]
		if len(liked) == 0 {
			return nil, fmt.Errorf("customer %v has no favorite drinks", customer)
		}
		for _, drink := range liked {
			if customersOf[drink] == nil {
				customersOf[drink] = map[C]struct{}{}
			}
			customersOf[drink][customer] = struct{}{}
		}
	}
	drinks := make([]D, 0, len(customersOf))
	for drink := range customersOf {
		drinks = append(drinks, drink)
	}
	slices.Sort(drinks) // sorted drinks make every scan below deterministic
	mostCoverage := 1
	for _, customers := range customersOf {
		mostCoverage = max(mostCoverage, len(customers))
	}

	search := &bartenderSearch[C, D]{preferences: preferences, customersOf: customersOf, mostCoverage: mostCoverage}
	search.best = greedyCover(preferences, customersOf, drinks)
	uncovered := make(map[C]struct{}, len(preferences))
	for customer := range preferences {
		uncovered[customer] = struct{}{}
	}
	search.run(uncovered, nil)
	answer := slices.Clone(search.best)
	slices.Sort(answer)
	return answer, nil
}

// sortedCustomers returns the customers ordered by fmt.Sprint so that map
// iteration order never leaks into results.
func sortedCustomers[C comparable, D any](preferences map[C][]D) []C {
	customers := make([]C, 0, len(preferences))
	for customer := range preferences {
		customers = append(customers, customer)
	}
	slices.SortFunc(customers, func(a, b C) int { return cmp.Compare(fmt.Sprint(a), fmt.Sprint(b)) })
	return customers
}

func greedyCover[C comparable, D cmp.Ordered](preferences map[C][]D, customersOf map[D]map[C]struct{}, drinks []D) []D {
	remaining := make(map[C]struct{}, len(preferences))
	for customer := range preferences {
		remaining[customer] = struct{}{}
	}
	chosen := []D{}
	for len(remaining) > 0 {
		var bestDrink D
		bestCount := -1
		for _, drink := range drinks { // sorted drinks; first maximum wins
			count := 0
			for customer := range customersOf[drink] {
				if _, ok := remaining[customer]; ok {
					count++
				}
			}
			if count > bestCount {
				bestCount = count
				bestDrink = drink
			}
		}
		chosen = append(chosen, bestDrink)
		for customer := range customersOf[bestDrink] {
			delete(remaining, customer)
		}
	}
	return chosen
}

type bartenderSearch[C comparable, D cmp.Ordered] struct {
	preferences  map[C][]D
	customersOf  map[D]map[C]struct{}
	mostCoverage int
	best         []D
}

func (s *bartenderSearch[C, D]) run(uncovered map[C]struct{}, chosen []D) {
	if len(uncovered) == 0 {
		if len(chosen) < len(s.best) {
			s.best = slices.Clone(chosen)
		}
		return
	}
	neededMore := (len(uncovered) + s.mostCoverage - 1) / s.mostCoverage
	if len(chosen)+neededMore >= len(s.best) {
		return
	}
	// pivot: fewest liked drinks, ties broken by fmt.Sprint of the customer
	var pivot C
	havePivot := false
	for customer := range uncovered {
		if !havePivot {
			pivot, havePivot = customer, true
			continue
		}
		byCount := cmp.Compare(len(s.preferences[customer]), len(s.preferences[pivot]))
		if byCount < 0 || (byCount == 0 && fmt.Sprint(customer) < fmt.Sprint(pivot)) {
			pivot = customer
		}
	}
	options := slices.Clone(s.preferences[pivot])
	slices.Sort(options)
	options = slices.Compact(options)
	for _, drink := range options {
		stillUncovered := make(map[C]struct{}, len(uncovered))
		for customer := range uncovered {
			if _, covered := s.customersOf[drink][customer]; !covered {
				stillUncovered[customer] = struct{}{}
			}
		}
		s.run(stillUncovered, append(chosen, drink))
	}
}

var errUnsatisfiable = errors.New("unsatisfiable")

// FewestDrinksByCombinations is an independent oracle: try every group of
// drinks, smallest size first; returns the size of the first that works.
func FewestDrinksByCombinations[C comparable, D cmp.Ordered](preferences map[C][]D) (int, error) {
	seen := map[D]struct{}{}
	for _, liked := range preferences {
		for _, drink := range liked {
			seen[drink] = struct{}{}
		}
	}
	drinks := make([]D, 0, len(seen))
	for drink := range seen {
		drinks = append(drinks, drink)
	}
	slices.Sort(drinks)
	for size := 0; size <= len(drinks); size++ {
		if anyGroupWorks(preferences, drinks, size, 0, map[D]bool{}) {
			return size, nil
		}
	}
	return 0, errUnsatisfiable
}

func anyGroupWorks[C comparable, D comparable](preferences map[C][]D, drinks []D, size, from int, chosen map[D]bool) bool {
	if len(chosen) == size {
		for _, liked := range preferences {
			hit := false
			for _, drink := range liked {
				if chosen[drink] {
					hit = true
					break
				}
			}
			if !hit {
				return false
			}
		}
		return true
	}
	for i := from; i < len(drinks); i++ {
		chosen[drinks[i]] = true
		works := anyGroupWorks(preferences, drinks, size, i+1, chosen)
		delete(chosen, drinks[i])
		if works {
			return true
		}
	}
	return false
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

func satisfiesAll[C comparable, D comparable](preferences map[C][]D, chosen []D) bool {
	for _, liked := range preferences {
		hit := false
		for _, drink := range liked {
			if slices.Contains(chosen, drink) {
				hit = true
				break
			}
		}
		if !hit {
			return false
		}
	}
	return true
}

func main() {
	preferences := map[int][]int{
		0: {0, 1, 3, 6},
		1: {1, 4, 7},
		2: {2, 4, 7, 5},
		3: {3, 2, 5},
		4: {5, 8},
	}
	result, _ := FewestDrinks(preferences)
	check(1, len(result) == 2, fmt.Sprintf("prompt example: two drinks suffice | Expected: 2 drinks, Got: %v", result))

	check(2, satisfiesAll(preferences, result) && slices.Equal(result, []int{1, 5}),
		fmt.Sprintf("the chosen drinks satisfy everyone (the prompt's pair 1 and 5) | Got: %v", result))

	none, _ := FewestDrinks(map[int][]int{})
	check(3, len(none) == 0, "no customers, no drinks to learn")
	one, _ := FewestDrinks(map[int][]int{0: {4}, 1: {4}, 2: {4, 9}})
	check(4, len(one) == 1, "one drink everyone likes")
	three, _ := FewestDrinks(map[int][]int{0: {1}, 1: {2}, 2: {3}})
	check(5, len(three) == 3, "nobody shares a favorite")

	// Drinks A = {1,2,3,4}, B = {1,3,5}, C = {2,4,6} (customers 1-6). Greedy-by-coverage takes A first and then
	// needs both B and C (3 drinks); the optimum is B + C (2 drinks).
	tricky := map[int][]string{1: {"A", "B"}, 2: {"A", "C"}, 3: {"A", "B"}, 4: {"A", "C"}, 5: {"B"}, 6: {"C"}}
	trickyResult, _ := FewestDrinks(tricky)
	trickySize, _ := FewestDrinksByCombinations(tricky)
	check(6, slices.Equal(trickyResult, []string{"B", "C"}) && trickySize == 2,
		fmt.Sprintf("a case where the greedy choice (A first) is not optimal | Got: %v", trickyResult))

	_, err := FewestDrinks(map[int][]int{0: {1}, 1: {}})
	check(7, err != nil, "a customer with no favorite drinks returns an error")

	named, _ := FewestDrinks(map[string][]string{"ann": {"tea", "milk"}, "bob": {"milk"}, "cy": {"tea"}})
	check(8, slices.Equal(named, []string{"milk", "tea"}), fmt.Sprintf("string names | Got: %v", named))

	rng := rand.New(rand.NewSource(115))
	bad := []string{}
	sizes := map[int]struct{}{}
	for round := 0; round < 600; round++ {
		drinks := 1 + rng.Intn(8)
		customers := rng.Intn(9)
		data := map[int][]int{}
		for c := 0; c < customers; c++ {
			pool := make([]int, drinks)
			for d := range pool {
				pool[d] = d
			}
			rng.Shuffle(len(pool), func(i, j int) { pool[i], pool[j] = pool[j], pool[i] })
			count := 1 + rng.Intn(min(drinks, 4))
			data[c] = slices.Clone(pool[:count])
		}
		chosen, _ := FewestDrinks(data)
		sizes[len(chosen)] = struct{}{}
		oracle, _ := FewestDrinksByCombinations(data)
		if len(chosen) != oracle || !satisfiesAll(data, chosen) {
			bad = append(bad, fmt.Sprint(data))
		}
	}
	sizeList := make([]int, 0, len(sizes))
	for size := range sizes {
		sizeList = append(sizeList, size)
	}
	slices.Sort(sizeList)
	check(9, len(bad) == 0 && len(sizes) >= 3,
		fmt.Sprintf("600 seeded random bars: the answer is optimal (equals trying every group) and satisfies "+
			"everyone; answer sizes seen: %v | Bad: %v", sizeList, bad[:min(1, len(bad))]))

	bar := map[int][]int{}
	for c := 0; c < 60; c++ {
		bar[c] = []int{c % 12, (c*5 + 3) % 12, (c*7 + 1) % 12}
	}
	result, _ = FewestDrinks(bar)
	barSize, _ := FewestDrinksByCombinations(bar)
	check(10, len(result) == barSize && satisfiesAll(bar, result),
		fmt.Sprintf("a 60-customer, 12-drink bar is still solved exactly | Got: %v", result))

	if failures > 0 {
		os.Exit(1)
	}
}
