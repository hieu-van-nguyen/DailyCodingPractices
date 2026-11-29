//go:build ignore

// This problem was asked by Google.
//
// Implement locking in a binary tree. A binary tree node can be locked or
// unlocked only if all of its descendants or ancestors are not locked.
//
// Design a binary tree node class with the following methods:
//
// IsLocked, which returns whether the node is locked
// Lock, which attempts to lock the node. If it cannot be locked, then it
//     should return false. Otherwise, it should lock it and return true.
// Unlock, which unlocks the node. If it cannot be unlocked, then it should
//     return false. Otherwise, it should unlock it and return true.
//
// You may augment the node to add parent pointers or any other property you
// would like. You may assume the class is used in a single-threaded
// program, so there is no need for actual locks or mutexes. Each method
// should run in O(h), where h is the height of the tree.

package main

import (
	"fmt"
	"os"
)

// LockableNode is a binary tree node that can be locked and unlocked under the
// ancestor/descendant rule.
type LockableNode[T any] struct {
	val    T
	left   *LockableNode[T]
	right  *LockableNode[T]
	parent *LockableNode[T]
	locked bool
	// Count of locked nodes in this node's subtree (excluding itself). Maintained incrementally on every
	// successful lock/unlock so a node can answer "do I have a locked descendant?" in O(1) instead of
	// scanning its whole subtree.
	lockedDescendantCount int
}

// NewLockableNode creates a leaf node with no children and no parent.
func NewLockableNode[T any](val T) *LockableNode[T] {
	return NewLockableNodeWithParent(val, nil, nil, nil)
}

// NewLockableNodeWithChildren creates a node with the given children (either may be nil);
// the children's parent pointers are set to the new node.
func NewLockableNodeWithChildren[T any](val T, left, right *LockableNode[T]) *LockableNode[T] {
	return NewLockableNodeWithParent(val, left, right, nil)
}

// NewLockableNodeWithParent creates a node with the given children and an explicit parent pointer.
func NewLockableNodeWithParent[T any](val T, left, right, parent *LockableNode[T]) *LockableNode[T] {
	n := &LockableNode[T]{val: val, left: left, right: right, parent: parent}
	if left != nil {
		left.parent = n
	}
	if right != nil {
		right.parent = n
	}
	return n
}

// Val returns the node's value.
func (n *LockableNode[T]) Val() T { return n.val }

// Left returns the left child (nil if none).
func (n *LockableNode[T]) Left() *LockableNode[T] { return n.left }

// Right returns the right child (nil if none).
func (n *LockableNode[T]) Right() *LockableNode[T] { return n.right }

// Parent returns the parent (nil for a root).
func (n *LockableNode[T]) Parent() *LockableNode[T] { return n.parent }

// IsLocked reports whether this node is currently locked.
func (n *LockableNode[T]) IsLocked() bool { return n.locked }

// Lock fails if this node is already locked, has any locked descendant (O(1) via the maintained count), or has
// any locked ancestor (O(h) walk up). On success, bumps every ancestor's descendant count by one.
//
// Time Complexity: O(h)
func (n *LockableNode[T]) Lock() bool {
	if n.locked || n.lockedDescendantCount > 0 {
		return false
	}

	for node := n.parent; node != nil; node = node.parent {
		if node.locked {
			return false
		}
	}

	n.locked = true
	for node := n.parent; node != nil; node = node.parent {
		node.lockedDescendantCount++
	}
	return true
}

// Unlock fails if this node isn't locked. Otherwise clears the lock and decrements every ancestor's descendant
// count.
//
// Time Complexity: O(h)
func (n *LockableNode[T]) Unlock() bool {
	if !n.locked {
		return false
	}

	n.locked = false
	for node := n.parent; node != nil; node = node.parent {
		node.lockedDescendantCount--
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

func expect(number int, result, expected bool) {
	check(number, result == expected, fmt.Sprintf("Expected: %v, Got: %v", expected, result))
}

func main() {
	//       a
	//      / \
	//     b   c
	//    /
	//   d
	d := NewLockableNode("d")
	b := NewLockableNodeWithChildren("b", d, nil)
	c := NewLockableNode("c")
	a := NewLockableNodeWithChildren("a", b, c)

	expect(1, d.Lock(), true)    // lock a leaf
	expect(2, a.Lock(), false)   // ancestor of locked d, must fail
	expect(3, b.Lock(), false)   // descendant (d) is locked, must fail
	expect(4, c.Lock(), true)    // unrelated branch, unaffected
	expect(5, d.Unlock(), true)  // unlock d
	expect(6, b.Lock(), true)    // now b is free to lock
	expect(7, d.Lock(), false)   // ancestor b is locked, must fail
	expect(8, c.Unlock(), true)  // unlock unrelated c
	expect(9, a.Lock(), false)   // descendant b still locked
	expect(10, b.Unlock(), true) // free everything up
	expect(11, a.Lock(), true)   // now a can lock
	expect(12, d.IsLocked(), false)
	expect(13, a.IsLocked(), true)
	expect(14, a.Unlock(), true)

	if failures > 0 {
		os.Exit(1)
	}
}
