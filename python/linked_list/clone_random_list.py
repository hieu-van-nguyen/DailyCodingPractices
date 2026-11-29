"""
This question was asked by Snapchat.

Given the head to a singly linked list, where each node also has a
"random" pointer that points to anywhere in the linked list, deep clone
the list
"""


class Node:
    def __init__(self, val, next=None, random=None):
        self.val = val
        self.next = next
        self.random = random


def clone_list(head):
    """
    Two passes with a dict mapping each original node to its clone.
    Pass 1 creates a clone (value only) for every node. Pass 2 wires up
    each clone's `next` and `random` by translating the original's
    pointers through the dict, so every pointer in the copy refers to a
    node inside the copy -- never back into the original list. `None`
    (end of list / no random target) maps to `None`.

    The original list is not modified.

    Time Complexity: O(n)
    Space Complexity: O(n) for the map
    """
    if head is None:
        return None

    clones = {}
    node = head
    while node is not None:
        clones[node] = Node(node.val)
        node = node.next

    clones[None] = None
    node = head
    while node is not None:
        clones[node].next = clones[node.next]
        clones[node].random = clones[node.random]
        node = node.next

    return clones[head]


def build(values, random_indices):
    """Builds a list from values; random_indices[i] is an index or None."""
    nodes = [Node(v) for v in values]
    for i, node in enumerate(nodes):
        if i + 1 < len(nodes):
            node.next = nodes[i + 1]
        if random_indices[i] is not None:
            node.random = nodes[random_indices[i]]
    return nodes[0] if nodes else None


def walk(head):
    nodes = []
    while head is not None:
        nodes.append(head)
        head = head.next
    return nodes


# --- Test Suite ---

def run_tests():
    #  1 -> 2 -> 3 -> 4 with random: 1->3, 2->1, 3->3 (self), 4->None
    original = build([1, 2, 3, 4], [2, 0, 2, None])
    original_nodes = walk(original)
    clone = clone_list(original)
    clone_nodes = walk(clone)

    print(f"Test 1: {'PASS' if [n.val for n in clone_nodes] == [1, 2, 3, 4] else 'FAIL'} | values preserved in order")

    no_shared = all(c is not o for c, o in zip(clone_nodes, original_nodes))
    print(f"Test 2: {'PASS' if no_shared else 'FAIL'} | no clone node is an original node")

    index_of_clone = {id(n): i for i, n in enumerate(clone_nodes)}
    random_targets = [index_of_clone[id(n.random)] if n.random is not None else None for n in clone_nodes]
    print(f"Test 3: {'PASS' if random_targets == [2, 0, 2, None] else 'FAIL'} | random pointers point INTO the clone, same shape | Expected: [2, 0, 2, None], Got: {random_targets}")

    leaks = [c for c, o in zip(clone_nodes, original_nodes)
             if c.random is not None and c.random is o.random]
    print(f"Test 4: {'PASS' if not leaks else 'FAIL'} | no clone random pointer aliases an original node")

    original_intact = [n.val for n in walk(original)] == [1, 2, 3, 4] and original_nodes[0].random is original_nodes[2]
    print(f"Test 5: {'PASS' if original_intact else 'FAIL'} | original list is unchanged")

    print(f"Test 6: {'PASS' if clone_list(None) is None else 'FAIL'} | empty list -> None")

    single = build([7], [0])   # one node whose random points to itself
    cloned_single = clone_list(single)
    ok = cloned_single is not single and cloned_single.random is cloned_single
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | single node with self-random maps to the clone itself")


if __name__ == "__main__":
    run_tests()
