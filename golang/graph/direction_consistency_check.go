//go:build ignore

// This problem was asked by Uber.
//
// A rule looks like this:
//
// A NE B
//
// This means this means point A is located northeast of point B.
//
// A SW C
//
// means that A is southwest of C.
//
// Given a list of rules, check if the sum of the rules validate. For
// example:
//
// A N B
// B NE C
// C N A
//
// does not validate, since A cannot be both north and south of C.
//
// A NW B
// A N B
//
// is considered valid.

package main

import (
	"errors"
	"fmt"
	"os"
	"strings"
)

// ErrUnknownDirection is returned for a direction name that is not a compass direction.
var ErrUnknownDirection = errors.New("unknown direction")

// Rule is one rule "a direction b": point a lies in the given compass direction (N, S, E, W, NE, NW, SE, SW) of b.
type Rule[P comparable] struct {
	A         P
	Direction string
	B         P
}

func (r Rule[P]) String() string {
	return fmt.Sprintf("(%v, %s, %v)", r.A, r.Direction, r.B)
}

// directionDeltas holds (dy, dx) per direction: +1 means "greater than" on that axis, -1 "less than", 0
// unconstrained.
var directionDeltas = map[string][2]int{
	"N":  {1, 0},
	"S":  {-1, 0},
	"E":  {0, 1},
	"W":  {0, -1},
	"NE": {1, 1},
	"NW": {1, -1},
	"SE": {-1, 1},
	"SW": {-1, -1},
}

// digraph is a directed graph that remembers node insertion order (Java LinkedHashMap) so traversal is
// deterministic.
type digraph[P comparable] struct {
	nodes []P
	adj   map[P][]P
}

func newDigraph[P comparable]() *digraph[P] {
	return &digraph[P]{adj: map[P][]P{}}
}

func (g *digraph[P]) addNode(u P) {
	if _, ok := g.adj[u]; !ok {
		g.adj[u] = nil
		g.nodes = append(g.nodes, u)
	}
}

func (g *digraph[P]) addEdge(u, v P) {
	g.addNode(u)
	g.addNode(v)
	g.adj[u] = append(g.adj[u], v)
}

// hasCycle is colour-based depth-first cycle detection, iterative so very long chains cannot overflow the stack.
func hasCycle[P comparable](g *digraph[P]) bool {
	const (
		white = 0
		gray  = 1
		black = 2
	)
	type frame struct {
		node P
		next int
	}
	color := map[P]int{}
	for _, node := range g.nodes {
		color[node] = white
	}
	for _, root := range g.nodes {
		if color[root] != white {
			continue
		}
		color[root] = gray
		stack := []frame{{node: root}}
		for len(stack) > 0 {
			top := &stack[len(stack)-1]
			if top.next < len(g.adj[top.node]) {
				neighbor := g.adj[top.node][top.next]
				top.next++
				switch color[neighbor] {
				case gray:
					return true
				case white:
					color[neighbor] = gray
					stack = append(stack, frame{node: neighbor})
				}
			} else {
				color[top.node] = black
				stack = stack[:len(stack)-1]
			}
		}
	}
	return false
}

// RulesAreValid: each rule "A dir B" implies strict-inequality constraints on A and B's (unknown) coordinates
// along one or both axes -- e.g. "N" means A.y > B.y, "NE" means both A.y > B.y and A.x > B.x. Model each axis
// as its own directed "greater than" graph (edge u -> v means u > v on that axis) and add the implied edge(s)
// for every rule. The rules are jointly satisfiable (some assignment of coordinates exists) exactly when
// neither graph has a cycle -- a cycle would require some point to be strictly greater than itself. An unknown
// direction name returns ErrUnknownDirection (Python: KeyError).
//
// Time Complexity: O(n + m), where n is the number of points and m the number of rules
// Space Complexity: O(n + m)
func RulesAreValid[P comparable](rules []Rule[P]) (bool, error) {
	yGraph := newDigraph[P]()
	xGraph := newDigraph[P]()

	for _, rule := range rules {
		delta, ok := directionDeltas[rule.Direction]
		if !ok {
			return false, fmt.Errorf("%w: %s", ErrUnknownDirection, rule.Direction)
		}
		a, b := rule.A, rule.B
		dy, dx := delta[0], delta[1]
		switch dy {
		case 1:
			yGraph.addEdge(a, b)
		case -1:
			yGraph.addEdge(b, a)
		default:
			yGraph.addNode(a)
			yGraph.addNode(b)
		}

		switch dx {
		case 1:
			xGraph.addEdge(a, b)
		case -1:
			xGraph.addEdge(b, a)
		default:
			xGraph.addNode(a)
			xGraph.addNode(b)
		}
	}

	return !hasCycle(yGraph) && !hasCycle(xGraph), nil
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

func r(a, direction, b string) Rule[string] {
	return Rule[string]{A: a, Direction: direction, B: b}
}

// valid wraps RulesAreValid for inputs that are known to use real directions.
func valid[P comparable](rules []Rule[P]) bool {
	result, err := RulesAreValid(rules)
	if err != nil {
		panic(err)
	}
	return result
}

// showRules formats rules like Java's List.toString.
func showRules(rules []Rule[string]) string {
	parts := make([]string, len(rules))
	for i, rule := range rules {
		parts[i] = rule.String()
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	ruleSets := [][]Rule[string]{
		{r("A", "N", "B"), r("B", "NE", "C"), r("C", "N", "A")},
		{r("A", "NW", "B"), r("A", "N", "B")},
		{r("A", "N", "B"), r("A", "N", "B")}, // duplicate rule, no contradiction
		{r("A", "N", "B"), r("B", "N", "A")}, // direct 2-cycle: A>B and B>A on the y-axis
		{r("A", "E", "B"), r("B", "E", "C")}, // transitive chain, no contradiction
		{},                                   // no rules at all
	}
	expected := []bool{false, true, true, false, true, true}
	for i := range ruleSets {
		result := valid(ruleSets[i])
		check(i+1, result == expected[i], fmt.Sprintf("rules=%s | Expected: %v, Got: %v", showRules(ruleSets[i]), expected[i], result))
	}

	// Extra checks.
	number := len(ruleSets)

	number++
	check(number, valid([]Rule[string]{r("A", "N", "B"), r("B", "E", "A")}) &&
		!valid([]Rule[string]{r("A", "NE", "B"), r("B", "NW", "A")}),
		"the two axes are independent: A N B + B E A is fine, A NE B + B NW A contradicts on the y-axis")

	number++
	check(number, !valid([]Rule[string]{r("A", "N", "A")}) && !valid([]Rule[string]{r("A", "SW", "B"), r("B", "SW", "A")}),
		"a point north of itself, and mutual southwest rules, are contradictions")

	number++
	_, err := RulesAreValid([]Rule[string]{r("A", "UP", "B")})
	check(number, errors.Is(err, ErrUnknownDirection), "an unknown direction name returns ErrUnknownDirection")

	number++
	var chain []Rule[int]
	for i := 0; i < 100_000; i++ {
		chain = append(chain, Rule[int]{A: i, Direction: "N", B: i + 1})
	}
	chainValid := valid(chain)
	chain = append(chain, Rule[int]{A: 100_000, Direction: "N", B: 0})
	check(number, chainValid && !valid(chain), "a 100000-rule chain is valid, and closing it into a ring is not (no recursion)")

	if failures > 0 {
		os.Exit(1)
	}
}
