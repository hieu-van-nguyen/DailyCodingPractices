/*
 * Good morning! Here's your coding interview problem for today.
 *
 * Given a 2-D matrix representing an image, a location of a pixel in the
 * screen and a color C, replace the color of the given pixel and all
 * adjacent same colored pixels with C.
 *
 * For example, given the following matrix, and location pixel of (2, 2),
 * and 'G' for green:
 *
 * B B W
 * W W W
 * W W W
 * B B B
 *
 * Becomes
 *
 * B B G
 * G G G
 * G G G
 * B B B
 */

import java.util.Arrays;

public final class FloodFill {

    private FloodFill() {
    }

    /**
     * Iterative DFS from the starting pixel through 4-directionally adjacent pixels that share the starting
     * pixel's original color, recoloring each as it is visited. Recoloring doubles as the visited marker, which is
     * why the case where the new color equals the old one returns immediately -- otherwise nothing would ever look
     * "visited" and the fill would never terminate.
     *
     * <p>Mutates {@code image} in place and returns it. A pixel outside the image throws
     * {@link IndexOutOfBoundsException}.
     *
     * <p>Time Complexity: O(rows * cols)
     * <p>Space Complexity: O(rows * cols) for the stack in the worst case
     */
    public static char[][] floodFill(char[][] image, int[] pixel, char color) {
        int row = pixel[0];
        int col = pixel[1];
        if (!(row >= 0 && row < image.length && col >= 0 && col < image[0].length)) {
            throw new IndexOutOfBoundsException("pixel " + Arrays.toString(pixel) + " is outside the image");
        }

        char original = image[row][col];
        if (original == color) {
            return image;
        }

        int[][] directions = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        java.util.ArrayDeque<int[]> stack = new java.util.ArrayDeque<>();
        stack.push(new int[]{row, col});
        image[row][col] = color;
        while (!stack.isEmpty()) {
            int[] cell = stack.pop();
            for (int[] d : directions) {
                int nr = cell[0] + d[0];
                int nc = cell[1] + d[1];
                if (nr >= 0 && nr < image.length && nc >= 0 && nc < image[0].length && image[nr][nc] == original) {
                    image[nr][nc] = color;
                    stack.push(new int[]{nr, nc});
                }
            }
        }
        return image;
    }

    private static char[][] freshImage() {
        return new char[][]{"BBW".toCharArray(), "WWW".toCharArray(), "WWW".toCharArray(), "BBB".toCharArray()};
    }

    private static String show(char[][] image) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < image.length; i++) {
            sb.append(i > 0 ? ", " : "").append(new String(image[i]));
        }
        return sb.append("]").toString();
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
        char[][] expected = {"BBG".toCharArray(), "GGG".toCharArray(), "GGG".toCharArray(), "BBB".toCharArray()};
        char[][] image = freshImage();
        char[][] result = floodFill(image, new int[]{2, 2}, 'G');
        check(1, Arrays.deepEquals(result, expected) && result == image, "prompt example | Got: " + show(result));

        // Same color as the target: must terminate and leave the image alone.
        image = freshImage();
        result = floodFill(image, new int[]{2, 2}, 'W');
        check(2, Arrays.deepEquals(result, freshImage()), "new color equals old color (must terminate, no change)");

        // Filling a region that is walled off by a different color.
        image = freshImage();
        floodFill(image, new int[]{0, 0}, 'X');
        expected = new char[][]{"XXW".toCharArray(), "WWW".toCharArray(), "WWW".toCharArray(), "BBB".toCharArray()};
        check(3, Arrays.deepEquals(image, expected), "fill stops at differently colored pixels | Got: " + show(image));

        // Diagonal neighbours are NOT adjacent.
        image = new char[][]{"AB".toCharArray(), "BA".toCharArray()};
        floodFill(image, new int[]{0, 0}, 'Z');
        check(4, Arrays.deepEquals(image, new char[][]{"ZB".toCharArray(), "BA".toCharArray()}),
                "diagonal pixels are not connected | Got: " + show(image));

        // Single pixel image.
        image = new char[][]{{'A'}};
        floodFill(image, new int[]{0, 0}, 'B');
        check(5, Arrays.deepEquals(image, new char[][]{{'B'}}), "1x1 image");

        // Fill the whole image.
        image = new char[][]{"AAA".toCharArray(), "AAA".toCharArray()};
        floodFill(image, new int[]{1, 1}, 'C');
        check(6, Arrays.deepEquals(image, new char[][]{"CCC".toCharArray(), "CCC".toCharArray()}),
                "uniform image fills completely");

        try {
            floodFill(freshImage(), new int[]{9, 9}, 'G');
            check(7, false, "pixel outside image | Expected: IndexOutOfBoundsException, Got: no exception");
        } catch (IndexOutOfBoundsException e) {
            check(7, true, "pixel outside image raises IndexOutOfBoundsException");
        }

        // The fixture builder returns a brand-new board each call, so earlier tests cannot leak mutations into later ones.
        char[][] a = freshImage();
        char[][] b = freshImage();
        floodFill(a, new int[]{2, 2}, 'G');
        check(8, Arrays.deepEquals(b, freshImage()), "boards are independent copies");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
