/*
 * This problem was asked by Apple.
 *
 * You are going on a road trip, and would like to create a suitable music
 * playlist.
 *
 * The trip will require N songs, though you only have M songs downloaded,
 * where M < N. A valid playlist should select each song at least once, and
 * guarantee a buffer of B songs between repeats.
 *
 * Given N, M, and B, determine the number of valid playlists.
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.List;

public final class MusicPlaylists {

    private MusicPlaylists() {
    }

    /**
     * Counts ordered playlists of N slots over M distinct songs such that
     * every song is used at least once and two plays of the same song always
     * have at least B other songs between them (so equal songs are at least
     * B + 1 positions apart).
     *
     * <p>DP over the slots, tracking j, the number of DISTINCT songs used so far.
     * Let ways[j] count playlists of the slots filled so far that have used
     * exactly j distinct songs. The next slot is either
     * <ul>
     * <li>a song not used yet: M - j choices (from a state with j used, to
     * j + 1 used); or</li>
     * <li>a repeat: the song must not be among the last B played. Those last
     * B plays are B distinct songs whenever j &gt; B (anything closer would
     * already have broken the buffer), so there are j - B eligible songs
     * (none if j &lt;= B).</li>
     * </ul>
     * After N slots the answer is ways[M]: all M songs used. The counts are
     * exact {@link BigInteger}s (no modulus).
     *
     * <p>If N &lt; M, a playlist cannot use every song, so there are 0. Negative
     * arguments raise {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(N * M)
     * <p>Space Complexity: O(M)
     */
    public static BigInteger countPlaylists(int n, int m, int b) {
        if (n < 0 || m < 0 || b < 0) {
            throw new IllegalArgumentException("N, M and B must not be negative");
        }
        BigInteger[] ways = new BigInteger[m + 1];
        java.util.Arrays.fill(ways, BigInteger.ZERO);
        ways[0] = BigInteger.ONE;
        for (int slot = 0; slot < n; slot++) {
            BigInteger[] next = new BigInteger[m + 1];
            java.util.Arrays.fill(next, BigInteger.ZERO);
            for (int used = 0; used <= m; used++) {
                if (ways[used].signum() == 0) {
                    continue;
                }
                if (used < m) {
                    next[used + 1] = next[used + 1].add(ways[used].multiply(BigInteger.valueOf(m - used)));
                }
                if (used > b) {
                    next[used] = next[used].add(ways[used].multiply(BigInteger.valueOf(used - b)));
                }
            }
            ways = next;
        }
        return ways[m];
    }

    /** Independent oracle: build every sequence of N songs out of M and test the two rules directly. */
    public static long countPlaylistsByEnumeration(int n, int m, int b) {
        int[] playlist = new int[n];
        return enumerate(playlist, 0, m, b);
    }

    private static long enumerate(int[] playlist, int position, int m, int b) {
        if (position == playlist.length) {
            boolean[] seen = new boolean[m];
            int distinct = 0;
            for (int song : playlist) {
                if (!seen[song]) {
                    seen[song] = true;
                    distinct++;
                }
            }
            if (distinct != m) {
                return 0;
            }
            int[] lastSeen = new int[m];
            java.util.Arrays.fill(lastSeen, -1);
            for (int p = 0; p < playlist.length; p++) {
                int song = playlist[p];
                if (lastSeen[song] >= 0 && p - lastSeen[song] <= b) {
                    return 0;
                }
                lastSeen[song] = p;
            }
            return 1;
        }
        long count = 0;
        for (int song = 0; song < m; song++) {
            playlist[position] = song;
            count += enumerate(playlist, position + 1, m, b);
        }
        return count;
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
        int[][] testCases = {
            {3, 3, 1, 6},                 // no repeats possible: every ordering of the three songs
            {3, 2, 0, 6},                 // with no buffer, any sequence that uses both songs
            {3, 2, 1, 2},                 // a repeat needs one song between: ABA and BAB
            {2, 3, 1, 0},                 // fewer slots than songs: cannot use them all
            {0, 0, 0, 1},                 // nothing to play, nothing to choose
            {4, 2, 1, 2},                 // ABAB, BABA
            {4, 2, 2, 0},                 // a buffer of 2 cannot be kept with only 2 songs
            {5, 3, 1, 42},
            {1, 1, 5, 1},
        };
        int testNumber = 0;
        for (int[] tc : testCases) {
            testNumber++;
            BigInteger result = countPlaylists(tc[0], tc[1], tc[2]);
            long oracle = countPlaylistsByEnumeration(tc[0], tc[1], tc[2]);
            check(testNumber, result.equals(BigInteger.valueOf(tc[3])) && tc[3] == oracle,
                    "N=" + tc[0] + ", M=" + tc[1] + ", B=" + tc[2] + " | Expected: " + tc[3] + ", Got: " + result
                            + ", enumeration: " + oracle);
        }

        testNumber++;
        List<String> bad = new ArrayList<>();
        for (int m = 0; m < 5; m++) {
            for (int n = 0; n < 8; n++) {
                for (int b = 0; b < 4; b++) {
                    if (Math.pow(m, n) <= 20_000
                            && !countPlaylists(n, m, b).equals(BigInteger.valueOf(countPlaylistsByEnumeration(n, m, b)))) {
                        bad.add("(" + n + ", " + m + ", " + b + ")");
                    }
                }
            }
        }
        check(testNumber, bad.isEmpty(), "every N < 8, M <= 4, B <= 3 (where M^N <= 20000) matches full enumeration | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        testNumber++;
        boolean ok = true;
        BigInteger factorial = BigInteger.ONE;
        for (int m = 0; m < 12; m++) {
            if (m > 0) {
                factorial = factorial.multiply(BigInteger.valueOf(m));
            }
            for (int b = 0; b < 14; b++) {
                ok &= countPlaylists(m, m, b).equals(factorial);
            }
        }
        check(testNumber, ok, "with N = M (each song exactly once) the answer is M! whatever the buffer");

        testNumber++;
        BigInteger value = countPlaylists(200, 100, 20);
        check(testNumber, value.compareTo(BigInteger.TEN.pow(300)) > 0 && countPlaylists(200, 100, 20).equals(value),
                "N = 200, M = 100, B = 20 is an exact " + value.toString().length() + "-digit integer");

        testNumber++;
        int[][] invalid = {{-1, 2, 1}, {3, -2, 1}, {3, 2, -1}};
        List<String> accepted = new ArrayList<>();
        for (int[] args3 : invalid) {
            try {
                countPlaylists(args3[0], args3[1], args3[2]);
                accepted.add(java.util.Arrays.toString(args3));
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(testNumber, accepted.isEmpty(), "negative arguments raise IllegalArgumentException | Accepted: " + accepted);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
