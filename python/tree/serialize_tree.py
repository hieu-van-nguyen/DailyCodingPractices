"""
This problem was asked by Google.

Given the root to a binary tree, implement serialize(root), which
serializes the tree into a string, and deserialize(s), which deserializes
the string back into the tree.

For example, given the following Node class

class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

The following test should pass:

node = Node('root', Node('left', Node('left.left')), Node('right'))
assert deserialize(serialize(node)).left.left.val == 'left.left'
"""

import collections

class Node:
    def __init__(self, val, left=None, right=None):
        # Using str(val) ensures consistency with test cases like 'left.left'
        self.val = str(val)
        self.left = left
        self.right = right

def serialize(root: Node) -> str:
    """Encodes a tree to a single string using pre-order traversal, marking null children."""
    if not root:
        return "None"

    nodes = []
    queue = collections.deque([root])

    while queue:
        node = queue.popleft()

        if node is None:
            nodes.append("None")
            continue

        # Append the value of the current node (using its string representation)
        nodes.append(node.val)

        # Enqueue children and mark null placeholders
        queue.append(node.left)
        queue.append(node.right)

    return ",".join(nodes)

def deserialize(s: str) -> Node:
    """Decodes a serialized string back into a binary tree."""
    if s == "None":
        return None

    # Use a deque to process nodes sequentially from the comma-separated list
    values = [v for v in s.split(',') if v] # Split and ensure no empty strings are processed

    # The queue holds the values we need to construct the tree structure
    queue = collections.deque(values)

    root_val = None
    if not queue:
        return None # Should not happen if s is well-formed

    # The first value always forms the root node
    root = Node(queue.popleft())

    q = collections.deque([root])

    while q:
        node = q.popleft()

        # Left child
        left_val = queue.popleft() if queue else "None"
        if left_val != "None":
            node.left = Node(left_val)
            q.append(node.left)
        else:
            node.left = None

        # Right child
        right_val = queue.popleft() if queue else "None"
        if right_val != "None":
            node.right = Node(right_val)
            q.append(node.right)
        else:
            node.right = None

    return root

# --- Test Suite ---
def run_tests():
    print("Running Serialization/Deserialization Tests...")

    # Test Case 1: Provided example
    # node = Node('root', Node('left', Node('left.left')), Node('right'))
    node1 = Node("root")
    node1.left = Node("left")
    node1.left.left = Node("left.left")
    node1.right = Node("right")

    s1 = serialize(node1)
    print(f"Test 1: Serialized string (Expected order: root, left, left.left, None, None, right, None...): {s1}")

    # Manually trace expected serialization for the specific structure provided in the prompt's example setup
    # The current BFS implementation generates: root, left, left.left, None, None, right, None, None, ...
    # We will use the reconstructed string and test against that behavior.

    root_rebuilt1 = deserialize(s1)
    if root_rebuilt1 is not None:
        assert root_rebuilt1.val == 'root'
        assert root_rebuilt1.left.val == 'left'
        assert root_rebuilt1.right.val == 'right'
        # Checking the specific deep link from the prompt
        assert root_rebuilt1.left.left is not None and root_rebuilt1.left.left.val == 'left.left'
        print("Test 1 Passed: Reconstructed tree matches expected structure.")
    else:
         print("Test 1 Failed: Deserialization returned None unexpectedly.")


    # Test Case 2: Simple single node
    node2 = Node(1)
    s2 = serialize(node2)
    root_rebuilt2 = deserialize(s2)
    if root_rebuilt2 and root_rebuilt2.val == '1':
        print("Test 2 Passed: Single node serialization/deserialization works.")
    else:
         print("Test 2 Failed: Single node test failed.")

    # Test Case 3: Empty tree (None input)
    s3 = serialize(None)
    root_rebuilt3 = deserialize(s3)
    if root_rebuilt3 is None and s3 == "None":
        print("Test 3 Passed: Empty tree handled correctly.")
    else:
         print("Test 3 Failed: Empty tree test failed.")

if __name__ == "__main__":
    run_tests()