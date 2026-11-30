/*
 * This problem was asked by Airbnb.
 *
 * You are given a huge list of airline ticket prices between different cities
 * around the world on a given day. These are all direct flights. Each element
 * in the list has the format (source_city, destination, price).
 *
 * Consider a user who is willing to take up to k connections from their origin
 * city A to their destination B. Find the cheapest fare possible for this
 * journey and print the itinerary for that journey.
 *
 * For example, our traveler wants to go from JFK to LAX with up to 3
 * connections, and our input flights are as follows:
 *
 * [
 *     ('JFK', 'ATL', 150),
 *     ('ATL', 'SFO', 400),
 *     ('ORD', 'LAX', 200),
 *     ('LAX', 'DFW', 80),
 *     ('JFK', 'HKG', 800),
 *     ('ATL', 'ORD', 90),
 *     ('JFK', 'LAX', 500),
 * ]
 *
 * Due to some improbably low flight prices, the cheapest itinerary would be
 * JFK -> ATL -> ORD -> LAX, costing $440.
 *
 * (In C# a flight is `new Flight(source, destination, price)`.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;

namespace Dcp_graph_CheapestFlightWithConnections;

/// <summary>A direct flight (source_city, destination, price).</summary>
public sealed record Flight(string Source, string Destination, long Price);

/// <summary>The cheapest fare and the cities visited, origin first.</summary>
public sealed class Itinerary : IEquatable<Itinerary>
{
    public long Price { get; }
    public List<string> Route { get; }

    public Itinerary(long price, List<string> route)
    {
        Price = price;
        Route = route;
    }

    public bool Equals(Itinerary? other)
    {
        return other is not null && Price == other.Price && Route.SequenceEqual(other.Route);
    }

    public override bool Equals(object? obj)
    {
        return Equals(obj as Itinerary);
    }

    public override int GetHashCode()
    {
        int hash = Price.GetHashCode();
        foreach (string city in Route)
        {
            hash = unchecked(hash * 31 + city.GetHashCode());
        }
        return hash;
    }

    public override string ToString()
    {
        return "Itinerary[price=" + Price.ToString(CultureInfo.InvariantCulture) + ", route=[" + string.Join(", ", Route) + "]]";
    }
}

public static class CheapestFlightWithConnections
{
    private static long AddExact(long a, long b)
    {
        try
        {
            return checked(a + b);
        }
        catch (OverflowException)
        {
            throw new ArithmeticException("long overflow");
        }
    }

    /// <summary>
    /// A journey with at most k connections uses at most k + 1 flights (connections are the stops in between).
    /// That makes it a shortest path with a limit on the number of edges, solved by Bellman-Ford run for exactly
    /// k + 1 rounds: after round r, best[city] is the cheapest fare to reach that city using at most r flights,
    /// and each round extends every route by one more flight, reading from the PREVIOUS round's table so a route
    /// never gets an extra flight within a single round. Plain Dijkstra would be wrong here: the cheapest route
    /// may exceed the limit, and a pricier one with fewer flights is the correct answer. Each city remembers the
    /// flight (and previous city) that produced its best fare so the itinerary can be rebuilt.
    ///
    /// Prices must not be negative (ArgumentException, as for a negative k). Origin =
    /// destination is a free trip of zero flights. Returns null if the destination cannot be reached within the
    /// limit. If several itineraries tie, one of them is returned. Fares are summed with checked addition
    /// (Math.addExact in Java).
    ///
    /// Time Complexity: O(k * F) for F flights, much better than enumerating routes
    /// Space Complexity: O(k * C) to keep each round's predecessors, C cities
    /// </summary>
    public static Itinerary? CheapestItinerary(List<Flight> flights, string origin, string destination, int k)
    {
        if (k < 0)
        {
            throw new ArgumentException("k must not be negative");
        }
        foreach (Flight flight in flights)
        {
            if (flight.Price < 0)
            {
                throw new ArgumentException("prices must not be negative");
            }
        }
        if (origin == destination)
        {
            return new Itinerary(0, new List<string> { origin });
        }

        Dictionary<string, long> best = new Dictionary<string, long>();
        best[origin] = 0L;
        // history[r][city] = previous city on the best route using r + 1 flights
        List<Dictionary<string, string>> history = new List<Dictionary<string, string>>();
        for (int round = 0; round <= k; round++)
        {
            Dictionary<string, long> updated = new Dictionary<string, long>(best);
            Dictionary<string, string> cameFrom = new Dictionary<string, string>();
            foreach (Flight flight in flights)
            {
                if (!best.TryGetValue(flight.Source, out long sourceFare))
                {
                    continue;
                }
                long candidate = AddExact(sourceFare, flight.Price);
                bool hasCurrent = updated.TryGetValue(flight.Destination, out long current);
                if (!hasCurrent || candidate < current)
                {
                    updated[flight.Destination] = candidate;
                    cameFrom[flight.Destination] = flight.Source;
                }
            }
            best = updated;
            history.Add(cameFrom);
        }

        if (!best.ContainsKey(destination))
        {
            return null;
        }
        // Rebuild: walk backwards through the rounds, taking the round in which the city's fare last improved.
        List<string> route = new List<string>();
        route.Add(destination);
        string city = destination;
        int roundIndex = history.Count - 1;
        while (city != origin)
        {
            while (!history[roundIndex].ContainsKey(city))
            {
                roundIndex--;
            }
            city = history[roundIndex][city];
            roundIndex--;
            route.Add(city);
        }
        route.Reverse();
        return new Itinerary(best[destination], route);
    }

    /// <summary>Prints the cheapest itinerary and fare, as the prompt asks (to standard output).</summary>
    public static void PrintItinerary(List<Flight> flights, string origin, string destination, int k)
    {
        PrintItinerary(flights, origin, destination, k, Console.Out);
    }

    /// <summary>Prints the cheapest itinerary and fare to the given writer, one line terminated by "\n".</summary>
    public static void PrintItinerary(List<Flight> flights, string origin, string destination, int k, TextWriter output)
    {
        Itinerary? result = CheapestItinerary(flights, origin, destination, k);
        if (result == null)
        {
            output.Write("No journey from " + origin + " to " + destination + " with at most " + k.ToString(CultureInfo.InvariantCulture) + " connections\n");
        }
        else
        {
            output.Write(string.Join(" -> ", result.Route) + ", costing $" + result.Price.ToString(CultureInfo.InvariantCulture) + "\n");
        }
    }

    /// <summary>
    /// Independent oracle: depth-first search over every walk of at most k + 1 flights. Returns the cheapest fare,
    /// or null when the destination cannot be reached.
    /// </summary>
    public static long? CheapestFareByEnumeration(List<Flight> flights, string origin, string destination, int k)
    {
        if (origin == destination)
        {
            return 0L;
        }
        Dictionary<string, List<Flight>> outgoing = new Dictionary<string, List<Flight>>();
        foreach (Flight flight in flights)
        {
            if (!outgoing.TryGetValue(flight.Source, out List<Flight>? bucket))
            {
                bucket = new List<Flight>();
                outgoing[flight.Source] = bucket;
            }
            bucket.Add(flight);
        }
        long?[] best = new long?[1];
        Walk(outgoing, destination, k, origin, 0, 0, best);
        return best[0];
    }

    private static void Walk(Dictionary<string, List<Flight>> outgoing, string destination, int k, string city, long spent,
                             int flightsUsed, long?[] best)
    {
        if (city == destination)
        {
            if (best[0] == null || spent < best[0]!.Value)
            {
                best[0] = spent;
            }
            return;
        }
        if (flightsUsed == k + 1)
        {
            return;
        }
        if (outgoing.TryGetValue(city, out List<Flight>? options))
        {
            foreach (Flight flight in options)
            {
                Walk(outgoing, destination, k, flight.Destination, spent + flight.Price, flightsUsed + 1, best);
            }
        }
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG), so seeded streams match Java.</summary>
internal sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Addend = 0xBL;
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ Multiplier) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + Addend) & Mask;
        return unchecked((int)(seed >>> (48 - bits)));
    }

    public int NextInt(int bound)
    {
        if (bound <= 0)
        {
            throw new ArgumentException("bound must be positive");
        }
        int r = Next(31);
        int m = bound - 1;
        if ((bound & m) == 0)
        {
            r = unchecked((int)((bound * (long)r) >> 31));
        }
        else
        {
            int u = r;
            r = u % bound;
            while (unchecked(u - r + m) < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }

    public double NextDouble()
    {
        long high = (long)Next(26) << 27;
        long low = Next(27);
        return (high + low) * (1.0 / (1L << 53));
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

    private static Flight F(string source, string destination, long price)
    {
        return new Flight(source, destination, price);
    }

    private static string Str(Itinerary? itinerary)
    {
        return itinerary == null ? "null" : itinerary.ToString();
    }

    private static bool Throws<T>(Action action) where T : Exception
    {
        try
        {
            action();
            return false;
        }
        catch (T)
        {
            return true;
        }
        catch (Exception)
        {
            return false;
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<Flight> flights = new List<Flight>
        {
            F("JFK", "ATL", 150), F("ATL", "SFO", 400), F("ORD", "LAX", 200), F("LAX", "DFW", 80),
            F("JFK", "HKG", 800), F("ATL", "ORD", 90), F("JFK", "LAX", 500),
        };
        Itinerary? result = CheapestFlightWithConnections.CheapestItinerary(flights, "JFK", "LAX", 3);
        Check(1, new Itinerary(440, new List<string> { "JFK", "ATL", "ORD", "LAX" }).Equals(result),
                "prompt example | Expected: 440 [JFK, ATL, ORD, LAX], Got: " + Str(result));

        result = CheapestFlightWithConnections.CheapestItinerary(flights, "JFK", "LAX", 1);
        Check(2, new Itinerary(500, new List<string> { "JFK", "LAX" }).Equals(result),
                "with only one connection allowed the 2-connection route is out, leaving the direct flight | Got: " + Str(result));

        result = CheapestFlightWithConnections.CheapestItinerary(flights, "JFK", "LAX", 0);
        Check(3, new Itinerary(500, new List<string> { "JFK", "LAX" }).Equals(result), "no connections: the direct flight | Got: " + Str(result));

        Check(4, new Itinerary(580, new List<string> { "JFK", "LAX", "DFW" }).Equals(CheapestFlightWithConnections.CheapestItinerary(flights, "JFK", "DFW", 1))
                        && new Itinerary(520, new List<string> { "JFK", "ATL", "ORD", "LAX", "DFW" }).Equals(CheapestFlightWithConnections.CheapestItinerary(flights, "JFK", "DFW", 3)),
                "the limit changes the answer: 580 via one connection, 520 with three");
        Check(5, CheapestFlightWithConnections.CheapestItinerary(flights, "DFW", "JFK", 5) == null && CheapestFlightWithConnections.CheapestItinerary(flights, "JFK", "XXX", 5) == null,
                "no route (wrong direction, unknown city)");
        Check(6, new Itinerary(0, new List<string> { "JFK" }).Equals(CheapestFlightWithConnections.CheapestItinerary(flights, "JFK", "JFK", 0)), "already there");

        StringWriter capture = new StringWriter();
        CheapestFlightWithConnections.PrintItinerary(flights, "JFK", "LAX", 3, capture);
        CheapestFlightWithConnections.PrintItinerary(flights, "LAX", "JFK", 3, capture);
        capture.Flush();
        string printed = capture.ToString();
        string printedEscaped = printed.Replace("\n", "\\n");
        Check(7, printed == "JFK -> ATL -> ORD -> LAX, costing $440\nNo journey from LAX to JFK with at most 3 connections\n",
                "the itinerary is printed in the prompt's style | Got: \"" + printedEscaped + "\"");

        int errors = 0;
        if (!Throws<ArgumentException>(() => CheapestFlightWithConnections.CheapestItinerary(flights, "JFK", "LAX", -1)))
        {
            errors++;
        }
        if (!Throws<ArgumentException>(() => CheapestFlightWithConnections.CheapestItinerary(new List<Flight> { F("A", "B", -5) }, "A", "B", 1)))
        {
            errors++;
        }
        Check(8, errors == 0, "negative k or negative prices raise IllegalArgumentException");

        JavaRandom rng = new JavaRandom(153);
        int bad = 0;
        int reachable = 0;
        int unreachable = 0;
        for (int round = 0; round < 1500; round++)
        {
            int cityCount = rng.NextInt(5) + 2;
            List<string> cities = new List<string>();
            for (int i = 0; i < cityCount; i++)
            {
                cities.Add(((char)(65 + i)).ToString());
            }
            List<Flight> data = new List<Flight>();
            int flightCount = rng.NextInt(13);
            for (int i = 0; i < flightCount; i++)
            {
                data.Add(F(cities[rng.NextInt(cityCount)], cities[rng.NextInt(cityCount)], rng.NextInt(21)));
            }
            string origin = cities[rng.NextInt(cityCount)];
            string destination = cities[rng.NextInt(cityCount)];
            int k = rng.NextInt(5);
            Itinerary? found = CheapestFlightWithConnections.CheapestItinerary(data, origin, destination, k);
            long? expected = CheapestFlightWithConnections.CheapestFareByEnumeration(data, origin, destination, k);
            if (expected != null)
            {
                reachable++;
            }
            else
            {
                unreachable++;
            }
            bool valid = true;
            if (found != null)
            {
                List<string> route = found.Route;
                long total = 0;
                bool realLegs = true;
                for (int i = 0; i + 1 < route.Count; i++)
                {
                    long cheapest = long.MaxValue;
                    foreach (Flight fl in data)
                    {
                        if (fl.Source == route[i] && fl.Destination == route[i + 1])
                        {
                            cheapest = Math.Min(cheapest, fl.Price);
                        }
                    }
                    if (cheapest == long.MaxValue)
                    {
                        realLegs = false;
                    }
                    else
                    {
                        total += cheapest;
                    }
                }
                valid = route[0] == origin && route[route.Count - 1] == destination
                        && route.Count - 1 <= k + 1 && realLegs && total == found.Price;
            }
            long? foundPrice = found == null ? (long?)null : found.Price;
            if (foundPrice != expected || !valid)
            {
                bad++;
            }
        }
        bool ok = bad == 0 && reachable > 200 && unreachable > 100;
        Check(9, ok, "1500 seeded random networks: the fare equals the exhaustive search, and the itinerary is made of real "
                + "flights within the limit that add up to it (" + reachable + " reachable, " + unreachable + " not) | Bad: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
