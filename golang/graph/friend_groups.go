//go:build ignore

// This problem was asked by Twitter.
//
// A classroom consists of N students, whose friendships can be represented in
// an adjacency list. For example, the following descibes a situation where 0
// is friends with 1 and 2, 3 is friends with 6, and so on.
//
// {0: [1, 2],
//  1: [0, 5],
//  2: [0],
//  3: [6],
//  4: [],
//  5: [1],
//  6: [3]}
//
// Each student can be placed in a friend group, which can be defined as the
// transitive closure of that student's friendship relations. In other words,
// this is the smallest set such that no student in the group has any friends
// outside this group. For the example above, the friend groups would be {0,
// 1, 2, 5}, {3, 6}, {4}.
//
// Given a friendship list such as the one above, determine the number of
// friend groups in the class.
//
// (In Go the adjacency list is a map from student to a slice of friends.)

package main

import (
	"cmp"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// FriendGroups: the groups are the connected components of the friendship graph, found with an iterative
// depth-first search from each student not yet placed. Friendship is treated as mutual even if only one side
// lists it (a student who appears only inside someone else's list is still a student and is included).
//
// Returns a slice of sorted groups, ordered by their smallest member.
//
// Time Complexity: O(V + E)
// Space Complexity: O(V + E)
func FriendGroups[T cmp.Ordered](friendships map[T][]T) [][]T {
	neighbours := map[T]map[T]struct{}{}
	addStudent := func(s T) {
		if _, ok := neighbours[s]; !ok {
			neighbours[s] = map[T]struct{}{}
		}
	}
	for student, friends := range friendships {
		addStudent(student)
		for _, friend := range friends {
			addStudent(friend)
			neighbours[student][friend] = struct{}{}
			neighbours[friend][student] = struct{}{}
		}
	}
	students := make([]T, 0, len(neighbours))
	for s := range neighbours {
		students = append(students, s)
	}
	slices.Sort(students) // sorted order, like Java's TreeMap

	groups := [][]T{}
	placed := map[T]struct{}{}
	for _, start := range students {
		if _, ok := placed[start]; ok {
			continue
		}
		group := []T{start}
		stack := []T{start}
		placed[start] = struct{}{}
		for len(stack) > 0 {
			current := stack[len(stack)-1]
			stack = stack[:len(stack)-1]
			for friend := range neighbours[current] {
				if _, ok := placed[friend]; !ok {
					placed[friend] = struct{}{}
					group = append(group, friend)
					stack = append(stack, friend)
				}
			}
		}
		slices.Sort(group)
		groups = append(groups, group)
	}
	return groups
}

// CountFriendGroups is the number the prompt asks for.
func CountFriendGroups[T cmp.Ordered](friendships map[T][]T) int {
	return len(FriendGroups(friendships))
}

// FriendGroupsByClosure is an independent oracle: Warshall's transitive closure on a boolean matrix; a group
// is a set of mutually reachable students.
func FriendGroupsByClosure[T cmp.Ordered](friendships map[T][]T) [][]T {
	set := map[T]struct{}{}
	for s, friends := range friendships {
		set[s] = struct{}{}
		for _, f := range friends {
			set[f] = struct{}{}
		}
	}
	students := make([]T, 0, len(set))
	for s := range set {
		students = append(students, s)
	}
	slices.Sort(students)
	index := map[T]int{}
	for i, s := range students {
		index[s] = i
	}
	n := len(students)
	reach := make([][]bool, n)
	for i := range reach {
		reach[i] = make([]bool, n)
		reach[i][i] = true
	}
	for s, friends := range friendships {
		for _, f := range friends {
			reach[index[s]][index[f]] = true
			reach[index[f]][index[s]] = true
		}
	}
	for k := 0; k < n; k++ {
		for i := 0; i < n; i++ {
			if reach[i][k] {
				for j := 0; j < n; j++ {
					if reach[k][j] {
						reach[i][j] = true
					}
				}
			}
		}
	}
	// Equal groups have equal rows, so de-duplicate by the smallest member's index (the first reachable
	// column); students are sorted, so ordering by that index orders groups by smallest member.
	groups := [][]T{}
	seen := map[int]bool{}
	for i := 0; i < n; i++ {
		first := -1
		group := []T{}
		for j := 0; j < n; j++ {
			if reach[i][j] {
				if first < 0 {
					first = j
				}
				group = append(group, students[j])
			}
		}
		if !seen[first] {
			seen[first] = true
			groups = append(groups, group)
		}
	}
	slices.SortFunc(groups, func(a, b []T) int { return cmp.Compare(a[0], b[0]) })
	return groups
}

func groupsEqual[T cmp.Ordered](a, b [][]T) bool {
	return slices.EqualFunc(a, b, func(x, y []T) bool { return slices.Equal(x, y) })
}

func formatGroups[T any](groups [][]T) string {
	parts := make([]string, len(groups))
	for i, g := range groups {
		items := make([]string, len(g))
		for j, v := range g {
			items[j] = fmt.Sprint(v)
		}
		parts[i] = "{" + strings.Join(items, ", ") + "}"
	}
	return "[" + strings.Join(parts, ", ") + "]"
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

func main() {
	classroom := map[int][]int{0: {1, 2}, 1: {0, 5}, 2: {0}, 3: {6}, 4: {}, 5: {1}, 6: {3}}
	result := FriendGroups(classroom)
	check(1, groupsEqual(result, [][]int{{0, 1, 2, 5}, {3, 6}, {4}}),
		fmt.Sprintf("prompt example | Expected: [{0, 1, 2, 5}, {3, 6}, {4}], Got: %s", formatGroups(result)))
	check(2, CountFriendGroups(classroom) == 3, "the prompt example has 3 groups")

	empty := map[int][]int{}
	check(3, len(FriendGroups(empty)) == 0 && CountFriendGroups(empty) == 0, "empty class")

	alone := map[int][]int{0: {}, 1: {}, 2: {}}
	check(4, CountFriendGroups(alone) == 3, "nobody has friends: every student is alone")

	smallChain := map[int][]int{0: {1}, 1: {2}, 2: {3}, 3: {4}, 4: {}}
	check(5, CountFriendGroups(smallChain) == 1, "a chain, each friendship listed one way only")

	onlyFriend := map[int][]int{0: {9}}
	result = FriendGroups(onlyFriend)
	check(6, groupsEqual(result, [][]int{{0, 9}}),
		fmt.Sprintf("a student who appears only as someone's friend is included | Got: %s", formatGroups(result)))

	names := map[string][]string{"a": {"b"}, "b": {"a"}, "c": {"c"}}
	named := FriendGroups(names)
	check(7, groupsEqual(named, [][]string{{"a", "b"}, {"c"}}),
		fmt.Sprintf("string names, and a student listed as their own friend | Got: %s", formatGroups(named)))

	rng := rand.New(rand.NewSource(102))
	var firstBad map[int][]int
	bad := 0
	for round := 0; round < 500; round++ {
		n := rng.Intn(10)
		friendships := map[int][]int{}
		for i := 0; i < n; i++ {
			friends := []int{}
			count := rng.Intn(3)
			for k := 0; k < count; k++ {
				friends = append(friends, rng.Intn(n))
			}
			friendships[i] = friends
		}
		if !groupsEqual(FriendGroups(friendships), FriendGroupsByClosure(friendships)) {
			bad++
			if firstBad == nil {
				firstBad = friendships
			}
		}
	}
	check(8, bad == 0, fmt.Sprintf("500 seeded random classes match the transitive-closure oracle | Bad: %v", firstBad))

	chain := map[int][]int{}
	for i := 0; i < 50000; i++ {
		chain[i] = []int{i + 1}
	}
	check(9, CountFriendGroups(chain) == 1, "a 50000-student chain (no recursion)")

	if failures > 0 {
		os.Exit(1)
	}
}
