/*
 * This problem was asked by LinkedIn.
 *
 * A wall consists of several rows of bricks of various integer lengths and
 * uniform height. Your goal is to find a vertical line going from the top to
 * the bottom of the wall that cuts through the fewest number of bricks. If
 * the line goes through the edge between two bricks, this does not count as a
 * cut.
 *
 * For example, suppose the input is as follows, where values in each row
 * represent the lengths of bricks in that row:
 *
 * [[3, 5, 1, 1],
 *  [2, 3, 3, 2],
 *  [5, 5],
 *  [4, 4, 2],
 *  [1, 3, 3, 3],
 *  [1, 1, 6, 1, 1]]
 *
 * The best we can we do here is to draw a line after the eighth brick, which
 * will only require cutting through the bricks in the third and fifth row.
 *
 * Given an input consisting of brick lengths for each row such as the one
 * above, return the fewest number of bricks that must be cut to create a
 * vertical line.
 */

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class LeastBricksCut {

    private LeastBricksCut() {
    }

    /**
     * A line at position x avoids cutting a row exactly when x is a brick boundary in that row. So count, for
     * every position, how many rows have a boundary there (the running sum of the brick lengths) and pick the
     * position with the most; every other row is cut once: answer = number of rows - max boundary count.
     * The wall's two outer edges are not allowed: the line must run inside the wall, so the last boundary of
     * each row (the wall's right edge) is left out. With no interior boundary at all, every row is cut.
     *
     * <p>(The prompt's "after the eighth brick" means the line at position 8, eight length units from the left,
     * not after the eighth brick.)
     *
     * <p>Every row must have the same total length and positive brick lengths, otherwise
     * {@link IllegalArgumentException}. An empty wall needs no cuts. Positions are summed as longs.
     *
     * <p>Time Complexity: O(total number of bricks)
     * <p>Space Complexity: O(number of distinct boundary positions)
     */
    public static int fewestBricksCut(List<List<Integer>> wall) {
        if (wall.isEmpty()) {
            return 0;
        }
        Long width = null;
        for (List<Integer> row : wall) {
            if (row.isEmpty()) {
                throw new IllegalArgumentException("rows must be non-empty, equal in total length, with positive bricks");
            }
            long total = 0;
            for (int brick : row) {
                if (brick <= 0) {
                    throw new IllegalArgumentException("rows must be non-empty, equal in total length, with positive bricks");
                }
                total += brick;
            }
            if (width == null) {
                width = total;
            } else if (width != total) {
                throw new IllegalArgumentException("rows must be non-empty, equal in total length, with positive bricks");
            }
        }

        Map<Long, Integer> boundaries = new HashMap<>();
        int mostShared = 0;
        for (List<Integer> row : wall) {
            long position = 0;
            for (int i = 0; i < row.size() - 1; i++) {
                position += row.get(i);
                int count = boundaries.merge(position, 1, Integer::sum);
                mostShared = Math.max(mostShared, count);
            }
        }
        return wall.size() - mostShared;
    }

    /** Independent oracle: try every integer position and count the rows in which it falls strictly inside a brick. */
    public static int fewestBricksCutBruteForce(List<List<Integer>> wall) {
        if (wall.isEmpty()) {
            return 0;
        }
        long width = 0;
        for (int brick : wall.get(0)) {
            width += brick;
        }
        int best = wall.size();
        for (long x = 1; x < width; x++) {
            int cuts = 0;
            for (List<Integer> row : wall) {
                long start = 0;
                for (int brick : row) {
                    if (start < x && x < start + brick) {
                        cuts++;
                    }
                    start += brick;
                }
            }
            best = Math.min(best, cuts);
        }
        return best;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static List<List<Integer>> wall(int[]... rows) {
        List<List<Integer>> result = new ArrayList<>();
        for (int[] row : rows) {
            List<Integer> bricks = new ArrayList<>();
            for (int brick : row) {
                bricks.add(brick);
            }
            result.add(bricks);
        }
        return result;
    }

    public static void main(String[] args) {
        List<List<Integer>> promptWall = wall(new int[]{3, 5, 1, 1}, new int[]{2, 3, 3, 2}, new int[]{5, 5}, new int[]{4, 4, 2},
                new int[]{1, 3, 3, 3}, new int[]{1, 1, 6, 1, 1});
        int result = fewestBricksCut(promptWall);
        check(1, result == 2, "prompt example: the line at position 8 cuts only rows 3 and 5 | Expected: 2, Got: " + result);

        String[] names = {"empty wall", "one row of bricks: cut at any joint", "one brick per row: every row is cut",
            "single unit-wide column", "all rows share a boundary", "no shared boundary", "two rows, one joint in common",
            "whole-wall edges do not count as a free line"};
        List<List<List<Integer>>> walls = List.of(
                wall(),
                wall(new int[]{1, 2, 3}),
                wall(new int[]{6}, new int[]{6}, new int[]{6}),
                wall(new int[]{1}, new int[]{1}),
                wall(new int[]{2, 2}, new int[]{2, 2}, new int[]{2, 2}),
                wall(new int[]{1, 3}, new int[]{3, 1}, new int[]{2, 2}),
                wall(new int[]{1, 2, 1}, new int[]{2, 2}),
                wall(new int[]{4}, new int[]{1, 3}));
        int[] expecteds = {0, 0, 3, 2, 0, 2, 1, 1};
        int number = 1;
        for (int i = 0; i < names.length; i++) {
            number++;
            result = fewestBricksCut(walls.get(i));
            check(number, result == expecteds[i], names[i] + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        List<List<List<Integer>>> invalid = List.of(
                wall(new int[]{1, 2}, new int[]{4}),
                wall(new int[]{0, 3}, new int[]{3}),
                wall(new int[]{}),
                wall(new int[]{-1, 4}, new int[]{3}));
        int accepted = 0;
        for (List<List<Integer>> bad : invalid) {
            try {
                fewestBricksCut(bad);
                accepted++;
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(number, accepted == 0, "uneven rows, non-positive bricks and empty rows raise IllegalArgumentException | Accepted: " + accepted);

        number++;
        Random rng = new Random(104);
        int bad = 0;
        for (int round = 0; round < 600; round++) {
            int width = rng.nextInt(12) + 1;
            int rowCount = rng.nextInt(6) + 1;
            List<List<Integer>> random = new ArrayList<>();
            for (int r = 0; r < rowCount; r++) {
                List<Integer> row = new ArrayList<>();
                int remaining = width;
                while (remaining > 0) {
                    int brick = rng.nextInt(remaining) + 1;
                    row.add(brick);
                    remaining -= brick;
                }
                random.add(row);
            }
            if (fewestBricksCut(random) != fewestBricksCutBruteForce(random)) {
                bad++;
            }
        }
        check(number, bad == 0, "600 seeded random walls match trying every position | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
