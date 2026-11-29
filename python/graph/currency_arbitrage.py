"""
This problem was asked by Jane Street.

Suppose you are given a table of currency exchange rates, represented as
a 2D array. Determine whether there is a possible arbitrage: that is,
whether there is some sequence of trades you can make, starting with some
amount A of any currency, so that you can end up with some amount greater
than A of that currency.

There are no transaction costs and you can trade fractional quantities.
"""

import math


def has_arbitrage(rates):
    """
    Converting currency i to currency j multiplies your amount by
    rates[i][j]. A profitable cycle exists iff the product of rates
    around it exceeds 1, i.e. iff the sum of -log(rate) around it is
    negative -- a negative cycle. Build that weighted graph and run
    Bellman-Ford from node 0; since the rate matrix is complete (every
    pair of currencies has a direct rate), every node is reachable from
    node 0, so a single run finds any negative cycle in the graph.

    Time Complexity: O(V^3) (V-1 relaxation rounds over O(V^2) edges)
    Space Complexity: O(V)
    """
    n = len(rates)
    if n == 0:
        return False

    dist = [0.0] + [float('inf')] * (n - 1)

    for _ in range(n - 1):
        for u in range(n):
            if dist[u] == float('inf'):
                continue
            for v in range(n):
                if u == v:
                    continue
                weight = -math.log(rates[u][v])
                if dist[u] + weight < dist[v]:
                    dist[v] = dist[u] + weight

    for u in range(n):
        if dist[u] == float('inf'):
            continue
        for v in range(n):
            if u == v:
                continue
            weight = -math.log(rates[u][v])
            if dist[u] + weight < dist[v] - 1e-9:
                return True

    return False


# --- Test Suite ---

def run_tests():
    # 3 currencies, no profitable cycle: every round trip nets back to 1.0
    no_arbitrage = [
        [1.0, 0.5, 0.25],
        [2.0, 1.0, 0.5],
        [4.0, 2.0, 1.0],
    ]

    # Classic textbook arbitrage triangle: USD -> EUR -> GBP -> USD nets
    # a profit (1 * 0.8 * 0.7 * 1.9 = 1.064 > 1).
    arbitrage = [
        [1.0, 0.8, 0.57],
        [1.25, 1.0, 0.7],
        [1.9, 1.5, 1.0],
    ]

    test_cases = [
        (no_arbitrage, False),
        (arbitrage, True),
        ([[1.0]], False),        # single currency, trivially no arbitrage
        ([], False),              # empty table
    ]

    for i, (rates, expected) in enumerate(test_cases, 1):
        result = has_arbitrage(rates)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
