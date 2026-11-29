/*
 * This problem was asked by Yahoo.
 *
 * You are given a string of length N and a parameter k. The string can be
 * manipulated by taking one of the first k letters and moving it to the end.
 *
 * Write a program to determine the lexicographically smallest string that can
 * be created after an unlimited number of moves.
 *
 * For example, suppose we are given the string daily and k = 1. The best we
 * can create in this case is ailyd
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

public final class SmallestStringAfterMoves {

    private SmallestStringAfterMoves() {
    }

    /**
     * Two cases.
     * <ul>
     * <li>k = 1: the only move takes the FIRST letter to the end, i.e. a rotation, and repeated moves reach every
     * rotation. So the answer is the smallest rotation. It is found in linear time with the classic
     * two-candidate scan (like comparing two rotation starts i and j and skipping ahead past a common prefix).</li>
     * <li>k &gt;= 2: any letter among the first two can be sent to the end, which is enough to perform an
     * adjacent swap anywhere (rotate so the pair sits at the front, send them to the end in the order wanted,
     * rotate back), so every permutation is reachable and the answer is just the letters sorted. A larger k only
     * adds moves.</li>
     * </ul>
     * k larger than the string is treated as the string's length. k &lt; 1 throws
     * {@link IllegalArgumentException}. Characters are compared as UTF-16 units.
     *
     * <p>Time Complexity: O(N) for k = 1, O(N log N) for k &gt;= 2
     * <p>Space Complexity: O(N)
     */
    public static String smallestString(String text, int k) {
        if (k < 1) {
            throw new IllegalArgumentException("k must be at least 1");
        }
        int n = text.length();
        if (n < 2) {
            return text;
        }
        if (k >= 2) {
            char[] letters = text.toCharArray();
            Arrays.sort(letters);
            return new String(letters);
        }

        int i = 0;
        int j = 1;
        int length = 0;                         // candidate starts i and j, `length` matched characters so far
        while (i < n && j < n && length < n) {
            char a = text.charAt((i + length) % n);
            char b = text.charAt((j + length) % n);
            if (a == b) {
                length++;
                continue;
            }
            if (a > b) {
                i += length + 1;
            } else {
                j += length + 1;
            }
            if (i == j) {
                j++;
            }
            length = 0;
        }
        int start = Math.min(i, j);
        return text.substring(start) + text.substring(0, start);
    }

    /** Independent oracle: breadth-first search over every string reachable by the moves. */
    public static String smallestStringBySearch(String text, int k) {
        Set<String> seen = new HashSet<>();
        seen.add(text);
        List<String> frontier = new ArrayList<>();
        frontier.add(text);
        while (!frontier.isEmpty()) {
            List<String> next = new ArrayList<>();
            for (String current : frontier) {
                for (int index = 0; index < Math.min(k, current.length()); index++) {
                    String moved = current.substring(0, index) + current.substring(index + 1) + current.charAt(index);
                    if (seen.add(moved)) {
                        next.add(moved);
                    }
                }
            }
            frontier = next;
        }
        String best = text;
        for (String s : seen) {
            if (s.compareTo(best) < 0) {
                best = s;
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

    public static void main(String[] args) {
        String result = smallestString("daily", 1);
        check(1, result.equals("ailyd"), "prompt example: daily, k = 1 | Expected: ailyd, Got: " + result);

        result = smallestString("daily", 2);
        check(2, result.equals("adily"), "k = 2 allows any order: the letters sorted | Expected: adily, Got: " + result);

        String[] texts = {"", "a", "ba", "cba", "cba", "aaaa", "abab", "baba", "zzza", "dcba"};
        int[] ks = {1, 1, 1, 1, 2, 1, 1, 1, 1, 100};
        String[] expecteds = {"", "a", "ab", "acb", "abc", "aaaa", "abab", "abab", "azzz", "abcd"};
        int testNumber = 2;
        for (int i = 0; i < texts.length; i++) {
            testNumber++;
            result = smallestString(texts[i], ks[i]);
            boolean ok = result.equals(expecteds[i])
                    && expecteds[i].equals(smallestStringBySearch(texts[i], Math.min(ks[i], Math.max(texts[i].length(), 1))));
            check(testNumber, ok, "'" + texts[i] + "', k=" + ks[i] + " | Expected: '" + expecteds[i] + "', Got: '" + result + "'");
        }

        testNumber++;
        boolean rejected = false;
        try {
            smallestString("abc", 0);
        } catch (IllegalArgumentException e) {
            rejected = true;
        }
        check(testNumber, rejected, "k < 1 raises IllegalArgumentException");

        testNumber++;
        Random rng = new Random(154);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 1500; round++) {
            int alphabet = 1 + rng.nextInt(3);
            StringBuilder sb = new StringBuilder();
            int length = rng.nextInt(8);
            for (int i = 0; i < length; i++) {
                sb.append((char) ('a' + rng.nextInt(alphabet)));
            }
            String text = sb.toString();
            int k = 1 + rng.nextInt(4);
            if (!smallestString(text, k).equals(smallestStringBySearch(text, k))) {
                bad.add(text + "/" + k);
            }
        }
        check(testNumber, bad.isEmpty(), "1500 seeded random strings and values of k match the exhaustive search over "
                + "reachable strings | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        testNumber++;
        StringBuilder bigBuilder = new StringBuilder();
        for (int i = 0; i < 200_000; i++) {
            bigBuilder.append((char) ('a' + rng.nextInt(2)));
        }
        String big = bigBuilder.toString();
        String rotation = smallestString(big, 1);
        check(testNumber, rotation.length() == big.length() && (big + big).contains(rotation) && rotation.compareTo(big) <= 0,
                "200000 characters, k = 1, in linear time: a rotation no larger than the original");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
