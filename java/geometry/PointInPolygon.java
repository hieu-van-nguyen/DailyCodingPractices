/*
 * This problem was asked by Nvidia.
 *
 * You are given a list of N points (x1, y1), (x2, y2), ..., (xN, yN)
 * representing a polygon. You can assume these points are given in order;
 * that is, you can construct the polygon by connecting point 1 to point 2,
 * point 2 to point 3, and so on, finally looping around to connect point N
 * to point 1.
 *
 * Determine if a new point p lies inside this polygon. (If p is on the
 * boundary of the polygon, you should return False)
 *
 * (In Java a point is a double[] {x, y} and a polygon is a double[][] of such points; "False" is false.)
 */

import java.math.BigDecimal;
import java.util.Random;

public final class PointInPolygon {

    private PointInPolygon() {
    }

    /**
     * Ray casting. Shoot a horizontal ray from p towards +x and count the polygon edges it crosses; an odd count
     * means inside. Two details make it robust:
     * <ul>
     * <li>Half-open rule: an edge counts only when exactly one of its ends is strictly above the ray's height
     * ((a.y &gt; p.y) != (b.y &gt; p.y)). A vertex lying exactly on the ray is then counted once or twice
     * consistently, and horizontal edges are never counted.</li>
     * <li>Exact arithmetic: "is the crossing to the right of p?" is decided by the sign of a cross product, with
     * no division. Python used exact ints/Fractions; here every double is converted exactly with
     * {@code new BigDecimal(double)} and all products and differences are exact, so the answers are exact for
     * any finite double coordinates (no rounding in the cross product).</li>
     * </ul>
     * The boundary is checked first and returns false, as the prompt asks (vertices and edge points are on the
     * boundary).
     *
     * <p>The polygon may be concave and given clockwise or counter-clockwise. At least 3 points are required
     * ({@link IllegalArgumentException} otherwise, as is any non-finite coordinate).
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n) for the exact copies of the coordinates (O(1) beyond that)
     */
    public static boolean pointStrictlyInside(double[][] polygon, double[] p) {
        if (polygon.length < 3) {
            throw new IllegalArgumentException("a polygon needs at least 3 points");
        }
        BigDecimal[][] poly = exact(polygon);
        BigDecimal[] pt = exact(p);
        int n = poly.length;

        for (int i = 0; i < n; i++) {
            if (onSegment(poly[i], poly[(i + 1) % n], pt)) {
                return false;
            }
        }

        boolean inside = false;
        for (int i = 0; i < n; i++) {
            BigDecimal[] a = poly[i];
            BigDecimal[] b = poly[(i + 1) % n];
            boolean aAbove = a[1].compareTo(pt[1]) > 0;
            boolean bAbove = b[1].compareTo(pt[1]) > 0;
            if (aAbove != bAbove) {
                BigDecimal cross = b[0].subtract(a[0]).multiply(pt[1].subtract(a[1]))
                        .subtract(b[1].subtract(a[1]).multiply(pt[0].subtract(a[0])));
                boolean crossPositive = cross.signum() > 0;
                boolean goesUp = b[1].compareTo(a[1]) > 0;
                if (crossPositive == goesUp) {          // the crossing lies to the right of p
                    inside = !inside;
                }
            }
        }
        return inside;
    }

    private static boolean onSegment(BigDecimal[] a, BigDecimal[] b, BigDecimal[] p) {
        BigDecimal cross = b[0].subtract(a[0]).multiply(p[1].subtract(a[1]))
                .subtract(b[1].subtract(a[1]).multiply(p[0].subtract(a[0])));
        if (cross.signum() != 0) {
            return false;                                // not on the line through a and b
        }
        return a[0].min(b[0]).compareTo(p[0]) <= 0 && p[0].compareTo(a[0].max(b[0])) <= 0
                && a[1].min(b[1]).compareTo(p[1]) <= 0 && p[1].compareTo(a[1].max(b[1])) <= 0;
    }

    /**
     * Independent oracle: the winding number (Sunday's version). Walk the edges and add +1 for each upward edge
     * with p on its left, -1 for each downward edge with p on its right; a non-zero total is inside. Boundary
     * points are screened out the same way as above.
     */
    public static boolean windingNumberInside(double[][] polygon, double[] p) {
        BigDecimal[][] poly = exact(polygon);
        BigDecimal[] pt = exact(p);
        int n = poly.length;
        for (int i = 0; i < n; i++) {
            if (onSegment(poly[i], poly[(i + 1) % n], pt)) {
                return false;
            }
        }
        int winding = 0;
        for (int i = 0; i < n; i++) {
            BigDecimal[] a = poly[i];
            BigDecimal[] b = poly[(i + 1) % n];
            BigDecimal side = b[0].subtract(a[0]).multiply(pt[1].subtract(a[1]))
                    .subtract(pt[0].subtract(a[0]).multiply(b[1].subtract(a[1])));
            if (a[1].compareTo(pt[1]) <= 0 && pt[1].compareTo(b[1]) < 0 && side.signum() > 0) {
                winding++;
            } else if (b[1].compareTo(pt[1]) <= 0 && pt[1].compareTo(a[1]) < 0 && side.signum() < 0) {
                winding--;
            }
        }
        return winding != 0;
    }

    private static BigDecimal[][] exact(double[][] points) {
        BigDecimal[][] result = new BigDecimal[points.length][];
        for (int i = 0; i < points.length; i++) {
            result[i] = exact(points[i]);
        }
        return result;
    }

    private static BigDecimal[] exact(double[] point) {
        if (point.length != 2) {
            throw new IllegalArgumentException("a point needs exactly two coordinates");
        }
        BigDecimal[] result = new BigDecimal[2];
        for (int i = 0; i < 2; i++) {
            if (Double.isNaN(point[i]) || Double.isInfinite(point[i])) {
                throw new IllegalArgumentException("coordinates must be finite numbers");
            }
            result[i] = new BigDecimal(point[i]);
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

    public static void main(String[] args) {
        double[][] square = {{0, 0}, {4, 0}, {4, 4}, {0, 4}};
        // A concave "L": the notch is the square from (2, 2) to (4, 4).
        double[][] lShape = {{0, 0}, {4, 0}, {4, 2}, {2, 2}, {2, 4}, {0, 4}};
        double[][] reversedSquare = {{0, 4}, {4, 4}, {4, 0}, {0, 0}};
        double[][] triangle = {{0, 0}, {6, 0}, {3, 6}};
        double[][] unitSquare = {{0, 0}, {1, 0}, {1, 1}, {0, 1}};

        String[] names = {
            "square: centre", "square: outside", "square: on an edge", "square: on the left edge", "square: on a vertex",
            "square: just inside a corner", "square: level with the top edge but outside",
            "square: below the polygon, ray misses",
            "L-shape: inside the vertical arm", "L-shape: inside the horizontal arm", "L-shape: in the notch, outside",
            "L-shape: ray runs along the notch's horizontal edge", "L-shape: on the inner corner",
            "L-shape: ray passes through vertices, outside to the left", "clockwise square: centre", "triangle: inside",
            "triangle: outside, same height as the apex", "rational coordinates",
        };
        double[][][] polygons = {
            square, square, square, square, square, square, square, square,
            lShape, lShape, lShape, lShape, lShape, lShape, reversedSquare, triangle, triangle, unitSquare,
        };
        double[][] points = {
            {2, 2}, {5, 2}, {4, 2}, {0, 3}, {0, 0}, {1, 1}, {6, 4}, {2, -1},
            {1, 3}, {3, 1}, {3, 3}, {1, 2}, {2, 2}, {-1, 2}, {2, 2}, {3, 2}, {7, 6}, {0.5, 0.5},
        };
        boolean[] expected = {
            true, false, false, false, false, true, false, false,
            true, true, false, true, false, false, true, true, false, true,
        };

        int number = 0;
        for (int i = 0; i < names.length; i++) {
            number++;
            boolean result = pointStrictlyInside(polygons[i], points[i]);
            check(number, result == expected[i], names[i] + " (" + points[i][0] + ", " + points[i][1] + ") | Expected: "
                    + expected[i] + ", Got: " + result);
        }

        number++;
        boolean threw = false;
        try {
            pointStrictlyInside(new double[][]{{0, 0}, {1, 1}}, new double[]{0, 0});
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(number, threw, "fewer than 3 points raises IllegalArgumentException");

        number++;
        Random rng = new Random(55);
        int bad = 0;
        int insideSeen = 0;
        int outsideSeen = 0;
        for (int round = 0; round < 300; round++) {
            // A star-shaped (hence simple) polygon: points at increasing angles, random radii.
            int count = rng.nextInt(7) + 3;
            double[] angles = new double[count];
            for (int i = 0; i < count; i++) {
                angles[i] = rng.nextDouble() * 2 * Math.PI;
            }
            java.util.Arrays.sort(angles);
            double[][] polygon = new double[count][];
            java.util.Set<String> distinct = new java.util.HashSet<>();
            for (int i = 0; i < count; i++) {
                int r = rng.nextInt(8) + 2;
                polygon[i] = new double[]{Math.round(Math.cos(angles[i]) * r), Math.round(Math.sin(angles[i]) * r)};
                distinct.add(polygon[i][0] + "," + polygon[i][1]);
            }
            if (distinct.size() < 3) {
                continue;
            }
            for (int j = 0; j < 20; j++) {
                double[] point = {rng.nextInt(21) - 10, rng.nextInt(21) - 10};
                boolean result = pointStrictlyInside(polygon, point);
                if (result) {
                    insideSeen++;
                } else {
                    outsideSeen++;
                }
                if (result != windingNumberInside(polygon, point)) {
                    bad++;
                }
            }
        }
        boolean ok = bad == 0 && insideSeen > 100 && outsideSeen > 100;
        check(number, ok, "random polygons: ray casting equals the winding-number oracle (" + insideSeen + " inside, "
                + outsideSeen + " outside) | Bad: " + bad);

        number++;
        double big = 1e18;
        double[][] huge = {{0, 0}, {big, 0}, {big, big}, {0, big}};
        boolean hugeOk = pointStrictlyInside(huge, new double[]{big / 2, big / 2})
                && !pointStrictlyInside(huge, new double[]{big, big / 2})
                && !pointStrictlyInside(huge, new double[]{big + 128, big / 2});
        // A long, nearly flat edge: (5e17, 0.5) lies exactly on it, (1, 0.9) is inside the sliver.
        double[][] sliver = {{0, 0}, {big, 1}, {0, 1}};
        hugeOk &= !pointStrictlyInside(sliver, new double[]{big / 2, 0.5}) && pointStrictlyInside(sliver, new double[]{1, 0.9});
        check(number, hugeOk, "very large coordinates are handled exactly");

        number++;
        threw = false;
        try {
            pointStrictlyInside(square, new double[]{Double.NaN, 1});
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(number, threw, "a NaN coordinate raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
