//go:build ignore

// This problem was asked by Twitter.
//
// A teacher must divide a class of students into two teams to play dodgeball.
// Unfortunately, not all the kids get along, and several refuse to be put on
// the same team as that of their enemies.
//
// Given an adjacency list of students and their enemies, write an algorithm
// that finds a satisfactory pair of teams, or returns False if none exists.
//
// For example, given the following enemy graph you should return the teams
// {0, 1, 4, 5} and {2, 3}.
//
// students = {
//     0: [3],
//     1: [2],
//     2: [1, 4],
//     3: [0, 4, 5],
//     4: [2, 3],
//     5: [3]
// }
//
// On the other hand, given the input below, you should return False.
//
// students = {
//     0: [3],
//     1: [2],
//     2: [1, 3, 4],
//     3: [0, 2, 4, 5],
//     4: [2, 3],
//     5: [3]
// }
//
// (In Go the students are a map from each student to the slice of their enemies, and "False" is represented
// by returning nil from SplitIntoTeams.)

package main

import (
	"cmp"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// Teams holds the two teams of a valid split, each as a sorted slice.
type Teams[T cmp.Ordered] struct {
	TeamA []T
	TeamB []T
}

func formatSet[T any](items []T) string {
	parts := make([]string, len(items))
	for i, item := range items {
		parts[i] = fmt.Sprint(item)
	}
	return "{" + strings.Join(parts, ", ") + "}"
}

func (t *Teams[T]) String() string {
	if t == nil {
		return "nil"
	}
	return "(" + formatSet(t.TeamA) + ", " + formatSet(t.TeamB) + ")"
}

// SplitIntoTeams: two teams with no enemies inside a team exist exactly when the enemy graph is bipartite.
// Colour it with a breadth-first search: put the first student of each connected group on team A, every
// enemy of a team-A student on team B and vice versa; if some enemy turns out to be on the same team
// already, there is an odd cycle and no valid split.
//
// Enmity is treated as mutual even if only one side lists the other (a student who appears only inside
// someone's list is included). Groups are started from the smallest student first, and the first student of
// each group goes to team A, so the result is deterministic; for the prompt's first graph it is
// ({0, 1, 4, 5}, {2, 3}). A student listed as their own enemy can never satisfy the condition: nil. A
// student with no enemies is placed on team A. An empty class gives two empty teams.
//
// Returns the two teams (sorted slices), or nil when no split exists.
//
// Time Complexity: O(V + E)
// Space Complexity: O(V + E)
func SplitIntoTeams[T cmp.Ordered](students map[T][]T) *Teams[T] {
	enemySets := map[T]map[T]struct{}{}
	addStudent := func(s T) {
		if _, ok := enemySets[s]; !ok {
			enemySets[s] = map[T]struct{}{}
		}
	}
	for student, listed := range students {
		addStudent(student)
		for _, enemy := range listed {
			addStudent(enemy)
			enemySets[student][enemy] = struct{}{}
			enemySets[enemy][student] = struct{}{}
		}
	}
	// Sorted adjacency, so the traversal order is deterministic (Go map order is random).
	enemies := make(map[T][]T, len(enemySets))
	names := make([]T, 0, len(enemySets))
	for student, set := range enemySets {
		names = append(names, student)
		list := make([]T, 0, len(set))
		for e := range set {
			list = append(list, e)
		}
		slices.Sort(list)
		enemies[student] = list
	}
	slices.Sort(names)

	team := map[T]int{}
	for _, start := range names {
		if _, seen := team[start]; seen {
			continue
		}
		team[start] = 0
		queue := []T{start}
		for head := 0; head < len(queue); head++ {
			current := queue[head]
			for _, enemy := range enemies[current] {
				side, seen := team[enemy]
				if !seen {
					team[enemy] = 1 - team[current]
					queue = append(queue, enemy)
				} else if side == team[current] {
					return nil
				}
			}
		}
	}
	result := &Teams[T]{TeamA: []T{}, TeamB: []T{}}
	for _, student := range names {
		if team[student] == 0 {
			result.TeamA = append(result.TeamA, student)
		} else {
			result.TeamB = append(result.TeamB, student)
		}
	}
	return result
}

// everyone returns the sorted, de-duplicated list of all students, including those only listed as enemies.
func everyone[T cmp.Ordered](students map[T][]T) []T {
	set := map[T]struct{}{}
	for student, listed := range students {
		set[student] = struct{}{}
		for _, e := range listed {
			set[e] = struct{}{}
		}
	}
	names := make([]T, 0, len(set))
	for s := range set {
		names = append(names, s)
	}
	slices.Sort(names)
	return names
}

// TeamsExistByBruteForce is an independent oracle: try every assignment of students to two teams.
func TeamsExistByBruteForce[T cmp.Ordered](students map[T][]T) bool {
	names := everyone(students)
	index := map[T]int{}
	for i, name := range names {
		index[name] = i
	}
	var pairs [][2]int
	for student, listed := range students {
		for _, enemy := range listed {
			pairs = append(pairs, [2]int{index[student], index[enemy]})
		}
	}
	for mask := int64(0); mask < (int64(1) << len(names)); mask++ {
		ok := true
		for _, pair := range pairs {
			if (mask>>pair[0])&1 == (mask>>pair[1])&1 {
				ok = false
				break
			}
		}
		if ok {
			return true
		}
	}
	return false
}

// IsValidSplit is true if the teams partition every student and no enemy pair shares a team.
func IsValidSplit[T cmp.Ordered](students map[T][]T, teams *Teams[T]) bool {
	inA := map[T]bool{}
	inB := map[T]bool{}
	for _, s := range teams.TeamA {
		inA[s] = true
	}
	for _, s := range teams.TeamB {
		inB[s] = true
	}
	for s := range inA {
		if inB[s] {
			return false
		}
	}
	union := map[T]struct{}{}
	for s := range inA {
		union[s] = struct{}{}
	}
	for s := range inB {
		union[s] = struct{}{}
	}
	all := everyone(students)
	if len(union) != len(all) {
		return false
	}
	for _, s := range all {
		if _, ok := union[s]; !ok {
			return false
		}
	}
	for s, listed := range students {
		for _, e := range listed {
			if (inA[s] && inA[e]) || (inB[s] && inB[e]) {
				return false
			}
		}
	}
	return true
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

func graph(adjacency [][]int) map[int][]int {
	g := map[int][]int{}
	for i, list := range adjacency {
		g[i] = append([]int{}, list...)
	}
	return g
}

func teamsAre[T cmp.Ordered](t *Teams[T], a, b []T) bool {
	return t != nil && slices.Equal(t.TeamA, a) && slices.Equal(t.TeamB, b)
}

func main() {
	students := graph([][]int{{3}, {2}, {1, 4}, {0, 4, 5}, {2, 3}, {3}})
	result := SplitIntoTeams(students)
	check(1, teamsAre(result, []int{0, 1, 4, 5}, []int{2, 3}),
		fmt.Sprintf("prompt example | Expected: ({0, 1, 4, 5}, {2, 3}), Got: %v", result))

	impossible := graph([][]int{{3}, {2}, {1, 3, 4}, {0, 2, 4, 5}, {2, 3}, {3}})
	result = SplitIntoTeams(impossible)
	check(2, result == nil, fmt.Sprintf("prompt example with the 2-3-4 triangle | Expected: False, Got: %v", result))

	result = SplitIntoTeams(map[int][]int{})
	check(3, teamsAre(result, []int{}, []int{}), fmt.Sprintf("empty class | Got: %v", result))

	result = SplitIntoTeams(graph([][]int{{}, {}, {}}))
	check(4, teamsAre(result, []int{0, 1, 2}, []int{}),
		fmt.Sprintf("nobody has enemies: all on team A | Got: %v", result))

	oneWay := map[int][]int{0: {1}}
	result = SplitIntoTeams(oneWay)
	check(5, teamsAre(result, []int{0}, []int{1}),
		fmt.Sprintf("an enemy listed one way only still separates them | Got: %v", result))

	self := map[int][]int{0: {0}}
	result = SplitIntoTeams(self)
	check(6, result == nil, fmt.Sprintf("a student who is their own enemy cannot be placed | Got: %v", result))

	result = SplitIntoTeams(graph([][]int{{1}, {2}, {3}, {0}}))
	check(7, teamsAre(result, []int{0, 2}, []int{1, 3}), fmt.Sprintf("an even cycle splits | Got: %v", result))

	result = SplitIntoTeams(graph([][]int{{1}, {2}, {0}}))
	check(8, result == nil, fmt.Sprintf("an odd cycle cannot | Got: %v", result))

	named := map[string][]string{"ann": {"bob"}, "cy": {"dee"}, "dee": {"eve"}}
	namedResult := SplitIntoTeams(named)
	check(9, teamsAre(namedResult, []string{"ann", "cy", "eve"}, []string{"bob", "dee"}),
		fmt.Sprintf("two separate groups, string names | Got: %v", namedResult))

	rng := rand.New(rand.NewSource(112))
	var bad []map[int][]int
	possible := 0
	impossibleCount := 0
	for round := 0; round < 1000; round++ {
		n := rng.Intn(9)
		data := map[int][]int{}
		for i := 0; i < n; i++ {
			listed := []int{}
			count := rng.Intn(3)
			for k := 0; k < count; k++ {
				listed = append(listed, rng.Intn(n))
			}
			data[i] = listed
		}
		split := SplitIntoTeams(data)
		exists := TeamsExistByBruteForce(data)
		if exists {
			possible++
		} else {
			impossibleCount++
		}
		if (split != nil) != exists || (split != nil && !IsValidSplit(data, split)) {
			bad = append(bad, data)
		}
	}
	ok := len(bad) == 0 && possible > 100 && impossibleCount > 100
	badText := "[]"
	if len(bad) > 0 {
		badText = fmt.Sprint(bad[0])
	}
	check(10, ok, fmt.Sprintf("1000 seeded random classes: a split is found exactly when one exists, and it is valid (%d possible, %d not) | Bad: %s",
		possible, impossibleCount, badText))

	if failures > 0 {
		os.Exit(1)
	}
}
