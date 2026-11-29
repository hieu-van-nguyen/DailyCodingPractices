"""
This problem was asked by Airbnb.

You are given a huge list of airline ticket prices between different cities
around the world on a given day. These are all direct flights. Each element
in the list has the format (source_city, destination, price).

Consider a user who is willing to take up to k connections from their origin
city A to their destination B. Find the cheapest fare possible for this
journey and print the itinerary for that journey.

For example, our traveler wants to go from JFK to LAX with up to 3
connections, and our input flights are as follows:

[
    ('JFK', 'ATL', 150),
    ('ATL', 'SFO', 400),
    ('ORD', 'LAX', 200),
    ('LAX', 'DFW', 80),
    ('JFK', 'HKG', 800),
    ('ATL', 'ORD', 90),
    ('JFK', 'LAX', 500),
]

Due to some improbably low flight prices, the cheapest itinerary would be
JFK -> ATL -> ORD -> LAX, costing $440.
"""


def cheapest_itinerary(flights, origin, destination, k):
    """
    A journey with at most k connections uses at most k + 1 flights
    (connections are the stops in between). That makes it a shortest path
    with a limit on the number of edges, solved by Bellman-Ford run for
    exactly k + 1 rounds: after round r, best[city] is the cheapest fare to
    reach that city using at most r flights, and each round extends every
    route by one more flight, reading from the PREVIOUS round's table so a
    route never gets an extra flight within a single round. Plain Dijkstra
    would be wrong here: the cheapest route may exceed the limit, and a
    pricier one with fewer flights is the correct answer. Each city
    remembers the flight (and previous city) that produced its best fare so
    the itinerary can be rebuilt.

    Prices must not be negative. Origin = destination is a free trip of
    zero flights. Returns (price, [cities...]) or None if the destination
    cannot be reached within the limit. If several itineraries tie, one of
    them is returned.

    Time Complexity: O(k * F) for F flights, much better than enumerating routes
    Space Complexity: O(k * C) to keep each round's predecessors, C cities
    """
    if k < 0:
        raise ValueError("k must not be negative")
    if any(price < 0 for _, _, price in flights):
        raise ValueError("prices must not be negative")
    if origin == destination:
        return 0, [origin]

    best = {origin: 0}
    history = []                                   # history[r][city] = previous city on the best route using r + 1 flights
    for _ in range(k + 1):
        updated, came_from = dict(best), {}
        for source, target, price in flights:
            if source in best and best[source] + price < updated.get(target, float("inf")):
                updated[target] = best[source] + price
                came_from[target] = source
        best = updated
        history.append(came_from)

    if destination not in best:
        return None
    # Rebuild: walk backwards through the rounds, taking the round in which the city's fare last improved.
    route, city, round_index = [destination], destination, len(history) - 1
    while city != origin:
        while city not in history[round_index]:
            round_index -= 1
        city = history[round_index][city]
        round_index -= 1
        route.append(city)
    return best[destination], route[::-1]


def print_itinerary(flights, origin, destination, k):
    """Prints the cheapest itinerary and fare, as the prompt asks."""
    result = cheapest_itinerary(flights, origin, destination, k)
    if result is None:
        print(f"No journey from {origin} to {destination} with at most {k} connections")
    else:
        price, route = result
        print(" -> ".join(route) + f", costing ${price}")


def cheapest_fare_by_enumeration(flights, origin, destination, k):
    """Independent oracle: depth-first search over every walk of at most k + 1 flights."""
    if origin == destination:
        return 0
    outgoing = {}
    for source, target, price in flights:
        outgoing.setdefault(source, []).append((target, price))
    best = [None]

    def walk(city, spent, flights_used):
        if city == destination:
            if best[0] is None or spent < best[0]:
                best[0] = spent
            return
        if flights_used == k + 1:
            return
        for target, price in outgoing.get(city, []):
            walk(target, spent + price, flights_used + 1)

    walk(origin, 0, 0)
    return best[0]


# --- Test Suite ---

def run_tests():
    flights = [('JFK', 'ATL', 150), ('ATL', 'SFO', 400), ('ORD', 'LAX', 200), ('LAX', 'DFW', 80),
               ('JFK', 'HKG', 800), ('ATL', 'ORD', 90), ('JFK', 'LAX', 500)]
    result = cheapest_itinerary(flights, 'JFK', 'LAX', 3)
    print(f"Test 1: {'PASS' if result == (440, ['JFK', 'ATL', 'ORD', 'LAX']) else 'FAIL'} | prompt example | Expected: (440, ['JFK', 'ATL', 'ORD', 'LAX']), Got: {result}")

    result = cheapest_itinerary(flights, 'JFK', 'LAX', 1)
    print(f"Test 2: {'PASS' if result == (500, ['JFK', 'LAX']) else 'FAIL'} | with only one connection allowed the 2-connection route is out, leaving the direct flight | Got: {result}")

    result = cheapest_itinerary(flights, 'JFK', 'LAX', 0)
    print(f"Test 3: {'PASS' if result == (500, ['JFK', 'LAX']) else 'FAIL'} | no connections: the direct flight | Got: {result}")

    print(f"Test 4: {'PASS' if cheapest_itinerary(flights, 'JFK', 'DFW', 1) == (580, ['JFK', 'LAX', 'DFW']) and cheapest_itinerary(flights, 'JFK', 'DFW', 3) == (520, ['JFK', 'ATL', 'ORD', 'LAX', 'DFW']) else 'FAIL'} | the limit changes the answer: 580 via one connection, 520 with three")
    print(f"Test 5: {'PASS' if cheapest_itinerary(flights, 'DFW', 'JFK', 5) is None and cheapest_itinerary(flights, 'JFK', 'XXX', 5) is None else 'FAIL'} | no route (wrong direction, unknown city)")
    print(f"Test 6: {'PASS' if cheapest_itinerary(flights, 'JFK', 'JFK', 0) == (0, ['JFK']) else 'FAIL'} | already there")

    import io
    from contextlib import redirect_stdout
    buffer = io.StringIO()
    with redirect_stdout(buffer):
        print_itinerary(flights, 'JFK', 'LAX', 3)
        print_itinerary(flights, 'LAX', 'JFK', 3)
    ok = buffer.getvalue() == "JFK -> ATL -> ORD -> LAX, costing $440\nNo journey from LAX to JFK with at most 3 connections\n"
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | the itinerary is printed in the prompt's style | Got: {buffer.getvalue()!r}")

    errors = []
    for action in (lambda: cheapest_itinerary(flights, 'JFK', 'LAX', -1), lambda: cheapest_itinerary([('A', 'B', -5)], 'A', 'B', 1)):
        try:
            action()
            errors.append("accepted")
        except ValueError:
            pass
    print(f"Test 8: {'PASS' if not errors else 'FAIL'} | negative k or negative prices raise ValueError")

    import random
    rng = random.Random(153)
    bad, reachable, unreachable = [], 0, 0
    for _ in range(1500):
        cities = [chr(65 + i) for i in range(rng.randint(2, 6))]
        data = [(rng.choice(cities), rng.choice(cities), rng.randint(0, 20)) for _ in range(rng.randint(0, 12))]
        origin, destination, k = rng.choice(cities), rng.choice(cities), rng.randint(0, 4)
        result = cheapest_itinerary(data, origin, destination, k)
        expected = cheapest_fare_by_enumeration(data, origin, destination, k)
        reachable += expected is not None
        unreachable += expected is None
        valid = True
        if result is not None:
            price, route = result
            legs = list(zip(route, route[1:]))
            valid = (route[0] == origin and route[-1] == destination and len(legs) <= k + 1
                     and sum(min((p for s, t, p in data if (s, t) == leg), default=float("inf")) for leg in legs) == price)
        if (result[0] if result else None) != expected or not valid:
            bad.append((data, origin, destination, k, result))
    ok = not bad and reachable > 200 and unreachable > 100
    print(f"Test 9: {'PASS' if ok else 'FAIL'} | 1500 seeded random networks: the fare equals the exhaustive search, and the itinerary is made of real flights within the limit that add up to it ({reachable} reachable, {unreachable} not) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
