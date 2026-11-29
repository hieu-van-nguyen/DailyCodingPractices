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
 * (In Java a flight is {@code new Flight(source, destination, price)}.)
 */

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class CheapestFlightWithConnections {

    private CheapestFlightWithConnections() {
    }

    /** A direct flight (source_city, destination, price). */
    public record Flight(String source, String destination, long price) {
    }

    /** The cheapest fare and the cities visited, origin first. */
    public record Itinerary(long price, List<String> route) {
    }

    /**
     * A journey with at most k connections uses at most k + 1 flights (connections are the stops in between).
     * That makes it a shortest path with a limit on the number of edges, solved by Bellman-Ford run for exactly
     * k + 1 rounds: after round r, best[city] is the cheapest fare to reach that city using at most r flights,
     * and each round extends every route by one more flight, reading from the PREVIOUS round's table so a route
     * never gets an extra flight within a single round. Plain Dijkstra would be wrong here: the cheapest route
     * may exceed the limit, and a pricier one with fewer flights is the correct answer. Each city remembers the
     * flight (and previous city) that produced its best fare so the itinerary can be rebuilt.
     *
     * <p>Prices must not be negative ({@link IllegalArgumentException}, as for a negative k). Origin =
     * destination is a free trip of zero flights. Returns null if the destination cannot be reached within the
     * limit. If several itineraries tie, one of them is returned. Fares are summed with {@code Math.addExact}.
     *
     * <p>Time Complexity: O(k * F) for F flights, much better than enumerating routes
     * <p>Space Complexity: O(k * C) to keep each round's predecessors, C cities
     */
    public static Itinerary cheapestItinerary(List<Flight> flights, String origin, String destination, int k) {
        if (k < 0) {
            throw new IllegalArgumentException("k must not be negative");
        }
        for (Flight flight : flights) {
            if (flight.price() < 0) {
                throw new IllegalArgumentException("prices must not be negative");
            }
        }
        if (origin.equals(destination)) {
            return new Itinerary(0, List.of(origin));
        }

        Map<String, Long> best = new HashMap<>();
        best.put(origin, 0L);
        // history.get(r).get(city) = previous city on the best route using r + 1 flights
        List<Map<String, String>> history = new ArrayList<>();
        for (int round = 0; round <= k; round++) {
            Map<String, Long> updated = new HashMap<>(best);
            Map<String, String> cameFrom = new HashMap<>();
            for (Flight flight : flights) {
                Long sourceFare = best.get(flight.source());
                if (sourceFare == null) {
                    continue;
                }
                long candidate = Math.addExact(sourceFare, flight.price());
                Long current = updated.get(flight.destination());
                if (current == null || candidate < current) {
                    updated.put(flight.destination(), candidate);
                    cameFrom.put(flight.destination(), flight.source());
                }
            }
            best = updated;
            history.add(cameFrom);
        }

        if (!best.containsKey(destination)) {
            return null;
        }
        // Rebuild: walk backwards through the rounds, taking the round in which the city's fare last improved.
        List<String> route = new ArrayList<>();
        route.add(destination);
        String city = destination;
        int roundIndex = history.size() - 1;
        while (!city.equals(origin)) {
            while (!history.get(roundIndex).containsKey(city)) {
                roundIndex--;
            }
            city = history.get(roundIndex).get(city);
            roundIndex--;
            route.add(city);
        }
        Collections.reverse(route);
        return new Itinerary(best.get(destination), route);
    }

    /** Prints the cheapest itinerary and fare, as the prompt asks (to standard output). */
    public static void printItinerary(List<Flight> flights, String origin, String destination, int k) {
        printItinerary(flights, origin, destination, k, System.out);
    }

    /** Prints the cheapest itinerary and fare to the given stream, one line terminated by "\n". */
    public static void printItinerary(List<Flight> flights, String origin, String destination, int k, PrintStream out) {
        Itinerary result = cheapestItinerary(flights, origin, destination, k);
        if (result == null) {
            out.print("No journey from " + origin + " to " + destination + " with at most " + k + " connections\n");
        } else {
            out.print(String.join(" -> ", result.route()) + ", costing $" + result.price() + "\n");
        }
    }

    /**
     * Independent oracle: depth-first search over every walk of at most k + 1 flights. Returns the cheapest fare,
     * or null when the destination cannot be reached.
     */
    public static Long cheapestFareByEnumeration(List<Flight> flights, String origin, String destination, int k) {
        if (origin.equals(destination)) {
            return 0L;
        }
        Map<String, List<Flight>> outgoing = new HashMap<>();
        for (Flight flight : flights) {
            outgoing.computeIfAbsent(flight.source(), key -> new ArrayList<>()).add(flight);
        }
        Long[] best = {null};
        walk(outgoing, destination, k, origin, 0, 0, best);
        return best[0];
    }

    private static void walk(Map<String, List<Flight>> outgoing, String destination, int k, String city, long spent,
                             int flightsUsed, Long[] best) {
        if (city.equals(destination)) {
            if (best[0] == null || spent < best[0]) {
                best[0] = spent;
            }
            return;
        }
        if (flightsUsed == k + 1) {
            return;
        }
        for (Flight flight : outgoing.getOrDefault(city, List.of())) {
            walk(outgoing, destination, k, flight.destination(), spent + flight.price(), flightsUsed + 1, best);
        }
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static Flight f(String source, String destination, long price) {
        return new Flight(source, destination, price);
    }

    public static void main(String[] args) {
        List<Flight> flights = List.of(f("JFK", "ATL", 150), f("ATL", "SFO", 400), f("ORD", "LAX", 200), f("LAX", "DFW", 80),
                f("JFK", "HKG", 800), f("ATL", "ORD", 90), f("JFK", "LAX", 500));
        Itinerary result = cheapestItinerary(flights, "JFK", "LAX", 3);
        check(1, new Itinerary(440, List.of("JFK", "ATL", "ORD", "LAX")).equals(result),
                "prompt example | Expected: 440 [JFK, ATL, ORD, LAX], Got: " + result);

        result = cheapestItinerary(flights, "JFK", "LAX", 1);
        check(2, new Itinerary(500, List.of("JFK", "LAX")).equals(result),
                "with only one connection allowed the 2-connection route is out, leaving the direct flight | Got: " + result);

        result = cheapestItinerary(flights, "JFK", "LAX", 0);
        check(3, new Itinerary(500, List.of("JFK", "LAX")).equals(result), "no connections: the direct flight | Got: " + result);

        check(4, new Itinerary(580, List.of("JFK", "LAX", "DFW")).equals(cheapestItinerary(flights, "JFK", "DFW", 1))
                        && new Itinerary(520, List.of("JFK", "ATL", "ORD", "LAX", "DFW")).equals(cheapestItinerary(flights, "JFK", "DFW", 3)),
                "the limit changes the answer: 580 via one connection, 520 with three");
        check(5, cheapestItinerary(flights, "DFW", "JFK", 5) == null && cheapestItinerary(flights, "JFK", "XXX", 5) == null,
                "no route (wrong direction, unknown city)");
        check(6, new Itinerary(0, List.of("JFK")).equals(cheapestItinerary(flights, "JFK", "JFK", 0)), "already there");

        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        PrintStream capture = new PrintStream(buffer, true, StandardCharsets.UTF_8);
        printItinerary(flights, "JFK", "LAX", 3, capture);
        printItinerary(flights, "LAX", "JFK", 3, capture);
        capture.flush();
        String printed = buffer.toString(StandardCharsets.UTF_8);
        check(7, printed.equals("JFK -> ATL -> ORD -> LAX, costing $440\nNo journey from LAX to JFK with at most 3 connections\n"),
                "the itinerary is printed in the prompt's style | Got: \"" + printed.replace("\n", "\\n") + "\"");

        int errors = 0;
        try {
            cheapestItinerary(flights, "JFK", "LAX", -1);
            errors++;
        } catch (IllegalArgumentException e) {
            // expected
        }
        try {
            cheapestItinerary(List.of(f("A", "B", -5)), "A", "B", 1);
            errors++;
        } catch (IllegalArgumentException e) {
            // expected
        }
        check(8, errors == 0, "negative k or negative prices raise IllegalArgumentException");

        Random rng = new Random(153);
        int bad = 0;
        int reachable = 0;
        int unreachable = 0;
        for (int round = 0; round < 1500; round++) {
            int cityCount = rng.nextInt(5) + 2;
            List<String> cities = new ArrayList<>();
            for (int i = 0; i < cityCount; i++) {
                cities.add(String.valueOf((char) (65 + i)));
            }
            List<Flight> data = new ArrayList<>();
            int flightCount = rng.nextInt(13);
            for (int i = 0; i < flightCount; i++) {
                data.add(f(cities.get(rng.nextInt(cityCount)), cities.get(rng.nextInt(cityCount)), rng.nextInt(21)));
            }
            String origin = cities.get(rng.nextInt(cityCount));
            String destination = cities.get(rng.nextInt(cityCount));
            int k = rng.nextInt(5);
            Itinerary found = cheapestItinerary(data, origin, destination, k);
            Long expected = cheapestFareByEnumeration(data, origin, destination, k);
            if (expected != null) {
                reachable++;
            } else {
                unreachable++;
            }
            boolean valid = true;
            if (found != null) {
                List<String> route = found.route();
                long total = 0;
                boolean realLegs = true;
                for (int i = 0; i + 1 < route.size(); i++) {
                    long cheapest = Long.MAX_VALUE;
                    for (Flight fl : data) {
                        if (fl.source().equals(route.get(i)) && fl.destination().equals(route.get(i + 1))) {
                            cheapest = Math.min(cheapest, fl.price());
                        }
                    }
                    if (cheapest == Long.MAX_VALUE) {
                        realLegs = false;
                    } else {
                        total += cheapest;
                    }
                }
                valid = route.get(0).equals(origin) && route.get(route.size() - 1).equals(destination)
                        && route.size() - 1 <= k + 1 && realLegs && total == found.price();
            }
            Long foundPrice = found == null ? null : Long.valueOf(found.price());
            if (!java.util.Objects.equals(foundPrice, expected) || !valid) {
                bad++;
            }
        }
        boolean ok = bad == 0 && reachable > 200 && unreachable > 100;
        check(9, ok, "1500 seeded random networks: the fare equals the exhaustive search, and the itinerary is made of real "
                + "flights within the limit that add up to it (" + reachable + " reachable, " + unreachable + " not) | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
