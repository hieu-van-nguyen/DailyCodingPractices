//go:build ignore

// This problem was asked by Amazon.
//
// A tree is symmetric if its data and shape remain unchanged when it is
// reflected about the root node. The following tree is an example:
//
//         4
//       / | \
//     3   5   3
//   /           \
// 9              9
//
// Given a k-ary tree, determine whether it is symmetric

package main

import (
	"fmt"
	"math/rand"
	"os"
	"strconv"
	"strings"
)

// Node is a k-ary tree node: a value and an ordered list of children.
type Node struct {
	val      int
	children []*Node
}

// NewNode creates a node with the given ordered children.
func NewNode(val int, children []*Node) *Node {
	return &Node{val: val, children: children}
}

// IsSymmetric: reflecting a tree reverses the order of every node's children, at every level. The tree is
// symmetric when that reflection gives back an equal tree, which means: the first child's subtree mirrors the
// last child's, the second mirrors the second-to-last, and so on (a middle child must mirror itself). Walk
// matching pairs of nodes with a stack: a pair must have the same value and the same number of children, and then
// child i of one pairs with child (m - 1 - i) of the other. The root is paired with itself.
//
// A node's children are an ordered list, so a lone child has no left or right side; the prompt's picture
// (one 9 on the left of one 3 and one on the right of the other) is therefore a symmetric tree. An empty tree
// (nil) is symmetric.
//
// Time Complexity: O(n)
// Space Complexity: O(n) worst case for the stack
func IsSymmetric(root *Node) bool {
	if root == nil {
		return true
	}

	stack := [][2]*Node{{root, root}}
	for len(stack) > 0 {
		pair := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		a, b := pair[0], pair[1]
		if a.val != b.val || len(a.children) != len(b.children) {
			return false
		}
		count := len(a.children)
		for i := 0; i < count; i++ {
			stack = append(stack, [2]*Node{a.children[i], b.children[count-1-i]})
		}
	}
	return true
}

// MirrorShape is an independent oracle: the reflected tree as a string, value(children reflected in reverse order).
func MirrorShape(node *Node) string {
	if node == nil {
		return "None"
	}
	var sb strings.Builder
	sb.WriteString("(" + strconv.Itoa(node.val) + ", (")
	for i := len(node.children) - 1; i >= 0; i-- {
		sb.WriteString(MirrorShape(node.children[i]) + ",")
	}
	sb.WriteString("))")
	return sb.String()
}

// PlainShape is the tree as a string with children in their stored order.
func PlainShape(node *Node) string {
	if node == nil {
		return "None"
	}
	var sb strings.Builder
	sb.WriteString("(" + strconv.Itoa(node.val) + ", (")
	for _, child := range node.children {
		sb.WriteString(PlainShape(child) + ",")
	}
	sb.WriteString("))")
	return sb.String()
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

func n(val int, kids ...*Node) *Node {
	list := []*Node{}
	list = append(list, kids...)
	return NewNode(val, list)
}

func reflect(node *Node) *Node {
	kids := []*Node{}
	for i := len(node.children) - 1; i >= 0; i-- {
		kids = append(kids, reflect(node.children[i]))
	}
	return NewNode(node.val, kids)
}

func randomTree(rng *rand.Rand, depth int, symmetric bool) *Node {
	count := 0
	if depth > 0 {
		count = rng.Intn(4)
	}
	kids := []*Node{}
	for i := 0; i < count; i++ {
		kids = append(kids, randomTree(rng, depth-1, false))
	}
	if symmetric && len(kids) > 0 {
		half := append([]*Node{}, kids[:len(kids)/2]...)
		combined := append([]*Node{}, half...)
		if len(kids)%2 == 1 {
			combined = append(combined, NewNode(rng.Intn(3), []*Node{}))
		}
		for i := len(half) - 1; i >= 0; i-- {
			combined = append(combined, reflect(half[i]))
		}
		kids = combined
	}
	return NewNode(rng.Intn(3), kids)
}

func main() {
	promptTree := n(4, n(3, n(9)), n(5), n(3, n(9)))
	check(1, IsSymmetric(promptTree), "prompt example | Expected: true")

	check(2, IsSymmetric(nil) && IsSymmetric(n(1)), "empty tree and a single node")

	differentValue := n(4, n(3, n(9)), n(5), n(3, n(8)))
	check(3, !IsSymmetric(differentValue), "mirrored positions hold different data | Expected: false")

	differentShape := n(4, n(3, n(9)), n(5), n(3))
	check(4, !IsSymmetric(differentShape), "mirrored nodes have different shapes | Expected: false")

	ok := IsSymmetric(n(4, n(3), n(5, n(1), n(1)), n(3))) && !IsSymmetric(n(4, n(3), n(5, n(1), n(2)), n(3)))
	check(5, ok, "the middle child must itself be symmetric (5[1,1] yes, 5[1,2] no)")

	check(6, !IsSymmetric(n(1, n(2), n(3))), "children 2 and 3 do not mirror each other | Expected: false")
	check(7, IsSymmetric(n(1, n(2), n(2), n(2), n(2))), "four equal children | Expected: true")

	chain := n(0)
	node := chain
	for i := 1; i < 5000; i++ {
		child := n(i)
		node.children = append(node.children, child)
		node = child
	}
	check(8, IsSymmetric(chain), "a 5000-deep chain of single children needs no recursion")

	rng := rand.New(rand.NewSource(56))
	var bad []string
	outcomes := map[bool]struct{}{}
	for round := 0; round < 400; round++ {
		tree := randomTree(rng, 3, rng.Float64() < 0.5)
		result := IsSymmetric(tree)
		outcomes[result] = struct{}{}
		if result != (MirrorShape(tree) == PlainShape(tree)) {
			bad = append(bad, PlainShape(tree))
		}
	}
	ok = len(bad) == 0 && len(outcomes) == 2
	if len(bad) > 1 {
		bad = bad[:1]
	}
	check(9, ok, fmt.Sprintf("400 seeded random trees equal the compare-with-reflected-copy oracle (both outcomes occur) | Bad: %v", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
