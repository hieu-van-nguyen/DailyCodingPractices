/*
 * This problem was asked by Google.
 *
 * You are writing an AI for a 2D map game. You are somewhere in a 2D grid, and there are coins strewn about over the map.
 *
 * Given the position of all the coins and your current position, find the closest coin to you in terms of Manhattan distance. That is, you can move around up, down, left, and right, but not diagonally. If there are multiple possible closest coins, return any of them.
 *
 * For example, given the following map, where you are x, coins are o, and empty spaces are . (top left is 0, 0):
 *
 * ---------------------
 * | . | . | x | . | o |
 * ---------------------
 * | o | . | . | . | . |
 * ---------------------
 * | o | . | . | . | o |
 * ---------------------
 * | . | . | o | . | . |
 * ---------------------
 * return (0, 4), since that coin is closest. This map would be represented in our question as:
 *
 * Our position: (0, 2)
 * Coins: [(0, 4), (1, 0), (2, 0), (3, 2)]
 *
 * (In Java a position or coin is an int[] {row, column}.)
 */

import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.Random;
import java.util.Set;

public final class ClosestCoin {

    private ClosestCoin() {
    }

    /**
     * One pass computing |row difference| + |column difference| to every coin and keeping the smallest. With no
     * obstacles on the map the walking distance up, down, left and right equals the Manhattan distance, so
     * nothing more is needed. Ties go to the coin that appears first in the array (the prompt allows any).
     * Returns null when there are no coins. Distances are computed in long arithmetic, so extreme int
     * coordinates cannot overflow.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static int[] closestCoin(int[] position, int[][] coins) {
        int[] best = null;
        long bestDistance = 0;
        for (int[] coin : coins) {
            long distance = Math.abs((long) coin[0] - position[0]) + Math.abs((long) coin[1] - position[1]);
            if (best == null || distance < bestDistance) {
                best = coin;
                bestDistance = distance;
            }
        }
        return best;
    }

    /**
     * Independent oracle: breadth-first search over a size x size open grid using only up/down/left/right steps.
     * Returns the number of steps, or -1 (Python's None) when the target is not reachable.
     */
    public static int walkingDistance(int[] start, int[] target, int size) {
        int[][] dist = new int[size][size];
        for (int[] row : dist) {
            Arrays.fill(row, -1);
        }
        dist[start[0]][start[1]] = 0;
        ArrayDeque<int[]> queue = new ArrayDeque<>();
        queue.add(start);
        int[][] steps = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            if (cell[0] == target[0] && cell[1] == target[1]) {
                return dist[cell[0]][cell[1]];
            }
            for (int[] step : steps) {
                int row = cell[0] + step[0];
                int col = cell[1] + step[1];
                if (row >= 0 && row < size && col >= 0 && col < size && dist[row][col] < 0) {
                    dist[row][col] = dist[cell[0]][cell[1]] + 1;
                    queue.add(new int[]{row, col});
                }
            }
        }
        return -1;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String show(int[] point) {
        return point == null ? "null" : "(" + point[0] + ", " + point[1] + ")";
    }

    public static void main(String[] args) {
        int[] result = closestCoin(new int[]{0, 2}, new int[][]{{0, 4}, {1, 0}, {2, 0}, {3, 2}});
        check(1, Arrays.equals(result, new int[]{0, 4}), "prompt example | Expected: (0, 4), Got: " + show(result));

        int[][] positions = {{0, 0}, {0, 0}, {2, 2}, {0, 0}, {0, 0}, {5, 5}, {0, 0}};
        int[][][] coinSets = {
            {},
            {{5, 5}},
            {{2, 2}, {0, 0}},                       // standing on a coin
            {{3, 0}, {0, 2}, {1, 0}},
            {{0, 3}, {3, 0}},                       // tie: the first one listed
            {{0, 5}, {5, 0}, {9, 9}, {6, 6}},
            {{-1, -1}, {4, 4}},                     // negative coordinates are fine
        };
        int[][] expecteds = {null, {5, 5}, {2, 2}, {1, 0}, {0, 3}, {6, 6}, {-1, -1}};
        int number = 1;
        for (int i = 0; i < positions.length; i++) {
            number++;
            result = closestCoin(positions[i], coinSets[i]);
            check(number, Arrays.equals(result, expecteds[i]), "from " + show(positions[i]) + ", " + coinSets[i].length
                    + " coins | Expected: " + show(expecteds[i]) + ", Got: " + show(result));
        }

        number++;
        Random rng = new Random(182);
        int bad = 0;
        for (int round = 0; round < 500; round++) {
            int size = rng.nextInt(8) + 2;
            Set<Integer> cells = new LinkedHashSet<>();
            int count = rng.nextInt(8) + 1;
            for (int i = 0; i < count; i++) {
                cells.add(rng.nextInt(size) * size + rng.nextInt(size));
            }
            int[][] coins = new int[cells.size()][];
            int idx = 0;
            for (int cell : cells) {
                coins[idx++] = new int[]{cell / size, cell % size};
            }
            int[] position = {rng.nextInt(size), rng.nextInt(size)};
            int[] found = closestCoin(position, coins);
            int best = Integer.MAX_VALUE;
            for (int[] coin : coins) {
                best = Math.min(best, walkingDistance(position, coin, size));
            }
            boolean isCoin = false;
            for (int[] coin : coins) {
                isCoin |= Arrays.equals(coin, found);
            }
            if (!isCoin || walkingDistance(position, found, size) != best) {
                bad++;
            }
        }
        check(number, bad == 0, "500 seeded random maps: the coin returned is a coin at the true walking distance minimum "
                + "(checked by breadth-first search) | Bad: " + bad);

        number++;
        int[][] many = new int[200_000][];
        for (int i = 1; i <= many.length; i++) {
            many[i - 1] = new int[]{i, -i};
        }
        check(number, Arrays.equals(closestCoin(new int[]{0, 0}, many), new int[]{1, -1}), "200000 coins in a single pass");

        number++;
        result = closestCoin(new int[]{Integer.MIN_VALUE, Integer.MIN_VALUE},
                new int[][]{{Integer.MAX_VALUE, Integer.MAX_VALUE}, {0, 0}});
        check(number, Arrays.equals(result, new int[]{0, 0}), "extreme int coordinates: distances are computed as longs without overflow | Got: " + show(result));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
