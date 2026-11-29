"""
This problem was asked by Spotify.

You have access to ranked lists of songs for various users. Each song is
represented as an integer, and more preferred songs appear earlier in each
list. For example, the list [4, 1, 7] indicates that a user likes song 4 the
best, followed by songs 1 and 7.

Given a set of these ranked lists, interleave them to create a playlist that
satisfies everyone's priorities.

For example, suppose your input is {[1, 7, 3], [2, 1, 6, 7, 9], [3, 9, 5]}. In
this case a satisfactory playlist could be [2, 1, 6, 7, 3, 9, 5]
"""

import heapq


def build_playlist(ranked_lists):
    """
    A playlist satisfies everyone when, for every user, their songs appear
    in the playlist in the same relative order as in their list. That is a
    topological ordering problem: each consecutive pair (a, b) in a list is
    an edge a -> b ("a before b"), and consecutive pairs are enough because
    the order is transitive.
      1. Build the edge set and the in-degrees (duplicate edges from
         different users are counted once).
      2. Kahn's algorithm: repeatedly emit a song with no unmet
         predecessor. A min-heap picks the smallest song number among the
         ready ones, so the answer is deterministic and is the
         lexicographically smallest valid playlist. For the prompt example it
         is exactly [2, 1, 6, 7, 3, 9, 5].
      3. If songs remain when no song is ready, the users disagree in a
         cycle (one wants a before b, another b before a, possibly through
         other songs): no playlist exists, so ValueError.
    Every song appears once in the playlist, including songs liked by only
    one user. A list that repeats a song cannot be ranked and raises
    ValueError. Songs are integers (they need an ordering for the tie-break).

    Time Complexity: O(S log S + L) for S distinct songs and L total list length
    Space Complexity: O(S + L)
    """
    successors = {}
    in_degree = {}
    for ranking in ranked_lists:
        if len(set(ranking)) != len(ranking):
            raise ValueError(f"a ranked list repeats a song: {list(ranking)}")
        for song in ranking:
            successors.setdefault(song, set())
            in_degree.setdefault(song, 0)
        for earlier, later in zip(ranking, ranking[1:]):
            if later not in successors[earlier]:
                successors[earlier].add(later)
                in_degree[later] += 1

    ready = [song for song, degree in in_degree.items() if degree == 0]
    heapq.heapify(ready)
    playlist = []
    while ready:
        song = heapq.heappop(ready)
        playlist.append(song)
        for later in successors[song]:
            in_degree[later] -= 1
            if in_degree[later] == 0:
                heapq.heappush(ready, later)
    if len(playlist) != len(in_degree):
        raise ValueError("the ranked lists contradict each other: no playlist satisfies everyone")
    return playlist


def satisfies_everyone(playlist, ranked_lists):
    """True if the playlist holds every song once and keeps each user's songs in their order."""
    songs = {song for ranking in ranked_lists for song in ranking}
    if len(playlist) != len(set(playlist)) or set(playlist) != songs:
        return False
    position = {song: index for index, song in enumerate(playlist)}
    return all(position[a] < position[b] for ranking in ranked_lists for a, b in zip(ranking, ranking[1:]))


def best_playlist_by_brute_force(ranked_lists):
    """Independent oracle: the lexicographically smallest permutation of the songs that satisfies everyone, or None."""
    from itertools import permutations
    songs = sorted({song for ranking in ranked_lists for song in ranking})
    for candidate in permutations(songs):
        if satisfies_everyone(list(candidate), ranked_lists):
            return list(candidate)
    return None


# --- Test Suite ---

def run_tests():
    lists = [[1, 7, 3], [2, 1, 6, 7, 9], [3, 9, 5]]
    result = build_playlist(lists)
    print(f"Test 1: {'PASS' if result == [2, 1, 6, 7, 3, 9, 5] and satisfies_everyone(result, lists) else 'FAIL'} | prompt example | Expected: [2, 1, 6, 7, 3, 9, 5], Got: {result}")

    print(f"Test 2: {'PASS' if satisfies_everyone([2, 1, 6, 7, 3, 9, 5], lists) and not satisfies_everyone([1, 2, 6, 7, 3, 9, 5], lists) and not satisfies_everyone([2, 1, 6, 7, 3, 9], lists) else 'FAIL'} | sanity check of the validator itself (the prompt's playlist is valid; swapping 2 and 1 breaks the second list; dropping 5 loses a song)")

    test_cases = [
        ([], []),
        ([[]], []),
        ([[4, 1, 7]], [4, 1, 7]),
        ([[3, 2, 1], [5, 4]], [3, 2, 1, 5, 4]),       # independent lists: smallest ready song first
        ([[1, 2], [1, 2]], [1, 2]),                    # identical users
        ([[1, 3], [2, 3]], [1, 2, 3]),
        ([[3, 1], [3, 2]], [3, 1, 2]),
        ([[9], [8], [7]], [7, 8, 9]),
        ([[1, 2, 3], [3, 4], [2, 4]], [1, 2, 3, 4]),
    ]
    test_number = 2
    for ranked, expected in test_cases:
        test_number += 1
        result = build_playlist(ranked)
        print(f"Test {test_number}: {'PASS' if result == expected == (best_playlist_by_brute_force(ranked) or []) else 'FAIL'} | {ranked} | Expected: {expected}, Got: {result}")

    conflicts = [[[1, 2], [2, 1]], [[1, 2], [2, 3], [3, 1]], [[1, 2, 3], [3, 1]], [[1, 1]], [[1, 2, 1]]]
    test_number += 1
    accepted = []
    for ranked in conflicts:
        try:
            build_playlist(ranked)
            accepted.append(ranked)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not accepted else 'FAIL'} | contradicting users (direct, three-way and long cycles) and a list that repeats a song raise ValueError | Accepted: {accepted}")

    import random
    test_number += 1
    rng = random.Random(164)
    bad, solved, impossible = [], 0, 0
    for _ in range(1200):
        universe = rng.sample(range(1, 30), rng.randint(1, 7))
        if rng.random() < 0.6:
            hidden = universe[:]
            rng.shuffle(hidden)                                    # users' tastes are consistent with one hidden order
            ranked = [[s for s in hidden if rng.random() < 0.6] for _ in range(rng.randint(1, 4))]
        else:
            ranked = [rng.sample(universe, rng.randint(0, len(universe))) for _ in range(rng.randint(1, 4))]
        expected = best_playlist_by_brute_force(ranked)
        try:
            result = build_playlist(ranked)
        except ValueError:
            result = None
        if result != expected:
            bad.append(ranked)
        solved += result is not None and len(result) > 0
        impossible += result is None
    ok = not bad and solved > 300 and impossible > 100
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 1200 seeded random inputs ({solved} solvable, {impossible} contradictory): result and failure both equal the lexicographically smallest valid permutation from brute force | Bad: {bad[:1]}")

    test_number += 1
    n = 50_000
    ranked = [list(range(0, n, 2)), list(range(1, n, 2)), [0, 1], [n - 2, n - 1]]
    result = build_playlist(ranked)
    print(f"Test {test_number}: {'PASS' if len(result) == n and satisfies_everyone(result, ranked) else 'FAIL'} | {n} songs across four lists in near-linear time, result satisfies everyone")


if __name__ == "__main__":
    run_tests()
