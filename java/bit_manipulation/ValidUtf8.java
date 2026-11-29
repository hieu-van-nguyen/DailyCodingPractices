/*
 * This problem was asked by Google.
 *
 * UTF-8 is a character encoding that maps each symbol to one, two, three, or
 * four bytes.
 *
 * For example, the Euro sign, €, corresponds to the three bytes 11100010
 * 10000010 10101100. The rules for mapping characters are as follows:
 *
 * For a single-byte character, the first bit must be zero.
 * For an n-byte character, the first byte starts with n ones and a zero. The
 * other n - 1 bytes all start with 10.
 * Visually, this can be represented as follows.
 *
 *  Bytes   |           Byte format
 * -----------------------------------------------
 *    1     | 0xxxxxxx
 *    2     | 110xxxxx 10xxxxxx
 *    3     | 1110xxxx 10xxxxxx 10xxxxxx
 *    4     | 11110xxx 10xxxxxx 10xxxxxx 10xxxxxx
 * Write a program that takes in an array of integers representing byte values,
 * and returns whether it is a valid UTF-8 encoding.
 */

import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Random;
import java.util.regex.Pattern;

public final class ValidUtf8 {

    private ValidUtf8() {
    }

    /**
     * Returns whether the array of byte values is a valid UTF-8 encoding.
     *
     * <p>Scans the bytes once, tracking how many continuation bytes (10xxxxxx) the current character still needs.
     * With masks:
     * <ul>
     *   <li>expecting a lead byte: 0xxxxxxx is a whole character; 110xxxxx, 1110xxxx and 11110xxx start
     *       characters of 2, 3 and 4 bytes (1, 2 and 3 continuation bytes to come); anything else (a stray
     *       10xxxxxx, or 11111xxx) cannot start a character;</li>
     *   <li>expecting a continuation byte: it must match 10xxxxxx.</li>
     * </ul>
     * Valid iff every byte fits and no character is left unfinished at the end. An empty array encodes no
     * characters and is valid.
     *
     * <p>This checks the STRUCTURE in the prompt's table only. It does not apply the Unicode-level rules that real
     * decoders add: it accepts overlong encodings (such as C0 80 for NUL), surrogate code points and values above
     * U+10FFFF, because the prompt's rules allow them.
     *
     * <p>Every element must be an integer in 0..255, otherwise {@link IllegalArgumentException} (that is not a
     * byte at all, as opposed to an invalid encoding). As in the Python version the check happens while scanning,
     * so an invalid encoding found earlier returns false before a later non-byte element is looked at.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static boolean isValidUtf8(int[] data) {
        int needed = 0;
        for (int value : data) {
            if (value < 0 || value > 255) {
                throw new IllegalArgumentException(value + " is not a byte value");
            }
            if (needed != 0) {
                if ((value & 0xC0) != 0x80) {
                    return false;
                }
                needed--;
            } else if ((value & 0x80) == 0x00) {
                continue;
            } else if ((value & 0xE0) == 0xC0) {
                needed = 1;
            } else if ((value & 0xF0) == 0xE0) {
                needed = 2;
            } else if ((value & 0xF8) == 0xF0) {
                needed = 3;
            } else {
                return false;
            }
        }
        return needed == 0;
    }

    private static final Pattern TABLE = Pattern.compile(
            "(?:[\\x00-\\x7f]|[\\xc0-\\xdf][\\x80-\\xbf]|[\\xe0-\\xef][\\x80-\\xbf]{2}|[\\xf0-\\xf7][\\x80-\\xbf]{3})*");

    /** Independent oracle: the prompt's table written as a regular expression over raw bytes (as Latin-1 chars). */
    public static boolean isValidUtf8ByRegex(int[] data) {
        StringBuilder raw = new StringBuilder();
        for (int value : data) {
            raw.append((char) value);
        }
        return TABLE.matcher(raw).matches();
    }

    /** The JDK's strict UTF-8 decoder, used only as a cross-check in the tests. */
    public static boolean isValidUtf8Strict(int[] data) {
        byte[] bytes = new byte[data.length];
        for (int i = 0; i < bytes.length; i++) {
            bytes[i] = (byte) data[i];
        }
        try {
            StandardCharsets.UTF_8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes));
            return true;
        } catch (CharacterCodingException e) {
            return false;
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

    private static int[] unsigned(byte[] bytes) {
        int[] out = new int[bytes.length];
        for (int i = 0; i < out.length; i++) {
            out[i] = Byte.toUnsignedInt(bytes[i]);
        }
        return out;
    }

    public static void main(String[] args) {
        int[] euro = {0b11100010, 0b10000010, 0b10101100};
        check(1, isValidUtf8(euro), "the prompt's Euro sign | Expected: true");
        check(2, isValidUtf8(unsigned("€".getBytes(StandardCharsets.UTF_8))),
                "the bytes Java produces for the Euro sign match");

        Object[][] cases = {
            {"empty array", new int[] {}, true},
            {"ASCII", new int[] {72, 105}, true},
            {"two-byte character", new int[] {0xC3, 0xA9}, true},
            {"four-byte character", new int[] {0xF0, 0x9F, 0x98, 0x80}, true},
            {"mixed lengths", new int[] {0x41, 0xC3, 0xA9, 0xE2, 0x82, 0xAC, 0xF0, 0x9F, 0x98, 0x80, 0x7A}, true},
            {"stray continuation byte", new int[] {0x80}, false},
            {"continuation byte after ASCII", new int[] {0x41, 0xA9}, false},
            {"truncated 2-byte character", new int[] {0xC3}, false},
            {"truncated 3-byte character", new int[] {0xE2, 0x82}, false},
            {"truncated 4-byte at the end", new int[] {0x41, 0xF0, 0x9F, 0x98}, false},
            {"lead byte where a continuation is needed", new int[] {0xE2, 0x82, 0x41}, false},
            {"5-byte lead 11111000", new int[] {0xF8, 0x80, 0x80, 0x80, 0x80}, false},
            {"0xFF", new int[] {0xFF}, false},
            {"two lead bytes in a row", new int[] {0xC3, 0xC3, 0xA9}, false},
            {"too many continuation bytes", new int[] {0xC3, 0xA9, 0xA9}, false},
        };
        int number = 2;
        for (Object[] c : cases) {
            number++;
            boolean result = isValidUtf8((int[]) c[1]);
            boolean expected = (Boolean) c[2];
            check(number, result == expected, c[0] + " | Expected: " + expected + ", Got: " + result);
        }

        number++;
        check(number, isValidUtf8(new int[] {0xC0, 0x80}) && !isValidUtf8Strict(new int[] {0xC0, 0x80}),
                "documented leniency: the overlong C0 80 matches the prompt's table, though Java's strict decoder rejects it");

        // The Python version also rejects non-int elements (1.5, "a", None); an int[] cannot hold those, so only
        // out-of-range values remain to be tested.
        number++;
        int accepted = 0;
        for (int[] data : new int[][] {{256}, {-1}, {Integer.MAX_VALUE}, {Integer.MIN_VALUE}}) {
            try {
                isValidUtf8(data);
                accepted++;
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(number, accepted == 0, "non-byte values raise IllegalArgumentException (type checks of the Python test do not apply to int[]) | Accepted: " + accepted);

        Random rng = new Random(101);
        int[] pool = {0x00, 0x41, 0x7F, 0x80, 0xA9, 0xBF, 0xC0, 0xC3, 0xDF, 0xE0, 0xE2, 0xEF, 0xF0, 0xF4, 0xF7, 0xF8, 0xFF, 0x82, 0xAC, 0x9F, 0x98};

        number++;
        int bad = 0;
        int validCount = 0;
        int invalidCount = 0;
        for (int round = 0; round < 5000; round++) {
            int[] data = new int[rng.nextInt(7)];
            for (int i = 0; i < data.length; i++) {
                data[i] = pool[rng.nextInt(pool.length)];
            }
            boolean result = isValidUtf8(data);
            if (result) {
                validCount++;
            } else {
                invalidCount++;
            }
            if (result != isValidUtf8ByRegex(data)) {
                bad++;
            }
        }
        check(number, bad == 0 && validCount > 300 && invalidCount > 300,
                "5000 seeded random byte arrays equal the regex form of the prompt's table (" + validCount + " valid, "
                        + invalidCount + " invalid) | Bad: " + bad);

        number++;
        int[] widePool = new int[pool.length + 256];
        System.arraycopy(pool, 0, widePool, 0, pool.length);
        for (int i = 0; i < 256; i++) {
            widePool[pool.length + i] = i;
        }
        bad = 0;
        int strictAccepts = 0;
        int lenientOnly = 0;
        for (int round = 0; round < 3000; round++) {
            int[] data = new int[rng.nextInt(6)];
            for (int i = 0; i < data.length; i++) {
                data[i] = widePool[rng.nextInt(widePool.length)];
            }
            boolean ours = isValidUtf8(data);
            boolean strict = isValidUtf8Strict(data);
            if (strict) {
                strictAccepts++;
            }
            if (ours && !strict) {
                lenientOnly++;
            }
            if (strict && !ours) {
                bad++;
            }
        }
        check(number, bad == 0 && strictAccepts > 100 && lenientOnly > 0,
                "anything Java's strict decoder accepts is accepted here (" + strictAccepts + " such arrays; " + lenientOnly
                        + " accepted only by the more lenient structural check) | Bad: " + bad);

        number++;
        bad = 0;
        for (int round = 0; round < 1000; round++) {
            StringBuilder text = new StringBuilder();
            int length = rng.nextInt(7);
            for (int i = 0; i < length; i++) {
                int codePoint;
                switch (rng.nextInt(4)) {
                    case 0 -> codePoint = 0x20 + rng.nextInt(0x7E - 0x20 + 1);
                    case 1 -> codePoint = 0xA0 + rng.nextInt(0x7FF - 0xA0 + 1);
                    case 2 -> codePoint = 0x800 + rng.nextInt(0xD7FF - 0x800 + 1);
                    default -> codePoint = 0x10000 + rng.nextInt(0x10FFFF - 0x10000 + 1);
                }
                text.appendCodePoint(codePoint);
            }
            if (!isValidUtf8(unsigned(text.toString().getBytes(StandardCharsets.UTF_8)))) {
                bad++;
            }
        }
        check(number, bad == 0, "1000 random strings encoded by Java's own encoder are accepted | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
