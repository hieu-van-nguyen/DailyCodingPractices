/*
 * This problem was asked by Microsoft.
 *
 * Using a read7() method that returns 7 characters from a file, implement
 * readN(n) which reads n characters.
 *
 * For example, given a file with the content "Hello world", three read7()
 * returns "Hello w", "orld" and then "".
 */

import java.util.function.Supplier;

public final class ReadNCharsFromRead7 {

    private ReadNCharsFromRead7() {
    }

    /**
     * Wraps a read7()-like primitive and buffers whatever it over-reads so later readN() calls can pick up
     * exactly where the previous one left off. The buffer is the crux of the problem: a read7() chunk rarely
     * lines up with the caller's requested n, so leftover characters from one call must persist as state into
     * the next.
     *
     * <p>Time Complexity: O(n) per readN(n) call (amortized across read7() calls, each character is buffered
     * and consumed exactly once)
     * <p>Space Complexity: O(1) extra beyond the up-to-6-character buffer
     */
    public static class FileReader {
        private final Supplier<String> read7;
        private String buffer = "";
        private boolean exhausted = false;

        public FileReader(Supplier<String> read7) {
            this.read7 = read7;
        }

        /** Reads up to n characters (fewer only when the file ends); n &lt;= 0 returns "". */
        public String readN(int n) {
            StringBuilder result = new StringBuilder();
            int remaining = n;

            while (remaining > 0) {
                if (!buffer.isEmpty()) {
                    int count = Math.min(remaining, buffer.length());
                    result.append(buffer, 0, count);
                    buffer = buffer.substring(count);
                    remaining -= count;
                } else if (!exhausted) {
                    String chunk = read7.get();
                    if (chunk == null || chunk.isEmpty()) {
                        exhausted = true;
                    } else {
                        buffer = chunk;
                    }
                } else {
                    break;
                }
            }

            return result.toString();
        }
    }

    /** Builds a read7()-like function that walks through a fixed string. */
    public static Supplier<String> makeRead7(String content) {
        int[] position = {0};
        return () -> {
            int end = Math.min(content.length(), position[0] + 7);
            String chunk = content.substring(position[0], end);
            position[0] += chunk.length();
            return chunk;
        };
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
        // Reproduces the prompt's exact read7() sequence: "Hello w", "orld", "".
        Supplier<String> prompt = makeRead7("Hello world");
        check(1, prompt.get().equals("Hello w") && prompt.get().equals("orld") && prompt.get().equals(""),
                "makeRead7 yields the prompt's chunks \"Hello w\", \"orld\", \"\"");

        FileReader reader = new FileReader(makeRead7("Hello world"));

        String result1 = reader.readN(3);
        check(2, result1.equals("Hel"), "readN(3) | Expected: Hel, Got: \"" + result1 + "\"");

        // Leftover "lo w" from the first read7() call must carry over.
        String result2 = reader.readN(3);
        check(3, result2.equals("lo "), "readN(3) (buffered leftover) | Expected: 'lo ', Got: \"" + result2 + "\"");

        // Remaining content is "world" (5 chars); asking for 10 should yield just those 5.
        String result3 = reader.readN(10);
        check(4, result3.equals("world"), "readN(10) past end of file | Expected: world, Got: \"" + result3 + "\"");

        // Further reads after exhaustion return empty.
        String result4 = reader.readN(5);
        check(5, result4.equals(""), "readN(5) after exhaustion | Expected: '', Got: \"" + result4 + "\"");

        // A single readN() call spanning multiple read7() calls.
        FileReader reader2 = new FileReader(makeRead7("abcdefghij"));
        String result5 = reader2.readN(9);
        check(6, result5.equals("abcdefghi"), "readN(9) spanning two read7() calls | Expected: abcdefghi, Got: \""
                + result5 + "\"");

        // Extra: n = 0 and negative n read nothing and consume nothing.
        FileReader reader3 = new FileReader(makeRead7("abc"));
        check(7, reader3.readN(0).equals("") && reader3.readN(-2).equals("") && reader3.readN(5).equals("abc"),
                "readN(0) and readN(-2) return \"\" without consuming input");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
