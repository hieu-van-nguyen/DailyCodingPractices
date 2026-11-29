//go:build ignore

// This problem was asked by Airbnb.
//
// We're given a hashmap associating each courseId key with a list of
// courseIds values, which represents that the prerequisites of courseId
// are courseIds. Return a sorted ordering of courses such that we can
// finish all courses.
//
// Return nil if there is no such ordering.
//
// For example, given {'CSC300': ['CSC100', 'CSC200'], 'CSC200': ['CSC100'],
// 'CSC100': []}, should return ['CSC100', 'CSC200', 'CSC300'].
//
// (The prompt's own expected output has a typo -- 'CSCS300' -- corrected
// to 'CSC300' here to match the actual course id used in the input.)

package main

import (
	"errors"
	"fmt"
	"os"
	"slices"
	"strings"
)

// ErrUnknownPrerequisite is returned when a prerequisite is not itself a key of the map.
var ErrUnknownPrerequisite = errors.New("unknown prerequisite")

// Prerequisites is the course -> prerequisites map that remembers insertion order (Java LinkedHashMap): a slice
// of keys plus a map, so that FindOrder is deterministic.
type Prerequisites[C comparable] struct {
	keys []C
	deps map[C][]C
}

// NewPrerequisites returns an empty Prerequisites.
func NewPrerequisites[C comparable]() *Prerequisites[C] {
	return &Prerequisites[C]{deps: map[C][]C{}}
}

// Put sets the prerequisites of a course (a repeated course keeps its original position).
func (p *Prerequisites[C]) Put(course C, prereqs ...C) {
	if _, ok := p.deps[course]; !ok {
		p.keys = append(p.keys, course)
	}
	p.deps[course] = append([]C{}, prereqs...)
}

// Len is the number of courses.
func (p *Prerequisites[C]) Len() int { return len(p.keys) }

// FindOrder is Kahn's algorithm: in-degree here means "number of prerequisites not yet scheduled." Courses with
// no remaining prerequisites can be taken first; taking a course lets every course that depended on it move one
// step closer to having zero remaining prerequisites. Repeatedly peel off zero-in-degree courses until none
// remain. If every course gets scheduled, that order is valid; if some are left over, a cycle exists and no
// valid order is possible (nil is returned).
//
// A prerequisite that is not itself a key of the map returns ErrUnknownPrerequisite (the Python version raises
// KeyError). Courses are processed in the map's insertion order, so the result is deterministic.
//
// Time Complexity: O(V + E)
// Space Complexity: O(V + E)
func FindOrder[C comparable](prerequisites *Prerequisites[C]) ([]C, error) {
	inDegree := map[C]int{}
	dependents := map[C][]C{}
	for _, course := range prerequisites.keys {
		inDegree[course] = len(prerequisites.deps[course])
		dependents[course] = nil
	}
	for _, course := range prerequisites.keys {
		for _, prereq := range prerequisites.deps[course] {
			if _, ok := dependents[prereq]; !ok {
				return nil, fmt.Errorf("%w: %v", ErrUnknownPrerequisite, prereq)
			}
			dependents[prereq] = append(dependents[prereq], course)
		}
	}

	var queue []C
	for _, course := range prerequisites.keys {
		if inDegree[course] == 0 {
			queue = append(queue, course)
		}
	}
	order := []C{}

	for head := 0; head < len(queue); head++ {
		course := queue[head]
		order = append(order, course)
		for _, dependent := range dependents[course] {
			inDegree[dependent]--
			if inDegree[dependent] == 0 {
				queue = append(queue, dependent)
			}
		}
	}

	if len(order) != prerequisites.Len() {
		return nil, nil
	}
	return order, nil
}

// IsValidOrder: a valid order just needs every prerequisite to appear before its course.
func IsValidOrder[C comparable](order []C, prerequisites *Prerequisites[C]) bool {
	if order == nil {
		return false
	}
	position := map[C]int{}
	for i, course := range order {
		position[course] = i
	}
	for _, course := range prerequisites.keys {
		for _, prereq := range prerequisites.deps[course] {
			prereqPos, okPrereq := position[prereq]
			coursePos, okCourse := position[course]
			if !okPrereq || !okCourse || prereqPos >= coursePos {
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

// show formats a list like Java's List.toString, or "null" for nil.
func show(items []string) string {
	if items == nil {
		return "None"
	}
	return "[" + strings.Join(items, ", ") + "]"
}

// mustFind wraps FindOrder for inputs that are known to be valid.
func mustFind[C comparable](p *Prerequisites[C]) []C {
	order, err := FindOrder(p)
	if err != nil {
		panic(err)
	}
	return order
}

func main() {
	prereqs1 := NewPrerequisites[string]()
	prereqs1.Put("CSC300", "CSC100", "CSC200")
	prereqs1.Put("CSC200", "CSC100")
	prereqs1.Put("CSC100")
	result1 := mustFind(prereqs1)
	check(1, IsValidOrder(result1, prereqs1) && len(result1) == 3, "Prompt example | Got: "+show(result1))

	prereqs2 := NewPrerequisites[string]()
	prereqs2.Put("A", "B")
	prereqs2.Put("B", "C")
	prereqs2.Put("C", "A")
	result2 := mustFind(prereqs2)
	check(2, result2 == nil, "Cycle detected | Expected: None, Got: "+show(result2))

	prereqs3 := NewPrerequisites[string]()
	prereqs3.Put("X")
	prereqs3.Put("Y")
	prereqs3.Put("Z")
	result3 := mustFind(prereqs3)
	var sorted3 []string
	if result3 != nil {
		sorted3 = slices.Clone(result3)
		slices.Sort(sorted3)
	}
	check(3, IsValidOrder(result3, prereqs3) && slices.Equal([]string{"X", "Y", "Z"}, sorted3),
		"No prerequisites | Got: "+show(result3))

	prereqs4 := NewPrerequisites[string]()
	prereqs4.Put("A")
	result4 := mustFind(prereqs4)
	check(4, slices.Equal([]string{"A"}, result4), "Single course | Expected: [A], Got: "+show(result4))

	result5 := mustFind(NewPrerequisites[string]())
	check(5, result5 != nil && len(result5) == 0, "No courses | Expected: [], Got: "+show(result5))

	// Extra checks.
	check(6, slices.Equal([]string{"CSC100", "CSC200", "CSC300"}, result1),
		"Prompt example gives exactly ['CSC100', 'CSC200', 'CSC300'] | Got: "+show(result1))

	unknown := NewPrerequisites[string]()
	unknown.Put("A", "B")
	_, err := FindOrder(unknown)
	check(7, errors.Is(err, ErrUnknownPrerequisite), "a prerequisite that is not a key of the map returns ErrUnknownPrerequisite")

	chain := NewPrerequisites[int]()
	for i := 0; i < 100_000; i++ {
		if i == 0 {
			chain.Put(i)
		} else {
			chain.Put(i, i-1)
		}
	}
	chainOrder := mustFind(chain)
	check(8, chainOrder != nil && IsValidOrder(chainOrder, chain) && len(chainOrder) == 100_000,
		"a 100000-course prerequisite chain is ordered without recursion")

	if failures > 0 {
		os.Exit(1)
	}
}
