"""
This problem was asked by Google.

Implement locking in a binary tree. A binary tree node can be locked or
unlocked only if all of its descendants or ancestors are not locked.

Design a binary tree node class with the following methods:

is_locked, which returns whether the node is locked
lock, which attempts to lock the node. If it cannot be locked, then it
    should return false. Otherwise, it should lock it and return true.
unlock, which unlocks the node. If it cannot be unlocked, then it should
    return false. Otherwise, it should unlock it and return true.

You may augment the node to add parent pointers or any other property you
would like. You may assume the class is used in a single-threaded
program, so there is no need for actual locks or mutexes. Each method
should run in O(h), where h is the height of the tree.
"""


class LockableNode:
    def __init__(self, val, left=None, right=None, parent=None):
        self.val = val
        self.left = left
        self.right = right
        self.parent = parent
        self._locked = False
        # Count of locked nodes in this node's subtree (excluding itself).
        # Maintained incrementally on every successful lock/unlock so a
        # node can answer "do I have a locked descendant?" in O(1) instead
        # of scanning its whole subtree.
        self._locked_descendant_count = 0

        for child in (left, right):
            if child is not None:
                child.parent = self

    def is_locked(self):
        return self._locked

    def lock(self):
        """
        Fails if this node is already locked, has any locked descendant
        (O(1) via the maintained count), or has any locked ancestor
        (O(h) walk up). On success, bumps every ancestor's descendant
        count by one.

        Time Complexity: O(h)
        """
        if self._locked or self._locked_descendant_count > 0:
            return False

        node = self.parent
        while node is not None:
            if node._locked:
                return False
            node = node.parent

        self._locked = True
        node = self.parent
        while node is not None:
            node._locked_descendant_count += 1
            node = node.parent
        return True

    def unlock(self):
        """
        Fails if this node isn't locked. Otherwise clears the lock and
        decrements every ancestor's descendant count.

        Time Complexity: O(h)
        """
        if not self._locked:
            return False

        self._locked = False
        node = self.parent
        while node is not None:
            node._locked_descendant_count -= 1
            node = node.parent
        return True


# --- Test Suite ---

def run_tests():
    #       a
    #      / \
    #     b   c
    #    /
    #   d
    d = LockableNode('d')
    b = LockableNode('b', left=d)
    c = LockableNode('c')
    a = LockableNode('a', left=b, right=c)

    results = []

    results.append(("Test 1", d.lock(), True))                 # lock a leaf
    results.append(("Test 2", a.lock(), False))                 # ancestor of locked d, must fail
    results.append(("Test 3", b.lock(), False))                 # descendant (d) is locked, must fail
    results.append(("Test 4", c.lock(), True))                  # unrelated branch, unaffected
    results.append(("Test 5", d.unlock(), True))                # unlock d
    results.append(("Test 6", b.lock(), True))                  # now b is free to lock
    results.append(("Test 7", d.lock(), False))                 # ancestor b is locked, must fail
    results.append(("Test 8", c.unlock(), True))                # unlock unrelated c
    results.append(("Test 9", a.lock(), False))                 # descendant b still locked
    results.append(("Test 10", b.unlock(), True))               # free everything up
    results.append(("Test 11", a.lock(), True))                 # now a can lock
    results.append(("Test 12", d.is_locked(), False))
    results.append(("Test 13", a.is_locked(), True))
    results.append(("Test 14", a.unlock(), True))

    for name, result, expected in results:
        status = "PASS" if result == expected else "FAIL"
        print(f"{name}: {status} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
