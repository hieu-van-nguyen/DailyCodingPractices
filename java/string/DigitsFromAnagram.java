/*
 * This problem was asked by Slack.
 *
 * You are given a string formed by concatenating several words corresponding to
 * the integers zero through nine and then anagramming.
 *
 * For example, the input could be 'niesevehrtfeev', which is an anagram of
 * 'threefiveseven'. Note that there can be multiple instances of each integer.
 *
 * Given this string, return the original integers in sorted order. In the
 * example above, this would be 357
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.TreeSet;

public final class DigitsFromAnagram {

    private DigitsFromAnagram() {
    }

    public static final String[] WORDS = {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"};

    /** (digit, a letter that identifies it among the digits not yet removed). */
    private static final int[] DECODE_DIGITS = {0, 2, 4, 6, 8, 1, 3, 5, 7, 9};
    private static final char[] DECODE_MARKERS = {'z', 'w', 'u', 'x', 'g',     // letters unique to one word
        'o', 'h', 'f', 's', 'i'};                                              // unique once the earlier digits are gone

    /**
     * Each digit is recognised by a letter that no other remaining word has: z only in zero, w only in two,
     * u only in four, x only in six, g only in eight; after those are removed: o only in one, h only in three
     * (eight is gone), f only in five (four is gone), s only in seven (six is gone) and i only in nine
     * (five, six, eight are gone). Count the identifying letter, subtract that many copies of the whole word
     * from the letter counts, and move on. Returns the digits in sorted order as a string
     * ("niesevehrtfeev" -> "357"; the empty string -> "").
     *
     * <p>Throws {@link IllegalArgumentException} if the string is null, contains anything but lower-case
     * ASCII letters, or is not an anagram of concatenated digit words (a word's letters cannot be removed, or
     * letters are left over at the end).
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static String originalDigits(String scrambled) {
        if (scrambled == null) {
            throw new IllegalArgumentException("expected a string of lower-case letters");
        }
        int[] letters = new int[26];
        for (int i = 0; i < scrambled.length(); i++) {
            char c = scrambled.charAt(i);
            if (c < 'a' || c > 'z') {
                throw new IllegalArgumentException("expected a string of lower-case letters");
            }
            letters[c - 'a']++;
        }
        int[] copies = new int[10];
        for (int step = 0; step < DECODE_DIGITS.length; step++) {
            int digit = DECODE_DIGITS[step];
            int times = letters[DECODE_MARKERS[step] - 'a'];
            copies[digit] = times;
            for (char letter : WORDS[digit].toCharArray()) {
                letters[letter - 'a'] -= times;
                if (letters[letter - 'a'] < 0) {
                    throw new IllegalArgumentException("not an anagram of digit words");
                }
            }
        }
        for (int count : letters) {
            if (count != 0) {
                throw new IllegalArgumentException("not an anagram of digit words");
            }
        }
        StringBuilder result = new StringBuilder();
        for (int digit = 0; digit < 10; digit++) {
            for (int i = 0; i < copies[digit]; i++) {
                result.append((char) ('0' + digit));
            }
        }
        return result.toString();
    }

    /**
     * Independent oracle: exhaustive search over how many copies of each word to remove (words tried in
     * increasing digit order), with memoisation on the remaining letter counts. Returns the digit string or
     * {@code null} when no decomposition exists.
     */
    public static String originalDigitsBySearch(String scrambled) {
        TreeSet<Character> keySet = new TreeSet<>();
        for (String word : WORDS) {
            for (char c : word.toCharArray()) {
                keySet.add(c);
            }
        }
        for (char c : scrambled.toCharArray()) {
            keySet.add(c);
        }
        List<Character> keys = new ArrayList<>(keySet);
        int[] start = new int[keys.size()];
        for (char c : scrambled.toCharArray()) {
            start[keys.indexOf(c)]++;
        }
        int[][] wordCounts = new int[10][keys.size()];
        for (int d = 0; d < 10; d++) {
            for (char c : WORDS[d].toCharArray()) {
                wordCounts[d][keys.indexOf(c)]++;
            }
        }
        return solve(start, 0, wordCounts, new HashMap<>());
    }

    private static String solve(int[] remaining, int firstDigit, int[][] wordCounts, Map<String, String> memo) {
        boolean empty = true;
        for (int count : remaining) {
            if (count != 0) {
                empty = false;
                break;
            }
        }
        if (empty) {
            return "";
        }
        String memoKey = java.util.Arrays.toString(remaining) + "|" + firstDigit;
        if (memo.containsKey(memoKey)) {
            return memo.get(memoKey);
        }
        String answer = null;
        for (int digit = firstDigit; digit < 10 && answer == null; digit++) {
            int[] after = new int[remaining.length];
            boolean possible = true;
            for (int i = 0; i < remaining.length; i++) {
                after[i] = remaining[i] - wordCounts[digit][i];
                if (after[i] < 0) {
                    possible = false;
                    break;
                }
            }
            if (!possible) {
                continue;
            }
            String rest = solve(after, digit, wordCounts, memo);
            if (rest != null) {
                answer = digit + rest;
            }
        }
        memo.put(memoKey, answer);
        return answer;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String reverse(String s) {
        return new StringBuilder(s).reverse().toString();
    }

    private static String shuffledWords(Random rng, List<Integer> digits) {
        List<Character> letters = new ArrayList<>();
        for (int d : digits) {
            for (char c : WORDS[d].toCharArray()) {
                letters.add(c);
            }
        }
        Collections.shuffle(letters, rng);
        StringBuilder sb = new StringBuilder();
        for (char c : letters) {
            sb.append(c);
        }
        return sb.toString();
    }

    private static String sortedDigits(List<Integer> digits) {
        List<Integer> sorted = new ArrayList<>(digits);
        Collections.sort(sorted);
        StringBuilder sb = new StringBuilder();
        for (int d : sorted) {
            sb.append(d);
        }
        return sb.toString();
    }

    private static boolean throwsIllegalArgument(String text) {
        try {
            originalDigits(text);
            return false;
        } catch (IllegalArgumentException e) {
            return true;
        }
    }

    public static void main(String[] args) {
        String result = originalDigits("niesevehrtfeev");
        check(1, result.equals("357"), "prompt example: 'niesevehrtfeev' | Expected: 357, Got: " + result);

        String[][] cases = {
            {"", ""}, {"zero", "0"}, {"orez", "0"}, {"owt", "2"}, {"eno" + "owt", "12"}, {"enin", "9"},
            {reverse("eightnineeight"), "889"}, {reverse(String.join("", WORDS)), "0123456789"},
            {reverse("zeroone"), "01"}, {"nnnniiee", "99"},
        };
        int number = 1;
        for (String[] c : cases) {
            number++;
            result = originalDigits(c[0]);
            check(number, result.equals(c[1]) && result.equals(originalDigitsBySearch(c[0])), "'" + c[0]
                    + "' | Expected: '" + c[1] + "', Got: '" + result + "'");
        }

        number++;
        Random rng = new Random(163);
        int bad = 0;
        TreeSet<Integer> seen = new TreeSet<>();
        for (int round = 0; round < 3000; round++) {
            List<Integer> digits = new ArrayList<>();
            int count = rng.nextInt(13);
            for (int i = 0; i < count; i++) {
                digits.add(rng.nextInt(10));
            }
            String text = shuffledWords(rng, digits);
            seen.addAll(digits);
            if (!originalDigits(text).equals(sortedDigits(digits))) {
                bad++;
            }
        }
        check(number, bad == 0 && seen.size() == 10, "3000 seeded random multisets of digit words, shuffled: the sorted "
                + "digits are recovered | Bad: " + bad);

        number++;
        bad = 0;
        for (int round = 0; round < 600; round++) {
            List<Integer> digits = new ArrayList<>();
            int count = 1 + rng.nextInt(4);
            for (int i = 0; i < count; i++) {
                digits.add(rng.nextInt(10));
            }
            String text = shuffledWords(rng, digits);
            if (!originalDigits(text).equals(originalDigitsBySearch(text))) {
                bad++;
            }
        }
        check(number, bad == 0, "600 short cases agree with the exhaustive-search decoder | Bad: " + bad);

        number++;
        String[] invalid = {"abc", "zer", "zeroo", "onee", "tw", "x", "ninee", "threeon", "ZERO", "ze ro", "0", "zero1"};
        List<String> accepted = new ArrayList<>();
        boolean agree = true;
        for (String text : invalid) {
            if (!throwsIllegalArgument(text)) {
                accepted.add(text);
            }
            if (text.chars().allMatch(ch -> ch >= 'a' && ch <= 'z')) {
                agree &= originalDigitsBySearch(text) == null;
            }
        }
        check(number, accepted.isEmpty() && agree, "strings that are not anagrams of digit words (or not lower-case "
                + "letters) raise IllegalArgumentException; the search oracle finds no decomposition for the "
                + "letter-only ones | Accepted: " + accepted);

        number++;
        // Python rejects non-string input (None, 357, ['zero']); Java's nearest equivalents are null and non-ASCII letters.
        List<String> errors = new ArrayList<>();
        for (String badInput : new String[]{null, "z\u00e9ro", "\u0437ero"}) {
            if (!throwsIllegalArgument(badInput)) {
                errors.add(String.valueOf(badInput));
            }
        }
        check(number, errors.isEmpty(), "null and non-ASCII input raise IllegalArgumentException | Accepted: " + errors);

        number++;
        StringBuilder text = new StringBuilder();
        StringBuilder expected = new StringBuilder();
        for (int d = 0; d < 10; d++) {
            text.append(WORDS[d].repeat(20_000));
            expected.append(String.valueOf(d).repeat(20_000));
        }
        check(number, originalDigits(text.toString()).equals(expected.toString()),
                "200000 digit words (about 750000 letters) in linear time");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
