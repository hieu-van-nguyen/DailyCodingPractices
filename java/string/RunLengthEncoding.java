/*
 * This problem was asked by Amazon.
 *
 * Run-length encoding is a fast and simple method of encoding strings. The
 * basic idea is to represent repeated successive characters as a single
 * count and character. For example, the string "AAAABBBCCDAA" would be
 * encoded as "4A3B2C1D2A".
 *
 * Implement run-length encoding and decoding. You can assume the string to
 * be encoded have no digits and consists solely of alphabetic characters.
 * You can assume the string to be decoded is valid.
 */

import java.util.Random;

public final class RunLengthEncoding {

    private RunLengthEncoding() {
    }

    /**
     * Single pass, tracking the current run's character and length; flush "&lt;count&gt;&lt;char&gt;" to the
     * output whenever the run breaks (or at the end of the string).
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static String encode(String s) {
        if (s.isEmpty()) {
            return "";
        }

        StringBuilder parts = new StringBuilder();
        char current = s.charAt(0);
        int count = 1;

        for (int i = 1; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == current) {
                count++;
            } else {
                parts.append(count).append(current);
                current = c;
                count = 1;
            }
        }

        parts.append(count).append(current);
        return parts.toString();
    }

    /**
     * Single pass, accumulating consecutive digit characters into a (possibly multi-digit) count before reading
     * the single letter that terminates the run and repeating it that many times. A count that does not fit an
     * int (the decoded text could not exist anyway) throws {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(n) where n is the length of the decoded output
     * <p>Space Complexity: O(n)
     */
    public static String decode(String s) {
        StringBuilder parts = new StringBuilder();
        int count = 0;

        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (Character.isDigit(c)) {
                try {
                    count = Math.addExact(Math.multiplyExact(count, 10), Character.digit(c, 10));
                } catch (ArithmeticException e) {
                    throw new IllegalArgumentException("run length too large");
                }
            } else {
                parts.append(String.valueOf(c).repeat(count));
                count = 0;
            }
        }

        return parts.toString();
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
        String[][] encodeCases = {
            {"AAAABBBCCDAA", "4A3B2C1D2A"},
            {"", ""},
            {"A", "1A"},
            {"ABCD", "1A1B1C1D"},
            {"AAAAAAAAAAAA", "12A"},    // 12 As -- exercises multi-digit counts
        };

        int testNumber = 0;
        for (String[] c : encodeCases) {
            testNumber++;
            String result = encode(c[0]);
            check(testNumber, result.equals(c[1]),
                    "Encode | Input: '" + c[0] + "' | Expected: '" + c[1] + "', Got: '" + result + "'");
        }

        String[][] decodeCases = {
            {"4A3B2C1D2A", "AAAABBBCCDAA"},
            {"", ""},
            {"1A", "A"},
            {"1A1B1C1D", "ABCD"},
            {"12A", "AAAAAAAAAAAA"},    // multi-digit count must be accumulated, not just the last digit
        };

        for (String[] c : decodeCases) {
            testNumber++;
            String result = decode(c[0]);
            check(testNumber, result.equals(c[1]),
                    "Decode | Input: '" + c[0] + "' | Expected: '" + c[1] + "', Got: '" + result + "'");
        }

        testNumber++;
        Random rng = new Random(88);
        int bad = 0;
        for (int round = 0; round < 2000; round++) {
            StringBuilder sb = new StringBuilder();
            int length = rng.nextInt(40);
            for (int i = 0; i < length; i++) {
                sb.append((char) ('A' + rng.nextInt(3)));
            }
            String text = sb.toString();
            if (!decode(encode(text)).equals(text)) {
                bad++;
            }
        }
        check(testNumber, bad == 0, "2000 seeded random strings survive decode(encode(s)) | Bad: " + bad);

        testNumber++;
        String run = "Z".repeat(100_000) + "Y";
        check(testNumber, encode(run).equals("100000Z1Y") && decode("100000Z1Y").equals(run),
                "a run of 100000 characters round-trips (multi-digit count)");

        testNumber++;
        boolean rejected;
        try {
            decode("99999999999A");
            rejected = false;
        } catch (IllegalArgumentException e) {
            rejected = true;
        }
        check(testNumber, rejected, "a run length beyond an int throws IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
