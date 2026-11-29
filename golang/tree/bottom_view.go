//go:build ignore

// This problem was asked by Yelp.
//
// The horizontal distance of a binary tree node describes how far left or
// right the node will be when the tree is printed out.
//
// More rigorously, we can define it as follows:
//
// - The horizontal distance of the root is 0.
// - The horizontal distance of a left child is hd(parent) - 1.
// - The horizontal distance of a right child is hd(parent) + 1.
//
// For example, for the following tree, hd(1) = -2, and hd(6) = 0.
//
//	         5
//	      /     \
//	    3         7
//	  /  \      /   \
//	1     4    6     9
//	/                /
//	0                8
//
// The bottom view of a tree, then, consists of the lowest node at each
// horizontal distance. If there are two nodes at the same depth and
// horizontal distance, either is acceptable.
//
// For this tree, for example, the bottom view could be [0, 1, 3, 6, 8, 9].
//
// Given the root to a binary tree, return its bottom view.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
	"sort"
	"strings"
)

// Node is a binary tree node.
type Node struct {
	Val   int
	Left  *Node
	Right *Node
}

// NewNode creates a leaf node.
func NewNode(val int) *Node {
	return &Node{Val: val}
}

// NewNodeWith creates a node with the given children (either may be nil).
func NewNodeWith(val int, left, right *Node) *Node {
	return &Node{Val: val, Left: left, Right: right}
}

type entry struct {
	node     *Node
	distance int
}

// BottomView does a breadth-first traversal, tracking each node's horizontal distance. Levels are visited
// from the top down, so simply overwriting the entry for a distance with every newer node leaves the
// deepest node there. When two nodes tie on depth and distance, the one later in left-to-right order wins
// (in the prompt's tree that is 6, not 4, matching the prompt's sample output; either is acceptable). The
// result lists the values from the leftmost distance to the rightmost.
//
// Time Complexity: O(n + w log w) for w distinct distances (the sorted keys)
// Space Complexity: O(n)
func BottomView(root *Node) []int {
	result := []int{}
	if root == nil {
		return result
	}

	lowest := map[int]int{}
	queue := []entry{{root, 0}}
	for head := 0; head < len(queue); head++ {
		e := queue[head]
		lowest[e.distance] = e.node.Val
		if e.node.Left != nil {
			queue = append(queue, entry{e.node.Left, e.distance - 1})
		}
		if e.node.Right != nil {
			queue = append(queue, entry{e.node.Right, e.distance + 1})
		}
	}

	distances := make([]int, 0, len(lowest))
	for d := range lowest {
		distances = append(distances, d)
	}
	sort.Ints(distances)
	for _, d := range distances {
		result = append(result, lowest[d])
	}
	return result
}

func walk(node *Node, distance, depth int, byDistance map[int][][2]int) {
	if node == nil {
		return
	}
	byDistance[distance] = append(byDistance[distance], [2]int{depth, node.Val})
	walk(node.Left, distance-1, depth+1, byDistance)
	walk(node.Right, distance+1, depth+1, byDistance)
}

// AcceptableBottomViews is an independent oracle: for every horizontal distance, ALL values at the maximum
// depth (a DFS records (distance, depth, value) for every node). Returns the list of those sets (as sorted,
// de-duplicated slices) ordered by distance.
func AcceptableBottomViews(root *Node) [][]int {
	byDistance := map[int][][2]int{}
	walk(root, 0, 0, byDistance)
	distances := make([]int, 0, len(byDistance))
	for d := range byDistance {
		distances = append(distances, d)
	}
	sort.Ints(distances)

	views := [][]int{}
	for _, d := range distances {
		entries := byDistance[d]
		deepest := -1 << 62
		for _, e := range entries {
			deepest = max(deepest, e[0])
		}
		values := []int{}
		for _, e := range entries {
			if e[0] == deepest && !slices.Contains(values, e[1]) {
				values = append(values, e[1])
			}
		}
		sort.Ints(values)
		views = append(views, values)
	}
	return views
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

// listString formats like Java's List.toString: [1, 2, 3].
func listString(xs []int) string {
	parts := make([]string, len(xs))
	for i, x := range xs {
		parts[i] = fmt.Sprint(x)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func setsString(sets [][]int) string {
	parts := make([]string, len(sets))
	for i, s := range sets {
		parts[i] = listString(s)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

var nextLabel int

func randomTree(rng *rand.Rand, depth int) *Node {
	if depth == 0 || rng.Float64() < 0.3 {
		return nil
	}
	label := nextLabel
	nextLabel++
	left := randomTree(rng, depth-1)
	right := randomTree(rng, depth-1)
	return NewNodeWith(label, left, right)
}

func main() {
	tree := NewNodeWith(5,
		NewNodeWith(3, NewNodeWith(1, NewNode(0), nil), NewNode(4)),
		NewNodeWith(7, NewNode(6), NewNodeWith(9, NewNode(8), nil)))
	result := BottomView(tree)
	check(1, slices.Equal(result, []int{0, 1, 3, 6, 8, 9}),
		"prompt example | Expected: [0, 1, 3, 6, 8, 9], Got: "+listString(result))

	acceptable := AcceptableBottomViews(tree)
	ok := slices.EqualFunc(acceptable, [][]int{{0}, {1}, {3}, {4, 6}, {8}, {9}}, slices.Equal[[]int])
	check(2, ok, "the tie at distance 0 is between 4 and 6 (oracle) | Got: "+setsString(acceptable))

	check(3, len(BottomView(nil)) == 0, "empty tree")
	check(4, slices.Equal(BottomView(NewNode(1)), []int{1}), "single node")

	leftChain := NewNodeWith(1, NewNodeWith(2, NewNode(3), nil), nil)
	check(5, slices.Equal(BottomView(leftChain), []int{3, 2, 1}),
		"left chain is one node per distance | Got: "+listString(BottomView(leftChain)))

	// 1 has children 2 and 3; 2's right child 4 and 3's left child 5 land on distance 0 with the root,
	// all at different depths: 4 and 5 (depth 2) hide the root and each other's tie.
	crossing := NewNodeWith(1, NewNodeWith(2, nil, NewNode(4)), NewNodeWith(3, NewNode(5), nil))
	result = BottomView(crossing)
	check(6, slices.Equal(result, []int{2, 5, 3}),
		"deeper nodes hide shallower ones at the same distance; later of a tie wins | Got: "+listString(result))

	rng := rand.New(rand.NewSource(38))
	bad := 0
	for round := 0; round < 300; round++ {
		root := randomTree(rng, 5)
		view := BottomView(root)
		expectedSets := AcceptableBottomViews(root)
		good := len(view) == len(expectedSets)
		for i := 0; good && i < len(view); i++ {
			good = slices.Contains(expectedSets[i], view[i])
		}
		if !good {
			bad++
		}
	}
	check(7, bad == 0, fmt.Sprintf("300 seeded random trees: every distance holds a deepest node | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
