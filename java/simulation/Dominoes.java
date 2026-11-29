/*
 * This problem was asked by Microsoft.
 *
 * You are given an string representing the initial conditions of some
 * dominoes. Each element can take one of three values:
 *
 * L, meaning the domino has just been pushed to the left,
 * R, meaning the domino has just been pushed to the right, or
 * ., meaning the domino is standing still.
 * Determine the orientation of each tile when the dominoes stop falling.
 * Note that if a domino receives a force from the left and right side
 * simultaneously, it will remain upright.
 *
 * For example, given the string .L.R....L, you should return LL.RRRLLL.
 *
 * Given the string ..R...L.L, you should return ..RR.LLLL
 */

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public final class Dominoes {

    private Dominoes() {
    }

    /**
     * Force-array method, two sweeps, no simulation of time steps.
     * <ul>
     * <li>Left to right: an 'R' sets a force equal to the board length, which then fades by one per tile; an 'L'
     * blocks it (force 0). A tile's rightward force is how strongly (how recently) the nearest 'R' on its left
     * pushes it, if nothing blocks it in between.</li>
     * <li>Right to left: the same with 'L' and a leftward (negative) force.</li>
     * </ul>
     * Adding both: a positive total means the nearest push came from the left and is closer than any from the
     * right, so the tile falls right; a negative total falls left; zero means equal distances (or no push) and the
     * tile stays upright. A starting 'R' or 'L' keeps its own direction, since the other sweep resets to 0 there.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static String finalDominoes(String dominoes) {
        int n = dominoes.length();
        int[] forces = new int[n];

        int force = 0;
        for (int i = 0; i < n; i++) {
            char tile = dominoes.charAt(i);
            if (tile == 'R') {
                force = n;
            } else if (tile == 'L') {
                force = 0;
            } else {
                force = Math.max(force - 1, 0);
            }
            forces[i] += force;
        }

        force = 0;
        for (int i = n - 1; i >= 0; i--) {
            char tile = dominoes.charAt(i);
            if (tile == 'L') {
                force = n;
            } else if (tile == 'R') {
                force = 0;
            } else {
                force = Math.max(force - 1, 0);
            }
            forces[i] -= force;
        }

        StringBuilder sb = new StringBuilder(n);
        for (int f : forces) {
            sb.append(f > 0 ? 'R' : f < 0 ? 'L' : '.');
        }
        return sb.toString();
    }

    /** Independent oracle: advance time one step at a time until nothing changes. */
    public static String finalDominoesBySimulation(String dominoes) {
        String current = dominoes;
        while (true) {
            char[] next = current.toCharArray();
            for (int i = 0; i < current.length(); i++) {
                if (current.charAt(i) != '.') {
                    continue;
                }
                boolean fromLeft = i > 0 && current.charAt(i - 1) == 'R';
                boolean fromRight = i + 1 < current.length() && current.charAt(i + 1) == 'L';
                if (fromLeft != fromRight) {                 // exactly one side pushes; both cancel out
                    next[i] = fromLeft ? 'R' : 'L';
                }
            }
            String nextString = new String(next);
            if (nextString.equals(current)) {
                return current;
            }
            current = nextString;
        }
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
        String[][] testCases = {
            {".L.R....L", "LL.RRRLLL"},
            {"..R...L.L", "..RR.LLLL"},
            {"", ""},
            {"...", "..."},
            {"R...", "RRRR"},
            {"...L", "LLLL"},
            {"R.L", "R.L"},              // equal force from both sides: stays upright
            {"R..L", "RRLL"},
            {"RL", "RL"},
            {"L.R", "L.R"},
            {"R.R.L", "RRR.L"},
            {".R.L.", ".R.L."},
            {"L...R", "L...R"},
            {"R.....L", "RRR.LLL"},
        };

        int number = 0;
        for (String[] testCase : testCases) {
            number++;
            String result = finalDominoes(testCase[0]);
            check(number, result.equals(testCase[1]), "'" + testCase[0] + "' | Expected: '" + testCase[1] + "', Got: '" + result + "'");
        }

        number++;
        Random rng = new Random(96);
        String choices = ".LR..";
        List<String> bad = new ArrayList<>();
        int upright = 0;
        for (int round = 0; round < 2000; round++) {
            StringBuilder sb = new StringBuilder();
            int length = rng.nextInt(15);
            for (int i = 0; i < length; i++) {
                sb.append(choices.charAt(rng.nextInt(choices.length())));
            }
            String dominoes = sb.toString();
            String result = finalDominoes(dominoes);
            if (result.indexOf('.') >= 0) {
                upright++;
            }
            if (!result.equals(finalDominoesBySimulation(dominoes))) {
                bad.add(dominoes);
            }
        }
        boolean ok = bad.isEmpty() && upright > 100;
        check(number, ok, "2000 seeded random strings match the step-by-step simulation (" + upright
                + " keep a tile upright) | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        number++;
        String big = "R" + ".".repeat(49999) + "L" + ".".repeat(50000) + "R" + ".".repeat(49999);
        String result = finalDominoes(big);
        ok = result.length() == big.length() && result.charAt(0) == 'R' && result.charAt(50000) == 'L'
                && result.charAt(25000) == '.' && result.substring(1, 25000).equals("R".repeat(24999))
                && result.substring(25001, 50000).equals("L".repeat(24999))
                && result.substring(50001, 100001).equals(".".repeat(50000)) && result.endsWith("R".repeat(50000));
        check(number, ok, "a 150000-tile row is handled in linear time (middle tile of the first gap stays upright)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
