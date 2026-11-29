/*
 * This problem was asked by Google.
 *
 * Implement locking in a binary tree. A binary tree node can be locked or
 * unlocked only if all of its descendants or ancestors are not locked.
 *
 * Design a binary tree node class with the following methods:
 *
 * isLocked, which returns whether the node is locked
 * lock, which attempts to lock the node. If it cannot be locked, then it
 *     should return false. Otherwise, it should lock it and return true.
 * unlock, which unlocks the node. If it cannot be unlocked, then it should
 *     return false. Otherwise, it should unlock it and return true.
 *
 * You may augment the node to add parent pointers or any other property you
 * would like. You may assume the class is used in a single-threaded
 * program, so there is no need for actual locks or mutexes. Each method
 * should run in O(h), where h is the height of the tree.
 */

public final class LockableBinaryTree {

    private LockableBinaryTree() {
    }

    /** A binary tree node that can be locked and unlocked under the ancestor/descendant rule. */
    public static final class LockableNode<T> {
        private final T val;
        private final LockableNode<T> left;
        private final LockableNode<T> right;
        private LockableNode<T> parent;
        private boolean locked = false;
        // Count of locked nodes in this node's subtree (excluding itself). Maintained incrementally on every
        // successful lock/unlock so a node can answer "do I have a locked descendant?" in O(1) instead of
        // scanning its whole subtree.
        private int lockedDescendantCount = 0;

        public LockableNode(T val) {
            this(val, null, null, null);
        }

        public LockableNode(T val, LockableNode<T> left, LockableNode<T> right) {
            this(val, left, right, null);
        }

        public LockableNode(T val, LockableNode<T> left, LockableNode<T> right, LockableNode<T> parent) {
            this.val = val;
            this.left = left;
            this.right = right;
            this.parent = parent;
            if (left != null) {
                left.parent = this;
            }
            if (right != null) {
                right.parent = this;
            }
        }

        public T val() {
            return val;
        }

        public LockableNode<T> left() {
            return left;
        }

        public LockableNode<T> right() {
            return right;
        }

        public LockableNode<T> parent() {
            return parent;
        }

        public boolean isLocked() {
            return locked;
        }

        /**
         * Fails if this node is already locked, has any locked descendant (O(1) via the maintained count), or has
         * any locked ancestor (O(h) walk up). On success, bumps every ancestor's descendant count by one.
         *
         * <p>Time Complexity: O(h)
         */
        public boolean lock() {
            if (locked || lockedDescendantCount > 0) {
                return false;
            }

            LockableNode<T> node = parent;
            while (node != null) {
                if (node.locked) {
                    return false;
                }
                node = node.parent;
            }

            locked = true;
            node = parent;
            while (node != null) {
                node.lockedDescendantCount++;
                node = node.parent;
            }
            return true;
        }

        /**
         * Fails if this node isn't locked. Otherwise clears the lock and decrements every ancestor's descendant
         * count.
         *
         * <p>Time Complexity: O(h)
         */
        public boolean unlock() {
            if (!locked) {
                return false;
            }

            locked = false;
            LockableNode<T> node = parent;
            while (node != null) {
                node.lockedDescendantCount--;
                node = node.parent;
            }
            return true;
        }
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static void expect(int number, boolean result, boolean expected) {
        check(number, result == expected, "Expected: " + expected + ", Got: " + result);
    }

    public static void main(String[] args) {
        //       a
        //      / \
        //     b   c
        //    /
        //   d
        LockableNode<String> d = new LockableNode<>("d");
        LockableNode<String> b = new LockableNode<>("b", d, null);
        LockableNode<String> c = new LockableNode<>("c");
        LockableNode<String> a = new LockableNode<>("a", b, c);

        expect(1, d.lock(), true);                  // lock a leaf
        expect(2, a.lock(), false);                 // ancestor of locked d, must fail
        expect(3, b.lock(), false);                 // descendant (d) is locked, must fail
        expect(4, c.lock(), true);                  // unrelated branch, unaffected
        expect(5, d.unlock(), true);                // unlock d
        expect(6, b.lock(), true);                  // now b is free to lock
        expect(7, d.lock(), false);                 // ancestor b is locked, must fail
        expect(8, c.unlock(), true);                // unlock unrelated c
        expect(9, a.lock(), false);                 // descendant b still locked
        expect(10, b.unlock(), true);               // free everything up
        expect(11, a.lock(), true);                 // now a can lock
        expect(12, d.isLocked(), false);
        expect(13, a.isLocked(), true);
        expect(14, a.unlock(), true);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
