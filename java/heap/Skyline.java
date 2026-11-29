/*
 * This problem was asked by VMware.
 *
 * The skyline of a city is composed of several buildings of various widths
 * and heights, possibly overlapping one another when viewed from a distance.
 * We can represent the buildings using an array of (left, right, height)
 * tuples, which tell us where on an imaginary x-axis a building begins and
 * ends, and how tall it is. The skyline itself can be described by a list of
 * (x, height) tuples, giving the locations at which the height visible to a
 * distant observer changes, and each new height.
 *
 * Given an array of buildings as described above, create a function that
 * returns the skyline.
 *
 * For example, suppose the input consists of the buildings [(0, 15, 3), (4,
 * 11, 5), (19, 23, 4)]. In aggregate, these buildings would create a skyline
 * that looks like the one below.
 *
 *      ______
 *     |      |        ___
 *  ___|      |___    |   |
 * |   |   B  |   |   | C |
 * | A |      | A |   |   |
 * |   |      |   |   |   |
 * ------------------------
 *
 * As a result, your function should return [(0, 3), (4, 5), (11, 3), (15, 0),
 * (19, 4), (23, 0)]
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.PriorityQueue;
import java.util.Random;
import java.util.TreeSet;

public final class Skyline {

    private Skyline() {
    }

    /**
     * Sweep line from left to right over the x coordinates where something can change (every building's left and
     * right edge), keeping a max-heap of the buildings that have started. At each x:
     * <ol>
     * <li>add every building starting at or before x;</li>
     * <li>discard buildings from the top of the heap that have already ended (right <= x). Buildings buried below
     * the top are removed lazily, only when they surface;</li>
     * <li>the visible height is the top of the heap, or 0 if it is empty.</li>
     * </ol>
     * Emit {x, height} whenever the height differs from the previous one, so equal heights next to each other
     * (even from different buildings) do not produce a spurious point. The skyline starts at ground level and
     * always ends with a point at height 0.
     *
     * <p>Buildings are {left, right, height} triples spanning [left, right) with left < right and height > 0
     * (otherwise IllegalArgumentException; a NaN is rejected too); coordinates and heights are doubles, so
     * integer and floating-point inputs both work. The input is not modified.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static List<double[]> getSkyline(double[][] buildings) {
        for (double[] b : buildings) {
            if (!(b[0] < b[1]) || !(b[2] > 0)) {
                throw new IllegalArgumentException("invalid building " + Arrays.toString(b));
            }
        }

        double[][] ordered = buildings.clone();
        Arrays.sort(ordered, Comparator.<double[]>comparingDouble(b -> b[0]).thenComparingDouble(b -> b[1])
                .thenComparingDouble(b -> b[2]));
        TreeSet<Double> xs = new TreeSet<>();
        for (double[] b : ordered) {
            xs.add(b[0] + 0.0);                  // + 0.0 turns -0.0 into 0.0 so both zeros are one coordinate
            xs.add(b[1] + 0.0);
        }

        List<double[]> skyline = new ArrayList<>();
        // Tallest first; among equal heights the one ending first.
        PriorityQueue<double[]> heap = new PriorityQueue<>(
                Comparator.<double[]>comparingDouble(b -> -b[2]).thenComparingDouble(b -> b[1]));
        int index = 0;
        double previous = 0;
        for (double x : xs) {
            while (index < ordered.length && ordered[index][0] <= x) {
                heap.add(ordered[index]);
                index++;
            }
            while (!heap.isEmpty() && heap.peek()[1] <= x) {
                heap.poll();
            }
            double current = heap.isEmpty() ? 0 : heap.peek()[2];
            if (current != previous) {
                skyline.add(new double[]{x, current});
                previous = current;
            }
        }
        return skyline;
    }

    /**
     * Independent oracle for integer coordinates: compute the visible height of every unit column directly, then
     * list the columns where it changes.
     */
    public static List<double[]> getSkylineByColumns(double[][] buildings) {
        List<double[]> skyline = new ArrayList<>();
        if (buildings.length == 0) {
            return skyline;
        }
        long low = Long.MAX_VALUE;
        long high = Long.MIN_VALUE;
        for (double[] b : buildings) {
            low = Math.min(low, (long) b[0]);
            high = Math.max(high, (long) b[1]);
        }
        double previous = 0;
        for (long x = low; x <= high; x++) {
            double current = 0;
            for (double[] b : buildings) {
                if (b[0] <= x && x < b[1]) {
                    current = Math.max(current, b[2]);
                }
            }
            if (current != previous) {
                skyline.add(new double[]{x, current});
                previous = current;
            }
        }
        return skyline;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean same(List<double[]> actual, double[][] expected) {
        return Arrays.deepEquals(actual.toArray(new double[0][]), expected);
    }

    private static String show(List<double[]> points) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < points.size(); i++) {
            if (i > 0) {
                sb.append(", ");
            }
            sb.append(fmt(points.get(i)[0])).append(" -> ").append(fmt(points.get(i)[1]));
        }
        return sb.append("]").toString();
    }

    private static String fmt(double v) {
        return v == Math.rint(v) ? String.valueOf((long) v) : String.valueOf(v);
    }

    private static double[][] b(double... values) {
        double[][] result = new double[values.length / 3][];
        for (int i = 0; i < result.length; i++) {
            result[i] = new double[]{values[3 * i], values[3 * i + 1], values[3 * i + 2]};
        }
        return result;
    }

    private static double[][] p(double... values) {
        double[][] result = new double[values.length / 2][];
        for (int i = 0; i < result.length; i++) {
            result[i] = new double[]{values[2 * i], values[2 * i + 1]};
        }
        return result;
    }

    public static void main(String[] args) {
        double[][] promptBuildings = b(0, 15, 3, 4, 11, 5, 19, 23, 4);
        double[][] promptExpected = p(0, 3, 4, 5, 11, 3, 15, 0, 19, 4, 23, 0);
        List<double[]> result = getSkyline(promptBuildings);
        check(1, same(result, promptExpected), "prompt example | Expected: " + show(Arrays.asList(promptExpected))
                + ", Got: " + show(result));

        Object[][] testCases = {
            {"no buildings", b(), p()},
            {"one building", b(2, 9, 6), p(2, 6, 9, 0)},
            {"touching buildings of equal height merge", b(0, 3, 5, 3, 6, 5), p(0, 5, 6, 0)},
            {"touching buildings of different height", b(0, 3, 5, 3, 6, 2), p(0, 5, 3, 2, 6, 0)},
            {"same start, different heights", b(0, 4, 2, 0, 4, 7), p(0, 7, 4, 0)},
            {"a tall building hides a short one entirely", b(0, 10, 9, 2, 5, 3), p(0, 9, 10, 0)},
            {"overlapping with the shorter one ending later", b(0, 6, 4, 2, 9, 2), p(0, 4, 6, 2, 9, 0)},
            {"tall building ends exactly where a short one starts", b(0, 5, 8, 5, 9, 1), p(0, 8, 5, 1, 9, 0)},
            {"gap between buildings", b(0, 2, 3, 5, 7, 3), p(0, 3, 2, 0, 5, 3, 7, 0)},
            {"a short building outlasts a tall one inside it", b(0, 8, 2, 3, 5, 6), p(0, 2, 3, 6, 5, 2, 8, 0)},
            {"floating-point coordinates", b(0.5, 2.5, 1, 1.5, 3.5, 2), p(0.5, 1, 1.5, 2, 3.5, 0)},
            {"unsorted input", b(19, 23, 4, 4, 11, 5, 0, 15, 3), promptExpected},
        };
        int number = 1;
        for (Object[] testCase : testCases) {
            number++;
            result = getSkyline((double[][]) testCase[1]);
            check(number, same(result, (double[][]) testCase[2]), testCase[0] + " | Expected: "
                    + show(Arrays.asList((double[][]) testCase[2])) + ", Got: " + show(result));
        }

        number++;
        List<String> errors = new ArrayList<>();
        double[][] invalid = {{3, 3, 5}, {4, 2, 5}, {0, 5, 0}, {0, 5, -1}, {0, 5, Double.NaN}, {Double.NaN, 5, 1}};
        for (double[] badBuilding : invalid) {
            try {
                getSkyline(new double[][]{badBuilding});
                errors.add(Arrays.toString(badBuilding));
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(number, errors.isEmpty(), "empty or inverted spans and non-positive (or NaN) heights raise "
                + "IllegalArgumentException | Accepted: " + errors);

        number++;
        double[][] original = b(0, 15, 3, 4, 11, 5);
        double[][] snapshot = {original[0].clone(), original[1].clone()};
        getSkyline(original);
        check(number, Arrays.deepEquals(original, snapshot), "the input array is not modified");

        number++;
        Random rng = new Random(108);
        int bad = 0;
        for (int round = 0; round < 1000; round++) {
            double[][] data = new double[rng.nextInt(9)][];
            for (int i = 0; i < data.length; i++) {
                int left = rng.nextInt(13);
                data[i] = new double[]{left, left + 1 + rng.nextInt(8), 1 + rng.nextInt(6)};
            }
            List<double[]> fast = getSkyline(data);
            List<double[]> slow = getSkylineByColumns(data);
            if (!Arrays.deepEquals(fast.toArray(new double[0][]), slow.toArray(new double[0][]))) {
                bad++;
            }
        }
        check(number, bad == 0, "1000 seeded random city blocks match the column-by-column oracle | Mismatches: " + bad);

        number++;
        double[][] big = new double[20_000][];
        for (int i = 0; i < big.length; i++) {
            big[i] = new double[]{i, i + 5, (i * 7919) % 100 + 1};
        }
        result = getSkyline(big);
        boolean ok = result.get(result.size() - 1)[1] == 0;
        for (int i = 0; i + 1 < result.size(); i++) {
            ok &= result.get(i)[1] != result.get(i + 1)[1] && result.get(i)[0] < result.get(i + 1)[0];
        }
        check(number, ok, "20000 overlapping buildings: x strictly increasing, consecutive heights differ, ends at "
                + "ground level");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
