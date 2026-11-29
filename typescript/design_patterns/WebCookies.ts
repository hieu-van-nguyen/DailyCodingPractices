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

import { randomBytes } from "node:crypto";

/**
 * A parsed Set-Cookie header (the Python version returns a dict). domain is null when the header had no
 * Domain attribute; maxAge is null when it had no Max-Age. (Java's Long maxAge is a number here: Max-Age values
 * stay far below 2^53.)
 */
class ParsedCookie {
  readonly name: string;
  readonly value: string;
  readonly path: string;
  readonly domain: string | null;
  readonly maxAge: number | null;
  readonly secure: boolean;
  readonly httpOnly: boolean;

  constructor(
    name: string,
    value: string,
    path: string,
    domain: string | null,
    maxAge: number | null,
    secure: boolean,
    httpOnly: boolean,
  ) {
    this.name = name;
    this.value = value;
    this.path = path;
    this.domain = domain;
    this.maxAge = maxAge;
    this.secure = secure;
    this.httpOnly = httpOnly;
  }

  /** Record-style value equality. */
  equals(other: ParsedCookie): boolean {
    return (
      this.name === other.name &&
      this.value === other.value &&
      this.path === other.path &&
      this.domain === other.domain &&
      this.maxAge === other.maxAge &&
      this.secure === other.secure &&
      this.httpOnly === other.httpOnly
    );
  }

  /** Java record toString() format. */
  toString(): string {
    return (
      `ParsedCookie[name=${this.name}, value=${this.value}, path=${this.path}, domain=${this.domain}, ` +
      `maxAge=${this.maxAge}, secure=${this.secure}, httpOnly=${this.httpOnly}]`
    );
  }
}

/** Java's Long.parseLong: optional sign then digits only, otherwise NumberFormatException (an IllegalArgumentException). */
function parseLong(text: string): number {
  if (!/^[+-]?\d+$/.test(text)) {
    throw new Error(`For input string: "${text}"`);
  }
  return Number(text);
}

/**
 * 'sid=abc; Path=/; Max-Age=60; Secure' becomes name, value, path, max age, secure, ... A header without a
 * cookie name throws an Error (Java's IllegalArgumentException), and so does a non-numeric Max-Age
 * (Java's NumberFormatException).
 */
function parseSetCookie(header: string): ParsedCookie {
  const parts = header.split(";").map((part) => part.trim());
  const first = parts[0] as string;
  const eq = first.indexOf("=");
  const name = eq < 0 ? first : first.substring(0, eq);
  const value = eq < 0 ? "" : first.substring(eq + 1);
  if (name.length === 0) {
    throw new Error("a cookie needs a name");
  }
  let path = "/";
  let domain: string | null = null;
  let maxAge: number | null = null;
  let secure = false;
  let httpOnly = false;
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i] as string;
    const e = part.indexOf("=");
    const key = (e < 0 ? part : part.substring(0, e)).toLowerCase();
    const setting = e < 0 ? "" : part.substring(e + 1);
    switch (key) {
      case "path":
        path = setting.length === 0 ? "/" : setting;
        break;
      case "domain":
        domain = stripLeadingDots(setting).toLowerCase();
        break;
      case "max-age":
        maxAge = parseLong(setting);
        break;
      case "secure":
        secure = true;
        break;
      case "httponly":
        httpOnly = true;
        break;
      default:
        // unknown attributes are ignored
        break;
    }
  }
  return new ParsedCookie(name, value, path, domain, maxAge, secure, httpOnly);
}

function stripLeadingDots(s: string): string {
  let i = 0;
  while (i < s.length && s.charAt(i) === ".") {
    i++;
  }
  return s.substring(i);
}

interface Stored {
  readonly name: string;
  readonly value: string;
  readonly path: string;
  readonly domain: string;
  readonly expires: number | null;
  readonly secure: boolean;
  readonly hostOnly: boolean;
}

/** The browser's cookie storage. now is passed in so that time can be simulated. */
class CookieJar {
  private readonly cookies: Map<string, Stored> = new Map(); // (domain, path, name) -> cookie

  private static keyOf(domain: string, path: string, name: string): string {
    return JSON.stringify([domain, path, name]);
  }

  /** Stores the cookie; returns false when the site may not set it (a Domain for some other site). */
  store(host: string, header: string, now: number): boolean {
    const cookie = parseSetCookie(header);
    const lowerHost = host.toLowerCase();
    const domain = cookie.domain !== null ? cookie.domain : lowerHost;
    if (!(lowerHost === domain || lowerHost.endsWith("." + domain))) {
      return false; // a site may not set cookies for other sites
    }
    const key = CookieJar.keyOf(domain, cookie.path, cookie.name);
    if (cookie.maxAge !== null && cookie.maxAge <= 0) {
      this.cookies.delete(key); // Max-Age=0 means "delete it"
      return true;
    }
    const expires = cookie.maxAge === null ? null : now + cookie.maxAge;
    this.cookies.set(key, {
      name: cookie.name,
      value: cookie.value,
      path: cookie.path,
      domain,
      expires,
      secure: cookie.secure,
      hostOnly: cookie.domain === null,
    });
    return true;
  }

  /** The Cookie header the browser would send for this request, or null. */
  headerFor(host: string, path: string, secure: boolean, now: number): string | null {
    const lowerHost = host.toLowerCase();
    const sent: string[] = [];
    for (const [key, cookie] of this.cookies) {
      if (cookie.expires !== null && cookie.expires <= now) {
        this.cookies.delete(key);
        continue;
      }
      const domain = cookie.domain;
      const domainOk = cookie.hostOnly ? lowerHost === domain : lowerHost === domain || lowerHost.endsWith("." + domain);
      const cookiePath = cookie.path;
      const pathOk = path === cookiePath || path.startsWith(CookieJar.stripTrailingSlashes(cookiePath) + "/");
      if (domainOk && pathOk && (secure || !cookie.secure)) {
        sent.push(cookie.name + "=" + cookie.value);
      }
    }
    sent.sort(); // default sort compares UTF-16 code units, like Collections.sort on Strings
    return sent.length === 0 ? null : sent.join("; ");
  }

  clear(): void {
    this.cookies.clear();
  }

  private static stripTrailingSlashes(s: string): string {
    let end = s.length;
    while (end > 0 && s.charAt(end - 1) === "/") {
      end--;
    }
    return s.substring(0, end);
  }
}

/** A toy website: log in once, and the cookie ticket identifies you afterwards. */
class SessionServer {
  readonly host: string;
  private readonly sessions: Map<string, string> = new Map();

  constructor(host: string) {
    this.host = host;
  }

  /** Creates a session and returns the Set-Cookie header carrying its random ticket. */
  login(user: string): string {
    const ticket = randomBytes(8).toString("hex"); // cryptographically secure, like SecureRandom
    this.sessions.set(ticket, user);
    return "sid=" + ticket + "; Path=/; HttpOnly; Max-Age=3600";
  }

  /** The user behind the ticket in this Cookie header, or null for a stranger (header may be null). */
  whoami(cookieHeader: string | null): string | null {
    for (const pair of (cookieHeader === null ? "" : cookieHeader).split(";")) {
      const trimmed = pair.trim();
      const eq = trimmed.indexOf("=");
      const name = eq < 0 ? trimmed : trimmed.substring(0, eq);
      const value = eq < 0 ? "" : trimmed.substring(eq + 1);
      if (name === "sid" && this.sessions.has(value)) {
        return this.sessions.get(value) as string;
      }
    }
    return null;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const cookie = parseSetCookie("sid=abc123; Path=/shop; Max-Age=60; Secure; HttpOnly; Domain=.Example.com");
  let ok = cookie.equals(new ParsedCookie("sid", "abc123", "/shop", "example.com", 60, true, true));
  check(1, ok, `a Set-Cookie header is a name, a value and rules | Got: ${cookie}`);

  const server = new SessionServer("shop.example.com");
  let jar = new CookieJar();
  ok = server.whoami(jar.headerFor(server.host, "/", true, 0)) === null;
  jar.store(server.host, server.login("ada"), 0);
  const header = jar.headerFor(server.host, "/cart", true, 10);
  check(
    2,
    ok && "ada" === server.whoami(header),
    "before login the site sees a stranger; after login the browser shows the ticket and the site " +
      `recognises 'ada' | Cookie header: ${header}`,
  );

  check(
    3,
    jar.headerFor("other.org", "/", true, 10) === null && jar.headerFor("evil.example.net", "/", true, 10) === null,
    "the ticket is only shown to the site that issued it",
  );

  check(
    4,
    jar.headerFor(server.host, "/", true, 3599) !== null && jar.headerFor(server.host, "/", true, 3600) === null,
    "the ticket expires after its Max-Age of 3600 seconds",
  );

  jar.clear();
  check(
    5,
    server.whoami(jar.headerFor(server.host, "/", true, 20)) === null,
    "clearing cookies makes you a stranger again (the site still has the session, but you cannot show the ticket)",
  );

  jar = new CookieJar();
  ok = jar.store("example.com", "pref=dark; Domain=example.com", 0) && "pref=dark" === jar.headerFor("www.example.com", "/", true, 1);
  ok =
    ok &&
    jar.store("example.com", "host=1", 0) &&
    "pref=dark" === jar.headerFor("www.example.com", "/", true, 1) &&
    (jar.headerFor("example.com", "/", true, 1) as string).includes("host=1");
  check(6, ok, "a Domain cookie is shared with subdomains; a cookie without Domain stays with the exact host");

  jar = new CookieJar();
  const refused = !jar.store("evil.com", "sid=1; Domain=bank.com", 0);
  check(7, refused && jar.headerFor("bank.com", "/", true, 1) === null, "a site cannot plant a cookie for a different site");

  jar = new CookieJar();
  jar.store("example.com", "token=t; Secure", 0);
  jar.store("example.com", "area=a; Path=/admin", 0);
  ok = jar.headerFor("example.com", "/", false, 1) === null && "token=t" === jar.headerFor("example.com", "/", true, 1);
  ok =
    ok &&
    "area=a; token=t" === jar.headerFor("example.com", "/admin/users", true, 1) &&
    "token=t" === jar.headerFor("example.com", "/administrator", true, 1);
  check(8, ok, "Secure cookies travel only over secure connections; Path limits a cookie to part of the site");

  jar.store("example.com", "token=; Max-Age=0", 5);
  check(9, jar.headerFor("example.com", "/", true, 6) === null, "Max-Age=0 deletes a cookie (this is how sites log you out)");

  let errors = 0;
  try {
    parseSetCookie("=nothing");
  } catch (e: unknown) {
    if (e instanceof Error) {
      errors++;
    }
  }
  check(10, errors === 1, "a cookie without a name is rejected");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
