// This problem was asked by Airtable.
//
// How would you explain web cookies to someone non-technical?
//
// This is a conceptual question, so the "solution" is the explanation below plus a
// small runnable simulation whose behaviour the tests check.
//
// THE EXPLANATION
// A website cannot remember you by itself: every time your browser asks for a page
// the website treats it as a stranger (the web is "stateless"). A cookie is a small
// note the website asks your browser to keep, like the coat-check ticket at a
// cloakroom. The first time you arrive, the site gives you a numbered ticket
// ("you are visitor 4821"). Every time you come back to the same site, your
// browser shows the ticket automatically and the site finds your coat: your login,
// your shopping cart, your language. The note does not hold your coat itself, only
// the number, and your browser only shows it to the site that issued it. Tickets
// can expire (after the visit, or after a month), and you can throw them away
// whenever you like. The same mechanism is also used by advertisers to recognise
// you across sites, which is why laws require sites to ask your permission for
// that kind of cookie.
//
// Technical version: the server sends a Set-Cookie header with a name, a value
// and attributes (Domain, Path, Expires or Max-Age, Secure, HttpOnly); the
// browser stores it and attaches it as a Cookie header to later matching requests.
//
// THE SIMULATION
// `parse_set_cookie` reads a Set-Cookie header, `CookieJar` is the browser's
// storage (it applies domain, path, expiry and Secure rules before attaching
// cookies), and `SessionServer` is a toy website that keeps your login behind a
// random ticket.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::time::{SystemTime, UNIX_EPOCH};

/// A parsed Set-Cookie header (the Python version returns a dict). `domain` is None when the header had no
/// Domain attribute; `max_age` is None when it had no Max-Age.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParsedCookie {
    pub name: String,
    pub value: String,
    pub path: String,
    pub domain: Option<String>,
    pub max_age: Option<i64>,
    pub secure: bool,
    pub http_only: bool,
}

/// 'sid=abc; Path=/; Max-Age=60; Secure' becomes name, value, path, max age, secure, ... A header without a
/// cookie name returns Err, and so does a non-numeric Max-Age.
pub fn parse_set_cookie(header: &str) -> Result<ParsedCookie, String> {
    let parts: Vec<String> = header.split(';').map(|s| s.trim().to_string()).collect();
    let first: &str = parts[0].as_str();
    let (name, value): (String, String) = match first.find('=') {
        Some(eq) => (first[..eq].to_string(), first[eq + 1..].to_string()),
        None => (first.to_string(), String::new()),
    };
    if name.is_empty() {
        return Err("a cookie needs a name".to_string());
    }
    let mut path: String = "/".to_string();
    let mut domain: Option<String> = None;
    let mut max_age: Option<i64> = None;
    let mut secure = false;
    let mut http_only = false;
    for part in parts.iter().skip(1) {
        let (raw_key, setting): (String, String) = match part.find('=') {
            Some(e) => (part[..e].to_string(), part[e + 1..].to_string()),
            None => (part.clone(), String::new()),
        };
        let key: String = raw_key.to_lowercase();
        match key.as_str() {
            "path" => {
                path = if setting.is_empty() { "/".to_string() } else { setting.clone() };
            }
            "domain" => {
                domain = Some(strip_leading_dots(&setting).to_lowercase());
            }
            "max-age" => match setting.parse::<i64>() {
                Ok(n) => {
                    max_age = Some(n);
                }
                Err(_) => {
                    return Err(format!("Max-Age is not a number: '{}'", setting));
                }
            },
            "secure" => {
                secure = true;
            }
            "httponly" => {
                http_only = true;
            }
            _ => {
                // unknown attributes are ignored
            }
        }
    }
    Ok(ParsedCookie { name, value, path, domain, max_age, secure, http_only })
}

fn strip_leading_dots(s: &str) -> &str {
    s.trim_start_matches('.')
}

fn strip_trailing_slashes(s: &str) -> &str {
    s.trim_end_matches('/')
}

/// `host` is `domain` itself or a subdomain of it.
fn host_matches_domain(lower_host: &str, domain: &str) -> bool {
    let suffix: String = format!(".{}", domain);
    lower_host == domain || lower_host.ends_with(suffix.as_str())
}

#[derive(Debug, Clone)]
struct Stored {
    name: String,
    value: String,
    path: String,
    domain: String,
    expires: Option<i64>,
    secure: bool,
    host_only: bool,
}

/// The browser's cookie storage. `now` is passed in so that time can be simulated.
/// Cookies are kept in insertion order and identified by (domain, path, name).
pub struct CookieJar {
    cookies: Vec<Stored>,
}

impl CookieJar {
    pub fn new() -> CookieJar {
        CookieJar { cookies: Vec::new() }
    }

    fn find_index(&self, domain: &str, path: &str, name: &str) -> Option<usize> {
        for (i, c) in self.cookies.iter().enumerate() {
            if c.domain == domain && c.path == path && c.name == name {
                return Some(i);
            }
        }
        None
    }

    /// Stores the cookie; returns Ok(false) when the site may not set it (a Domain for some other site).
    pub fn store(&mut self, host: &str, header: &str, now: i64) -> Result<bool, String> {
        let cookie = parse_set_cookie(header)?;
        let lower_host: String = host.to_lowercase();
        let domain: String = match &cookie.domain {
            Some(d) => d.clone(),
            None => lower_host.clone(),
        };
        if !host_matches_domain(&lower_host, &domain) {
            return Ok(false); // a site may not set cookies for other sites
        }
        let existing: Option<usize> = self.find_index(&domain, &cookie.path, &cookie.name);
        if let Some(age) = cookie.max_age {
            if age <= 0 {
                // Max-Age=0 means "delete it"
                if let Some(idx) = existing {
                    self.cookies.remove(idx);
                }
                return Ok(true);
            }
        }
        let expires: Option<i64> = match cookie.max_age {
            Some(age) => Some(now + age),
            None => None,
        };
        let stored = Stored {
            name: cookie.name.clone(),
            value: cookie.value.clone(),
            path: cookie.path.clone(),
            domain: domain.clone(),
            expires,
            secure: cookie.secure,
            host_only: cookie.domain.is_none(),
        };
        match existing {
            Some(idx) => {
                self.cookies[idx] = stored; // same key: replaced in place
            }
            None => {
                self.cookies.push(stored);
            }
        }
        Ok(true)
    }

    /// The Cookie header the browser would send for this request, or None.
    pub fn header_for(&mut self, host: &str, path: &str, secure: bool, now: i64) -> Option<String> {
        let lower_host: String = host.to_lowercase();
        // expired cookies are dropped as the jar is scanned
        self.cookies.retain(|c| match c.expires {
            Some(e) => e > now,
            None => true,
        });
        let mut sent: Vec<String> = Vec::new();
        for cookie in self.cookies.iter() {
            let domain_ok: bool = if cookie.host_only {
                lower_host == cookie.domain
            } else {
                host_matches_domain(&lower_host, &cookie.domain)
            };
            let prefix: String = format!("{}/", strip_trailing_slashes(&cookie.path));
            let path_ok: bool = path == cookie.path || path.starts_with(prefix.as_str());
            if domain_ok && path_ok && (secure || !cookie.secure) {
                sent.push(format!("{}={}", cookie.name, cookie.value));
            }
        }
        sent.sort();
        if sent.is_empty() {
            None
        } else {
            Some(sent.join("; "))
        }
    }

    pub fn clear(&mut self) {
        self.cookies.clear();
    }
}

/// Small xorshift generator for the tickets. (A real site would use a cryptographically secure source, like Java's
/// SecureRandom; std has none, so this one is seeded from the clock and is for the simulation only.)
struct TicketRng {
    state: u64,
}

impl TicketRng {
    fn from_clock() -> TicketRng {
        let nanos: u64 = match SystemTime::now().duration_since(UNIX_EPOCH) {
            Ok(d) => d.as_nanos() as u64,
            Err(_) => 0x1234_5678_9abc_def0u64,
        };
        TicketRng { state: nanos ^ 0x9E37_79B9_7F4A_7C15u64 }
    }

    fn next_u64(&mut self) -> u64 {
        // splitmix64 step
        self.state = self.state.wrapping_add(0x9E37_79B9_7F4A_7C15u64);
        let mut z: u64 = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EBu64);
        z ^ (z >> 31)
    }
}

/// A toy website: log in once, and the cookie ticket identifies you afterwards.
pub struct SessionServer {
    pub host: String,
    sessions: HashMap<String, String>,
    rng: TicketRng,
}

impl SessionServer {
    pub fn new(host: &str) -> SessionServer {
        SessionServer {
            host: host.to_string(),
            sessions: HashMap::new(),
            rng: TicketRng::from_clock(),
        }
    }

    /// Creates a session and returns the Set-Cookie header carrying its random ticket.
    pub fn login(&mut self, user: &str) -> String {
        let value: u64 = self.rng.next_u64();
        let mut ticket = String::new();
        for i in 0..8 {
            let byte: u8 = ((value >> (8 * i)) & 0xff) as u8;
            ticket.push_str(&format!("{:02x}", byte));
        }
        self.sessions.insert(ticket.clone(), user.to_string());
        format!("sid={}; Path=/; HttpOnly; Max-Age=3600", ticket)
    }

    /// The user behind the ticket in this Cookie header, or None for a stranger (header may be None).
    pub fn whoami(&self, cookie_header: Option<&str>) -> Option<String> {
        let header: &str = cookie_header.unwrap_or("");
        for pair in header.split(';') {
            let trimmed: &str = pair.trim();
            let (name, value): (&str, &str) = match trimmed.find('=') {
                Some(eq) => (&trimmed[..eq], &trimmed[eq + 1..]),
                None => (trimmed, ""),
            };
            if name == "sid" {
                if let Some(user) = self.sessions.get(value) {
                    return Some(user.clone());
                }
            }
        }
        None
    }
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!("Test {}: {} | {}", number, if ok { "PASS" } else { "FAIL" }, description);
        if !ok {
            self.failures += 1;
        }
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let cookie = parse_set_cookie("sid=abc123; Path=/shop; Max-Age=60; Secure; HttpOnly; Domain=.Example.com").unwrap();
    let expected_cookie = ParsedCookie {
        name: "sid".to_string(),
        value: "abc123".to_string(),
        path: "/shop".to_string(),
        domain: Some("example.com".to_string()),
        max_age: Some(60),
        secure: true,
        http_only: true,
    };
    let mut ok = cookie == expected_cookie;
    t.check(1, ok, &format!("a Set-Cookie header is a name, a value and rules | Got: {:?}", cookie));

    let mut server = SessionServer::new("shop.example.com");
    let mut jar = CookieJar::new();
    let host: String = server.host.clone();
    ok = server.whoami(jar.header_for(&host, "/", true, 0).as_deref()).is_none();
    let login_header: String = server.login("ada");
    jar.store(&host, &login_header, 0).unwrap();
    let header: Option<String> = jar.header_for(&host, "/cart", true, 10);
    t.check(
        2,
        ok && server.whoami(header.as_deref()) == Some("ada".to_string()),
        &format!(
            "before login the site sees a stranger; after login the browser shows the ticket and the site recognises 'ada' | Cookie header: {:?}",
            header
        ),
    );

    t.check(
        3,
        jar.header_for("other.org", "/", true, 10).is_none()
            && jar.header_for("evil.example.net", "/", true, 10).is_none(),
        "the ticket is only shown to the site that issued it",
    );

    t.check(
        4,
        jar.header_for(&host, "/", true, 3599).is_some() && jar.header_for(&host, "/", true, 3600).is_none(),
        "the ticket expires after its Max-Age of 3600 seconds",
    );

    jar.clear();
    t.check(
        5,
        server.whoami(jar.header_for(&host, "/", true, 20).as_deref()).is_none(),
        "clearing cookies makes you a stranger again (the site still has the session, but you cannot show the ticket)",
    );

    let mut jar = CookieJar::new();
    ok = jar.store("example.com", "pref=dark; Domain=example.com", 0).unwrap()
        && jar.header_for("www.example.com", "/", true, 1).as_deref() == Some("pref=dark");
    ok = ok
        && jar.store("example.com", "host=1", 0).unwrap()
        && jar.header_for("www.example.com", "/", true, 1).as_deref() == Some("pref=dark")
        && jar
            .header_for("example.com", "/", true, 1)
            .map(|h| h.contains("host=1"))
            .unwrap_or(false);
    t.check(
        6,
        ok,
        "a Domain cookie is shared with subdomains; a cookie without Domain stays with the exact host",
    );

    let mut jar = CookieJar::new();
    let refused: bool = !jar.store("evil.com", "sid=1; Domain=bank.com", 0).unwrap();
    t.check(
        7,
        refused && jar.header_for("bank.com", "/", true, 1).is_none(),
        "a site cannot plant a cookie for a different site",
    );

    let mut jar = CookieJar::new();
    jar.store("example.com", "token=t; Secure", 0).unwrap();
    jar.store("example.com", "area=a; Path=/admin", 0).unwrap();
    ok = jar.header_for("example.com", "/", false, 1).is_none()
        && jar.header_for("example.com", "/", true, 1).as_deref() == Some("token=t");
    ok = ok
        && jar.header_for("example.com", "/admin/users", true, 1).as_deref() == Some("area=a; token=t")
        && jar.header_for("example.com", "/administrator", true, 1).as_deref() == Some("token=t");
    t.check(
        8,
        ok,
        "Secure cookies travel only over secure connections; Path limits a cookie to part of the site",
    );

    jar.store("example.com", "token=; Max-Age=0", 5).unwrap();
    t.check(
        9,
        jar.header_for("example.com", "/", true, 6).is_none(),
        "Max-Age=0 deletes a cookie (this is how sites log you out)",
    );

    let mut errors = 0;
    if parse_set_cookie("=nothing").is_err() {
        errors += 1;
    }
    t.check(10, errors == 1, "a cookie without a name is rejected");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
