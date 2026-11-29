//go:build ignore

// This problem was asked by Oracle.
//
// Given a binary search tree, find the floor and ceiling of a given integer.
// The floor is the highest element in the tree less than or equal to an
// integer, while the ceiling is the lowest element in the tree greater than
// or equal to an integer.
//
// If either value does not exist, return nil.

package main

import (
	"fmt"
	"math/rand"
	"os"
)

// TreeNode is a binary search tree node.
type TreeNode struct {
	Val   int
	Left  *TreeNode
	Right *TreeNode
}

// NewTreeNode creates a leaf node.
func NewTreeNode(val int) *TreeNode {
	return &TreeNode{Val: val}
}

// FloorCeiling is the (floor, ceiling) pair; either component is nil if no such element exists.
type FloorCeiling struct {
	Floor   *int
	Ceiling *int
}

func intPtr(v int) *int { return &v }

func ptrString(p *int) string {
	if p == nil {
		return "null"
	}
	return fmt.Sprint(*p)
}

func (fc FloorCeiling) String() string {
	return fmt.Sprintf("FloorCeiling[floor=%s, ceiling=%s]", ptrString(fc.Floor), ptrString(fc.Ceiling))
}

func ptrEqual(a, b *int) bool {
	if a == nil || b == nil {
		return a == b
	}
	return *a == *b
}

// Equal reports whether both components match (nil only equals nil).
func (fc FloorCeiling) Equal(other FloorCeiling) bool {
	return ptrEqual(fc.Floor, other.Floor) && ptrEqual(fc.Ceiling, other.Ceiling)
}

// FloorAndCeiling walks down from the root once, remembering the best candidate seen. For the floor (the
// largest value <= x): at a node with val <= x, the node is a candidate, and anything better must be
// larger, so go right; at a node with val > x, the node is too big, so go left. The ceiling is the mirror
// image. Both searches share the same descent, so one pass finds both, and an exact match ends it early
// (floor = ceiling = x).
//
// Returns (floor, ceiling); either is nil if no such element exists. The query may be any float64 (the
// tree holds ints, so a non-integral x simply has no exact match).
//
// Time Complexity: O(h), h = height of the tree
// Space Complexity: O(1)
func FloorAndCeiling(root *TreeNode, x float64) FloorCeiling {
	var floor, ceiling *int
	node := root
	for node != nil {
		v := float64(node.Val)
		if v == x {
			return FloorCeiling{intPtr(node.Val), intPtr(node.Val)}
		}
		if v < x {
			floor = intPtr(node.Val)
			node = node.Right
		} else {
			ceiling = intPtr(node.Val)
			node = node.Left
		}
	}
	return FloorCeiling{floor, ceiling}
}

// Insert is plain BST insertion (used to build test trees); duplicates are ignored.
func Insert(root *TreeNode, value int) *TreeNode {
	if root == nil {
		return NewTreeNode(value)
	}
	node := root
	for {
		if value == node.Val {
			return root
		}
		if value < node.Val {
			if node.Left == nil {
				node.Left = NewTreeNode(value)
				return root
			}
			node = node.Left
		} else {
			if node.Right == nil {
				node.Right = NewTreeNode(value)
				return root
			}
			node = node.Right
		}
	}
}

// FloorAndCeilingBySorting is an independent oracle: flatten the tree in order and scan the sorted values.
func FloorAndCeilingBySorting(root *TreeNode, x float64) FloorCeiling {
	values := []int{}
	stack := []*TreeNode{}
	node := root
	for len(stack) > 0 || node != nil {
		for node != nil {
			stack = append(stack, node)
			node = node.Left
		}
		node = stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		values = append(values, node.Val)
		node = node.Right
	}
	var below, above *int
	for _, v := range values {
		if float64(v) <= x && (below == nil || v > *below) {
			below = intPtr(v)
		}
		if float64(v) >= x && (above == nil || v < *above) {
			above = intPtr(v)
		}
	}
	return FloorCeiling{below, above}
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

func fc(floor, ceiling *int) FloorCeiling {
	return FloorCeiling{floor, ceiling}
}

func main() {
	var root *TreeNode
	for _, value := range []int{8, 3, 10, 1, 6, 14, 4, 7, 13} {
		root = Insert(root, value)
	}

	xs := []int{8, 5, 2, 0, 15, 11, 14, 1, -100, 9}
	expecteds := []FloorCeiling{
		fc(intPtr(8), intPtr(8)), // exact match
		fc(intPtr(4), intPtr(6)),
		fc(intPtr(1), intPtr(3)),
		fc(nil, intPtr(1)),  // below everything: no floor
		fc(intPtr(14), nil), // above everything: no ceiling
		fc(intPtr(10), intPtr(13)),
		fc(intPtr(14), intPtr(14)),
		fc(intPtr(1), intPtr(1)),
		fc(nil, intPtr(1)),
		fc(intPtr(8), intPtr(10)),
	}
	testNumber := 0
	for i := range xs {
		testNumber++
		result := FloorAndCeiling(root, float64(xs[i]))
		check(testNumber, result.Equal(expecteds[i]),
			fmt.Sprintf("x=%d | Expected: %v, Got: %v", xs[i], expecteds[i], result))
	}

	testNumber++
	check(testNumber, FloorAndCeiling(nil, 5).Equal(fc(nil, nil)), "empty tree")
	testNumber++
	single := NewTreeNode(5)
	ok := FloorAndCeiling(single, 5).Equal(fc(intPtr(5), intPtr(5))) &&
		FloorAndCeiling(single, 4).Equal(fc(nil, intPtr(5))) &&
		FloorAndCeiling(single, 6).Equal(fc(intPtr(5), nil))
	check(testNumber, ok, "single-node tree")

	testNumber++
	rng := rand.New(rand.NewSource(122))
	bad := []int{}
	for round := 0; round < 300; round++ {
		var tree *TreeNode
		pool := []int{}
		for v := -20; v < 40; v++ {
			pool = append(pool, v)
		}
		rng.Shuffle(len(pool), func(i, j int) { pool[i], pool[j] = pool[j], pool[i] })
		count := rng.Intn(16)
		for i := 0; i < count; i++ {
			tree = Insert(tree, pool[i])
		}
		for x := -23; x < 43; x++ {
			if !FloorAndCeiling(tree, float64(x)).Equal(FloorAndCeilingBySorting(tree, float64(x))) {
				bad = append(bad, x)
			}
		}
	}
	check(testNumber, len(bad) == 0,
		fmt.Sprintf("300 seeded random BSTs, every x from -23 to 42: matches the flatten-and-scan oracle | Bad x: %v",
			bad[:min(3, len(bad))]))

	testNumber++
	deep := NewTreeNode(0)
	node := deep
	for value := 1; value < 100_000; value++ {
		node.Right = NewTreeNode(value)
		node = node.Right
	}
	check(testNumber, FloorAndCeiling(deep, 77_777.5).Equal(fc(intPtr(77_777), intPtr(77_778))),
		"a 100000-node degenerate (linked-list shaped) tree is searched without recursion")

	if failures > 0 {
		os.Exit(1)
	}
}
