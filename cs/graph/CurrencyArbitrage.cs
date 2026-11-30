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

#nullable enable

using System;
using System.Globalization;

namespace Dcp_graph_CurrencyArbitrage;

public static class CurrencyArbitrage
{
    /// <summary>-log(rate); a rate that is not a positive number has no logarithm (the Python math.log raises ValueError).</summary>
    private static double Weight(double rate)
    {
        if (!(rate > 0))
        {
            throw new ArgumentException("exchange rates must be positive, got " + rate.ToString(CultureInfo.InvariantCulture));
        }
        return -Math.Log(rate);
    }

    /// <summary>
    /// Converting currency i to currency j multiplies your amount by rates[i][j]. A profitable cycle exists iff
    /// the product of rates around it exceeds 1, i.e. iff the sum of -log(rate) around it is negative -- a
    /// negative cycle. Build that weighted graph and run Bellman-Ford from node 0; since the rate matrix is
    /// complete (every pair of currencies has a direct rate), every node is reachable from node 0, so a single
    /// run finds any negative cycle in the graph. The diagonal is ignored. A tolerance of 1e-9 absorbs
    /// floating-point noise in the final check.
    ///
    /// Time Complexity: O(V^3) (V-1 relaxation rounds over O(V^2) edges)
    /// Space Complexity: O(V)
    /// </summary>
    public static bool HasArbitrage(double[][] rates)
    {
        int n = rates.Length;
        if (n == 0)
        {
            return false;
        }

        double[] dist = new double[n];
        Array.Fill(dist, double.PositiveInfinity);
        dist[0] = 0.0;

        for (int round = 0; round < n - 1; round++)
        {
            for (int u = 0; u < n; u++)
            {
                if (dist[u] == double.PositiveInfinity)
                {
                    continue;
                }
                for (int v = 0; v < n; v++)
                {
                    if (u == v)
                    {
                        continue;
                    }
                    double w = Weight(rates[u][v]);
                    if (dist[u] + w < dist[v])
                    {
                        dist[v] = dist[u] + w;
                    }
                }
            }
        }

        for (int u = 0; u < n; u++)
        {
            if (dist[u] == double.PositiveInfinity)
            {
                continue;
            }
            for (int v = 0; v < n; v++)
            {
                if (u == v)
                {
                    continue;
                }
                double w = Weight(rates[u][v]);
                if (dist[u] + w < dist[v] - 1e-9)
                {
                    return true;
                }
            }
        }

        return false;
    }
}

public static class Program
{
    private static int failures = 0;

    private static void Check(int number, bool ok, string description)
    {
        Console.WriteLine($"Test {number}: {(ok ? "PASS" : "FAIL")} | {description}");
        if (!ok)
        {
            failures++;
        }
    }

    private static string Bool(bool value)
    {
        return value ? "true" : "false";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        double[][] noArbitrage =
        {
            new double[] { 1.0, 0.5, 0.25 },
            new double[] { 2.0, 1.0, 0.5 },
            new double[] { 4.0, 2.0, 1.0 },
        };

        double[][] arbitrage =
        {
            new double[] { 1.0, 0.8, 0.57 },
            new double[] { 1.25, 1.0, 0.7 },
            new double[] { 1.9, 1.5, 1.0 },
        };

        double[][][] tables =
        {
            noArbitrage,
            arbitrage,
            new double[][] { new double[] { 1.0 } },
            new double[0][],
        };
        bool[] expected = { false, true, false, false };
        string[] notes = { "consistent rates", "profitable cycle exists", "single currency, trivially no arbitrage", "empty table" };
        int number = 0;
        for (int i = 0; i < tables.Length; i++)
        {
            number++;
            bool result = CurrencyArbitrage.HasArbitrage(tables[i]);
            Check(number, result == expected[i], notes[i] + " | Expected: " + Bool(expected[i]) + ", Got: " + Bool(result));
        }

        // Extra Java-side checks.
        number++;
        Check(number, CurrencyArbitrage.HasArbitrage(new double[][] { new double[] { 1.0, 2.0 }, new double[] { 0.6, 1.0 } })
                        && !CurrencyArbitrage.HasArbitrage(new double[][] { new double[] { 1.0, 2.0 }, new double[] { 0.5, 1.0 } }),
                "two currencies: 2 * 0.6 = 1.2 is a profit, 2 * 0.5 = 1 is not");

        number++;
        bool threw = false;
        try
        {
            CurrencyArbitrage.HasArbitrage(new double[][] { new double[] { 1.0, 0.0 }, new double[] { 1.0, 1.0 } });
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(number, threw, "a zero exchange rate has no logarithm: IllegalArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
