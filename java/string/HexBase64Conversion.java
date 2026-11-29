/*
 * This problem was asked by Paypal.
 *
 * Read this Wikipedia article on Base64 encoding.
 *
 * Implement a function that converts a hex string to base64.
 *
 * For example, the string:
 *
 * deadbeef
 * should produce:
 *
 * 3q2+7w==
 *
 * This problem was asked by Google.
 *
 * Yesterday you implemented a function that encodes a hexadecimal string into Base64.
 *
 * Write a function to decode a Base64 string back to a hexadecimal string.
 *
 * For example, the following string:
 *
 * 3q2+7w==
 * should produce:
 *
 * deadbeef
 */

import java.util.Base64;
import java.util.HexFormat;
import java.util.Random;

public final class HexBase64Conversion {

    private HexBase64Conversion() {
    }

    public static final String ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    private static final String HEX = "0123456789abcdef";

    private static int hexValue(char c) {
        if (c >= '0' && c <= '9') {
            return c - '0';
        }
        if (c >= 'a' && c <= 'f') {
            return c - 'a' + 10;
        }
        if (c >= 'A' && c <= 'F') {
            return c - 'A' + 10;
        }
        return -1;
    }

    /**
     * Base64 packs every 3 bytes (24 bits) into 4 characters of 6 bits each.
     * <ol>
     * <li>Turn each pair of hex digits into one byte.</li>
     * <li>For each group of 3 bytes, glue them into a 24-bit number and cut it into four 6-bit values, each an
     * index into the 64-character alphabet.</li>
     * <li>A final group of 1 byte gives 2 characters and is padded with '=='; a final group of 2 bytes gives
     * 3 characters and one '='.</li>
     * </ol>
     * deadbeef -> bytes DE AD BE EF -> '3q2+' for DE AD BE, then EF alone -> '7w' + '==' = 3q2+7w==.
     *
     * <p>Hex digits may be upper or lower case. An odd number of digits or a non-hex character (signs, spaces
     * and underscores included) throws {@link IllegalArgumentException}. No java.util.Base64 is used in the
     * solution.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static String hexToBase64(String hexString) {
        if (hexString.length() % 2 != 0) {
            throw new IllegalArgumentException("a hex string needs an even number of digits");
        }
        int[] data = new int[hexString.length() / 2];
        for (int i = 0; i < data.length; i++) {
            int high = hexValue(hexString.charAt(2 * i));
            int low = hexValue(hexString.charAt(2 * i + 1));
            if (high < 0 || low < 0) {
                throw new IllegalArgumentException("not a hexadecimal string");
            }
            data[i] = high * 16 + low;
        }
        StringBuilder output = new StringBuilder();
        for (int start = 0; start < data.length; start += 3) {
            int chunk = Math.min(3, data.length - start);
            int padding = 3 - chunk;
            int bits = 0;
            for (int i = 0; i < 3; i++) {
                bits = (bits << 8) | (i < chunk ? data[start + i] : 0);
            }
            for (int shift = 18, produced = 0; produced < 4 - padding; shift -= 6, produced++) {
                output.append(ALPHABET.charAt((bits >> shift) & 63));
            }
            output.append("=".repeat(padding));
        }
        return output.toString();
    }

    /**
     * The inverse: every 4 characters hold 24 bits, i.e. 3 bytes.
     * <ol>
     * <li>Validate: the length is a multiple of 4, '=' appears only as 1 or 2 padding characters at the very
     * end, and everything else is in the alphabet.</li>
     * <li>Look each character up to get its 6 bits, join the four values into a 24-bit number and split it
     * into 3 bytes; with '==' keep only the first byte, with '=' the first two.</li>
     * <li>Write every byte as two lowercase hex digits.</li>
     * </ol>
     * 3q2+7w== -> DE AD BE EF -> deadbeef.
     *
     * <p>Throws {@link IllegalArgumentException} for any malformed input (bad length, characters outside the
     * alphabet, misplaced padding).
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static String base64ToHex(String encoded) {
        if (encoded.length() % 4 != 0) {
            throw new IllegalArgumentException("a base64 string has a length that is a multiple of 4");
        }
        int bodyLength = encoded.length();
        while (bodyLength > 0 && encoded.charAt(bodyLength - 1) == '=') {
            bodyLength--;
        }
        int padding = encoded.length() - bodyLength;
        if (padding > 2) {
            throw new IllegalArgumentException("too much padding");
        }
        for (int i = 0; i < bodyLength; i++) {
            if (ALPHABET.indexOf(encoded.charAt(i)) < 0) {
                throw new IllegalArgumentException("invalid base64 character");
            }
        }
        StringBuilder result = new StringBuilder();
        for (int start = 0; start < encoded.length(); start += 4) {
            int count = 0;
            int bits = 0;
            for (int i = start; i < start + 4; i++) {
                char c = encoded.charAt(i);
                if (c != '=') {
                    bits = (bits << 6) | ALPHABET.indexOf(c);
                    count++;
                }
            }
            bits <<= 6 * (4 - count);
            int bytes = count * 6 / 8;
            for (int b = 0; b < bytes; b++) {
                int value = (bits >> (16 - 8 * b)) & 0xFF;
                result.append(HEX.charAt(value >> 4)).append(HEX.charAt(value & 15));
            }
        }
        return result.toString();
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String oracleEncode(String hexText) {
        return Base64.getEncoder().encodeToString(HexFormat.of().parseHex(hexText));
    }

    public static void main(String[] args) {
        String result = hexToBase64("deadbeef");
        check(1, result.equals("3q2+7w=="), "prompt example: deadbeef -> 3q2+7w== | Got: " + result);

        result = base64ToHex("3q2+7w==");
        check(2, result.equals("deadbeef"), "prompt example: 3q2+7w== -> deadbeef | Got: " + result);

        String[][] cases = {{"", ""}, {"00", "AA=="}, {"ff", "/w=="}, {"0000", "AAA="}, {"ffff", "//8="}, {"000000", "AAAA"},
            {"ffffff", "////"}, {"4d616e", "TWFu"}, {"4d61", "TWE="}, {"4d", "TQ=="}, {"DEADBEEF", "3q2+7w=="}};
        int number = 2;
        for (String[] c : cases) {
            number++;
            result = hexToBase64(c[0]);
            check(number, result.equals(c[1]) && result.equals(oracleEncode(c[0])), "'" + c[0] + "' | Expected: '" + c[1]
                    + "', Got: '" + result + "'");
        }

        number++;
        StringBuilder accepted = new StringBuilder();
        for (String bad : new String[]{"abc", "zz", "0g", "+1", " 1", "1_", "-1"}) {
            try {
                hexToBase64(bad);
                accepted.append(bad).append(' ');
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(number, accepted.length() == 0, "odd length and non-hex input (including signs, spaces, underscores) raise "
                + "IllegalArgumentException | Accepted: [" + accepted + "]");

        number++;
        accepted = new StringBuilder();
        for (String bad : new String[]{"abc", "ab", "a===", "====", "ab=c", "=abc", "ab!d", "ab d", "ab-_", "A===", "\u00e9bcd"}) {
            try {
                base64ToHex(bad);
                accepted.append(bad).append(' ');
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(number, accepted.length() == 0, "bad length, bad characters and misplaced padding raise "
                + "IllegalArgumentException when decoding | Accepted: [" + accepted + "]");

        number++;
        Random rng = new Random(186);
        int badCount = 0;
        for (int round = 0; round < 2000; round++) {
            byte[] data = new byte[rng.nextInt(41)];
            rng.nextBytes(data);
            String hexText = HexFormat.of().formatHex(data);
            String encoded = hexToBase64(hexText);
            if (!encoded.equals(Base64.getEncoder().encodeToString(data)) || !base64ToHex(encoded).equals(hexText)) {
                badCount++;
            }
        }
        check(number, badCount == 0, "2000 seeded random byte strings (every length mod 3): encoding equals "
                + "java.util.Base64 and decoding returns the original hex | Bad: " + badCount);

        number++;
        byte[] data = new byte[256 * 400];
        for (int i = 0; i < data.length; i++) {
            data[i] = (byte) i;
        }
        String hexText = HexFormat.of().formatHex(data);
        String encoded = Base64.getEncoder().encodeToString(data);
        check(number, hexToBase64(hexText).equals(encoded) && base64ToHex(encoded).equals(hexText), "102400 bytes round trip");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
