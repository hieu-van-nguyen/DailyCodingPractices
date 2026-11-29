/*
 * This problem was asked by Google.
 *
 * Given a set of points (x, y) on a 2D cartesian plane, find the two closest
 * points. For example, given the points [(1, 1), (-1, -1), (3, 4), (6, 1),
 * (-1, -6), (-4, -3)], return [(-1, -1), (1, 1)]
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Random;

public final class ClosestPairOfPoints {

    private ClosestPairOfPoints() {
    }

    /** A point with integer coordinates; natural order is by x, then by y (like Python tuples). */
    public record Point(long x, long y) implements Comparable<Point> {
        @Override
        public int compareTo(Point other) {
            int byX = Long.compare(x, other.x);
            return byX != 0 ? byX : Long.compare(y, other.y);
        }

        @Override
        public String toString() {
            return "(" + x + ", " + y + ")";
        }
    }

    /** Squared distance, computed with exact arithmetic (overflow throws ArithmeticException). */
    private static long squared(Point p, Point q) {
        long dx = Math.subtractExact(p.x(), q.x());
        long dy = Math.subtractExact(p.y(), q.y());
        return Math.addExact(Math.multiplyExact(dx, dx), Math.multiplyExact(dy, dy));
    }

    /** Result of solving a range: best squared distance, the pair, and the range's points sorted by y. */
    private record Solution(long best, Point p, Point q, List<Point> byY) {
    }

    private static final Comparator<Point> BY_Y_THEN_X = Comparator.comparingLong(Point::y).thenComparingLong(Point::x);

    /**
     * Divide and conquer. Sort by x, split into a left and right half, and find the closest pair inside each half
     * recursively. The best pair could still straddle the dividing line, but only points within delta (the best
     * distance so far) of the line can take part, and when those are listed by y, each only needs comparing with
     * the next few (at most 7) points above it, since that many points fit in a delta x 2*delta box with all
     * pairwise distances at least delta. So the merge step is linear and the whole algorithm O(n log n), against
     * O(n^2) for trying every pair.
     *
     * <p>Distances are compared squared, so integer coordinates stay exact (computed with Math.*Exact: coordinates
     * within +-1.5e9 are always safe in a long). Returns the pair as an array [p, q] with p &lt;= q (the prompt's
     * example gives [(-1, -1), (1, 1)]); when several pairs tie, one of them is returned. Duplicate points are
     * distance 0 apart and are returned if present. At least two points are needed
     * ({@link IllegalArgumentException} otherwise). The input list is not modified.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static Point[] closestPair(List<Point> points) {
        if (points.size() < 2) {
            throw new IllegalArgumentException("need at least two points");
        }
        List<Point> byX = new ArrayList<>(points);
        Collections.sort(byX);
        Solution result = solve(byX, 0, byX.size());
        Point[] pair = {result.p(), result.q()};
        Arrays.sort(pair);
        return pair;
    }

    private static Solution solve(List<Point> byX, int lo, int hi) {
        if (hi - lo <= 3) {
            List<Point> chunk = new ArrayList<>(byX.subList(lo, hi));
            long best = Long.MAX_VALUE;
            Point bp = null;
            Point bq = null;
            for (int i = 0; i < chunk.size(); i++) {
                for (int j = i + 1; j < chunk.size(); j++) {
                    long d = squared(chunk.get(i), chunk.get(j));
                    if (bp == null || d < best) {
                        best = d;
                        bp = chunk.get(i);
                        bq = chunk.get(j);
                    }
                }
            }
            chunk.sort(BY_Y_THEN_X);
            return new Solution(best, bp, bq, chunk);
        }
        int mid = (lo + hi) >>> 1;
        long line = byX.get(mid).x();
        Solution left = solve(byX, lo, mid);
        Solution right = solve(byX, mid, hi);
        long best;
        Point p;
        Point q;
        if (left.best() <= right.best()) {
            best = left.best();
            p = left.p();
            q = left.q();
        } else {
            best = right.best();
            p = right.p();
            q = right.q();
        }
        List<Point> yLeft = left.byY();
        List<Point> yRight = right.byY();
        List<Point> merged = new ArrayList<>(yLeft.size() + yRight.size());   // merge the two halves by y
        int i = 0;
        int j = 0;
        while (i < yLeft.size() && j < yRight.size()) {
            if (BY_Y_THEN_X.compare(yLeft.get(i), yRight.get(j)) <= 0) {
                merged.add(yLeft.get(i++));
            } else {
                merged.add(yRight.get(j++));
            }
        }
        merged.addAll(yLeft.subList(i, yLeft.size()));
        merged.addAll(yRight.subList(j, yRight.size()));

        List<Point> strip = new ArrayList<>();
        for (Point point : merged) {
            long dx = point.x() - line;
            if (Math.multiplyExact(dx, dx) < best) {
                strip.add(point);
            }
        }
        for (int a = 0; a < strip.size(); a++) {
            for (int b = a + 1; b < strip.size(); b++) {
                long dy = strip.get(b).y() - strip.get(a).y();
                if (Math.multiplyExact(dy, dy) >= best) {
                    break;
                }
                long d = squared(strip.get(a), strip.get(b));
                if (d < best) {
                    best = d;
                    p = strip.get(a);
                    q = strip.get(b);
                }
            }
        }
        return new Solution(best, p, q, merged);
    }

    /** Independent oracle: the smallest squared distance over every pair. */
    public static long closestDistanceByBruteForce(List<Point> points) {
        long best = Long.MAX_VALUE;
        for (int i = 0; i < points.size(); i++) {
            for (int j = i + 1; j < points.size(); j++) {
                best = Math.min(best, squared(points.get(i), points.get(j)));
            }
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

    private static List<Point> pts(long... coordinates) {
        List<Point> list = new ArrayList<>();
        for (int i = 0; i < coordinates.length; i += 2) {
            list.add(new Point(coordinates[i], coordinates[i + 1]));
        }
        return list;
    }

    private static int count(List<Point> list, Point p) {
        return Collections.frequency(list, p);
    }

    public static void main(String[] args) {
        List<Point> points = pts(1, 1, -1, -1, 3, 4, 6, 1, -1, -6, -4, -3);
        Point[] result = closestPair(points);
        check(1, Arrays.equals(result, new Point[]{new Point(-1, -1), new Point(1, 1)}),
                "prompt example | Expected: [(-1, -1), (1, 1)], Got: " + Arrays.toString(result));

        check(2, Arrays.equals(closestPair(pts(0, 0, 3, 4)), new Point[]{new Point(0, 0), new Point(3, 4)}),
                "exactly two points");
        check(3, Arrays.equals(closestPair(pts(2, 2, 9, 9, 2, 2, 0, 5)), new Point[]{new Point(2, 2), new Point(2, 2)}),
                "duplicate points are at distance 0");

        result = closestPair(pts(0, 0, 10, 0, 5, 1, 5, -1, 20, 20));
        check(4, Arrays.equals(result, new Point[]{new Point(5, -1), new Point(5, 1)}),
                "a close pair that straddles the middle | Got: " + Arrays.toString(result));

        int errors = 0;
        for (List<Point> bad : List.of(pts(), pts(1, 1))) {
            try {
                closestPair(bad);
                errors++;
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(5, errors == 0, "fewer than two points raises IllegalArgumentException");

        List<Point> original = new ArrayList<>(points);
        closestPair(points);
        closestPair(Collections.unmodifiableList(points));
        check(6, points.equals(original), "the input list is not reordered (an unmodifiable list works too)");

        Random rng = new Random(147);
        int bad = 0;
        int[] spans = {3, 10, 1000};
        for (int round = 0; round < 1500; round++) {
            int span = spans[rng.nextInt(spans.length)];
            List<Point> list = new ArrayList<>();
            int size = 2 + rng.nextInt(39);
            for (int i = 0; i < size; i++) {
                list.add(new Point(rng.nextInt(2 * span + 1) - span, rng.nextInt(2 * span + 1) - span));
            }
            Point[] pair = closestPair(list);
            Point p = pair[0];
            Point q = pair[1];
            long dx = p.x() - q.x();
            long dy = p.y() - q.y();
            if (dx * dx + dy * dy != closestDistanceByBruteForce(list) || count(list, p) < 1 || count(list, q) < 1
                    || (p.equals(q) && count(list, p) < 2)) {
                bad++;
            }
        }
        check(7, bad == 0, "1500 seeded random point sets: the pair returned is at the true minimum distance and "
                + "really comes from the input (dense and sparse sets) | Bad: " + bad);

        int n = 50_000;
        List<Point> big = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            big.add(new Point(rng.nextInt(2_000_000_001) - 1_000_000_000, rng.nextInt(2_000_000_001) - 1_000_000_000));
        }
        Point[] pair = closestPair(big);
        List<Point> sample = new ArrayList<>(big);
        Collections.sort(sample);
        long neighbourBest = Long.MAX_VALUE;
        for (int i = 0; i + 1 < sample.size(); i++) {
            neighbourBest = Math.min(neighbourBest, squared(sample.get(i), sample.get(i + 1)));
        }
        check(8, squared(pair[0], pair[1]) <= neighbourBest,
                "50000 points in O(n log n): never worse than the best of the x-sorted neighbours");

        List<Point> line = new ArrayList<>();
        for (long i = 0; i < 30_000; i++) {
            line.add(new Point(i * 7919 % 100_003, 5));
        }
        pair = closestPair(line);
        long[] xs = line.stream().mapToLong(Point::x).sorted().toArray();
        long smallestGap = Long.MAX_VALUE;                       // on a line the closest pair is adjacent in order
        for (int i = 0; i + 1 < xs.length; i++) {
            smallestGap = Math.min(smallestGap, xs[i + 1] - xs[i]);
        }
        check(9, Math.abs(pair[0].x() - pair[1].x()) == smallestGap,
                "30000 collinear points (every strip point shares a y): the smallest gap " + smallestGap + " is found");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
