"""
This problem was asked by Airbnb.

We're given a hashmap associating each courseId key with a list of
courseIds values, which represents that the prerequisites of courseId
are courseIds. Return a sorted ordering of courses such that we can
finish all courses.

Return null if there is no such ordering.

For example, given {'CSC300': ['CSC100', 'CSC200'], 'CSC200': ['CSC100'],
'CSC100': []}, should return ['CSC100', 'CSC200', 'CSC300'].

(The prompt's own expected output has a typo -- 'CSCS300' -- corrected
to 'CSC300' here to match the actual course id used in the input.)
"""

from collections import deque


def find_order(prerequisites):
    """
    Kahn's algorithm: in-degree here means "number of prerequisites not
    yet scheduled." Courses with no remaining prerequisites can be
    taken first; taking a course lets every course that depended on it
    move one step closer to having zero remaining prerequisites.
    Repeatedly peel off zero-in-degree courses until none remain. If
    every course gets scheduled, that order is valid; if some are left
    over, a cycle exists and no valid order is possible.

    Time Complexity: O(V + E)
    Space Complexity: O(V + E)
    """
    in_degree = {course: len(prereqs) for course, prereqs in prerequisites.items()}
    dependents = {course: [] for course in prerequisites}
    for course, prereqs in prerequisites.items():
        for prereq in prereqs:
            dependents[prereq].append(course)

    queue = deque(course for course, degree in in_degree.items() if degree == 0)
    order = []

    while queue:
        course = queue.popleft()
        order.append(course)
        for dependent in dependents[course]:
            in_degree[dependent] -= 1
            if in_degree[dependent] == 0:
                queue.append(dependent)

    if len(order) != len(prerequisites):
        return None

    return order


def _is_valid_order(order, prerequisites):
    """A valid order just needs every prerequisite to appear before its course."""
    if order is None:
        return False
    position = {course: i for i, course in enumerate(order)}
    return all(
        position[prereq] < position[course]
        for course, prereqs in prerequisites.items()
        for prereq in prereqs
    )


# --- Test Suite ---

def run_tests():
    prereqs1 = {'CSC300': ['CSC100', 'CSC200'], 'CSC200': ['CSC100'], 'CSC100': []}
    result1 = find_order(prereqs1)
    print(f"Test 1: {'PASS' if _is_valid_order(result1, prereqs1) and len(result1) == 3 else 'FAIL'} | Prompt example | Got: {result1}")

    # Cycle -> no valid order.
    prereqs2 = {'A': ['B'], 'B': ['C'], 'C': ['A']}
    result2 = find_order(prereqs2)
    print(f"Test 2: {'PASS' if result2 is None else 'FAIL'} | Cycle detected | Expected: None, Got: {result2}")

    # No prerequisites at all -- any order works.
    prereqs3 = {'X': [], 'Y': [], 'Z': []}
    result3 = find_order(prereqs3)
    print(f"Test 3: {'PASS' if _is_valid_order(result3, prereqs3) and sorted(result3) == ['X', 'Y', 'Z'] else 'FAIL'} | No prerequisites | Got: {result3}")

    # Single course.
    prereqs4 = {'A': []}
    result4 = find_order(prereqs4)
    print(f"Test 4: {'PASS' if result4 == ['A'] else 'FAIL'} | Single course | Expected: ['A'], Got: {result4}")

    # Empty input.
    result5 = find_order({})
    print(f"Test 5: {'PASS' if result5 == [] else 'FAIL'} | No courses | Expected: [], Got: {result5}")


if __name__ == "__main__":
    run_tests()
