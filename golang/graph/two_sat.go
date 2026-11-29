//go:build ignore

// This problem was asked by Dropbox.
//
// A Boolean formula can be said to be satisfiable if there is a way to assign
// truth values to each variable such that the entire formula evaluates to
// true.
//
// For example, suppose we have the following formula, where the symbol \u00AC is
// used to denote negation:
//
// (\u00ACc OR b) AND (b OR c) AND (\u00ACb OR c) AND (\u00ACc OR \u00ACa)
//
// One way to satisfy this formula would be to let a = False, b = True, and c
// = True.
//
// This type of formula, with AND statements joining tuples containing exactly
// one OR, is known as 2-CNF.
//
// Given a 2-CNF formula, find a way to assign truth values to satisfy it, or
// return False if this is impossible.
//
// (In Go, Solve2Sat returns a map from variable name to bool, or a nil map when
// the formula cannot be satisfied.)
package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"regexp"
	"slices"
	"sort"
	"strings"
)

const notSign = "\u00AC" // the negation sign used in the prompt

var (
	andRe      = regexp.MustCompile(`(?i)\bAND\b`)
	orRe       = regexp.MustCompile(`(?i)\bOR\b`)
	variableRe = regexp.MustCompile(`^[A-Za-z_]\w*$`)
)

// Negate turns "a" into "~a" and "~a" into "a".
func Negate(literal string) string {
	if strings.HasPrefix(literal, "~") {
		return literal[1:]
	}
	return "~" + literal
}

func stripParentheses(text string) string {
	start := 0
	end := len(text)
	for start < end && (text[start] == '(' || text[start] == ')') {
		start++
	}
	for end > start && (text[end-1] == '(' || text[end-1] == ')') {
		end--
	}
	return text[start:end]
}

// ParseFormula reads a formula written like the prompt's: clauses joined by
// AND, each clause a parenthesised pair joined by OR, negation written with the
// not sign, ~ or ! in front of a variable (also the word NOT). Returns a list
// of clauses of literals, where a literal is a variable name or "~name".
// Malformed input returns an error.
func ParseFormula(text string) ([][]string, error) {
	var clauses [][]string
	for _, rawChunk := range andRe.Split(text, -1) {
		chunk := strings.TrimSpace(stripParentheses(strings.TrimSpace(rawChunk)))
		if chunk == "" {
			return nil, fmt.Errorf("empty clause in '%s'", text)
		}
		var literals []string
		for _, rawPart := range orRe.Split(chunk, -1) {
			part := strings.TrimSpace(rawPart)
			negated := false
			for {
				if strings.HasPrefix(part, notSign) {
					negated = !negated
					part = strings.TrimSpace(part[len(notSign):])
				} else if strings.HasPrefix(part, "~") || strings.HasPrefix(part, "!") {
					negated = !negated
					part = strings.TrimSpace(part[1:])
				} else if strings.HasPrefix(strings.ToUpper(part), "NOT ") {
					negated = !negated
					part = strings.TrimSpace(part[4:])
				} else {
					break
				}
			}
			if !variableRe.MatchString(part) {
				return nil, fmt.Errorf("bad variable '%s' in clause '%s'", part, chunk)
			}
			if negated {
				literals = append(literals, "~"+part)
			} else {
				literals = append(literals, part)
			}
		}
		if len(literals) != 1 && len(literals) != 2 {
			return nil, fmt.Errorf("a 2-CNF clause has one or two literals: '%s'", chunk)
		}
		clauses = append(clauses, literals)
	}
	return clauses, nil
}

// frame is one level of the explicit DFS stack: a node and the neighbours still
// to be visited.
type frame struct {
	node       string
	neighbours []string
	next       int
}

// stronglyConnectedComponents is an iterative Tarjan. Returns a map from node
// to component number; components are numbered in the order they are
// completed, which is a REVERSE topological order of the condensation (a
// component with no way out is numbered first).
func stronglyConnectedComponents(graph map[string][]string, nodes []string) map[string]int {
	index := map[string]int{}
	low := map[string]int{}
	component := map[string]int{}
	onStack := map[string]bool{}
	var stack []string
	counter := 0
	components := 0
	for _, root := range nodes {
		if _, seen := index[root]; seen {
			continue
		}
		index[root] = counter
		low[root] = counter
		counter++
		stack = append(stack, root)
		onStack[root] = true
		work := []*frame{{node: root, neighbours: graph[root]}}
		for len(work) > 0 {
			f := work[len(work)-1]
			node := f.node
			descended := false
			for f.next < len(f.neighbours) {
				next := f.neighbours[f.next]
				f.next++
				if _, seen := index[next]; !seen {
					index[next] = counter
					low[next] = counter
					counter++
					stack = append(stack, next)
					onStack[next] = true
					work = append(work, &frame{node: next, neighbours: graph[next]})
					descended = true
					break
				}
				if onStack[next] {
					low[node] = min(low[node], index[next])
				}
			}
			if descended {
				continue
			}
			work = work[:len(work)-1]
			if len(work) > 0 {
				parent := work[len(work)-1].node
				low[parent] = min(low[parent], low[node])
			}
			if low[node] == index[node] {
				for {
					member := stack[len(stack)-1]
					stack = stack[:len(stack)-1]
					onStack[member] = false
					component[member] = components
					if member == node {
						break
					}
				}
				components++
			}
		}
	}
	return component
}

func variableName(literal string) string {
	return strings.TrimLeft(literal, "~")
}

// Solve2Sat solves a 2-CNF formula in linear time with the implication graph.
// A clause (x OR y) says "if x is false then y must be true" and "if y is false
// then x must be true": add the edges ~x -> y and ~y -> x. (A one-literal
// clause (x) is (x OR x): the single edge ~x -> x.) Following edges, truth is
// forced forward.
//   - If some variable x and its negation ~x lie in the SAME strongly connected
//     component, then x implies ~x and ~x implies x: no assignment works, so the
//     formula is unsatisfiable (return a nil map).
//   - Otherwise an assignment exists, and one is read off the components: set x
//     true when its component is completed before ~x's in Tarjan's order, i.e.
//     when x lies later in topological order (nearer the sinks). Truth then only
//     ever flows from true to true literals, so no clause can be left with both
//     literals false.
//
// clauses is a list of slices of one or two literals, where a literal is a
// variable name or "~name" for its negation (see ParseFormula to read the
// prompt's text form); other clause sizes return an error. Returns a map
// {variable to bool} covering every variable in the formula (non-nil even when
// empty), or a nil map if it cannot be satisfied.
//
// Time Complexity: O(V + C) for V variables and C clauses
// Space Complexity: O(V + C)
func Solve2Sat(clauses [][]string) (map[string]bool, error) {
	graph := map[string][]string{}
	var variables []string
	seen := map[string]bool{}
	for _, clause := range clauses {
		if len(clause) != 1 && len(clause) != 2 {
			return nil, errors.New("a 2-CNF clause has one or two literals")
		}
		first := clause[0]
		second := clause[len(clause)-1]
		for _, literal := range clause {
			name := variableName(literal)
			if !seen[name] {
				seen[name] = true
				variables = append(variables, name)
			}
		}
		graph[Negate(first)] = append(graph[Negate(first)], second)
		graph[Negate(second)] = append(graph[Negate(second)], first)
	}

	var nodes []string
	for _, name := range variables {
		nodes = append(nodes, name, "~"+name)
	}
	component := stronglyConnectedComponents(graph, nodes)
	assignment := map[string]bool{}
	for _, name := range variables {
		positive := component[name]
		negative := component["~"+name]
		if positive == negative {
			return nil, nil
		}
		assignment[name] = positive < negative
	}
	return assignment, nil
}

// Satisfies is true if every clause has at least one true literal under assignment.
func Satisfies(clauses [][]string, assignment map[string]bool) bool {
	for _, clause := range clauses {
		any := false
		for _, literal := range clause {
			var value bool
			if strings.HasPrefix(literal, "~") {
				value = !assignment[literal[1:]]
			} else {
				value = assignment[literal]
			}
			if value {
				any = true
				break
			}
		}
		if !any {
			return false
		}
	}
	return true
}

// IsSatisfiableByBruteForce is an independent oracle: try every assignment of the variables.
func IsSatisfiableByBruteForce(clauses [][]string) bool {
	set := map[string]bool{}
	for _, clause := range clauses {
		for _, literal := range clause {
			set[variableName(literal)] = true
		}
	}
	names := make([]string, 0, len(set))
	for name := range set {
		names = append(names, name)
	}
	sort.Strings(names)
	for bits := int64(0); bits < (int64(1) << len(names)); bits++ {
		assignment := map[string]bool{}
		for i, name := range names {
			assignment[name] = (bits>>i)&1 == 1
		}
		if Satisfies(clauses, assignment) {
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

func sameClauses(actual [][]string, expected [][]string) bool {
	return slices.EqualFunc(actual, expected, func(a, b []string) bool { return slices.Equal(a, b) })
}

func show(clauses [][]string) string {
	parts := make([]string, 0, len(clauses))
	for _, clause := range clauses {
		parts = append(parts, "["+strings.Join(clause, ", ")+"]")
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func equalAssignment(a, b map[string]bool) bool {
	if len(a) != len(b) {
		return false
	}
	for k, v := range a {
		if w, ok := b[k]; !ok || w != v {
			return false
		}
	}
	return true
}

func showAssignment(m map[string]bool) string {
	if m == nil {
		return "False"
	}
	return fmt.Sprint(m)
}

func main() {
	n := notSign
	formula := "(" + n + "c OR b) AND (b OR c) AND (" + n + "b OR c) AND (" + n + "c OR " + n + "a)"
	clauses, _ := ParseFormula(formula)
	check(1, sameClauses(clauses, [][]string{{"~c", "b"}, {"b", "c"}, {"~b", "c"}, {"~c", "~a"}}),
		"the prompt's formula parses into its four clauses | Got: "+show(clauses))

	result, _ := Solve2Sat(clauses)
	check(2, equalAssignment(map[string]bool{"c": true, "b": true, "a": false}, result),
		"prompt example: the only solution is a = False, b = True, c = True | Got: "+showAssignment(result))

	texts := []string{
		"(a OR a) AND (" + n + "a OR " + n + "a)", // x and not x
		"(a OR b) AND (" + n + "a OR b) AND (a OR " + n + "b) AND (" + n + "a OR " + n + "b)",
		"(a OR b)",
		"(" + n + "a OR b) AND (" + n + "b OR c) AND (" + n + "c OR " + n + "a)",
		"(a OR b) AND (" + n + "a OR c) AND (" + n + "b OR c) AND (" + n + "c OR " + n + "a)",
		"(" + n + "x OR y) AND (" + n + "y OR z) AND (" + n + "z OR " + n + "x) AND (x OR x)",
		"(a) AND (" + n + "a OR b) AND (" + n + "b OR c)",
	}
	satisfiableExpected := []bool{false, false, true, true, true, false, true}
	testNumber := 2
	for i, text := range texts {
		testNumber++
		parsed, _ := ParseFormula(text)
		solved, _ := Solve2Sat(parsed)
		ok := (solved == nil) == !satisfiableExpected[i] && (solved == nil || Satisfies(parsed, solved)) &&
			satisfiableExpected[i] == IsSatisfiableByBruteForce(parsed)
		check(testNumber, ok, fmt.Sprintf("%s | Satisfiable: %v, Got: %s", text, satisfiableExpected[i], showAssignment(solved)))
	}

	testNumber++
	empty, _ := Solve2Sat([][]string{})
	check(testNumber, empty != nil && len(empty) == 0,
		"an empty formula is trivially satisfied by the empty assignment")

	testNumber++
	p1, _ := ParseFormula("(NOT a OR !b) AND (~c or d)")
	p2, _ := ParseFormula("(" + n + n + "a OR b)")
	parserOk := sameClauses(p1, [][]string{{"~a", "~b"}, {"~c", "d"}}) && sameClauses(p2, [][]string{{"a", "b"}})
	check(testNumber, parserOk, "the parser accepts NOT, !, ~ and the negation sign (case-insensitive OR/AND, double negation)")

	testNumber++
	accepted := []string{}
	for _, bad := range []string{"", "(a OR b OR c)", "(a OR )", "(a AND)", "(a OR 3b)", "(a b)"} {
		if _, err := ParseFormula(bad); err == nil {
			accepted = append(accepted, bad)
		}
	}
	check(testNumber, len(accepted) == 0,
		fmt.Sprintf("malformed formulas (3-literal clause, empty parts, bad names) return an error (Java: IllegalArgumentException) | Accepted: %v", accepted))

	testNumber++
	rng := rand.New(rand.NewSource(141))
	bad := 0
	satCount := 0
	unsatCount := 0
	signs := []string{"", "~"}
	sizes := []int{1, 2, 2, 2}
	for round := 0; round < 3000; round++ {
		vars := 1 + rng.Intn(6)
		var clauseList [][]string
		count := rng.Intn(13)
		for c := 0; c < count; c++ {
			literals := make([]string, sizes[rng.Intn(len(sizes))])
			for k := range literals {
				literals[k] = signs[rng.Intn(2)] + "v" + fmt.Sprint(rng.Intn(vars))
			}
			clauseList = append(clauseList, literals)
		}
		solved, _ := Solve2Sat(clauseList)
		expected := IsSatisfiableByBruteForce(clauseList)
		if expected {
			satCount++
		} else {
			unsatCount++
		}
		if (solved != nil) != expected || (solved != nil && !Satisfies(clauseList, solved)) {
			bad++
		}
	}
	check(testNumber, bad == 0 && satCount > 300 && unsatCount > 300,
		fmt.Sprintf("3000 seeded random 2-CNF formulas: satisfiable exactly when brute force says so, and every assignment returned really satisfies the formula (%d satisfiable, %d not) | Bad: %d", satCount, unsatCount, bad))

	testNumber++
	steps := 50000
	var chain [][]string // x0 -> x1 -> ... -> x50000
	for i := 0; i < steps; i++ {
		chain = append(chain, []string{fmt.Sprintf("~x%d", i), fmt.Sprintf("x%d", i+1)})
	}
	forced := append(slices.Clone(chain), []string{"x0"})
	forcedResult, _ := Solve2Sat(forced)
	contradictory := append(slices.Clone(forced), []string{fmt.Sprintf("~x%d", steps)})
	contradiction, _ := Solve2Sat(contradictory)
	allTrue := forcedResult != nil
	for i := 0; allTrue && i <= steps; i++ {
		allTrue = forcedResult[fmt.Sprintf("x%d", i)]
	}
	check(testNumber, allTrue && contradiction == nil,
		"a 50000-step chain of implications (no recursion): x0 forces everything true, and adding 'not x50000' makes it unsatisfiable")

	if failures > 0 {
		os.Exit(1)
	}
}
