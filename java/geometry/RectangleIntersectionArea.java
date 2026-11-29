/*
 * This problem was asked by Google.
 *
 * Given two rectangles on a 2D graph, return the area of their
 * intersection. If the rectangles don't intersect, return 0.
 *
 * For example, given the following rectangles:
 *
 * {
 *     "top_left": (1, 4),
 *     "dimensions": (3, 3) # width, height
 * }
 *
 * and
 *
 * {
 *     "top_left": (0, 5),
 *     "dimensions": (4, 3) # width, height
 * }
 *
 * return 6.
 *
 * (In Java a rectangle is {@code new Rect(x, y, width, height)}, where (x, y) is the top_left corner.)
 */

import java.util.HashSet;
import java.util.Random;
import java.util.Set;

public final class RectangleIntersectionArea {

    private RectangleIntersectionArea() {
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

    /**
     * Two axis-aligned rectangles intersect in another axis-aligned rectangle (or nothing). Along each axis the
     * overlap is min(right edges) - max(left edges); if either overlap is zero or negative, the rectangles are
     * disjoint or only touch along an edge or corner, and the area is 0. Otherwise the area is width * height of
     * the overlap.
     *
     * <p>Rectangles are given with y increasing upward, as in the prompt's example. Negative dimensions (or NaN
     * values) raise {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(1)
     * <p>Space Complexity: O(1)
     */
    public static double intersectionArea(Rect a, Rect b) {
        double[] boxA = bounds(a);
        double[] boxB = bounds(b);

        double overlapWidth = Math.min(boxA[2], boxB[2]) - Math.max(boxA[0], boxB[0]);
        double overlapHeight = Math.min(boxA[3], boxB[3]) - Math.max(boxA[1], boxB[1]);
        if (overlapWidth <= 0 || overlapHeight <= 0) {
            return 0;
        }
        return overlapWidth * overlapHeight;
    }

    /** Independent oracle for integer rectangles: count the unit cells covered by both. */
    public static long intersectionAreaByCells(Rect a, Rect b) {
        Set<Long> cellsA = cells(a);
        Set<Long> cellsB = cells(b);
        long count = 0;
        for (long cell : cellsA) {
            if (cellsB.contains(cell)) {
                count++;
            }
        }
        return count;
    }

    private static Set<Long> cells(Rect rect) {
        double[] box = bounds(rect);
        if (box[0] != Math.rint(box[0]) || box[1] != Math.rint(box[1]) || box[2] != Math.rint(box[2]) || box[3] != Math.rint(box[3])) {
            throw new IllegalArgumentException("the cell oracle needs integer rectangles");
        }
        Set<Long> result = new HashSet<>();
        for (long x = (long) box[0]; x < (long) box[2]; x++) {
            for (long y = (long) box[1]; y < (long) box[3]; y++) {
                result.add((x << 32) ^ (y & 0xffffffffL));
            }
        }
        return result;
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

    public static void main(String[] args) {
        Rect a = rect(1, 4, 3, 3);
        Rect b = rect(0, 5, 4, 3);
        double result = intersectionArea(a, b);
        check(1, result == 6, "prompt example | Expected: 6, Got: " + result);
        check(2, intersectionArea(b, a) == 6, "argument order does not matter");

        result = intersectionArea(rect(0, 2, 2, 2), rect(5, 9, 1, 1));
        check(3, result == 0, "far apart | Expected: 0, Got: " + result);

        result = intersectionArea(rect(0, 2, 2, 2), rect(2, 2, 2, 2));
        check(4, result == 0, "sharing only an edge | Expected: 0, Got: " + result);

        result = intersectionArea(rect(0, 2, 2, 2), rect(2, 4, 2, 2));
        check(5, result == 0, "touching at a corner | Expected: 0, Got: " + result);

        result = intersectionArea(rect(0, 10, 10, 10), rect(2, 8, 3, 2));
        check(6, result == 6, "one fully inside the other: area of the inner one | Expected: 6, Got: " + result);

        result = intersectionArea(rect(3, 3, 4, 2), rect(3, 3, 4, 2));
        check(7, result == 8, "identical rectangles | Expected: 8, Got: " + result);

        result = intersectionArea(rect(0, 1.5, 2.5, 1.5), rect(1, 2, 3, 1));
        check(8, Math.abs(result - 0.75) < 1e-9, "non-integer sizes | Expected: 0.75, Got: " + result);

        boolean threw = false;
        try {
            intersectionArea(rect(0, 0, -1, 2), a);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(9, threw, "negative width raises IllegalArgumentException");

        Random rng = new Random(3);
        int mismatches = 0;
        for (int round = 0; round < 500; round++) {
            Rect r1 = rect(rng.nextInt(9) - 4, rng.nextInt(9) - 4, rng.nextInt(6), rng.nextInt(6));
            Rect r2 = rect(rng.nextInt(9) - 4, rng.nextInt(9) - 4, rng.nextInt(6), rng.nextInt(6));
            if (intersectionArea(r1, r2) != intersectionAreaByCells(r1, r2)) {
                mismatches++;
            }
        }
        check(10, mismatches == 0, "500 seeded random integer pairs match the unit-cell count | Mismatches: " + mismatches);

        threw = false;
        try {
            intersectionArea(rect(0, 0, Double.NaN, 2), a);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(11, threw, "a NaN dimension raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
