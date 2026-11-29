/*
 * This problem was asked by Facebook.
 *
 * We have some historical clickstream data gathered from our site anonymously using cookies. The histories contain URLs that users have visited in chronological order.
 *
 * Write a function that takes two users' browsing histories as input and returns the longest contiguous sequence of URLs that appear in both.
 *
 * For example, given the following two users' histories:
 *
 * user1 = ['/home', '/register', '/login', '/user', '/one', '/two']
 * user2 = ['/home', '/red', '/login', '/user', '/one', '/pink']
 * You should return the following:
 *
 * ['/login', '/user', '/one']
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public final class LongestCommonBrowsingSequence {

    private LongestCommonBrowsingSequence() {
    }

    /**
     * Longest common CONTIGUOUS run (longest common substring, over URLs instead of characters). run[j] is the
     * length of the common run ending at user1[i] and user2[j]: it extends the run ending at the previous pair
     * when the two URLs match, and resets to 0 when they differ. The best length and where it ends are tracked,
     * and the run is read back from user1. Only the previous row is kept. Ties go to the run that appears first
     * in user1. Returns an empty list when the histories share no URL.
     *
     * <p>Time Complexity: O(n * m)
     * <p>Space Complexity: O(m)
     */
    public static List<String> longestCommonSequence(List<String> user1, List<String> user2) {
        int bestLength = 0;
        int bestEnd = 0;
        int[] previous = new int[user2.size() + 1];
        for (int i = 1; i <= user1.size(); i++) {
            String url = user1.get(i - 1);
            int[] current = new int[user2.size() + 1];
            for (int j = 1; j <= user2.size(); j++) {
                if (url.equals(user2.get(j - 1))) {
                    current[j] = previous[j - 1] + 1;
                    if (current[j] > bestLength) {
                        bestLength = current[j];
                        bestEnd = i;
                    }
                }
            }
            previous = current;
        }
        return new ArrayList<>(user1.subList(bestEnd - bestLength, bestEnd));
    }

    /** Independent oracle: the length of the longest user1 slice that occurs as a slice of user2. */
    public static int longestCommonByBruteForce(List<String> user1, List<String> user2) {
        int longest = 0;
        for (int start = 0; start < user1.size(); start++) {
            for (int end = start + 1; end <= user1.size(); end++) {
                List<String> piece = user1.subList(start, end);
                if (occursIn(piece, user2)) {
                    longest = Math.max(longest, piece.size());
                }
            }
        }
        return longest;
    }

    private static boolean occursIn(List<String> piece, List<String> history) {
        for (int k = 0; k + piece.size() <= history.size(); k++) {
            if (history.subList(k, k + piece.size()).equals(piece)) {
                return true;
            }
        }
        return false;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static List<String> list(String... items) {
        return Arrays.asList(items);
    }

    public static void main(String[] args) {
        List<String> user1 = list("/home", "/register", "/login", "/user", "/one", "/two");
        List<String> user2 = list("/home", "/red", "/login", "/user", "/one", "/pink");
        List<String> result = longestCommonSequence(user1, user2);
        check(1, result.equals(list("/login", "/user", "/one")), "prompt example | Got: " + result);

        List<List<List<String>>> testCases = List.of(
                List.of(list(), list(), list()),
                List.of(list("a"), list(), list()),
                List.of(list("a"), list("b"), list()),
                List.of(list("a"), list("a"), list("a")),
                List.of(list("a", "b"), list("b", "a"), list("a")),
                List.of(list("a", "b", "c"), list("a", "b", "c"), list("a", "b", "c")),
                List.of(list("a", "b", "c", "d"), list("b", "c"), list("b", "c")),
                List.of(list("a", "x", "b", "c"), list("a", "b", "c"), list("b", "c")),               // a gap breaks contiguity
                List.of(list("a", "b", "x", "c", "d"), list("a", "b", "y", "c", "d"), list("a", "b")), // tie: the first run in user1
                List.of(list("a", "a", "a"), list("a", "a"), list("a", "a")));
        int testNumber = 1;
        for (List<List<String>> testCase : testCases) {
            testNumber++;
            List<String> first = testCase.get(0);
            List<String> second = testCase.get(1);
            List<String> expected = testCase.get(2);
            result = longestCommonSequence(first, second);
            check(testNumber, result.equals(expected),
                    first + " vs " + second + " | Expected: " + expected + ", Got: " + result);
        }

        testNumber++;
        Random rng = new Random(191);
        String alphabet = "abc";
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 1500; round++) {
            List<String> first = new ArrayList<>();
            for (int i = rng.nextInt(10); i > 0; i--) {
                first.add(String.valueOf(alphabet.charAt(rng.nextInt(alphabet.length()))));
            }
            List<String> second = new ArrayList<>();
            for (int i = rng.nextInt(10); i > 0; i--) {
                second.add(String.valueOf(alphabet.charAt(rng.nextInt(alphabet.length()))));
            }
            result = longestCommonSequence(first, second);
            boolean found = occursIn(result, second) && occursIn(result, first);
            if (result.size() != longestCommonByBruteForce(first, second) || !found) {
                bad.add(first + " vs " + second);
            }
        }
        check(testNumber, bad.isEmpty(), "1500 seeded random histories: the length equals the brute-force maximum "
                + "and the run really occurs in both | Bad: " + (bad.isEmpty() ? "[]" : bad.get(0)));

        testNumber++;
        List<String> first = new ArrayList<>();
        List<String> second = new ArrayList<>();
        for (int i = 0; i < 1500; i++) {
            first.add("/page" + (i % 50));
            second.add("/page" + ((i + 7) % 50));
        }
        result = longestCommonSequence(first, second);
        check(testNumber, result.size() == 1493,
                "two 1500-click histories in O(n*m) with a single row of memory | Got length " + result.size());

        if (failures > 0) {
            System.exit(1);
        }
    }
}
