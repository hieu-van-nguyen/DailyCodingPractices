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

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <random>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

/** Java's NumberFormatException (a subclass of IllegalArgumentException). */
struct NumberFormatException : std::invalid_argument {
    using std::invalid_argument::invalid_argument;
};

namespace {

// All text here is ASCII (cookie names/values/hosts are compared byte-wise), so ASCII case folding and
// whitespace rules stand in for Locale.ROOT lower-casing and String.strip().
std::string toLowerAscii(std::string s) {
    for (char& c : s) {
        if (c >= 'A' && c <= 'Z') {
            c = static_cast<char>(c - 'A' + 'a');
        }
    }
    return s;
}

bool isJavaWhitespace(char c) {
    return c == ' ' || (c >= '\t' && c <= '\r') || (c >= 0x1c && c <= 0x1f);
}

std::string strip(const std::string& s) {
    size_t begin = 0;
    size_t end = s.size();
    while (begin < end && isJavaWhitespace(s[begin])) {
        begin++;
    }
    while (end > begin && isJavaWhitespace(s[end - 1])) {
        end--;
    }
    return s.substr(begin, end - begin);
}

/** Java's split(";", -1): keeps trailing empty strings. */
std::vector<std::string> splitSemicolons(const std::string& s) {
    std::vector<std::string> parts;
    size_t start = 0;
    for (;;) {
        size_t semi = s.find(';', start);
        if (semi == std::string::npos) {
            parts.push_back(s.substr(start));
            return parts;
        }
        parts.push_back(s.substr(start, semi - start));
        start = semi + 1;
    }
}

bool endsWith(const std::string& s, const std::string& suffix) {
    return s.size() >= suffix.size() && s.compare(s.size() - suffix.size(), suffix.size(), suffix) == 0;
}

bool startsWith(const std::string& s, const std::string& prefix) {
    return s.size() >= prefix.size() && s.compare(0, prefix.size(), prefix) == 0;
}

/** Java's Long.parseLong (radix 10): optional sign, digits only, range-checked. */
int64_t parseLong(const std::string& text) {
    size_t i = 0;
    bool negative = false;
    if (!text.empty() && (text[0] == '-' || text[0] == '+')) {
        negative = text[0] == '-';
        i = 1;
    }
    if (i >= text.size()) {
        throw NumberFormatException("For input string: \"" + text + "\"");
    }
    uint64_t limit = negative ? (1ULL << 63) : (1ULL << 63) - 1;
    uint64_t value = 0;
    for (; i < text.size(); i++) {
        char c = text[i];
        if (c < '0' || c > '9') {
            throw NumberFormatException("For input string: \"" + text + "\"");
        }
        uint64_t digit = static_cast<uint64_t>(c - '0');
        if (value > (limit - digit) / 10) {
            throw NumberFormatException("For input string: \"" + text + "\"");
        }
        value = value * 10 + digit;
    }
    return static_cast<int64_t>(negative ? (~value + 1) : value);
}

std::string orNull(const std::optional<std::string>& s) {
    return s ? *s : "null";
}

}  // namespace

/**
 * A parsed Set-Cookie header (the Python version returns a dict). `domain` is nullopt when the header had no
 * Domain attribute; `maxAge` is nullopt when it had no Max-Age.
 */
struct ParsedCookie {
    std::string name;
    std::string value;
    std::string path;
    std::optional<std::string> domain;
    std::optional<int64_t> maxAge;
    bool secure;
    bool httpOnly;

    bool operator==(const ParsedCookie&) const = default;

    /** Same text as a Java record's toString(). */
    std::string toString() const {
        return std::format("ParsedCookie[name={}, value={}, path={}, domain={}, maxAge={}, secure={}, httpOnly={}]",
                           name, value, path, orNull(domain), maxAge ? std::to_string(*maxAge) : "null", secure,
                           httpOnly);
    }
};

namespace {

std::string stripLeadingDots(const std::string& s) {
    size_t i = 0;
    while (i < s.size() && s[i] == '.') {
        i++;
    }
    return s.substr(i);
}

}  // namespace

/**
 * 'sid=abc; Path=/; Max-Age=60; Secure' becomes name, value, path, max age, secure, ... A header without a
 * cookie name throws std::invalid_argument, and so does a non-numeric Max-Age (NumberFormatException, itself a
 * std::invalid_argument).
 */
ParsedCookie parseSetCookie(const std::string& header) {
    std::vector<std::string> parts = splitSemicolons(header);
    for (std::string& part : parts) {
        part = strip(part);
    }
    size_t eq = parts[0].find('=');
    std::string name = eq == std::string::npos ? parts[0] : parts[0].substr(0, eq);
    std::string value = eq == std::string::npos ? "" : parts[0].substr(eq + 1);
    if (name.empty()) {
        throw std::invalid_argument("a cookie needs a name");
    }
    std::string path = "/";
    std::optional<std::string> domain;
    std::optional<int64_t> maxAge;
    bool secure = false;
    bool httpOnly = false;
    for (size_t i = 1; i < parts.size(); i++) {
        size_t e = parts[i].find('=');
        std::string key = toLowerAscii(e == std::string::npos ? parts[i] : parts[i].substr(0, e));
        std::string setting = e == std::string::npos ? "" : parts[i].substr(e + 1);
        if (key == "path") {
            path = setting.empty() ? "/" : setting;
        } else if (key == "domain") {
            domain = toLowerAscii(stripLeadingDots(setting));
        } else if (key == "max-age") {
            maxAge = parseLong(setting);
        } else if (key == "secure") {
            secure = true;
        } else if (key == "httponly") {
            httpOnly = true;
        }
        // unknown attributes are ignored
    }
    return ParsedCookie{name, value, path, domain, maxAge, secure, httpOnly};
}

/** The browser's cookie storage. `now` is passed in so that time can be simulated. */
class CookieJar {
public:
    /** Stores the cookie; returns false when the site may not set it (a Domain for some other site). */
    bool store(const std::string& host, const std::string& header, int64_t now) {
        ParsedCookie cookie = parseSetCookie(header);
        std::string lowerHost = toLowerAscii(host);
        std::string domain = cookie.domain ? *cookie.domain : lowerHost;
        if (!(lowerHost == domain || endsWith(lowerHost, "." + domain))) {
            return false;                       // a site may not set cookies for other sites
        }
        Key key{domain, cookie.path, cookie.name};
        if (cookie.maxAge && *cookie.maxAge <= 0) {
            remove(key);                        // Max-Age=0 means "delete it"
            return true;
        }
        std::optional<int64_t> expires;
        if (cookie.maxAge) {
            // Java long addition wraps; do it unsigned.
            expires = static_cast<int64_t>(static_cast<uint64_t>(now) + static_cast<uint64_t>(*cookie.maxAge));
        }
        Stored stored{cookie.name, cookie.value, cookie.path, domain, expires, cookie.secure, !cookie.domain};
        for (Entry& entry : cookies_) {   // LinkedHashMap.put keeps the original position of an existing key
            if (entry.key == key) {
                entry.stored = stored;
                return true;
            }
        }
        cookies_.push_back(Entry{key, stored});
        return true;
    }

    /** The Cookie header the browser would send for this request, or nullopt. */
    std::optional<std::string> headerFor(const std::string& host, const std::string& path, bool secure, int64_t now) {
        std::string lowerHost = toLowerAscii(host);
        std::vector<std::string> sent;
        for (auto it = cookies_.begin(); it != cookies_.end();) {
            const Stored& cookie = it->stored;
            if (cookie.expires && *cookie.expires <= now) {
                it = cookies_.erase(it);
                continue;
            }
            const std::string& domain = cookie.domain;
            bool domainOk = cookie.hostOnly ? lowerHost == domain
                                            : (lowerHost == domain || endsWith(lowerHost, "." + domain));
            const std::string& cookiePath = cookie.path;
            bool pathOk = path == cookiePath || startsWith(path, stripTrailingSlashes(cookiePath) + "/");
            if (domainOk && pathOk && (secure || !cookie.secure)) {
                sent.push_back(cookie.name + "=" + cookie.value);
            }
            ++it;
        }
        std::sort(sent.begin(), sent.end());
        if (sent.empty()) {
            return std::nullopt;
        }
        std::string joined;
        for (size_t i = 0; i < sent.size(); i++) {
            if (i > 0) {
                joined += "; ";
            }
            joined += sent[i];
        }
        return joined;
    }

    void clear() {
        cookies_.clear();
    }

private:
    struct Key {
        std::string domain;
        std::string path;
        std::string name;
        bool operator==(const Key&) const = default;
    };

    struct Stored {
        std::string name;
        std::string value;
        std::string path;
        std::string domain;
        std::optional<int64_t> expires;
        bool secure;
        bool hostOnly;
    };

    struct Entry {
        Key key;
        Stored stored;
    };

    void remove(const Key& key) {
        cookies_.erase(std::remove_if(cookies_.begin(), cookies_.end(), [&key](const Entry& e) { return e.key == key; }),
                       cookies_.end());
    }

    static std::string stripTrailingSlashes(const std::string& s) {
        size_t end = s.size();
        while (end > 0 && s[end - 1] == '/') {
            end--;
        }
        return s.substr(0, end);
    }

    std::vector<Entry> cookies_;   // insertion-ordered (domain, path, name) -> cookie (LinkedHashMap equivalent)
};

/** A toy website: log in once, and the cookie ticket identifies you afterwards. */
class SessionServer {
public:
    const std::string host;

    explicit SessionServer(std::string hostName) : host(std::move(hostName)) {}

    /** Creates a session and returns the Set-Cookie header carrying its random ticket. */
    std::string login(const std::string& user) {
        std::random_device device;   // stand-in for SecureRandom
        std::string ticket;
        for (int i = 0; i < 8; i++) {
            ticket += std::format("{:02x}", static_cast<unsigned>(device() & 0xFFU));
        }
        sessions_[ticket] = user;
        return "sid=" + ticket + "; Path=/; HttpOnly; Max-Age=3600";
    }

    /** The user behind the ticket in this Cookie header, or nullopt for a stranger (header may be nullopt). */
    std::optional<std::string> whoami(const std::optional<std::string>& cookieHeader) const {
        for (const std::string& pair : splitSemicolons(cookieHeader ? *cookieHeader : "")) {
            std::string trimmed = strip(pair);
            size_t eq = trimmed.find('=');
            std::string name = eq == std::string::npos ? trimmed : trimmed.substr(0, eq);
            std::string value = eq == std::string::npos ? "" : trimmed.substr(eq + 1);
            if (name == "sid") {
                auto found = sessions_.find(value);
                if (found != sessions_.end()) {
                    return found->second;
                }
            }
        }
        return std::nullopt;
    }

private:
    std::unordered_map<std::string, std::string> sessions_;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static bool contains(const std::optional<std::string>& s, const std::string& part) {
    return s && s->find(part) != std::string::npos;
}

int main() {
    ParsedCookie cookie = parseSetCookie("sid=abc123; Path=/shop; Max-Age=60; Secure; HttpOnly; Domain=.Example.com");
    bool ok = cookie == ParsedCookie{"sid", "abc123", "/shop", "example.com", 60, true, true};
    check(1, ok, "a Set-Cookie header is a name, a value and rules | Got: " + cookie.toString());

    SessionServer server("shop.example.com");
    CookieJar jar;
    ok = !server.whoami(jar.headerFor(server.host, "/", true, 0)).has_value();
    jar.store(server.host, server.login("ada"), 0);
    std::optional<std::string> header = jar.headerFor(server.host, "/cart", true, 10);
    check(2, ok && server.whoami(header) == std::optional<std::string>("ada"),
          "before login the site sees a stranger; after login the browser shows the ticket and the site "
          "recognises 'ada' | Cookie header: " + orNull(header));

    check(3, !jar.headerFor("other.org", "/", true, 10) && !jar.headerFor("evil.example.net", "/", true, 10),
          "the ticket is only shown to the site that issued it");

    check(4, jar.headerFor(server.host, "/", true, 3599).has_value() && !jar.headerFor(server.host, "/", true, 3600),
          "the ticket expires after its Max-Age of 3600 seconds");

    jar.clear();
    check(5, !server.whoami(jar.headerFor(server.host, "/", true, 20)).has_value(),
          "clearing cookies makes you a stranger again (the site still has the session, but you cannot show the ticket)");

    jar = CookieJar();
    const std::optional<std::string> prefDark = std::string("pref=dark");
    ok = jar.store("example.com", "pref=dark; Domain=example.com", 0)
         && jar.headerFor("www.example.com", "/", true, 1) == prefDark;
    ok = ok && jar.store("example.com", "host=1", 0) && jar.headerFor("www.example.com", "/", true, 1) == prefDark
         && contains(jar.headerFor("example.com", "/", true, 1), "host=1");
    check(6, ok, "a Domain cookie is shared with subdomains; a cookie without Domain stays with the exact host");

    jar = CookieJar();
    bool refused = !jar.store("evil.com", "sid=1; Domain=bank.com", 0);
    check(7, refused && !jar.headerFor("bank.com", "/", true, 1), "a site cannot plant a cookie for a different site");

    jar = CookieJar();
    const std::optional<std::string> tokenT = std::string("token=t");
    jar.store("example.com", "token=t; Secure", 0);
    jar.store("example.com", "area=a; Path=/admin", 0);
    ok = !jar.headerFor("example.com", "/", false, 1) && jar.headerFor("example.com", "/", true, 1) == tokenT;
    ok = ok && jar.headerFor("example.com", "/admin/users", true, 1) == std::optional<std::string>("area=a; token=t")
         && jar.headerFor("example.com", "/administrator", true, 1) == tokenT;
    check(8, ok, "Secure cookies travel only over secure connections; Path limits a cookie to part of the site");

    jar.store("example.com", "token=; Max-Age=0", 5);
    check(9, !jar.headerFor("example.com", "/", true, 6), "Max-Age=0 deletes a cookie (this is how sites log you out)");

    int errors = 0;
    try {
        parseSetCookie("=nothing");
    } catch (const std::invalid_argument&) {
        errors++;
    }
    check(10, errors == 1, "a cookie without a name is rejected");

    return failures > 0 ? 1 : 0;
}
