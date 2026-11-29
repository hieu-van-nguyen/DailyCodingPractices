//go:build ignore

// This problem was asked by Amazon.
//
// Given an integer N, construct all possible binary search trees with N
// nodes.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/bits"
	"os"
	"slices"
	"sort"
	"strconv"
)

// TreeNode is a binary tree node.
type TreeNode struct {
	Val   int
	Left  *TreeNode
	Right *TreeNode
}

// NewTreeNode returns a leaf node with the given value.
func NewTreeNode(val int) *TreeNode {
	return &TreeNode{Val: val}
}

var errNegativeN = errors.New("N must not be negative")
var errOverflow = errors.New("int64 overflow")

func cloneTree(node *TreeNode) *TreeNode {
	if node == nil {
		return nil
	}
	return &TreeNode{Val: node.Val, Left: cloneTree(node.Left), Right: cloneTree(node.Right)}
}

func build(low, high int) []*TreeNode {
	if low > high {
		return []*TreeNode{nil}
	}
	var trees []*TreeNode
	for root := low; root <= high; root++ {
		lefts := build(low, root-1)
		rights := build(root+1, high) // each side is built once per root
		for _, left := range lefts {
			for _, right := range rights {
				trees = append(trees, &TreeNode{Val: root, Left: cloneTree(left), Right: cloneTree(right)})
			}
		}
	}
	return trees
}

// AllBinarySearchTrees uses the keys 1..N. Each key in turn is the root; every key below it must go in the
// left subtree and every key above it in the right one, and those two ranges are independent. So the trees
// over a range [low, high] are every (left tree over [low, root-1], right tree over [root+1, high]) pairing,
// for every root. The empty range has exactly one tree: nil.
//
// Each returned tree is a separate, fully independent structure: no node is shared with another tree (the
// subtree lists are cloned when they are paired up), so changing one tree never changes another.
//
// N = 0 returns a slice holding a single nil: there is exactly one tree with no nodes, the empty tree.
// The count is the Catalan number C(N) = 1, 1, 2, 5, 14, 42, ...; the output itself is that many trees of N
// nodes each. Returns an error for negative N.
//
// Time Complexity: O(N * C(N)) to build and copy the output (the intermediate subtree lists are smaller
// than the final list, and cloning costs O(N) per tree)
// Space Complexity: O(N * C(N)) for the output
func AllBinarySearchTrees(n int) ([]*TreeNode, error) {
	if n < 0 {
		return nil, errNegativeN
	}
	return build(1, n), nil
}

func addExact(a, b int64) (int64, error) {
	if (b > 0 && a > math.MaxInt64-b) || (b < 0 && a < math.MinInt64-b) {
		return 0, errOverflow
	}
	return a + b, nil
}

func multiplyExact(a, b int64) (int64, error) {
	if a < 0 || b < 0 {
		return 0, errors.New("negative operands are not needed here")
	}
	hi, lo := bits.Mul64(uint64(a), uint64(b))
	if hi != 0 || lo > math.MaxInt64 {
		return 0, errOverflow
	}
	return int64(lo), nil
}

// Catalan is an independent count: C(n) = C(0) C(n-1) + C(1) C(n-2) + ... + C(n-1) C(0). Exact in an int64
// up to n = 35; returns an error on overflow.
func Catalan(n int) (int64, error) {
	counts := make([]int64, n+1)
	counts[0] = 1
	for size := 1; size <= n; size++ {
		var total int64
		for i := 0; i < size; i++ {
			product, err := multiplyExact(counts[i], counts[size-1-i])
			if err != nil {
				return 0, err
			}
			if total, err = addExact(total, product); err != nil {
				return 0, err
			}
		}
		counts[size] = total
	}
	return counts[n], nil
}

// Serialize returns a string that identifies the tree's exact shape and keys.
func Serialize(node *TreeNode) string {
	if node == nil {
		return "#"
	}
	return "(" + strconv.Itoa(node.Val) + " " + Serialize(node.Left) + " " + Serialize(node.Right) + ")"
}

func insert(root *TreeNode, key int) *TreeNode {
	if root == nil {
		return NewTreeNode(key)
	}
	if key < root.Val {
		root.Left = insert(root.Left, key)
	} else {
		root.Right = insert(root.Right, key)
	}
	return root
}

func permute(keys []int, index int, shapes map[string]struct{}) {
	if index == len(keys) {
		var root *TreeNode
		for _, key := range keys {
			root = insert(root, key)
		}
		shapes[Serialize(root)] = struct{}{}
		return
	}
	for i := index; i < len(keys); i++ {
		keys[index], keys[i] = keys[i], keys[index]
		permute(keys, index+1, shapes)
		keys[index], keys[i] = keys[i], keys[index]
	}
}

// ShapesByInsertion is an independent oracle: insert each permutation of 1..N into a plain BST and collect
// the distinct results.
func ShapesByInsertion(n int) map[string]struct{} {
	keys := make([]int, n)
	for i := range keys {
		keys[i] = i + 1
	}
	shapes := map[string]struct{}{}
	permute(keys, 0, shapes)
	return shapes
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

func inOrder(node *TreeNode, out *[]int) {
	if node != nil {
		inOrder(node.Left, out)
		*out = append(*out, node.Val)
		inOrder(node.Right, out)
	}
}

func isBst(node *TreeNode, low, high int64) bool {
	return node == nil || (low < int64(node.Val) && int64(node.Val) < high && isBst(node.Left, low, int64(node.Val)) &&
		isBst(node.Right, int64(node.Val), high))
}

func nodeIds(node *TreeNode, out *[]*TreeNode) {
	if node != nil {
		*out = append(*out, node)
		nodeIds(node.Left, out)
		nodeIds(node.Right, out)
	}
}

func sortedSerials(trees []*TreeNode) []string {
	serials := make([]string, 0, len(trees))
	for _, t := range trees {
		serials = append(serials, Serialize(t))
	}
	sort.Strings(serials)
	return serials
}

func mustTrees(n int) []*TreeNode {
	trees, err := AllBinarySearchTrees(n)
	if err != nil {
		panic(err)
	}
	return trees
}

func sameSet(a, b map[string]struct{}) bool {
	if len(a) != len(b) {
		return false
	}
	for k := range a {
		if _, ok := b[k]; !ok {
			return false
		}
	}
	return true
}

func main() {
	result := mustTrees(0)
	check(1, len(result) == 1 && result[0] == nil, fmt.Sprintf("N = 0: the single empty tree | Got: %v", result))

	result = mustTrees(1)
	check(2, slices.Equal(sortedSerials(result), []string{"(1 # #)"}), "N = 1")

	serials := sortedSerials(mustTrees(2))
	check(3, slices.Equal(serials, []string{"(1 # (2 # #))", "(2 (1 # #) #)"}),
		fmt.Sprintf("N = 2: two trees | Got: %q", serials))

	serials = sortedSerials(mustTrees(3))
	expected := []string{"(1 # (2 # (3 # #)))", "(1 # (3 (2 # #) #))",
		"(2 (1 # #) (3 # #))", "(3 (1 # (2 # #)) #)", "(3 (2 (1 # #) #) #)"}
	sort.Strings(expected)
	check(4, slices.Equal(serials, expected), fmt.Sprintf("N = 3: the five trees | Got: %q", serials))

	var counts []int64
	catalanOk := true
	for n := 0; n < 10; n++ {
		counts = append(counts, int64(len(mustTrees(n))))
		c, err := Catalan(n)
		catalanOk = catalanOk && err == nil && c == counts[n]
	}
	check(5, slices.Equal(counts, []int64{1, 1, 2, 5, 14, 42, 132, 429, 1430, 4862}) && catalanOk,
		fmt.Sprintf("counts are the Catalan numbers 1..4862 for N = 0..9 | Got: %v", counts))

	var bad []int
	for n := 1; n < 8; n++ {
		trees := mustTrees(n)
		distinct := map[string]struct{}{}
		valid := true
		wanted := make([]int, 0, n)
		for i := 1; i <= n; i++ {
			wanted = append(wanted, i)
		}
		for _, t := range trees {
			distinct[Serialize(t)] = struct{}{}
			var keys []int
			inOrder(t, &keys)
			valid = valid && isBst(t, math.MinInt64, math.MaxInt64) && slices.Equal(keys, wanted)
		}
		if len(distinct) != len(trees) || !valid {
			bad = append(bad, n)
		}
	}
	check(6, len(bad) == 0,
		fmt.Sprintf("N = 1..7: every tree is a valid BST holding exactly 1..N, and all trees are distinct | Bad N: %v", bad))

	bad = nil
	for n := 1; n < 7; n++ {
		generated := map[string]struct{}{}
		for _, s := range sortedSerials(mustTrees(n)) {
			generated[s] = struct{}{}
		}
		if !sameSet(generated, ShapesByInsertion(n)) {
			bad = append(bad, n)
		}
	}
	check(7, len(bad) == 0,
		fmt.Sprintf("N = 1..6: the same set of trees as inserting every permutation into a BST | Bad N: %v", bad))

	trees := mustTrees(5)
	var nodes []*TreeNode
	for _, t := range trees {
		nodeIds(t, &nodes)
	}
	unique := map[*TreeNode]struct{}{}
	for _, nd := range nodes {
		unique[nd] = struct{}{}
	}
	check(8, len(nodes) == len(unique) && len(nodes) == 5*len(trees),
		"no node object is shared between (or within) trees")

	trees = mustTrees(4)
	before := make([]string, 0, len(trees))
	for _, t := range trees {
		before = append(before, Serialize(t))
	}
	trees[0].Val = 999
	walker := trees[0]
	for walker.Left != nil || walker.Right != nil {
		if walker.Left != nil {
			walker = walker.Left
		} else {
			walker = walker.Right
		}
	}
	walker.Val = -1
	othersSame := true
	for i := 1; i < len(trees); i++ {
		othersSame = othersSame && Serialize(trees[i]) == before[i]
	}
	check(9, othersSame && Serialize(trees[0]) != before[0],
		"editing one tree leaves all the others unchanged")

	_, err := AllBinarySearchTrees(-1)
	check(10, err != nil, "negative N raises an error")

	if failures > 0 {
		os.Exit(1)
	}
}
