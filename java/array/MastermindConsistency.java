/*
 * This problem was asked by Facebook.
 *
 * Mastermind is a two-player game in which the first player attempts to guess the secret code of the second. In this version, the code may be any six-digit number with all distinct digits.
 *
 * Each turn the first player guesses some number, and the second player responds by saying how many digits in this number correctly matched their location in the secret code. For example, if the secret code were 123456, then a guess of 175286 would score two, since 1 and 6 were correctly placed.
 *
 * Write an algorithm which, given a sequence of guesses and their scores, determines whether there exists some secret code that could have produced them.
 *
 * For example, for the following scores you should return True, since they correspond to the secret code 123456:
 *
 * {175286: 2, 293416: 3, 654321: 0}
 * However, it is impossible for any key to result in the following scores, so in this case you should return False:
 *
 * {123456: 4, 345678: 4, 567890: 4}
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class MastermindConsistency {

    private static final int CODE_LENGTH = 6;

    private MastermindConsistency() {
    }

    /**
     * Backtracking over the six positions of the secret, left to right, trying each unused digit. For every guess
     * we keep how many of its digits matched so far, and abandon a partial code as soon as it cannot lead to the
     * required score: matches so far &gt; score (already too many), or matches so far + positions left &lt; score
     * (cannot reach the score). A complete code that survives satisfies every score. The search space is at most
     * 10*9*8*7*6*5 = 151200 codes and pruning usually cuts it far lower. The code must be a genuine six-digit
     * number: distinct digits, no leading zero.
     *
     * <p>{@code guesses} is a list of {@code {guess, score}} pairs (so the same guess may appear twice with
     * different scores); each guess must be a six-digit integer (100000..999999, digits may repeat in a guess)
     * and each score a count from 0 to 6, and each pair must have exactly two entries, otherwise
     * {@link IllegalArgumentException}. Returns a consistent code, or {@code null} if no code exists.
     *
     * <p>Time Complexity: O(10!/4! * G) worst case, a constant for the fixed code length (G guesses)
     * <p>Space Complexity: O(G)
     */
    public static Integer findCode(List<int[]> guesses) {
        int count = guesses.size();
        int[][] digitsOf = new int[count][];
        int[] scores = new int[count];
        for (int g = 0; g < count; g++) {
            int[] pair = guesses.get(g);
            if (pair == null || pair.length != 2) {
                throw new IllegalArgumentException("each entry must be a {guess, score} pair");
            }
            int guess = pair[0];
            int score = pair[1];
            if (guess < 100000 || guess > 999999) {
                throw new IllegalArgumentException("guess must be a six-digit integer, got " + guess);
            }
            if (score < 0 || score > CODE_LENGTH) {
                throw new IllegalArgumentException("score must be between 0 and " + CODE_LENGTH + ", got " + score);
            }
            String text = Integer.toString(guess);
            digitsOf[g] = new int[CODE_LENGTH];
            for (int i = 0; i < CODE_LENGTH; i++) {
                digitsOf[g][i] = text.charAt(i) - '0';
            }
            scores[g] = score;
        }

        int[] matches = new int[count];
        int[] code = new int[CODE_LENGTH];
        boolean[] used = new boolean[10];
        if (!place(0, digitsOf, scores, matches, code, used)) {
            return null;
        }
        int value = 0;
        for (int digit : code) {
            value = value * 10 + digit;
        }
        return value;
    }

    /** Convenience overload taking a {@code {guess: score}} map, as in the prompt. */
    public static Integer findCode(Map<Integer, Integer> guesses) {
        List<int[]> pairs = new ArrayList<>();
        for (Map.Entry<Integer, Integer> entry : guesses.entrySet()) {
            pairs.add(new int[]{entry.getKey(), entry.getValue()});
        }
        return findCode(pairs);
    }

    private static boolean place(int position, int[][] digitsOf, int[] scores, int[] matches, int[] code,
                                 boolean[] used) {
        if (position == CODE_LENGTH) {
            for (int g = 0; g < scores.length; g++) {
                if (matches[g] != scores[g]) {
                    return false;
                }
            }
            return true;
        }
        int leftAfter = CODE_LENGTH - position - 1;
        for (int digit = 0; digit < 10; digit++) {
            if (used[digit] || (position == 0 && digit == 0)) {
                continue;
            }
            boolean ok = true;
            for (int g = 0; g < scores.length; g++) {
                if (digitsOf[g][position] == digit) {
                    matches[g]++;
                }
            }
            for (int g = 0; g < scores.length; g++) {
                if (matches[g] > scores[g] || matches[g] + leftAfter < scores[g]) {
                    ok = false;
                    break;
                }
            }
            if (ok) {
                used[digit] = true;
                code[position] = digit;
                if (place(position + 1, digitsOf, scores, matches, code, used)) {
                    return true;
                }
                used[digit] = false;
            }
            for (int g = 0; g < scores.length; g++) {
                if (digitsOf[g][position] == digit) {
                    matches[g]--;
                }
            }
        }
        return false;
    }

    /** True if some secret code could have produced all of the scores. */
    public static boolean isConsistent(List<int[]> guesses) {
        return findCode(guesses) != null;
    }

    /** True if some secret code could have produced all of the scores (map form). */
    public static boolean isConsistent(Map<Integer, Integer> guesses) {
        return findCode(guesses) != null;
    }

    /**
     * Independent oracle: test every code (arrangements of 6 distinct digits, no leading zero) against every
     * guess.
     */
    public static boolean isConsistentByBruteForce(Map<Integer, Integer> guesses) {
        List<int[]> pairs = new ArrayList<>();
        for (Map.Entry<Integer, Integer> entry : guesses.entrySet()) {
            pairs.add(new int[]{entry.getKey(), entry.getValue()});
        }
        return bruteForce(new int[CODE_LENGTH], 0, new boolean[10], pairs);
    }

    private static boolean bruteForce(int[] code, int position, boolean[] used, List<int[]> pairs) {
        if (position == CODE_LENGTH) {
            for (int[] pair : pairs) {
                if (score(code, pair[0]) != pair[1]) {
                    return false;
                }
            }
            return true;
        }
        for (int digit = position == 0 ? 1 : 0; digit < 10; digit++) {
            if (used[digit]) {
                continue;
            }
            used[digit] = true;
            code[position] = digit;
            if (bruteForce(code, position + 1, used, pairs)) {
                return true;
            }
            used[digit] = false;
        }
        return false;
    }

    private static int score(int[] code, int guess) {
        String text = Integer.toString(guess);
        int matched = 0;
        for (int i = 0; i < CODE_LENGTH; i++) {
            if (text.charAt(i) - '0' == code[i]) {
                matched++;
            }
        }
        return matched;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static Map<Integer, Integer> map(int... keyValues) {
        Map<Integer, Integer> result = new LinkedHashMap<>();
        for (int i = 0; i < keyValues.length; i += 2) {
            result.put(keyValues[i], keyValues[i + 1]);
        }
        return result;
    }

    private static List<int[]> pairs(int... keyValues) {
        List<int[]> result = new ArrayList<>();
        for (int i = 0; i < keyValues.length; i += 2) {
            result.add(new int[]{keyValues[i], keyValues[i + 1]});
        }
        return result;
    }

    public static void main(String[] args) {
        Map<Integer, Integer> first = map(175286, 2, 293416, 3, 654321, 0);
        Integer result = findCode(first);
        check(1, isConsistent(first) && result != null, "prompt example 1: consistent (123456 works) | Got: " + result);

        boolean checks = result != null;
        if (result != null) {
            int[] code = new int[CODE_LENGTH];
            String codeText = Integer.toString(result);
            boolean[] seen = new boolean[10];
            boolean distinct = codeText.length() == CODE_LENGTH;
            for (int i = 0; distinct && i < CODE_LENGTH; i++) {
                code[i] = codeText.charAt(i) - '0';
                distinct = !seen[code[i]];
                seen[code[i]] = true;
            }
            for (Map.Entry<Integer, Integer> entry : first.entrySet()) {
                checks = checks && score(code, entry.getKey()) == entry.getValue();
            }
            checks = checks && distinct;
        }
        check(2, checks, "the code returned reproduces every score and has six distinct digits | Code: " + result);

        Map<Integer, Integer> second = map(123456, 4, 345678, 4, 567890, 4);
        check(3, !isConsistent(second) && findCode(second) == null, "prompt example 2: impossible");

        Integer perfect = findCode(map(123456, 6));
        check(4, isConsistent(new HashMap<Integer, Integer>()) && isConsistent(map(123456, 6))
                && perfect != null && perfect == 123456,
                "no guesses, or a perfect score, are consistent");

        check(5, !isConsistent(pairs(123456, 6, 123456, 5)) && isConsistent(pairs(123456, 5)),
                "the same guess with two different scores is rejected, while a lone score of 5 is possible "
                        + "(the sixth digit comes from 0, 7, 8 or 9)");

        check(6, !isConsistent(map(112233, 6)) && isConsistent(map(112233, 2)),
                "a guess with repeated digits can never score 6 but can score less");

        int testNumber = 6;
        // Python also rejects a str guess and a float score; those cannot be expressed with int pairs, so they are
        // replaced by a pair of the wrong length.
        List<List<int[]>> malformed = List.of(
                pairs(12345, 1), pairs(1234567, 1), pairs(123456, 7), pairs(123456, -1), pairs(-12345, 1),
                List.of(new int[]{123456}));
        List<String> errors = new ArrayList<>();
        for (List<int[]> bad : malformed) {
            try {
                findCode(bad);
                errors.add(bad.get(0).length > 0 ? Integer.toString(bad.get(0)[0]) : "?");
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        testNumber++;
        check(testNumber, errors.isEmpty(), "malformed guesses or scores raise IllegalArgumentException | Accepted: " + errors);

        Random rng = new Random(165);
        testNumber++;
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            int[] secret = new int[CODE_LENGTH];
            secret[0] = 1 + rng.nextInt(9);
            List<Integer> pool = new ArrayList<>();
            for (int d = 0; d < 10; d++) {
                if (d != secret[0]) {
                    pool.add(d);
                }
            }
            Collections.shuffle(pool, rng);
            for (int i = 1; i < CODE_LENGTH; i++) {
                secret[i] = pool.get(i - 1);
            }
            Map<Integer, Integer> guesses = new LinkedHashMap<>();
            int games = 1 + rng.nextInt(5);
            for (int k = 0; k < games; k++) {
                int guess = 1 + rng.nextInt(9);
                for (int i = 1; i < CODE_LENGTH; i++) {
                    guess = guess * 10 + rng.nextInt(10);
                }
                guesses.put(guess, score(secret, guess));
            }
            if (!isConsistent(guesses)) {
                bad.add(guesses.toString());
            }
        }
        check(testNumber, bad.isEmpty(),
                "300 seeded random games generated from a hidden secret are all reported consistent | Bad: "
                        + bad.subList(0, Math.min(1, bad.size())));

        testNumber++;
        bad = new ArrayList<>();
        int inconsistent = 0;
        for (int round = 0; round < 40; round++) {
            Map<Integer, Integer> guesses = new LinkedHashMap<>();
            int games = 2 + rng.nextInt(3);
            for (int k = 0; k < games; k++) {
                guesses.put(100000 + rng.nextInt(900000), rng.nextInt(6));
            }
            boolean expected = isConsistentByBruteForce(guesses);
            if (!expected) {
                inconsistent++;
            }
            if (isConsistent(guesses) != expected) {
                bad.add(guesses.toString());
            }
        }
        check(testNumber, bad.isEmpty(), "40 seeded random score sets (so " + inconsistent
                + " are impossible) match the exhaustive check over all codes | Bad: "
                + bad.subList(0, Math.min(1, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
