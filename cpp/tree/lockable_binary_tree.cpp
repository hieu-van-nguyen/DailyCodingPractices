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

#include <iostream>
#include <string>
#include <utility>

/**
 * A binary tree node that can be locked and unlocked under the ancestor/descendant rule.
 * (Nested class LockableBinaryTree.LockableNode in Java.) Links are raw non-owning pointers: the caller owns the
 * nodes and they must outlive the tree that links them.
 */
template <typename T>
class LockableNode {
public:
    explicit LockableNode(T val, LockableNode* left = nullptr, LockableNode* right = nullptr,
                          LockableNode* parent = nullptr)
        : val_(std::move(val)), left_(left), right_(right), parent_(parent) {
        if (left_ != nullptr) {
            left_->parent_ = this;
        }
        if (right_ != nullptr) {
            right_->parent_ = this;
        }
    }

    const T& val() const { return val_; }

    LockableNode* left() const { return left_; }

    LockableNode* right() const { return right_; }

    LockableNode* parent() const { return parent_; }

    bool isLocked() const { return locked_; }

    /**
     * Fails if this node is already locked, has any locked descendant (O(1) via the maintained count), or has
     * any locked ancestor (O(h) walk up). On success, bumps every ancestor's descendant count by one.
     *
     * Time Complexity: O(h)
     */
    bool lock() {
        if (locked_ || lockedDescendantCount_ > 0) {
            return false;
        }

        LockableNode* node = parent_;
        while (node != nullptr) {
            if (node->locked_) {
                return false;
            }
            node = node->parent_;
        }

        locked_ = true;
        node = parent_;
        while (node != nullptr) {
            node->lockedDescendantCount_++;
            node = node->parent_;
        }
        return true;
    }

    /**
     * Fails if this node isn't locked. Otherwise clears the lock and decrements every ancestor's descendant
     * count.
     *
     * Time Complexity: O(h)
     */
    bool unlock() {
        if (!locked_) {
            return false;
        }

        locked_ = false;
        LockableNode* node = parent_;
        while (node != nullptr) {
            node->lockedDescendantCount_--;
            node = node->parent_;
        }
        return true;
    }

private:
    T val_;
    LockableNode* left_;
    LockableNode* right_;
    LockableNode* parent_;
    bool locked_ = false;
    // Count of locked nodes in this node's subtree (excluding itself). Maintained incrementally on every
    // successful lock/unlock so a node can answer "do I have a locked descendant?" in O(1) instead of
    // scanning its whole subtree.
    int lockedDescendantCount_ = 0;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static void expect(int number, bool result, bool expected) {
    check(number, result == expected,
          std::string("Expected: ") + (expected ? "true" : "false") + ", Got: " + (result ? "true" : "false"));
}

int main() {
    //       a
    //      / \
    //     b   c
    //    /
    //   d
    LockableNode<std::string> d("d");
    LockableNode<std::string> b("b", &d, nullptr);
    LockableNode<std::string> c("c");
    LockableNode<std::string> a("a", &b, &c);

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

    return failures > 0 ? 1 : 0;
}
