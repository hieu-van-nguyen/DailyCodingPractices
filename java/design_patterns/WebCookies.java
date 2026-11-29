/*
 * This problem was asked by Airtable.
 *
 * How would you explain web cookies to someone non-technical?
 *
 * This is a conceptual question, so the "solution" is the explanation below plus a
 * small runnable simulation whose behaviour the tests check.
 *
 * THE EXPLANATION
 * A website cannot remember you by itself: every time your browser asks for a page
 * the website treats it as a stranger (the web is "stateless"). A cookie is a small
 * note the website asks your browser to keep, like the coat-check ticket at a
 * cloakroom. The first time you arrive, the site gives you a numbered ticket
 * ("you are visitor 4821"). Every time you come back to the same site, your
 * browser shows the ticket automatically and the site finds your coat: your login,
 * your shopping cart, your language. The note does not hold your coat itself, only
 * the number, and your browser only shows it to the site that issued it. Tickets
 * can expire (after the visit, or after a month), and you can throw them away
 * whenever you like. The same mechanism is also used by advertisers to recognise
 * you across sites, which is why laws require sites to ask your permission for
 * that kind of cookie.
 *
 * Technical version: the server sends a Set-Cookie header with a name, a value
 * and attributes (Domain, Path, Expires or Max-Age, Secure, HttpOnly); the
 * browser stores it and attaches it as a Cookie header to later matching requests.
 *
 * THE SIMULATION
 * `parseSetCookie` reads a Set-Cookie header, `CookieJar` is the browser's
 * storage (it applies domain, path, expiry and Secure rules before attaching
 * cookies), and `SessionServer` is a toy website that keeps your login behind a
 * random ticket.
 */

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public final class WebCookies {

    private WebCookies() {
    }

    /**
     * A parsed Set-Cookie header (the Python version returns a dict). {@code domain} is null when the header had no
     * Domain attribute; {@code maxAge} is null when it had no Max-Age.
     */
    public record ParsedCookie(String name, String value, String path, String domain, Long maxAge, boolean secure,
                               boolean httpOnly) {
    }

    /**
     * 'sid=abc; Path=/; Max-Age=60; Secure' becomes name, value, path, max age, secure, ... A header without a
     * cookie name throws {@link IllegalArgumentException}, and so does a non-numeric Max-Age
     * ({@link NumberFormatException}).
     */
    public static ParsedCookie parseSetCookie(String header) {
        String[] parts = header.split(";", -1);
        for (int i = 0; i < parts.length; i++) {
            parts[i] = parts[i].strip();
        }
        int eq = parts[0].indexOf('=');
        String name = eq < 0 ? parts[0] : parts[0].substring(0, eq);
        String value = eq < 0 ? "" : parts[0].substring(eq + 1);
        if (name.isEmpty()) {
            throw new IllegalArgumentException("a cookie needs a name");
        }
        String path = "/";
        String domain = null;
        Long maxAge = null;
        boolean secure = false;
        boolean httpOnly = false;
        for (int i = 1; i < parts.length; i++) {
            int e = parts[i].indexOf('=');
            String key = (e < 0 ? parts[i] : parts[i].substring(0, e)).toLowerCase(Locale.ROOT);
            String setting = e < 0 ? "" : parts[i].substring(e + 1);
            switch (key) {
                case "path" -> path = setting.isEmpty() ? "/" : setting;
                case "domain" -> domain = stripLeadingDots(setting).toLowerCase(Locale.ROOT);
                case "max-age" -> maxAge = Long.parseLong(setting);
                case "secure" -> secure = true;
                case "httponly" -> httpOnly = true;
                default -> {
                    // unknown attributes are ignored
                }
            }
        }
        return new ParsedCookie(name, value, path, domain, maxAge, secure, httpOnly);
    }

    private static String stripLeadingDots(String s) {
        int i = 0;
        while (i < s.length() && s.charAt(i) == '.') {
            i++;
        }
        return s.substring(i);
    }

    /** The browser's cookie storage. {@code now} is passed in so that time can be simulated. */
    public static final class CookieJar {
        private record Key(String domain, String path, String name) {
        }

        private record Stored(String name, String value, String path, String domain, Long expires, boolean secure,
                               boolean hostOnly) {
        }

        private final Map<Key, Stored> cookies = new LinkedHashMap<>();   // (domain, path, name) -> cookie

        /** Stores the cookie; returns false when the site may not set it (a Domain for some other site). */
        public boolean store(String host, String header, long now) {
            ParsedCookie cookie = parseSetCookie(header);
            String lowerHost = host.toLowerCase(Locale.ROOT);
            String domain = cookie.domain() != null ? cookie.domain() : lowerHost;
            if (!(lowerHost.equals(domain) || lowerHost.endsWith("." + domain))) {
                return false;                       // a site may not set cookies for other sites
            }
            Key key = new Key(domain, cookie.path(), cookie.name());
            if (cookie.maxAge() != null && cookie.maxAge() <= 0) {
                cookies.remove(key);                // Max-Age=0 means "delete it"
                return true;
            }
            Long expires = cookie.maxAge() == null ? null : now + cookie.maxAge();
            cookies.put(key, new Stored(cookie.name(), cookie.value(), cookie.path(), domain, expires,
                    cookie.secure(), cookie.domain() == null));
            return true;
        }

        /** The Cookie header the browser would send for this request, or null. */
        public String headerFor(String host, String path, boolean secure, long now) {
            String lowerHost = host.toLowerCase(Locale.ROOT);
            List<String> sent = new ArrayList<>();
            Iterator<Map.Entry<Key, Stored>> it = cookies.entrySet().iterator();
            while (it.hasNext()) {
                Stored cookie = it.next().getValue();
                if (cookie.expires() != null && cookie.expires() <= now) {
                    it.remove();
                    continue;
                }
                String domain = cookie.domain();
                boolean domainOk = cookie.hostOnly() ? lowerHost.equals(domain)
                        : (lowerHost.equals(domain) || lowerHost.endsWith("." + domain));
                String cookiePath = cookie.path();
                boolean pathOk = path.equals(cookiePath) || path.startsWith(stripTrailingSlashes(cookiePath) + "/");
                if (domainOk && pathOk && (secure || !cookie.secure())) {
                    sent.add(cookie.name() + "=" + cookie.value());
                }
            }
            Collections.sort(sent);
            return sent.isEmpty() ? null : String.join("; ", sent);
        }

        public void clear() {
            cookies.clear();
        }

        private static String stripTrailingSlashes(String s) {
            int end = s.length();
            while (end > 0 && s.charAt(end - 1) == '/') {
                end--;
            }
            return s.substring(0, end);
        }
    }

    /** A toy website: log in once, and the cookie ticket identifies you afterwards. */
    public static final class SessionServer {
        private static final SecureRandom RANDOM = new SecureRandom();

        public final String host;
        private final Map<String, String> sessions = new HashMap<>();

        public SessionServer(String host) {
            this.host = host;
        }

        /** Creates a session and returns the Set-Cookie header carrying its random ticket. */
        public String login(String user) {
            byte[] bytes = new byte[8];
            RANDOM.nextBytes(bytes);
            StringBuilder ticket = new StringBuilder();
            for (byte b : bytes) {
                ticket.append(String.format("%02x", b));
            }
            sessions.put(ticket.toString(), user);
            return "sid=" + ticket + "; Path=/; HttpOnly; Max-Age=3600";
        }

        /** The user behind the ticket in this Cookie header, or null for a stranger (header may be null). */
        public String whoami(String cookieHeader) {
            for (String pair : (cookieHeader == null ? "" : cookieHeader).split(";", -1)) {
                String trimmed = pair.strip();
                int eq = trimmed.indexOf('=');
                String name = eq < 0 ? trimmed : trimmed.substring(0, eq);
                String value = eq < 0 ? "" : trimmed.substring(eq + 1);
                if (name.equals("sid") && sessions.containsKey(value)) {
                    return sessions.get(value);
                }
            }
            return null;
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
        ParsedCookie cookie = parseSetCookie("sid=abc123; Path=/shop; Max-Age=60; Secure; HttpOnly; Domain=.Example.com");
        boolean ok = cookie.equals(new ParsedCookie("sid", "abc123", "/shop", "example.com", 60L, true, true));
        check(1, ok, "a Set-Cookie header is a name, a value and rules | Got: " + cookie);

        SessionServer server = new SessionServer("shop.example.com");
        CookieJar jar = new CookieJar();
        ok = server.whoami(jar.headerFor(server.host, "/", true, 0)) == null;
        jar.store(server.host, server.login("ada"), 0);
        String header = jar.headerFor(server.host, "/cart", true, 10);
        check(2, ok && "ada".equals(server.whoami(header)),
                "before login the site sees a stranger; after login the browser shows the ticket and the site "
                        + "recognises 'ada' | Cookie header: " + header);

        check(3, jar.headerFor("other.org", "/", true, 10) == null
                        && jar.headerFor("evil.example.net", "/", true, 10) == null,
                "the ticket is only shown to the site that issued it");

        check(4, jar.headerFor(server.host, "/", true, 3599) != null && jar.headerFor(server.host, "/", true, 3600) == null,
                "the ticket expires after its Max-Age of 3600 seconds");

        jar.clear();
        check(5, server.whoami(jar.headerFor(server.host, "/", true, 20)) == null,
                "clearing cookies makes you a stranger again (the site still has the session, but you cannot show the ticket)");

        jar = new CookieJar();
        ok = jar.store("example.com", "pref=dark; Domain=example.com", 0)
                && "pref=dark".equals(jar.headerFor("www.example.com", "/", true, 1));
        ok = ok && jar.store("example.com", "host=1", 0)
                && "pref=dark".equals(jar.headerFor("www.example.com", "/", true, 1))
                && jar.headerFor("example.com", "/", true, 1).contains("host=1");
        check(6, ok, "a Domain cookie is shared with subdomains; a cookie without Domain stays with the exact host");

        jar = new CookieJar();
        boolean refused = !jar.store("evil.com", "sid=1; Domain=bank.com", 0);
        check(7, refused && jar.headerFor("bank.com", "/", true, 1) == null,
                "a site cannot plant a cookie for a different site");

        jar = new CookieJar();
        jar.store("example.com", "token=t; Secure", 0);
        jar.store("example.com", "area=a; Path=/admin", 0);
        ok = jar.headerFor("example.com", "/", false, 1) == null && "token=t".equals(jar.headerFor("example.com", "/", true, 1));
        ok = ok && "area=a; token=t".equals(jar.headerFor("example.com", "/admin/users", true, 1))
                && "token=t".equals(jar.headerFor("example.com", "/administrator", true, 1));
        check(8, ok, "Secure cookies travel only over secure connections; Path limits a cookie to part of the site");

        jar.store("example.com", "token=; Max-Age=0", 5);
        check(9, jar.headerFor("example.com", "/", true, 6) == null,
                "Max-Age=0 deletes a cookie (this is how sites log you out)");

        int errors = 0;
        try {
            parseSetCookie("=nothing");
        } catch (IllegalArgumentException e) {
            errors++;
        }
        check(10, errors == 1, "a cookie without a name is rejected");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
