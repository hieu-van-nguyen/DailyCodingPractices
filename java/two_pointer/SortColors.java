/*
 * This problem was asked by Google.
 *
 * Given an array of strictly the characters 'R', 'G', and 'B', segregate
 * the values of the array so that all the Rs come first, the Gs come
 * second, and the Bs come last. You can only swap elements of the array.
 *
 * Do this in linear time and in-place.
 *
 * For example, given the array ['G', 'B', 'R', 'R', 'B', 'R', 'G'], it
 * should become ['R', 'R', 'R', 'G', 'G', 'B', 'B'].
 */

import java.util.Arrays;

public final class SortColors {

    private SortColors() {
    }

    /**
     * Dutch National Flag three-way partition. Three pointers: everything before {@code low} is confirmed 'R',
     * everything from {@code low} to {@code mid - 1} is confirmed 'G', everything after {@code high} is confirmed
     * 'B'; {@code mid} scans the unknown middle region. A single left-to-right pass classifies and swaps each
     * element into its final zone. The array is rearranged in place and also returned.
     *
     * <p>Time Complexity: O(n), single pass
     * <p>Space Complexity: O(1), in-place
     */
    public static char[] sortColors(char[] arr) {
        int low = 0;
        int mid = 0;
        int high = arr.length - 1;

        while (mid <= high) {
            if (arr[mid] == 'R') {
                swap(arr, low, mid);
                low++;
                mid++;
            } else if (arr[mid] == 'G') {
                mid++;
            } else {  // 'B'
                swap(arr, mid, high);
                high--;
            }
        }

        return arr;
    }

    private static void swap(char[] arr, int i, int j) {
        char tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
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
        char[][][] testCases = {
            {"GBRRBRG".toCharArray(), "RRRGGBB".toCharArray()},
            {"".toCharArray(), "".toCharArray()},
            {"R".toCharArray(), "R".toCharArray()},
            {"BGR".toCharArray(), "RGB".toCharArray()},
            {"RRR".toCharArray(), "RRR".toCharArray()},
            {"BBGGRR".toCharArray(), "RRGGBB".toCharArray()},
        };

        for (int i = 0; i < testCases.length; i++) {
            char[] arr = testCases[i][0];
            char[] expected = testCases[i][1];
            char[] result = sortColors(arr.clone());
            check(i + 1, Arrays.equals(result, expected), "Input: " + Arrays.toString(arr) + " | Expected: "
                    + Arrays.toString(expected) + ", Got: " + Arrays.toString(result));
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
