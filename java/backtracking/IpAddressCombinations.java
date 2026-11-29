/*
 * This problem was asked by Snapchat.
 *
 * Given a string of digits, generate all possible valid IP address
 * combinations.
 *
 * IP addresses must follow the format A.B.C.D, where A, B, C, and D are
 * numbers between 0 and 255. Zero-prefixed numbers, such as 01 and 065, are
 * not allowed, except for 0 itself.
 *
 * For example, given "2542540123", you should return ['254.25.40.123',
 * '254.254.0.123']
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

public final class IpAddressCombinations {

    private IpAddressCombinations() {
    }

    /**
     * Backtracking over the four segments. Each segment takes 1 to 3 digits and must be 0..255 without a leading
     * zero (the single digit "0" is fine). Prune early: the digits left over must fit the segments still to come
     * (at least 1 and at most 3 digits each). Trying shorter segments first yields the results in the prompt's
     * order.
     *
     * <p>Returns a list of dotted strings; an empty list when none exist (including a string that is too short or
     * too long, or contains anything other than the ASCII digits 0-9). A {@code null} argument throws
     * {@link NullPointerException}.
     *
     * <p>Time Complexity: O(1) -- at most 3^4 segment choices
     * <p>Space Complexity: O(1)
     */
    public static List<String> validIpAddresses(String digits) {
        List<String> results = new ArrayList<>();
        if (!isAllDigits(digits) || digits.length() < 4 || digits.length() > 12) {
            return results;
        }
        place(digits, 0, new ArrayList<>(), results);
        return results;
    }

    private static boolean isAllDigits(String s) {
        if (s.isEmpty()) {
            return false;
        }
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch < '0' || ch > '9') {
                return false;
            }
        }
        return true;
    }

    private static boolean validSegment(String segment) {
        return segment.length() == 1 || (segment.charAt(0) != '0' && Integer.parseInt(segment) <= 255);
    }

    private static void place(String digits, int start, List<String> parts, List<String> results) {
        int remainingSegments = 4 - parts.size();
        int remainingDigits = digits.length() - start;
        if (remainingDigits < remainingSegments || remainingDigits > 3 * remainingSegments) {
            return;
        }
        if (remainingSegments == 0) {
            results.add(String.join(".", parts));
            return;
        }
        for (int length = 1; length <= 3; length++) {
            if (start + length > digits.length()) {
                break;
            }
            String segment = digits.substring(start, start + length);
            if (validSegment(segment)) {
                parts.add(segment);
                place(digits, start + length, parts, results);
                parts.remove(parts.size() - 1);
            }
        }
    }

    /** Independent oracle: try every way to place three cuts, then validate each piece. */
    public static List<String> validIpAddressesBruteForce(String digits) {
        List<String> found = new ArrayList<>();
        int n = digits.length();
        for (int a = 1; a < n; a++) {
            for (int b = a + 1; b < n; b++) {
                for (int c = b + 1; c < n; c++) {
                    String[] parts = {digits.substring(0, a), digits.substring(a, b), digits.substring(b, c),
                        digits.substring(c)};
                    boolean ok = true;
                    for (String p : parts) {
                        if (p.isEmpty() || p.length() > 3 || !(p.equals("0") || p.charAt(0) != '0')
                                || Integer.parseInt(p) > 255) {
                            ok = false;
                            break;
                        }
                    }
                    if (ok) {
                        found.add(String.join(".", parts));
                    }
                }
            }
        }
        return found;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static List<String> sorted(List<String> list) {
        List<String> copy = new ArrayList<>(list);
        Collections.sort(copy);
        return copy;
    }

    public static void main(String[] args) {
        String[] inputs = {"2542540123", "0000", "1111", "25525511135", "010010", "999", "1234567890123",
            "256256256256", "", "12a4"};
        List<List<String>> expecteds = List.of(
                List.of("254.25.40.123", "254.254.0.123"),
                List.of("0.0.0.0"),
                List.of("1.1.1.1"),
                List.of("255.255.11.135", "255.255.111.35"),
                List.of("0.10.0.10", "0.100.1.0"),       // no zero-prefixed segments
                List.of(),                                // too short
                List.of(),                                // too long
                List.of(),                                // every segment is above 255
                List.of(),
                List.of());

        int testNumber = 0;
        for (int i = 0; i < inputs.length; i++) {
            testNumber++;
            List<String> result = validIpAddresses(inputs[i]);
            check(testNumber, result.equals(expecteds.get(i)), "'" + inputs[i] + "' | Expected: " + expecteds.get(i)
                    + ", Got: " + result);
        }

        testNumber++;
        Random rng = new Random(37);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 600; round++) {
            int length = 4 + rng.nextInt(9);
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < length; i++) {
                sb.append("0125".charAt(rng.nextInt(4)));
            }
            String digits = sb.toString();
            if (!sorted(validIpAddresses(digits)).equals(sorted(validIpAddressesBruteForce(digits)))) {
                bad.add(digits);
            }
        }
        check(testNumber, bad.isEmpty(), "600 seeded random digit strings match the cut-placement oracle | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
