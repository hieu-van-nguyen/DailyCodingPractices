//go:build ignore

// This problem was asked by Apple.
//
// Given a linked list, uniformly shuffle the nodes. What if we want to
// prioritize space over time?

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

// ListNode is a singly linked list node.
type ListNode struct {
	Val  int
	Next *ListNode
}

func fromList(values []int) *ListNode {
	var head *ListNode
	for i := len(values) - 1; i >= 0; i-- {
		head = &ListNode{Val: values[i], Next: head}
	}
	return head
}

func toList(head *ListNode) []int {
	values := []int{}
	for ; head != nil; head = head.Next {
		values = append(values, head.Val)
	}
	return values
}

// ShuffleFast is the time-first approach: copy the node references into a slice, run a Fisher-Yates
// shuffle (for i from the end, swap with a uniformly random index 0..i), and relink the nodes in the new
// order. Every one of the n! orders is equally likely. The nodes themselves are reused, not copied.
//
// Time Complexity: O(n)
// Space Complexity: O(n) for the slice of nodes
func ShuffleFast(head *ListNode, rng *rand.Rand) *ListNode {
	nodes := []*ListNode{}
	for ; head != nil; head = head.Next {
		nodes = append(nodes, head)
	}
	for i := len(nodes) - 1; i > 0; i-- {
		j := rng.Intn(i + 1)
		nodes[i], nodes[j] = nodes[j], nodes[i]
	}
	for i := 0; i+1 < len(nodes); i++ {
		nodes[i].Next = nodes[i+1]
	}
	if len(nodes) == 0 {
		return nil
	}
	nodes[len(nodes)-1].Next = nil
	return nodes[0]
}

func length(head *ListNode) int {
	count := 0
	for ; head != nil; head = head.Next {
		count++
	}
	return count
}

// split cuts the list after count nodes (count at least 1); returns the head of the remainder.
func split(head *ListNode, count int) *ListNode {
	for i := 0; i < count-1; i++ {
		head = head.Next
	}
	rest := head.Next
	head.Next = nil
	return rest
}

// randomMerge interleaves two lists uniformly at random: take the next node from a with probability (nodes
// left in a) / (nodes left in both). Each of the C(lengthA + lengthB, lengthA) ways to interleave is then
// equally likely.
func randomMerge(a, b *ListNode, lengthA, lengthB int, rng *rand.Rand) *ListNode {
	dummy := &ListNode{}
	tail := dummy
	for lengthA > 0 && lengthB > 0 {
		if rng.Intn(lengthA+lengthB) < lengthA {
			tail.Next = a
			a = a.Next
			lengthA--
		} else {
			tail.Next = b
			b = b.Next
			lengthB--
		}
		tail = tail.Next
	}
	if lengthA > 0 {
		tail.Next = a
	} else {
		tail.Next = b
	}
	return dummy.Next
}

func shuffleSized(head *ListNode, length int, rng *rand.Rand) *ListNode {
	if length < 2 {
		return head
	}
	half := length / 2
	rest := split(head, half)
	left := shuffleSized(head, half, rng)
	right := shuffleSized(rest, length-half, rng)
	return randomMerge(left, right, half, length-half, rng)
}

// ShuffleLowSpace is the space-first approach: no slice. Shuffle like a merge sort, a "random riffle":
// split the list in half, shuffle each half recursively, then merge the two halves by choosing the next
// node from the left half with probability leftRemaining / (leftRemaining + rightRemaining). This is
// uniform: by induction each half is a uniformly random order of its own nodes, the merge is a uniformly
// random interleaving, and every final order arises from exactly one (split, orders, interleaving)
// combination, so all n! orders have equal probability.
//
// Only a handful of pointers and the O(log n) recursion stack are used (the nodes are relinked in place),
// at the price of O(n log n) time.
//
// Time Complexity: O(n log n)
// Space Complexity: O(log n) for the recursion
func ShuffleLowSpace(head *ListNode, rng *rand.Rand) *ListNode {
	return shuffleSized(head, length(head), rng)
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

func factorial(n int) int64 {
	result := int64(1)
	for i := 2; i <= n; i++ {
		result *= int64(i)
	}
	return result
}

func permute(current []int, used []bool, n int, out map[string]bool) {
	if len(current) == n {
		out[fmt.Sprint(current)] = true
		return
	}
	for i := 0; i < n; i++ {
		if !used[i] {
			used[i] = true
			permute(append(current, i), used, n, out)
			used[i] = false
		}
	}
}

func main() {
	names := []string{"fast", "low-space"}
	shuffles := []func(*ListNode, *rand.Rand) *ListNode{ShuffleFast, ShuffleLowSpace}

	for s := 0; s < 2; s++ {
		rng := rand.New(rand.NewSource(144))
		values := make([]int, 10)
		for i := range values {
			values[i] = i
		}
		head := fromList(values)
		nodes := map[*ListNode]bool{}
		for walker := head; walker != nil; walker = walker.Next {
			nodes[walker] = true
		}
		result := shuffles[s](head, rng)
		shuffledNodes := map[*ListNode]bool{}
		var last *ListNode
		count := 0
		for walker := result; walker != nil; walker = walker.Next {
			shuffledNodes[walker] = true
			last = walker
			count++
		}
		sorted := toList(result)
		slices.Sort(sorted)
		sameNodes := len(shuffledNodes) == len(nodes)
		for n := range nodes {
			if !shuffledNodes[n] {
				sameNodes = false
			}
		}
		ok := slices.Equal(sorted, values) && count == 10 && sameNodes && last != nil && last.Next == nil
		check(s+1, ok, fmt.Sprintf("%s: the same ten nodes come back, each exactly once, ending with null | Got: %v", names[s], toList(result)))
	}

	number := 2
	for s := 0; s < 2; s++ {
		number++
		ok := shuffles[s](nil, rand.New(rand.NewSource(1))) == nil &&
			slices.Equal(toList(shuffles[s](fromList([]int{7}), rand.New(rand.NewSource(1)))), []int{7})
		check(number, ok, names[s]+": empty and single-node lists")
	}

	for s := 0; s < 2; s++ {
		for n := 3; n <= 5; n++ {
			number++
			rng := rand.New(rand.NewSource(int64(145 + n)))
			base := make([]int, n)
			for i := range base {
				base[i] = i
			}
			fact := factorial(n)
			trials := 3000 * fact
			counts := map[string]int{}
			for t := int64(0); t < trials; t++ {
				counts[fmt.Sprint(toList(shuffles[s](fromList(base), rng)))]++
			}
			expected := float64(trials) / float64(fact)
			worst := 0.0
			for _, c := range counts {
				worst = math.Max(worst, math.Abs(float64(c)-expected)/expected)
			}
			permutations := map[string]bool{}
			permute([]int{}, make([]bool, n), n, permutations)
			ok := int64(len(counts)) == fact && worst < 0.12
			for p := range permutations {
				if counts[p] == 0 {
					ok = false
				}
			}
			check(number, ok, fmt.Sprintf("%s: n = %d, all %d orders occur, each within 12%% of %d of %d shuffles (worst deviation %.1f%%)",
				names[s], n, fact, int64(expected), trials, worst*100))
		}
	}

	number++
	bigValues := make([]int, 100000)
	for i := range bigValues {
		bigValues[i] = i
	}
	result := ShuffleLowSpace(fromList(bigValues), rand.New(rand.NewSource(1)))
	sorted := toList(result)
	slices.Sort(sorted)
	ok := len(sorted) == len(bigValues)
	for i := 0; ok && i < len(bigValues); i++ {
		ok = sorted[i] == i
	}
	check(number, ok, "the low-space shuffle handles 100000 nodes (recursion depth only about 17)")

	if failures > 0 {
		os.Exit(1)
	}
}
