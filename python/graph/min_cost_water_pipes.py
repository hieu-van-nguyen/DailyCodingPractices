"""
This problem was asked by Samsung.

A group of houses is connected to the main water plant by means of a set of
pipes. A house can either be connected by a set of pipes extending directly
to the plant, or indirectly by a pipe to a nearby house which is otherwise
connected.

For example, here is a possible configuration, where A, B, and C are
houses, and arrows represent pipes:

A <--> B <--> C <--> plant

Each pipe has an associated cost, which the utility company would like to
minimize. Given an undirected graph of pipe connections, return the lowest
cost configuration of pipes such that each house has access to water.

In the following setup, for example, we can remove all but the pipes from
plant to A, plant to B, and B to C, for a total cost of 16.

pipes = {
    'plant': {'A': 1, 'B': 5, 'C': 20},
    'A': {'C': 15},
    'B': {'C': 10},
    'C': {}
}
"""

import heapq


def min_cost_pipes(pipes, plant="plant"):
    """
    Every house must be connected, directly or through other houses, to
    the plant using the cheapest possible set of pipes: a minimum spanning
    tree of the pipe graph (a cheapest connected set never contains a
    cycle, since any pipe on a cycle could be dropped). Prim's algorithm
    grows it from the plant: keep a min-heap of pipes leaving the connected
    part, and repeatedly add the cheapest pipe that reaches a new house.

    `pipes` is {place: {other place: cost}}; each pipe is undirected, so it
    may be listed from either end or both (if the two listings disagree,
    the cheaper one is used). Houses that only appear as someone's
    neighbour are included. Costs must not be negative.

    Returns (total cost, list of the chosen pipes as (a, b, cost)). Raises
    ValueError if `plant` is not in the graph, a cost is negative, or some
    house cannot be reached from the plant.

    Time Complexity: O(E log V)
    Space Complexity: O(V + E)
    """
    adjacency = {}
    for a, neighbours in pipes.items():
        adjacency.setdefault(a, {})
        for b, cost in neighbours.items():
            if cost < 0:
                raise ValueError("pipe costs must not be negative")
            adjacency.setdefault(b, {})
            for x, y in ((a, b), (b, a)):
                if y not in adjacency[x] or cost < adjacency[x][y]:
                    adjacency[x][y] = cost
    if plant not in adjacency:
        raise ValueError(f"{plant!r} is not in the pipe graph")

    connected = {plant}
    heap = [(cost, repr(plant), repr(other), plant, other) for other, cost in adjacency[plant].items()]
    heapq.heapify(heap)
    chosen, total = [], 0
    while heap and len(connected) < len(adjacency):
        cost, _, _, a, b = heapq.heappop(heap)
        if b in connected:
            continue
        connected.add(b)
        chosen.append((a, b, cost))
        total += cost
        for other, next_cost in adjacency[b].items():
            if other not in connected:
                heapq.heappush(heap, (next_cost, repr(b), repr(other), b, other))

    if len(connected) < len(adjacency):
        raise ValueError(f"houses {sorted(map(repr, set(adjacency) - connected))} cannot be reached from the plant")
    return total, chosen


def min_cost_pipes_brute_force(pipes, plant="plant"):
    """Independent oracle: try every subset of pipes and keep the cheapest one that connects everything."""
    edges = {}
    for a, neighbours in pipes.items():
        for b, cost in neighbours.items():
            key = frozenset((a, b))
            edges[key] = min(cost, edges.get(key, cost))
    nodes = {plant} | {x for a, ns in pipes.items() for x in (a, *ns)}
    edge_list = list(edges.items())
    best = None
    for mask in range(1 << len(edge_list)):
        picked = [edge_list[i] for i in range(len(edge_list)) if mask >> i & 1]
        cost = sum(c for _, c in picked)
        if best is not None and cost >= best:
            continue
        reached, frontier = {plant}, [plant]
        while frontier:
            here = frontier.pop()
            for key, _ in picked:
                if here in key:
                    (there,) = key - {here} if len(key) == 2 else (here,)
                    if there not in reached:
                        reached.add(there)
                        frontier.append(there)
        if reached >= nodes:
            best = cost
    return best


# --- Test Suite ---

def run_tests():
    pipes = {"plant": {"A": 1, "B": 5, "C": 20}, "A": {"C": 15}, "B": {"C": 10}, "C": {}}
    cost, chosen = min_cost_pipes(pipes)
    pairs = {frozenset((a, b)) for a, b, _ in chosen}
    print(f"Test 1: {'PASS' if cost == 16 else 'FAIL'} | prompt example | Expected: 16, Got: {cost}")
    print(f"Test 2: {'PASS' if pairs == {frozenset(('plant', 'A')), frozenset(('plant', 'B')), frozenset(('B', 'C'))} else 'FAIL'} | the pipes kept are plant-A, plant-B and B-C | Got: {chosen}")

    cost, chosen = min_cost_pipes({"plant": {}})
    print(f"Test 3: {'PASS' if cost == 0 and chosen == [] else 'FAIL'} | no houses: nothing to lay")

    cost, _ = min_cost_pipes({"plant": {"A": 4}})
    print(f"Test 4: {'PASS' if cost == 4 else 'FAIL'} | one house | Got: {cost}")

    cost, _ = min_cost_pipes({"plant": {"A": 3}, "B": {"A": 2}})
    print(f"Test 5: {'PASS' if cost == 5 else 'FAIL'} | pipes may be listed from the house's side | Got: {cost}")

    cost, _ = min_cost_pipes({"plant": {"A": 3}, "A": {"plant": 7}})
    print(f"Test 6: {'PASS' if cost == 3 else 'FAIL'} | a pipe listed twice with different costs uses the cheaper | Got: {cost}")

    cost, _ = min_cost_pipes({"plant": {"A": 0, "B": 0}, "A": {"B": 0}})
    print(f"Test 7: {'PASS' if cost == 0 else 'FAIL'} | free pipes | Got: {cost}")

    cost, chosen = min_cost_pipes({"p": {"A": 1, "B": 1, "C": 1}, "A": {"B": 1}, "B": {"C": 1}}, plant="p")
    print(f"Test 8: {'PASS' if cost == 3 and len(chosen) == 3 else 'FAIL'} | a different plant name, with ties | Got: {cost}")

    errors = []
    for name, data, plant in (
        ("house not reachable", {"plant": {"A": 1}, "B": {"C": 1}}, "plant"),
        ("no plant", {"A": {"B": 1}}, "plant"),
        ("negative cost", {"plant": {"A": -1}}, "plant"),
    ):
        try:
            min_cost_pipes(data, plant)
            errors.append(name)
        except ValueError:
            pass
    print(f"Test 9: {'PASS' if not errors else 'FAIL'} | unreachable houses, a missing plant and negative costs raise ValueError | Accepted: {errors}")

    import random
    rng = random.Random(116)
    bad, checked = [], 0
    for _ in range(500):
        names = ["plant"] + [chr(65 + i) for i in range(rng.randint(0, 5))]
        data = {n: {} for n in names}
        for _ in range(rng.randint(0, 9)):
            a, b = rng.sample(names, 2) if len(names) > 1 else (None, None)
            if a is not None:
                data[a][b] = rng.randint(0, 9)
        expected = min_cost_pipes_brute_force(data)
        try:
            cost, chosen = min_cost_pipes(data)
        except ValueError:
            cost, chosen = None, None
        checked += cost is not None
        if cost != expected:
            bad.append(data)
        elif cost is not None and (len(chosen) != len(names) - 1 or sum(c for _, _, c in chosen) != cost):
            bad.append(data)
    ok = not bad and checked > 100
    print(f"Test 10: {'PASS' if ok else 'FAIL'} | 500 seeded random networks match trying every subset of pipes, including which are disconnected ({checked} connected) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
