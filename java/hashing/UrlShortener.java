/*
 * This problem was asked by Microsoft.
 *
 * Implement a URL shortener with the following methods:
 *
 * shorten(url), which shortens the url into a six-character alphanumeric
 * string, such as zLg6wl.
 * restore(short), which expands the shortened string into the original
 * url. If no such shortened string exists, return null.
 *
 * Hint: What if we enter the same URL twice?
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.function.Supplier;

public class UrlShortener {

    public static final String ALPHABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    public static final int CODE_LENGTH = 6;

    private final Map<String, String> urlToCode = new HashMap<>();
    private final Map<String, String> codeToUrl = new HashMap<>();
    private final Supplier<String> codeGenerator;

    /**
     * Not a hashing-based scheme (there is no hash of the URL -- just a random code with collision detection and
     * retry); it lives alongside FileSyncDelta under hashing/ because both solve "two resources need a short,
     * collision-aware mapping between each other."
     *
     * <p>Keeps two maps so both directions are O(1): url -> short code, and short code -> url. shorten() is
     * idempotent per the prompt's hint -- shortening the same url twice returns the same code instead of minting
     * (and leaking) a new one.
     *
     * <p>Time Complexity: O(1) expected per call (random-code collisions are rare; the retry loop terminates in
     * O(1) expected tries)
     * <p>Space Complexity: O(n), one entry pair per shortened url
     */
    public UrlShortener() {
        this(null);
    }

    /** Uses the given supplier for new codes (tests force collisions this way); null means random codes. */
    public UrlShortener(Supplier<String> codeGenerator) {
        this.codeGenerator = codeGenerator != null ? codeGenerator : UrlShortener::randomCode;
    }

    private static final Random RANDOM = new Random();

    private static String randomCode() {
        StringBuilder code = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            code.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return code.toString();
    }

    /** Returns the six-character code for the url; the same url always gets the same code. */
    public String shorten(String url) {
        String existing = urlToCode.get(url);
        if (existing != null) {
            return existing;
        }

        String code = codeGenerator.get();
        while (codeToUrl.containsKey(code)) {
            code = codeGenerator.get();
        }

        urlToCode.put(url, code);
        codeToUrl.put(code, url);
        return code;
    }

    /** Returns the original url for the code, or null if no such code was issued. */
    public String restore(String shortCode) {
        return codeToUrl.get(shortCode);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean isValidCode(String code) {
        if (code.length() != CODE_LENGTH) {
            return false;
        }
        for (char c : code.toCharArray()) {
            if (ALPHABET.indexOf(c) < 0) {
                return false;
            }
        }
        return true;
    }

    public static void main(String[] args) {
        UrlShortener shortener = new UrlShortener();

        String code1 = shortener.shorten("https://example.com/a");
        check(1, isValidCode(code1), "shorten() returns a 6-char alphanumeric code | Got: " + code1);

        String restored1 = shortener.restore(code1);
        check(2, "https://example.com/a".equals(restored1),
                "restore() round-trips | Expected: https://example.com/a, Got: " + restored1);

        String code2 = shortener.shorten("https://example.com/a");
        check(3, code2.equals(code1), "shorten() is idempotent | Expected: " + code1 + ", Got: " + code2);

        String missing = shortener.restore("zzzzzz");
        check(4, missing == null, "restore(unknown) | Expected: null, Got: " + missing);

        List<String> forced = new ArrayList<>(Arrays.asList("AAAAAA", "AAAAAA", "BBBBBB"));
        UrlShortener collisionShortener = new UrlShortener(() -> forced.remove(0));
        String firstCode = collisionShortener.shorten("https://a.com");
        String secondCode = collisionShortener.shorten("https://b.com");
        boolean collisionHandled = firstCode.equals("AAAAAA") && secondCode.equals("BBBBBB")
                && !secondCode.equals(firstCode);
        check(5, collisionHandled, "Collision retry yields distinct codes | first=" + firstCode + ", second=" + secondCode);
        check(6, "https://b.com".equals(collisionShortener.restore("BBBBBB")),
                "Second url restores correctly after collision retry");

        UrlShortener many = new UrlShortener();
        Set<String> codes = new HashSet<>();
        boolean allValid = true;
        boolean allRestore = true;
        for (int i = 0; i < 20_000; i++) {
            String url = "https://example.com/page/" + i;
            String code = many.shorten(url);
            allValid &= isValidCode(code);
            allRestore &= url.equals(many.restore(code));
            codes.add(code);
        }
        check(7, allValid && allRestore && codes.size() == 20_000,
                "20000 distinct urls get 20000 distinct valid codes that all restore | Distinct: " + codes.size());

        if (failures > 0) {
            System.exit(1);
        }
    }
}
