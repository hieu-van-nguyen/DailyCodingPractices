/*
 * This problem was asked by Google.
 *
 * You are given given a list of rectangles represented by min and max x-
 * and y-coordinates. Compute whether or not a pair of rectangles overlap
 * each other. If one rectangle completely covers another, it is considered
 * overlapping.
 *
 * For example, given the following rectangles:
 *
 * {
 *     "top_left": (1, 4),
 *     "dimensions": (3, 3) # width, height
 * },
 * {
 *     "top_left": (-1, 3),
 *     "dimensions": (2, 1)
 * },
 * {
 *     "top_left": (0, 5),
 *     "dimensions": (4, 3)
 * }
 *
 * return true as the first and third rectangle overlap each other
 *
 * (In Java a rectangle is {@code new Rect(x, y, width, height)}, where (x, y) is the top_left corner.)
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

public final class RectanglesOverlap {

    private RectanglesOverlap() {
    }

    /** A rectangle given by its top-left corner (x, y) and its dimensions; y grows upward. */
    public record Rect(double x, double y, double width, double height) {
    }

    /** {left, bottom, right, top}; y grows upward, so height extends *down* from the top-left corner. */
    private static double[] bounds(Rect rect) {
        if (Double.isNaN(rect.width()) || Double.isNaN(rect.height()) || Double.isNaN(rect.x()) || Double.isNaN(rect.y())) {
            throw new IllegalArgumentException("rectangle values must not be NaN");
        }
        if (rect.width() < 0 || rect.height() < 0) {
            throw new IllegalArgumentException("dimensions must be non-negative");
        }
        return new double[]{rect.x(), rect.y() - rect.height(), rect.x() + rect.width(), rect.y()};
    }

    /** True if the two {left, bottom, right, top} boxes share positive area. */
    private static boolean overlap(double[] a, double[] b) {
        return Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0
                && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0;
    }

    /**
     * Every pair (i, j), i &lt; j, of rectangles that overlap, as int[]{i, j}. Checks all pairs directly.
     *
     * <p>Overlap means a region of positive area in common, which includes one rectangle covering another.
     * Rectangles that merely touch along an edge or corner (such as the prompt's first and second rectangles,
     * which meet at x = 1) do not overlap, and rectangles with zero width or height can't overlap anything.
     *
     * <p>Time Complexity: O(n^2)
     * <p>Space Complexity: O(k) for k overlapping pairs
     */
    public static List<int[]> overlappingPairs(List<Rect> rects) {
        List<double[]> boxes = new ArrayList<>();
        for (Rect r : rects) {
            boxes.add(bounds(r));
        }
        List<int[]> pairs = new ArrayList<>();
        for (int i = 0; i < boxes.size(); i++) {
            for (int j = i + 1; j < boxes.size(); j++) {
                if (overlap(boxes.get(i), boxes.get(j))) {
                    pairs.add(new int[]{i, j});
                }
            }
        }
        return pairs;
    }

    private record Entry(double[] box, int index) {
    }

    /**
     * Returns indices {i, j}, i &lt; j, of some overlapping pair, or null.
     *
     * <p>Sweep over x: process rectangles by increasing left edge and keep an {@code active} list of those whose
     * right edge is still beyond the current left edge. Anything else can't reach the current rectangle, so only
     * active rectangles need a y-range comparison, and the first hit ends the search. Worst case (everything
     * active, nothing overlapping in y) is still O(n^2), but typical inputs prune heavily.
     *
     * <p>Time Complexity: O(n log n) to sort, plus O(n * active)
     * <p>Space Complexity: O(n)
     */
    public static int[] findOverlappingPair(List<Rect> rects) {
        List<Entry> boxes = new ArrayList<>();
        for (int i = 0; i < rects.size(); i++) {
            double[] box = bounds(rects.get(i));
            if (box[2] > box[0] && box[3] > box[1]) {          // skip zero-area
                boxes.add(new Entry(box, i));
            }
        }
        boxes.sort(Comparator.comparingDouble(e -> e.box()[0]));

        List<Entry> active = new ArrayList<>();
        for (Entry entry : boxes) {
            List<Entry> stillActive = new ArrayList<>();
            for (Entry e : active) {
                if (e.box()[2] > entry.box()[0]) {
                    stillActive.add(e);
                }
            }
            active = stillActive;
            for (Entry other : active) {
                if (overlap(entry.box(), other.box())) {
                    return new int[]{Math.min(entry.index(), other.index()), Math.max(entry.index(), other.index())};
                }
            }
            active.add(entry);
        }
        return null;
    }

    public static boolean hasOverlap(List<Rect> rects) {
        return findOverlappingPair(rects) != null;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static Rect rect(double x, double y, double w, double h) {
        return new Rect(x, y, w, h);
    }

    private static String show(List<int[]> pairs) {
        StringBuilder sb = new StringBuilder("[");
        for (int[] p : pairs) {
            sb.append(sb.length() > 1 ? ", " : "").append("(").append(p[0]).append(", ").append(p[1]).append(")");
        }
        return sb.append("]").toString();
    }

    private static Set<Long> cells(Rect r) {
        double[] box = bounds(r);
        Set<Long> result = new HashSet<>();
        for (long x = (long) box[0]; x < (long) box[2]; x++) {
            for (long y = (long) box[1]; y < (long) box[3]; y++) {
                result.add((x << 32) ^ (y & 0xffffffffL));
            }
        }
        return result;
    }

    private static boolean cellsIntersect(Rect r1, Rect r2) {
        Set<Long> other = cells(r2);
        for (long cell : cells(r1)) {
            if (other.contains(cell)) {
                return true;
            }
        }
        return false;
    }

    public static void main(String[] args) {
        List<Rect> prompt = List.of(rect(1, 4, 3, 3), rect(-1, 3, 2, 1), rect(0, 5, 4, 3));
        check(1, hasOverlap(prompt), "prompt example | Expected: true");

        // Hand-checked: rect 1 spans x[1,4] y[1,4]; rect 2 x[-1,1] y[2,3];
        // rect 3 x[0,4] y[2,5]. Rects 1 and 3 overlap, and so do 2 and 3
        // (x[0,1] by y[2,3]); 1 and 2 only touch along x = 1.
        List<int[]> pairs = overlappingPairs(prompt);
        check(2, pairs.size() == 2 && Arrays.equals(pairs.get(0), new int[]{0, 2}) && Arrays.equals(pairs.get(1), new int[]{1, 2}),
                "all overlapping pairs | Expected: [(0, 2), (1, 2)], Got: " + show(pairs));

        int[] pair = findOverlappingPair(prompt);
        check(3, pair != null && (Arrays.equals(pair, new int[]{0, 2}) || Arrays.equals(pair, new int[]{1, 2})),
                "the sweep returns a genuinely overlapping pair | Got: " + (pair == null ? "null" : Arrays.toString(pair)));

        check(4, !hasOverlap(prompt.subList(0, 2)), "rectangles that only touch do not overlap | Expected: false");
        check(5, hasOverlap(List.of(rect(0, 10, 10, 10), rect(2, 8, 3, 2))), "one completely covers another | Expected: true");
        check(6, !hasOverlap(List.of(rect(0, 2, 2, 2), rect(5, 9, 1, 1))), "far apart | Expected: false");
        check(7, !hasOverlap(List.of()) && !hasOverlap(List.of(rect(0, 1, 1, 1))), "fewer than two rectangles | Expected: false");
        check(8, !hasOverlap(List.of(rect(0, 5, 5, 5), rect(2, 3, 0, 2))), "a zero-width rectangle has no area to overlap | Expected: false");

        // x ranges overlap but y ranges don't: the sweep must still check y.
        check(9, !hasOverlap(List.of(rect(0, 2, 5, 2), rect(1, 10, 5, 2))), "x ranges overlap, y ranges do not | Expected: false");

        Random rng = new Random(21);
        int mismatches = 0;
        for (int round = 0; round < 500; round++) {
            List<Rect> rects = new ArrayList<>();
            int count = rng.nextInt(6);
            for (int i = 0; i < count; i++) {
                rects.add(rect(rng.nextInt(7) - 3, rng.nextInt(7) - 3, rng.nextInt(5), rng.nextInt(5)));
            }
            boolean expected = false;
            for (int i = 0; i < rects.size(); i++) {
                for (int j = i + 1; j < rects.size(); j++) {
                    expected |= cellsIntersect(rects.get(i), rects.get(j));
                }
            }
            int[] found = findOverlappingPair(rects);
            boolean validPair = found == null || (found[0] < found[1] && cellsIntersect(rects.get(found[0]), rects.get(found[1])));
            if ((found != null) != expected || !validPair) {
                mismatches++;
            }
        }
        check(10, mismatches == 0, "500 seeded random sets match a unit-cell oracle, and any returned pair truly overlaps | Mismatches: " + mismatches);

        boolean threw = false;
        try {
            hasOverlap(List.of(rect(0, 0, -1, 1), rect(0, 0, 1, 1)));
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(11, threw, "negative dimensions raise IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
