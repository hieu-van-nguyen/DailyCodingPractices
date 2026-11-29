/*
 * This problem was asked by Jane Street.
 *
 * Suppose you are given a table of currency exchange rates, represented as
 * a 2D array. Determine whether there is a possible arbitrage: that is,
 * whether there is some sequence of trades you can make, starting with some
 * amount A of any currency, so that you can end up with some amount greater
 * than A of that currency.
 *
 * There are no transaction costs and you can trade fractional quantities.
 */

#include <cmath>
#include <cstddef>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>
#include <format>

/** -log(rate); a rate that is not a positive number has no logarithm (the Python math.log raises ValueError). */
static double weight(double rate) {
    if (!(rate > 0)) {
        throw std::invalid_argument(std::format("exchange rates must be positive, got {}", rate));
    }
    return -std::log(rate);
}

/**
 * Converting currency i to currency j multiplies your amount by rates[i][j]. A profitable cycle exists iff
 * the product of rates around it exceeds 1, i.e. iff the sum of -log(rate) around it is negative -- a
 * negative cycle. Build that weighted graph and run Bellman-Ford from node 0; since the rate matrix is
 * complete (every pair of currencies has a direct rate), every node is reachable from node 0, so a single
 * run finds any negative cycle in the graph. The diagonal is ignored. A tolerance of 1e-9 absorbs
 * floating-point noise in the final check.
 *
 * <p>Time Complexity: O(V^3) (V-1 relaxation rounds over O(V^2) edges)
 * <p>Space Complexity: O(V)
 */
bool hasArbitrage(const std::vector<std::vector<double>>& rates) {
    const size_t n = rates.size();
    if (n == 0) {
        return false;
    }

    constexpr double infinity = std::numeric_limits<double>::infinity();
    std::vector<double> dist(n, infinity);
    dist[0] = 0.0;

    for (size_t round = 0; round + 1 < n; round++) {
        for (size_t u = 0; u < n; u++) {
            if (dist[u] == infinity) {
                continue;
            }
            for (size_t v = 0; v < n; v++) {
                if (u == v) {
                    continue;
                }
                const double w = weight(rates[u][v]);
                if (dist[u] + w < dist[v]) {
                    dist[v] = dist[u] + w;
                }
            }
        }
    }

    for (size_t u = 0; u < n; u++) {
        if (dist[u] == infinity) {
            continue;
        }
        for (size_t v = 0; v < n; v++) {
            if (u == v) {
                continue;
            }
            const double w = weight(rates[u][v]);
            if (dist[u] + w < dist[v] - 1e-9) {
                return true;
            }
        }
    }

    return false;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    using Table = std::vector<std::vector<double>>;
    const Table noArbitrage = {
        {1.0, 0.5, 0.25},
        {2.0, 1.0, 0.5},
        {4.0, 2.0, 1.0},
    };

    const Table arbitrage = {
        {1.0, 0.8, 0.57},
        {1.25, 1.0, 0.7},
        {1.9, 1.5, 1.0},
    };

    const std::vector<Table> tables = {noArbitrage, arbitrage, Table{{1.0}}, Table{}};
    const std::vector<bool> expected = {false, true, false, false};
    const std::vector<std::string> notes = {"consistent rates", "profitable cycle exists",
                                            "single currency, trivially no arbitrage", "empty table"};
    int number = 0;
    for (size_t i = 0; i < tables.size(); i++) {
        number++;
        const bool result = hasArbitrage(tables[i]);
        check(number, result == expected[i], std::format("{} | Expected: {}, Got: {}", notes[i], expected[i], result));
    }

    // Extra Java-side checks.
    number++;
    check(number, hasArbitrage(Table{{1.0, 2.0}, {0.6, 1.0}}) && !hasArbitrage(Table{{1.0, 2.0}, {0.5, 1.0}}),
          "two currencies: 2 * 0.6 = 1.2 is a profit, 2 * 0.5 = 1 is not");

    number++;
    bool threw = false;
    try {
        hasArbitrage(Table{{1.0, 0.0}, {1.0, 1.0}});
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(number, threw, "a zero exchange rate has no logarithm: IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
