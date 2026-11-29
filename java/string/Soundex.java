/*
 * This problem was asked by Grammarly.
 *
 * Soundex is an algorithm used to categorize phonetically, such that two names
 * that sound alike but are spelled differently have the same representation.
 *
 * Soundex maps every name to a string consisting of one letter and three
 * numbers, like M460.
 *
 * One version of the algorithm is as follows:
 *
 * 1. Remove consecutive consonants with the same sound (for example, change ck
 *    -> c).
 * 2. Keep the first letter. The remaining steps only apply to the rest of the
 *    string.
 * 3. Remove all vowels, including y, w, and h.
 * 4. Replace all consonants with the following digits:
 *    - b, f, p, v -> 1
 *    - c, g, j, k, q, s, x, z -> 2
 *    - d, t -> 3
 *    - l -> 4
 *    - m, n -> 5
 *    - r -> 6
 * 5. If you don't have three numbers yet, append zeros until you do. Keep the
 *    first three numbers.
 *
 * Using this scheme, Jackson and Jaxen both map to J250.
 *
 * Implement Soundex
 */

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Random;

public final class Soundex {

    private Soundex() {
    }

    /** CODES['x' - 'a'] is the digit of consonant x, or 0 for vowels, y, w and h. */
    private static final char[] CODES = new char[26];

    static {
        String[] groups = {"bfpv", "cgjkqsxz", "dt", "l", "mn", "r"};
        for (int d = 0; d < groups.length; d++) {
            for (char letter : groups[d].toCharArray()) {
                CODES[letter - 'a'] = (char) ('1' + d);
            }
        }
    }

    private static char codeOf(char letter) {
        return CODES[letter - 'a'];
    }

    private static String lettersOf(String name) {
        if (name == null) {
            throw new IllegalArgumentException("the name must contain at least one letter");
        }
        StringBuilder letters = new StringBuilder();
        for (char c : name.toLowerCase(Locale.ROOT).toCharArray()) {
            if (c >= 'a' && c <= 'z') {
                letters.append(c);
            }
        }
        return letters.toString();
    }

    /**
     * Follows the prompt's steps literally.
     * <ol>
     * <li>Collapse each run of ADJACENT consonants that share a digit (c, k and s in "Jackson" all sound alike)
     * into its first letter. This happens on the original spelling, so a vowel, y, w or h between two
     * same-sounding consonants keeps them apart (they are not consecutive).</li>
     * <li>Keep the first letter, upper-cased.</li>
     * <li>Drop the vowels and y, w, h from the rest.</li>
     * <li>Turn the remaining consonants into digits.</li>
     * <li>Pad with zeros (or cut) to exactly three digits.</li>
     * </ol>
     * Case and any non-letters (spaces, apostrophes, hyphens; accents are NOT transliterated: they are simply
     * skipped) are ignored. A name with no letters (or null) throws {@link IllegalArgumentException}.
     *
     * <p>This is the prompt's variant. The classic NARA/Knuth rules differ in small ways (for example h and w do
     * not separate same-sounding consonants there), so "Ashcraft" is A226 here, and A261 in the classic version.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static String soundex(String name) {
        String letters = lettersOf(name);
        if (letters.isEmpty()) {
            throw new IllegalArgumentException("the name must contain at least one letter");
        }
        List<Character> collapsed = new ArrayList<>();
        collapsed.add(letters.charAt(0));
        for (int i = 1; i < letters.length(); i++) {
            char letter = letters.charAt(i);
            char previous = collapsed.get(collapsed.size() - 1);
            if (codeOf(letter) != 0 && codeOf(previous) != 0 && codeOf(letter) == codeOf(previous)) {
                continue;
            }
            collapsed.add(letter);
        }
        StringBuilder digits = new StringBuilder();
        for (int i = 1; i < collapsed.size(); i++) {
            char code = codeOf(collapsed.get(i));
            if (code != 0) {
                digits.append(code);
            }
        }
        String padded = digits + "000";
        return Character.toUpperCase(collapsed.get(0)) + padded.substring(0, 3);
    }

    /**
     * Independent oracle: one left-to-right pass over the letters that keeps the "digit of the previous letter"
     * in a variable instead of building intermediate lists, written differently from {@link #soundex}.
     */
    public static String soundexByScanning(String name) {
        if (name == null) {
            throw new IllegalArgumentException("no letters");
        }
        char first = 0;
        StringBuilder output = new StringBuilder();
        char previousDigit = 0;
        for (char c : name.toLowerCase(Locale.ROOT).toCharArray()) {
            if (c < 'a' || c > 'z') {
                continue;
            }
            char digit = codeOf(c);                      // 0 for vowels, y, w, h
            if (first == 0) {
                first = Character.toUpperCase(c);
                previousDigit = digit;
                continue;
            }
            if (digit != 0 && digit != previousDigit) {
                output.append(digit);
            }
            previousDigit = digit;
        }
        if (first == 0) {
            throw new IllegalArgumentException("no letters");
        }
        return first + (output + "000").substring(0, 3);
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
        check(1, soundex("Jackson").equals("J250") && soundex("Jaxen").equals("J250"),
                "prompt example: Jackson and Jaxen both map to J250 | Got: " + soundex("Jackson") + ", " + soundex("Jaxen"));

        String[][] cases = {
            {"Robert", "R163"}, {"Rupert", "R163"}, {"Rubin", "R150"}, {"Tymczak", "T522"}, {"Pfister", "P236"},
            {"Lee", "L000"}, {"A", "A000"}, {"Smith", "S530"}, {"Smythe", "S530"}, {"Ashcraft", "A226"},
            {"Honeyman", "H555"}, {"Washington", "W252"}, {"Lloyd", "L300"}, {"Gutierrez", "G362"},
        };
        int testNumber = 1;
        for (String[] c : cases) {
            testNumber++;
            String result = soundex(c[0]);
            check(testNumber, result.equals(c[1]) && result.equals(soundexByScanning(c[0])),
                    c[0] + " | Expected: " + c[1] + ", Got: " + result + ", scanning: " + soundexByScanning(c[0]));
        }

        testNumber++;
        check(testNumber, soundex("JACKSON").equals(soundex("jackson")) && soundex("jackson").equals(soundex("  Jack-son "))
                && soundex("jackson").equals("J250"), "case, spaces and hyphens do not matter");

        testNumber++;
        List<String> errors = new ArrayList<>();
        for (String bad : new String[] {"", "123", " - ", null}) {
            try {
                soundex(bad);
                errors.add(bad);
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(testNumber, errors.isEmpty(), "a name with no letters (or null) raises IllegalArgumentException | Accepted: " + errors);

        testNumber++;
        Random rng = new Random(156);
        List<String> bad = new ArrayList<>();
        boolean onlyFourChars = true;
        for (int round = 0; round < 3000; round++) {
            StringBuilder sb = new StringBuilder();
            int length = 1 + rng.nextInt(10);
            for (int i = 0; i < length; i++) {
                sb.append((char) ('a' + rng.nextInt(26)));
            }
            String name = sb.toString();
            String result = soundex(name);
            onlyFourChars &= result.length() == 4;
            if (!result.equals(soundexByScanning(name)) || result.length() != 4 || !Character.isUpperCase(result.charAt(0))
                    || !result.substring(1).chars().allMatch(ch -> ch >= '0' && ch <= '9')
                    || result.charAt(0) != Character.toUpperCase(name.charAt(0))) {
                bad.add(name);
            }
        }
        check(testNumber, bad.isEmpty() && onlyFourChars, "3000 seeded random names: always one letter + three digits, "
                + "first letter kept, and the two implementations agree | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
