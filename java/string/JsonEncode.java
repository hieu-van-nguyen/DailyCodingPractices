/*
 * This problem was asked by Coinbase.
 *
 * Write a function that takes in a number, string, list, or dictionary and returns its JSON encoding. It should also handle nulls.
 *
 * For example, given the following input:
 *
 * [None, 123, ["a", "b"], {"c":"d"}]
 * You should return the following, as a string:
 *
 * '[null, 123, ["a", "b"], {"c": "d"}]'
 *
 * (In Java the input is [null, 123, List.of("a", "b"), Map.of("c", "d")], an Object built from null, Boolean,
 * Number, String, List, Object[] and Map values, and the result is the string
 * [null, 123, ["a", "b"], {"c": "d"}].)
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Random;
import java.util.Set;

public final class JsonEncode {

    private JsonEncode() {
    }

    /**
     * Quote a string: escape quotes, backslashes and control characters; non-ASCII becomes a backslash-u escape
     * with four lowercase hex digits (a surrogate pair above U+FFFF, which is exactly what the UTF-16 chars of a
     * Java string already are).
     */
    private static void encodeString(String text, StringBuilder out) {
        out.append('"');
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            switch (c) {
                case '"' -> out.append("\\\"");
                case '\\' -> out.append("\\\\");
                case '\n' -> out.append("\\n");
                case '\r' -> out.append("\\r");
                case '\t' -> out.append("\\t");
                case '\b' -> out.append("\\b");
                case '\f' -> out.append("\\f");
                default -> {
                    if (c >= 32 && c < 127) {
                        out.append(c);
                    } else {
                        out.append(String.format("\\u%04x", (int) c));
                    }
                }
            }
        }
        out.append('"');
    }

    /**
     * Formats a finite double exactly like Python's {@code repr(float)}: the shortest digit string that reads
     * back to the same double, in fixed notation for decimal exponents -4..15 (always with a ".0" or fraction)
     * and otherwise as d[.ddd]e+XX / e-XX with at least two exponent digits.
     */
    static String pythonFloatRepr(double value) {
        if (value == 0) {
            return (Double.doubleToRawLongBits(value) < 0) ? "-0.0" : "0.0";
        }
        double abs = Math.abs(value);
        String digits = null;
        int exponent = 0;
        for (int precision = 1; precision <= 17; precision++) {
            String candidate = String.format(Locale.ROOT, "%." + (precision - 1) + "e", abs);
            if (Double.parseDouble(candidate) == abs) {
                int e = candidate.indexOf('e');
                digits = candidate.substring(0, e).replace(".", "");
                exponent = Integer.parseInt(candidate.substring(e + 1));
                break;
            }
        }
        while (digits.length() > 1 && digits.endsWith("0")) {
            digits = digits.substring(0, digits.length() - 1);
        }
        StringBuilder out = new StringBuilder();
        if (value < 0) {
            out.append('-');
        }
        if (exponent >= -4 && exponent < 16) {
            if (exponent >= 0) {
                if (digits.length() <= exponent + 1) {
                    out.append(digits).append("0".repeat(exponent + 1 - digits.length())).append(".0");
                } else {
                    out.append(digits, 0, exponent + 1).append('.').append(digits, exponent + 1, digits.length());
                }
            } else {
                out.append("0.").append("0".repeat(-exponent - 1)).append(digits);
            }
        } else {
            out.append(digits.charAt(0));
            if (digits.length() > 1) {
                out.append('.').append(digits, 1, digits.length());
            }
            out.append('e').append(exponent < 0 ? '-' : '+');
            int magnitude = Math.abs(exponent);
            out.append(magnitude < 10 ? "0" : "").append(magnitude);
        }
        return out.toString();
    }

    /**
     * Recursive encoder producing the same text as Python's json.dumps with default settings (", " between
     * items, ": " between key and value):
     * null -> null; Boolean -> true/false; Byte/Short/Integer/Long/BigInteger -> their decimal digits;
     * Double/Float -> Python's float repr; String -> a quoted, escaped string; List and Object[] (Python's list
     * and tuple) -> [..]; Map -> {..} with string keys, in iteration order (use a LinkedHashMap for insertion
     * order).
     *
     * <p>NaN and the infinities have no JSON form and throw {@link IllegalArgumentException} (Python
     * ValueError), as do containers that contain themselves (checked with the identities of the containers on
     * the current path). Anything unsupported, or a map key that is not a String, throws
     * {@link ClassCastException} (Python TypeError).
     *
     * <p>Time Complexity: O(n) in the size of the encoded text
     * <p>Space Complexity: O(depth) for the recursion plus the output
     */
    public static String toJson(Object value) {
        StringBuilder out = new StringBuilder();
        encode(value, Collections.newSetFromMap(new IdentityHashMap<>()), out);
        return out.toString();
    }

    private static void encode(Object item, Set<Object> path, StringBuilder out) {
        if (item == null) {
            out.append("null");
        } else if (item instanceof Boolean b) {
            out.append(b ? "true" : "false");
        } else if (item instanceof Byte || item instanceof Short || item instanceof Integer || item instanceof Long
                || item instanceof BigInteger) {
            out.append(item);
        } else if (item instanceof Double || item instanceof Float) {
            double d = item instanceof Float ? Double.parseDouble(item.toString()) : (Double) item;
            if (Double.isNaN(d) || Double.isInfinite(d)) {
                throw new IllegalArgumentException(d + " cannot be encoded in JSON");
            }
            out.append(pythonFloatRepr(d));
        } else if (item instanceof String s) {
            encodeString(s, out);
        } else if (item instanceof List<?> || item instanceof Object[] || item instanceof Map<?, ?>) {
            if (!path.add(item)) {
                throw new IllegalArgumentException("circular reference");
            }
            if (item instanceof Map<?, ?> map) {
                out.append('{');
                boolean first = true;
                for (Map.Entry<?, ?> entry : map.entrySet()) {
                    if (!(entry.getKey() instanceof String key)) {
                        throw new ClassCastException("dictionary keys must be strings, got " + entry.getKey());
                    }
                    if (!first) {
                        out.append(", ");
                    }
                    first = false;
                    encodeString(key, out);
                    out.append(": ");
                    encode(entry.getValue(), path, out);
                }
                out.append('}');
            } else {
                Iterable<?> members = item instanceof List<?> list ? list : Arrays.asList((Object[]) item);
                out.append('[');
                boolean first = true;
                for (Object member : members) {
                    if (!first) {
                        out.append(", ");
                    }
                    first = false;
                    encode(member, path, out);
                }
                out.append(']');
            }
            path.remove(item);
        } else {
            throw new ClassCastException(item.getClass().getSimpleName() + " is not JSON serialisable");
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

    /** Minimal JSON reader (the stand-in for Python's json.loads): ints become BigInteger, other numbers Double. */
    private static final class Parser {
        private final String text;
        private int pos = 0;

        Parser(String text) {
            this.text = text;
        }

        static Object parse(String text) {
            Parser parser = new Parser(text);
            Object result = parser.value();
            if (parser.pos != text.length()) {
                throw new IllegalStateException("trailing text at " + parser.pos);
            }
            return result;
        }

        private void expect(String literal) {
            if (!text.startsWith(literal, pos)) {
                throw new IllegalStateException("expected " + literal + " at " + pos);
            }
            pos += literal.length();
        }

        private Object value() {
            char c = text.charAt(pos);
            if (c == 'n') {
                expect("null");
                return null;
            }
            if (c == 't') {
                expect("true");
                return Boolean.TRUE;
            }
            if (c == 'f') {
                expect("false");
                return Boolean.FALSE;
            }
            if (c == '"') {
                return string();
            }
            if (c == '[') {
                pos++;
                List<Object> list = new ArrayList<>();
                if (text.charAt(pos) == ']') {
                    pos++;
                    return list;
                }
                while (true) {
                    list.add(value());
                    if (text.charAt(pos) == ',') {
                        expect(", ");
                    } else {
                        expect("]");
                        return list;
                    }
                }
            }
            if (c == '{') {
                pos++;
                Map<String, Object> map = new LinkedHashMap<>();
                if (text.charAt(pos) == '}') {
                    pos++;
                    return map;
                }
                while (true) {
                    String key = string();
                    expect(": ");
                    map.put(key, value());
                    if (text.charAt(pos) == ',') {
                        expect(", ");
                    } else {
                        expect("}");
                        return map;
                    }
                }
            }
            int start = pos;
            while (pos < text.length() && "+-.0123456789eE".indexOf(text.charAt(pos)) >= 0) {
                pos++;
            }
            String number = text.substring(start, pos);
            if (number.isEmpty()) {
                throw new IllegalStateException("unexpected character at " + start);
            }
            return number.matches("-?\\d+") ? (Object) new BigInteger(number) : (Object) Double.valueOf(number);
        }

        private String string() {
            expect("\"");
            StringBuilder sb = new StringBuilder();
            while (text.charAt(pos) != '"') {
                char c = text.charAt(pos++);
                if (c != '\\') {
                    sb.append(c);
                    continue;
                }
                char escape = text.charAt(pos++);
                switch (escape) {
                    case 'n' -> sb.append('\n');
                    case 'r' -> sb.append('\r');
                    case 't' -> sb.append('\t');
                    case 'b' -> sb.append('\b');
                    case 'f' -> sb.append('\f');
                    case 'u' -> {
                        sb.append((char) Integer.parseInt(text.substring(pos, pos + 4), 16));
                        pos += 4;
                    }
                    default -> sb.append(escape);
                }
            }
            pos++;
            return sb.toString();
        }
    }

    /** Converts a Java value to the shape Parser produces, so the two can be compared with equals. */
    private static Object normalize(Object item) {
        if (item instanceof Byte || item instanceof Short || item instanceof Integer || item instanceof Long) {
            return BigInteger.valueOf(((Number) item).longValue());
        }
        if (item instanceof Float) {
            return Double.valueOf(item.toString());
        }
        if (item instanceof Object[] array) {
            return normalize(Arrays.asList(array));
        }
        if (item instanceof List<?> list) {
            List<Object> result = new ArrayList<>();
            for (Object member : list) {
                result.add(normalize(member));
            }
            return result;
        }
        if (item instanceof Map<?, ?> map) {
            Map<Object, Object> result = new LinkedHashMap<>();
            for (Map.Entry<?, ?> entry : map.entrySet()) {
                result.put(entry.getKey(), normalize(entry.getValue()));
            }
            return result;
        }
        return item;
    }

    private static boolean isAscii(String text) {
        return text.chars().allMatch(c -> c < 128);
    }

    private static Map<String, Object> mapOf(Object... keysAndValues) {
        Map<String, Object> map = new LinkedHashMap<>();
        for (int i = 0; i < keysAndValues.length; i += 2) {
            map.put((String) keysAndValues[i], keysAndValues[i + 1]);
        }
        return map;
    }

    private static List<Object> listOf(Object... members) {
        return new ArrayList<>(Arrays.asList(members));
    }

    /** Returns the class of the exception thrown by toJson(value), or null if it encoded without error. */
    private static Class<?> thrownBy(Object value) {
        try {
            toJson(value);
            return null;
        } catch (RuntimeException e) {
            return e.getClass();
        }
    }

    private static final String[] ALPHABET = {"a", "Z", " ", "\"", "\\", "\n", "\u00e9", "\u4e2d", "\uD83D\uDE00", "\u0000", "/"};

    private static String randomString(Random rng, int maxLength) {
        StringBuilder sb = new StringBuilder();
        int length = rng.nextInt(maxLength + 1);
        for (int i = 0; i < length; i++) {
            sb.append(ALPHABET[rng.nextInt(ALPHABET.length)]);
        }
        return sb.toString();
    }

    private static Object randomValue(Random rng, int depth) {
        int kind = rng.nextInt(depth < 4 ? 8 : 5);
        switch (kind) {
            case 0:
                return null;
            case 1:
                return rng.nextBoolean();
            case 2:
                return (long) (rng.nextDouble() * 2_000_000_000_001.0) - 1_000_000_000_000L;
            case 3: {
                double[] choices = {(rng.nextDouble() * 2 - 1) * 1e6, 1e-7, 123456789.125, 1e300};
                return choices[rng.nextInt(choices.length)];
            }
            case 4:
                return randomString(rng, 6);
            case 5:
            case 6: {
                int length = rng.nextInt(5);
                List<Object> list = new ArrayList<>();
                for (int i = 0; i < length; i++) {
                    list.add(randomValue(rng, depth + 1));
                }
                return list;
            }
            default: {
                int length = rng.nextInt(5);
                Map<String, Object> map = new LinkedHashMap<>();
                for (int i = 0; i < length; i++) {
                    String key = randomString(rng, 3);
                    map.put(key, randomValue(rng, depth + 1));
                }
                return map;
            }
        }
    }

    public static void main(String[] args) {
        String result = toJson(listOf(null, 123, listOf("a", "b"), mapOf("c", "d")));
        String expectedPrompt = "[null, 123, [\"a\", \"b\"], {\"c\": \"d\"}]";
        check(1, result.equals(expectedPrompt), "prompt example | Got: " + result);

        Object[][] testCases = {
            {null, "null"}, {true, "true"}, {false, "false"}, {0, "0"}, {-17, "-17"}, {3.5, "3.5"}, {1e22, "1e+22"},
            {-0.0, "-0.0"},
            {"", "\"\""}, {"hi", "\"hi\""}, {listOf(), "[]"}, {mapOf(), "{}"},
            {new Object[]{1, 2}, "[1, 2]"},                                     // a Python tuple
            {listOf(listOf(), mapOf()), "[[], {}]"},
            {"say \"hi\"\n\ttab\\", "\"say \\\"hi\\\"\\n\\ttab\\\\\""}, {"caf\u00e9", "\"caf\\u00e9\""},
            {"\uD83D\uDE00", "\"\\ud83d\\ude00\""}, {"\u0001", "\"\\u0001\""},
            {mapOf("a", listOf(1, mapOf("b", null)), "c", true), "{\"a\": [1, {\"b\": null}], \"c\": true}"},
            {new BigInteger("10").pow(30), "1000000000000000000000000000000"},
        };
        int testNumber = 1;
        for (Object[] testCase : testCases) {
            testNumber++;
            Object value = testCase[0];
            String expected = (String) testCase[1];
            String encoded = toJson(value);
            // json.dumps is not available in Java: reading the text back and comparing with the value stands in for it.
            boolean readsBack = Parser.parse(encoded) == null ? value == null
                    : Parser.parse(encoded).equals(normalize(value));
            check(testNumber, encoded.equals(expected) && readsBack && isAscii(encoded),
                    describe(value) + " | Expected: " + expected + ", Got: " + encoded);
        }

        testNumber++;
        List<String> outcomes = new ArrayList<>();
        Object[][] rejected = {
            {Double.NaN, IllegalArgumentException.class}, {Double.POSITIVE_INFINITY, IllegalArgumentException.class},
            {Double.NEGATIVE_INFINITY, IllegalArgumentException.class},
            {Map.of(1, "a"), ClassCastException.class},
            {new LinkedHashSet<>(Arrays.asList(1, 2)), ClassCastException.class},
            {new Object(), ClassCastException.class},
            {new byte[]{'x'}, ClassCastException.class},
        };
        for (Object[] entry : rejected) {
            if (thrownBy(entry[0]) != entry[1]) {
                outcomes.add(describe(entry[0]));
            }
        }
        List<Object> loop = new ArrayList<>();
        loop.add(loop);
        if (thrownBy(loop) != IllegalArgumentException.class) {
            outcomes.add("circular list");
        }
        Map<String, Object> selfMap = new LinkedHashMap<>();
        selfMap.put("me", listOf(selfMap));
        if (thrownBy(selfMap) != IllegalArgumentException.class) {
            outcomes.add("circular map");
        }
        List<Object> shared = listOf(1);
        boolean okShared = toJson(listOf(shared, shared)).equals("[[1], [1]]");
        check(testNumber, outcomes.isEmpty() && okShared,
                "NaN/inf, non-string keys, sets, byte arrays, objects and circular references are rejected; the same "
                        + "list used twice (not circular) is fine | Accepted: " + outcomes);

        testNumber++;
        Random rng = new Random(184);
        List<String> bad = new ArrayList<>();
        for (int i = 0; i < 1500; i++) {
            Object value = randomValue(rng, 0);
            String encoded = toJson(value);
            boolean ok;
            try {
                Object parsed = Parser.parse(encoded);
                ok = (parsed == null ? value == null : parsed.equals(normalize(value))) && isAscii(encoded);
            } catch (RuntimeException e) {
                ok = false;
            }
            if (!ok) {
                bad.add(encoded);
            }
        }
        check(testNumber, bad.isEmpty(),
                "1500 seeded random nested values: the text is pure ASCII and a JSON reader reads it back to the same "
                        + "value | Bad: " + bad.subList(0, Math.min(1, bad.size())));

        // Extra: Python's float repr rules (fixed notation for exponents -4..15, shortest round-trip digits).
        testNumber++;
        Object[][] floats = {
            {0.1, "0.1"}, {100.0, "100.0"}, {1e15, "1000000000000000.0"}, {1e16, "1e+16"}, {1.5e16, "1.5e+16"},
            {0.0001, "0.0001"}, {0.00001, "1e-05"}, {1e-7, "1e-07"}, {1e300, "1e+300"}, {123456789.125, "123456789.125"},
            {5e-324, "5e-324"}, {Double.MAX_VALUE, "1.7976931348623157e+308"}, {-2.5e-10, "-2.5e-10"},
            {1.0 / 3, "0.3333333333333333"}, {0.1 + 0.2, "0.30000000000000004"}, {2e-3, "0.002"},
        };
        List<String> wrong = new ArrayList<>();
        for (Object[] entry : floats) {
            String got = toJson(entry[0]);
            if (!got.equals(entry[1])) {
                wrong.add(entry[0] + " -> " + got);
            }
        }
        check(testNumber, wrong.isEmpty(), "floats are written exactly like Python's repr | Wrong: " + wrong);

        if (failures > 0) {
            System.exit(1);
        }
    }

    private static String describe(Object value) {
        if (value instanceof Object[] array) {
            return Arrays.deepToString(array);
        }
        if (value instanceof byte[] bytes) {
            return Arrays.toString(bytes);
        }
        if (value instanceof String) {
            return toJson(value);
        }
        return String.valueOf(value);
    }
}
