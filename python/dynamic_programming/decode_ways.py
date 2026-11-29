"""
This problem was asked by Facebook.

Given the mapping a = 1, b = 2, ... z = 26, and an encoded message, count
the number of ways it can be decoded.

For example, the message '111' would give 3, since it could be decoded as
'aaa', 'ka', and 'ak'.

You can assume that the messages are decodable. For example, '001' is not
allowed.
"""


def decode_ways(message):
    """
    Bottom-up DP where dp[i] is the number of ways to decode message[:i].
    At each position, a single digit contributes dp[i-1] ways if it's
    nonzero (a lone '0' can't stand alone), and the last two digits
    contribute dp[i-2] ways if they form a valid 10-26 pair.

    Time Complexity: O(n)
    Space Complexity: O(1) (two rolling variables instead of a full dp array)
    """
    if not message:
        return 0

    n = len(message)
    # dp[i-2], dp[i-1] rolled into two_back / one_back
    two_back = 1                       # dp[0]: empty prefix, one way
    one_back = 1 if message[0] != '0' else 0  # dp[1]

    for i in range(2, n + 1):
        ways = 0
        one_digit = message[i - 1]
        two_digit = message[i - 2:i]

        if one_digit != '0':
            ways += one_back

        if '10' <= two_digit <= '26':
            ways += two_back

        two_back, one_back = one_back, ways

    return one_back


# --- Test Suite ---

def run_tests():
    # The problem guarantees inputs are always decodable (e.g. '001' is
    # disallowed), so every case below is a well-formed encoded message.
    test_cases = [
        ("111", 3),        # 'aaa', 'ka', 'ak'
        ("12", 2),         # 'ab', 'l'
        ("226", 3),        # 'bbf', 'bz', 'vf'
        ("10", 1),         # 'j' only ('1' alone can't combine with '0')
        ("27", 1),         # '2','7' only (27 is out of the 1-26 range)
        ("1", 1),
        ("", 0),
    ]

    for i, (message, expected) in enumerate(test_cases, 1):
        result = decode_ways(message)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {message!r} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
