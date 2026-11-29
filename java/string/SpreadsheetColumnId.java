/*
 * This problem was asked by Dropbox.
 *
 * Spreadsheets often use this alphabetical encoding for its columns: "A",
 * "B", "C", ..., "AA", "AB", ..., "ZZ", "AAA", "AAB", ....
 *
 * Given a column number, return its alphabetical column id. For example,
 * given 1, return "A". Given 27, return "AA"
 */

import java.util.ArrayList;
import java.util.List;

public final class SpreadsheetColumnId {

    private SpreadsheetColumnId() {
    }

    /**
     * Bijective base 26: the digits are A..Z standing for 1..26, and there is no zero digit, which is why "Z" is
     * followed by "AA" rather than "BA". Peel off the last letter with (number - 1) % 26 and continue with
     * (number - 1) / 26; subtracting 1 first is what shifts the digit range from 1..26 to 0..25.
     *
     * <p>Throws {@link IllegalArgumentException} for numbers below 1. Takes a long (any value up to
     * Long.MAX_VALUE works).
     *
     * <p>Time Complexity: O(log26 number)
     * <p>Space Complexity: O(log26 number)
     */
    public static String columnId(long number) {
        if (number < 1) {
            throw new IllegalArgumentException("column numbers start at 1");
        }

        StringBuilder letters = new StringBuilder();
        while (number > 0) {
            long remainder = (number - 1) % 26;
            number = (number - 1) / 26;
            letters.append((char) ('A' + remainder));
        }
        return letters.reverse().toString();
    }

    /**
     * The inverse: "AA" -> 27. Used to verify the round trip. Anything other than a non-empty run of letters
     * A-Z throws {@link IllegalArgumentException}; a column id too large for a long throws
     * {@link ArithmeticException}.
     */
    public static long columnNumber(String column) {
        if (column == null || column.isEmpty()) {
            throw new IllegalArgumentException("column id must be upper-case letters");
        }
        long number = 0;
        for (int i = 0; i < column.length(); i++) {
            char letter = column.charAt(i);
            if (letter < 'A' || letter > 'Z') {
                throw new IllegalArgumentException("column id must be upper-case letters");
            }
            number = Math.addExact(Math.multiplyExact(number, 26L), letter - 'A' + 1);
        }
        return number;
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
        long[] numbers = {1, 2, 26, 27, 28, 52, 53, 702, 703, 704, 16384};     // 16384: the last column of a modern spreadsheet
        String[] expecteds = {"A", "B", "Z", "AA", "AB", "AZ", "BA", "ZZ", "AAA", "AAB", "XFD"};

        int testNumber = 0;
        for (int i = 0; i < numbers.length; i++) {
            testNumber++;
            String result = columnId(numbers[i]);
            check(testNumber, result.equals(expecteds[i]),
                    numbers[i] + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        testNumber++;
        List<Integer> bad = new ArrayList<>();
        for (int n = 1; n < 20000; n++) {
            if (columnNumber(columnId(n)) != n) {
                bad.add(n);
            }
        }
        check(testNumber, bad.isEmpty(), "round trip through columnNumber for 1..19999 | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        testNumber++;
        List<String> ids = new ArrayList<>();
        for (int n = 1; n < 1000; n++) {
            ids.add(columnId(n));
        }
        boolean ok = new java.util.HashSet<>(ids).size() == ids.size();
        for (int i = 0; i + 1 < ids.size() && ok; i++) {
            String a = ids.get(i);
            String b = ids.get(i + 1);
            ok = a.length() < b.length() || (a.length() == b.length() && a.compareTo(b) < 0);   // shorter first, then alphabetical
        }
        check(testNumber, ok, "ids are unique and ordered by (length, alphabetical)");

        for (long number : new long[] {0, -3}) {
            testNumber++;
            boolean rejected = false;
            try {
                columnId(number);
            } catch (IllegalArgumentException e) {
                rejected = true;
            }
            check(testNumber, rejected, number + " raises IllegalArgumentException");
        }

        testNumber++;
        String huge = columnId(Long.MAX_VALUE);
        check(testNumber, columnNumber(huge) == Long.MAX_VALUE, "Long.MAX_VALUE round-trips (" + huge + ")");

        testNumber++;
        boolean rejected = false;
        try {
            columnNumber("aa");
        } catch (IllegalArgumentException e) {
            rejected = true;
        }
        check(testNumber, rejected, "columnNumber rejects lower-case input");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
