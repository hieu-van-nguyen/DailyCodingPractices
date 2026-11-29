"""
This problem was asked by Facebook.

We have some historical clickstream data gathered from our site anonymously using cookies. The histories contain URLs that users have visited in chronological order.

Write a function that takes two users' browsing histories as input and returns the longest contiguous sequence of URLs that appear in both.

For example, given the following two users' histories:

user1 = ['/home', '/register', '/login', '/user', '/one', '/two']
user2 = ['/home', '/red', '/login', '/user', '/one', '/pink']
You should return the following:

['/login', '/user', '/one']
"""


def longest_common_sequence(user1, user2):
    """
    Longest common CONTIGUOUS run (longest common substring, over URLs
    instead of characters). run[j] is the length of the common run ending at
    user1[i] and user2[j]: it extends the run ending at the previous pair
    when the two URLs match, and resets to 0 when they differ. The best
    length and where it ends are tracked, and the run is read back from
    user1. Only the previous row is kept. Ties go to the run that appears
    first in user1. Returns [] when the histories share no URL.

    Time Complexity: O(n * m)
    Space Complexity: O(m)
    """
    best_length, best_end = 0, 0
    previous = [0] * (len(user2) + 1)
    for i, url in enumerate(user1, 1):
        current = [0] * (len(user2) + 1)
        for j, other in enumerate(user2, 1):
            if url == other:
                current[j] = previous[j - 1] + 1
                if current[j] > best_length:
                    best_length, best_end = current[j], i
        previous = current
    return list(user1[best_end - best_length:best_end])


def longest_common_by_brute_force(user1, user2):
    """Independent oracle: the length of the longest user1 slice that occurs as a slice of user2."""
    longest = 0
    for start in range(len(user1)):
        for end in range(start + 1, len(user1) + 1):
            piece = user1[start:end]
            if any(user2[k:k + len(piece)] == piece for k in range(len(user2) - len(piece) + 1)):
                longest = max(longest, len(piece))
    return longest


# --- Test Suite ---

def run_tests():
    import random

    user1 = ["/home", "/register", "/login", "/user", "/one", "/two"]
    user2 = ["/home", "/red", "/login", "/user", "/one", "/pink"]
    result = longest_common_sequence(user1, user2)
    print(f"Test 1: {'PASS' if result == ['/login', '/user', '/one'] else 'FAIL'} | prompt example | Got: {result}")

    test_cases = [
        ([], [], []), (["a"], [], []), (["a"], ["b"], []), (["a"], ["a"], ["a"]), (["a", "b"], ["b", "a"], ["a"]),
        (["a", "b", "c"], ["a", "b", "c"], ["a", "b", "c"]), (["a", "b", "c", "d"], ["b", "c"], ["b", "c"]),
        (["a", "x", "b", "c"], ["a", "b", "c"], ["b", "c"]),              # a gap breaks contiguity
        (["a", "b", "x", "c", "d"], ["a", "b", "y", "c", "d"], ["a", "b"]),   # tie: the first run in user1
        (["a", "a", "a"], ["a", "a"], ["a", "a"]),
    ]
    test_number = 1
    for first, second, expected in test_cases:
        test_number += 1
        result = longest_common_sequence(first, second)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {first} vs {second} | Expected: {expected}, Got: {result}")

    test_number += 1
    rng = random.Random(191)
    bad = []
    for _ in range(1500):
        first = [rng.choice("abc") for _ in range(rng.randint(0, 9))]
        second = [rng.choice("abc") for _ in range(rng.randint(0, 9))]
        result = longest_common_sequence(first, second)
        found = any(second[k:k + len(result)] == result for k in range(len(second) - len(result) + 1)) and \
            any(first[k:k + len(result)] == result for k in range(len(first) - len(result) + 1))
        if len(result) != longest_common_by_brute_force(first, second) or not found:
            bad.append((first, second))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1500 seeded random histories: the length equals the brute-force maximum and the run really occurs in both | Bad: {bad[:1]}")

    test_number += 1
    first = [f"/page{i % 50}" for i in range(1500)]
    second = [f"/page{(i + 7) % 50}" for i in range(1500)]
    result = longest_common_sequence(first, second)
    print(f"Test {test_number}: {'PASS' if len(result) == 1493 else 'FAIL'} | two 1500-click histories in O(n*m) with a single row of memory | Got length {len(result)}")


if __name__ == "__main__":
    run_tests()
