"""
This problem was asked by Google.

An XOR linked list is a more memory efficient doubly linked list. Instead
of each node holding next and prev fields, it holds a field named both,
which is an XOR of the next node and the previous node. Implement an XOR
linked list; it has an add(element) which adds the element to the end, and
a get(index) which returns the node at index.

If using a language that has no pointers (such as Python), you can assume
you have access to get_pointer and dereference_pointer functions that
convert between nodes and memory addresses.

Python has no real pointers/addresses, so get_pointer/dereference_pointer
are simulated here with an integer "address" table that holds a strong
reference to each node. This avoids using id() (which is not guaranteed
stable/dereferenceable and would let nodes be garbage collected once only
referenced via XOR'd integers).
"""


class Node:
    def __init__(self, val):
        self.val = val
        self.both = 0  # XOR of prev address and next address


class XorLinkedList:
    def __init__(self):
        self._table = {}       # simulated memory: address -> Node
        self._reverse = {}     # id(node) -> address, keeps get_pointer a bijection
        self._next_addr = 1    # address 0 is reserved for "null"
        self.head_addr = 0
        self.tail_addr = 0

    def get_pointer(self, node):
        """
        Registers a node (once) and returns its simulated address (0 = null).
        Calling this again on the same node object returns the same address,
        matching the real pointer semantics the prompt implies.
        """
        if node is None:
            return 0
        existing = self._reverse.get(id(node))
        if existing is not None:
            return existing
        addr = self._next_addr
        self._next_addr += 1
        self._table[addr] = node
        self._reverse[id(node)] = addr
        return addr

    def dereference_pointer(self, addr):
        """Returns the node stored at a simulated address (None if 0)."""
        if addr == 0:
            return None
        return self._table.get(addr)

    def add(self, element):
        """
        Appends element to the end of the list.

        Time Complexity: O(1)
        Space Complexity: O(1) per call (amortized over the list, O(n) total)
        """
        new_node = Node(element)
        new_addr = self.get_pointer(new_node)

        if self.head_addr == 0:
            self.head_addr = self.tail_addr = new_addr
            new_node.both = 0
            return

        tail_node = self.dereference_pointer(self.tail_addr)
        # tail_node currently has next = 0, so XOR-ing in new_addr flips its
        # next from 0 -> new_addr while leaving its prev untouched.
        tail_node.both ^= new_addr
        # new_node's prev is the old tail, its next is 0 (it's now last).
        new_node.both = self.tail_addr
        self.tail_addr = new_addr

    def get(self, index):
        """
        Returns the value at index by walking from head, recovering each
        "next" address as both XOR prev.

        Time Complexity: O(n)
        Space Complexity: O(1)
        """
        if index < 0:
            raise IndexError("index out of range")

        prev = 0
        cur = self.head_addr
        for _ in range(index):
            if cur == 0:
                raise IndexError("index out of range")
            node = self.dereference_pointer(cur)
            nxt = node.both ^ prev
            prev, cur = cur, nxt

        if cur == 0:
            raise IndexError("index out of range")

        return self.dereference_pointer(cur).val


# --- Test Suite ---

def run_tests():
    tests_passed = []

    # Test 1: basic add + get in order
    lst = XorLinkedList()
    for element in ["a", "b", "c", "d"]:
        lst.add(element)
    result = [lst.get(i) for i in range(4)]
    tests_passed.append(result == ["a", "b", "c", "d"])

    # Test 2: single element
    single = XorLinkedList()
    single.add(42)
    tests_passed.append(single.get(0) == 42)

    # Test 3: out-of-range index raises
    try:
        single.get(5)
        tests_passed.append(False)
    except IndexError:
        tests_passed.append(True)

    # Test 4: larger list, spot-check a few indices
    big = XorLinkedList()
    for n in range(20):
        big.add(n)
    tests_passed.append(
        [big.get(0), big.get(10), big.get(19)] == [0, 10, 19]
    )

    for i, passed in enumerate(tests_passed, 1):
        print(f"Test {i}: {'PASS' if passed else 'FAIL'}")


if __name__ == "__main__":
    run_tests()
