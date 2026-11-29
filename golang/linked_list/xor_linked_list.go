//go:build ignore

// This problem was asked by Google.
//
// An XOR linked list is a more memory efficient doubly linked list. Instead
// of each node holding next and prev fields, it holds a field named both,
// which is an XOR of the next node and the previous node. Implement an XOR
// linked list; it has an Add(element) which adds the element to the end, and
// a Get(index) which returns the node at index.
//
// If using a language that has no pointers (such as Java), you can assume
// you have access to GetPointer and DereferencePointer functions that
// convert between nodes and memory addresses.
//
// Go could use unsafe pointers, but a garbage collector may not see nodes that
// are only referenced via XOR'd integers, so GetPointer/DereferencePointer are
// simulated here with an integer "address" table that holds a strong
// reference to each node. This keeps every address unique and dereferenceable.

package main

import (
	"errors"
	"fmt"
	"os"
	"slices"
)

// ErrIndexOutOfRange is returned by Get for a negative or too-large index.
var ErrIndexOutOfRange = errors.New("index out of range")

// Node is a list node: the value plus the XOR of the previous and next node addresses.
type Node[T any] struct {
	Val  T
	Both int // XOR of prev address and next address
}

// NewNode creates a detached node holding val.
func NewNode[T any](val T) *Node[T] {
	return &Node[T]{Val: val}
}

// XorLinkedList is a doubly linked list storing only one XOR'd link per node.
type XorLinkedList[T any] struct {
	table    []*Node[T]       // simulated memory: address -> Node
	reverse  map[*Node[T]]int // node -> address, keeps GetPointer a bijection
	nextAddr int              // address 0 is reserved for "nil"
	headAddr int
	tailAddr int
}

// NewXorLinkedList creates an empty list.
func NewXorLinkedList[T any]() *XorLinkedList[T] {
	return &XorLinkedList[T]{
		table:    []*Node[T]{nil}, // slot 0 is the nil address
		reverse:  map[*Node[T]]int{},
		nextAddr: 1,
	}
}

// HeadAddr returns the simulated address of the head node (0 when empty).
func (l *XorLinkedList[T]) HeadAddr() int {
	return l.headAddr
}

// TailAddr returns the simulated address of the tail node (0 when empty).
func (l *XorLinkedList[T]) TailAddr() int {
	return l.tailAddr
}

// GetPointer registers a node (once) and returns its simulated address (0 = nil).
// Calling this again on the same node object returns the same address, matching
// the real pointer semantics the prompt implies.
func (l *XorLinkedList[T]) GetPointer(node *Node[T]) int {
	if node == nil {
		return 0
	}
	if existing, ok := l.reverse[node]; ok {
		return existing
	}
	addr := l.nextAddr
	l.nextAddr++
	l.table = append(l.table, node) // index == addr
	l.reverse[node] = addr
	return addr
}

// DereferencePointer returns the node stored at a simulated address (nil if 0 or unknown).
func (l *XorLinkedList[T]) DereferencePointer(addr int) *Node[T] {
	if addr <= 0 || addr >= len(l.table) {
		return nil
	}
	return l.table[addr]
}

// Add appends element to the end of the list.
//
// Time Complexity: O(1)
// Space Complexity: O(1) per call (amortized over the list, O(n) total)
func (l *XorLinkedList[T]) Add(element T) {
	newNode := NewNode(element)
	newAddr := l.GetPointer(newNode)

	if l.headAddr == 0 {
		l.headAddr = newAddr
		l.tailAddr = newAddr
		newNode.Both = 0
		return
	}

	tailNode := l.DereferencePointer(l.tailAddr)
	// tailNode currently has next = 0, so XOR-ing in newAddr flips its next from 0 -> newAddr while leaving
	// its prev untouched.
	tailNode.Both ^= newAddr
	// newNode's prev is the old tail, its next is 0 (it's now last).
	newNode.Both = l.tailAddr
	l.tailAddr = newAddr
}

// Get returns the value at index by walking from head, recovering each "next"
// address as both XOR prev. It returns ErrIndexOutOfRange for a negative or
// too-large index.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func (l *XorLinkedList[T]) Get(index int) (T, error) {
	var zero T
	if index < 0 {
		return zero, ErrIndexOutOfRange
	}

	prev := 0
	cur := l.headAddr
	for i := 0; i < index; i++ {
		if cur == 0 {
			return zero, ErrIndexOutOfRange
		}
		node := l.DereferencePointer(cur)
		nxt := node.Both ^ prev
		prev = cur
		cur = nxt
	}

	if cur == 0 {
		return zero, ErrIndexOutOfRange
	}

	return l.DereferencePointer(cur).Val, nil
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

// mustGet returns the value at index or panics; only used where the index is known valid.
func mustGet[T any](l *XorLinkedList[T], index int) T {
	v, err := l.Get(index)
	if err != nil {
		panic(err)
	}
	return v
}

func main() {
	// Test 1: basic add + get in order
	lst := NewXorLinkedList[string]()
	for _, element := range []string{"a", "b", "c", "d"} {
		lst.Add(element)
	}
	var result []string
	for i := 0; i < 4; i++ {
		result = append(result, mustGet(lst, i))
	}
	check(1, slices.Equal(result, []string{"a", "b", "c", "d"}), fmt.Sprintf("basic add + get in order | Got: %v", result))

	// Test 2: single element
	single := NewXorLinkedList[int]()
	single.Add(42)
	check(2, mustGet(single, 0) == 42, "single element")

	// Test 3: out-of-range index raises
	_, err := single.Get(5)
	check(3, err != nil, "out-of-range index returns an index-out-of-range error")

	// Test 4: larger list, spot-check a few indices
	big := NewXorLinkedList[int]()
	for n := 0; n < 20; n++ {
		big.Add(n)
	}
	check(4, mustGet(big, 0) == 0 && mustGet(big, 10) == 10 && mustGet(big, 19) == 19, "larger list, spot-check indices 0, 10, 19")

	// Extra checks beyond the original four.
	_, negErr := big.Get(-1)
	_, emptyErr := NewXorLinkedList[int]().Get(0)
	check(5, negErr != nil && emptyErr != nil && mustGet(big, 19) == 19, "negative index and any index on an empty list raise")

	pointers := NewXorLinkedList[string]()
	loose := NewNode("x")
	first := pointers.GetPointer(loose)
	stable := first != 0 && pointers.GetPointer(loose) == first && pointers.DereferencePointer(first) == loose &&
		pointers.GetPointer(nil) == 0 && pointers.DereferencePointer(0) == nil &&
		pointers.DereferencePointer(99) == nil
	check(6, stable, "GetPointer is stable per node, 0 means nil, and DereferencePointer round-trips")

	thousand := NewXorLinkedList[int]()
	for n := 0; n < 1000; n++ {
		thousand.Add(n * 3)
	}
	all := true
	for n := 0; n < 1000; n++ {
		all = all && mustGet(thousand, n) == n*3
	}
	// Java allows null elements; the Go equivalent is a nil pointer element.
	withNull := NewXorLinkedList[*string]()
	after := "after"
	withNull.Add(nil)
	withNull.Add(&after)
	v1 := mustGet(withNull, 1)
	check(7, all && mustGet(withNull, 0) == nil && v1 != nil && *v1 == "after",
		"1000 elements read back in order; nil elements are allowed")

	if failures > 0 {
		os.Exit(1)
	}
}
