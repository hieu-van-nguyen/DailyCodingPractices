"""
This problem was asked by Airtable.

How would you explain web cookies to someone non-technical?

This is a conceptual question, so the "solution" is the explanation below plus a
small runnable simulation whose behaviour the tests check.

THE EXPLANATION
A website cannot remember you by itself: every time your browser asks for a page
the website treats it as a stranger (the web is "stateless"). A cookie is a small
note the website asks your browser to keep, like the coat-check ticket at a
cloakroom. The first time you arrive, the site gives you a numbered ticket
("you are visitor 4821"). Every time you come back to the same site, your
browser shows the ticket automatically and the site finds your coat: your login,
your shopping cart, your language. The note does not hold your coat itself, only
the number, and your browser only shows it to the site that issued it. Tickets
can expire (after the visit, or after a month), and you can throw them away
whenever you like. The same mechanism is also used by advertisers to recognise
you across sites, which is why laws require sites to ask your permission for
that kind of cookie.

Technical version: the server sends a Set-Cookie header with a name, a value
and attributes (Domain, Path, Expires or Max-Age, Secure, HttpOnly); the
browser stores it and attaches it as a Cookie header to later matching requests.

THE SIMULATION
`parse_set_cookie` reads a Set-Cookie header, `CookieJar` is the browser's
storage (it applies domain, path, expiry and Secure rules before attaching
cookies), and `SessionServer` is a toy website that keeps your login behind a
random ticket.
"""

import secrets


def parse_set_cookie(header):
    """'sid=abc; Path=/; Max-Age=60; Secure' -> {'name', 'value', 'path', 'max_age', 'secure', ...}."""
    parts = [p.strip() for p in header.split(";")]
    name, _, value = parts[0].partition("=")
    if not name:
        raise ValueError("a cookie needs a name")
    cookie = {"name": name, "value": value, "path": "/", "domain": None, "max_age": None, "secure": False, "http_only": False}
    for attribute in parts[1:]:
        key, _, setting = attribute.partition("=")
        key = key.lower()
        if key == "path":
            cookie["path"] = setting or "/"
        elif key == "domain":
            cookie["domain"] = setting.lstrip(".").lower()
        elif key == "max-age":
            cookie["max_age"] = int(setting)
        elif key == "secure":
            cookie["secure"] = True
        elif key == "httponly":
            cookie["http_only"] = True
    return cookie


class CookieJar:
    """The browser's cookie storage. `now` is passed in so that time can be simulated."""

    def __init__(self):
        self._cookies = {}                       # (domain, path, name) -> cookie with 'expires'

    def store(self, host, header, now):
        cookie = parse_set_cookie(header)
        domain = cookie["domain"] or host.lower()
        if not (host.lower() == domain or host.lower().endswith("." + domain)):
            return False                         # a site may not set cookies for other sites
        key = (domain, cookie["path"], cookie["name"])
        if cookie["max_age"] is not None and cookie["max_age"] <= 0:
            self._cookies.pop(key, None)         # Max-Age=0 means "delete it"
            return True
        cookie["expires"] = None if cookie["max_age"] is None else now + cookie["max_age"]
        cookie["host_only"] = cookie["domain"] is None
        cookie["domain"] = domain
        self._cookies[key] = cookie
        return True

    def header_for(self, host, path, secure, now):
        """The Cookie header the browser would send for this request, or None."""
        host = host.lower()
        sent = []
        for (domain, cookie_path, name), cookie in list(self._cookies.items()):
            if cookie["expires"] is not None and cookie["expires"] <= now:
                del self._cookies[(domain, cookie_path, name)]
                continue
            domain_ok = host == domain if cookie["host_only"] else (host == domain or host.endswith("." + domain))
            path_ok = path == cookie_path or path.startswith(cookie_path.rstrip("/") + "/")
            if domain_ok and path_ok and (secure or not cookie["secure"]):
                sent.append(f"{name}={cookie['value']}")
        return "; ".join(sorted(sent)) or None

    def clear(self):
        self._cookies.clear()


class SessionServer:
    """A toy website: log in once, and the cookie ticket identifies you afterwards."""

    def __init__(self, host):
        self.host = host
        self._sessions = {}

    def login(self, user):
        ticket = secrets.token_hex(8)
        self._sessions[ticket] = user
        return f"sid={ticket}; Path=/; HttpOnly; Max-Age=3600"

    def whoami(self, cookie_header):
        for pair in (cookie_header or "").split(";"):
            name, _, value = pair.strip().partition("=")
            if name == "sid" and value in self._sessions:
                return self._sessions[value]
        return None


# --- Test Suite ---

def run_tests():
    cookie = parse_set_cookie("sid=abc123; Path=/shop; Max-Age=60; Secure; HttpOnly; Domain=.Example.com")
    ok = cookie == {"name": "sid", "value": "abc123", "path": "/shop", "domain": "example.com", "max_age": 60, "secure": True, "http_only": True}
    print(f"Test 1: {'PASS' if ok else 'FAIL'} | a Set-Cookie header is a name, a value and rules | Got: {cookie}")

    server, jar = SessionServer("shop.example.com"), CookieJar()
    ok = server.whoami(jar.header_for(server.host, "/", True, 0)) is None
    jar.store(server.host, server.login("ada"), 0)
    header = jar.header_for(server.host, "/cart", True, 10)
    print(f"Test 2: {'PASS' if ok and server.whoami(header) == 'ada' else 'FAIL'} | before login the site sees a stranger; after login the browser shows the ticket and the site recognises 'ada' | Cookie header: {header}")

    print(f"Test 3: {'PASS' if jar.header_for('other.org', '/', True, 10) is None and jar.header_for('evil.example.net', '/', True, 10) is None else 'FAIL'} | the ticket is only shown to the site that issued it")

    print(f"Test 4: {'PASS' if jar.header_for(server.host, '/', True, 3599) is not None and jar.header_for(server.host, '/', True, 3600) is None else 'FAIL'} | the ticket expires after its Max-Age of 3600 seconds")

    jar.clear()
    print(f"Test 5: {'PASS' if server.whoami(jar.header_for(server.host, '/', True, 20)) is None else 'FAIL'} | clearing cookies makes you a stranger again (the site still has the session, but you cannot show the ticket)")

    jar = CookieJar()
    ok = jar.store("example.com", "pref=dark; Domain=example.com", 0) and jar.header_for("www.example.com", "/", True, 1) == "pref=dark"
    ok = ok and jar.store("example.com", "host=1", 0) and jar.header_for("www.example.com", "/", True, 1) == "pref=dark" and "host=1" in jar.header_for("example.com", "/", True, 1)
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | a Domain cookie is shared with subdomains; a cookie without Domain stays with the exact host")

    jar = CookieJar()
    refused = not jar.store("evil.com", "sid=1; Domain=bank.com", 0)
    print(f"Test 7: {'PASS' if refused and jar.header_for('bank.com', '/', True, 1) is None else 'FAIL'} | a site cannot plant a cookie for a different site")

    jar = CookieJar()
    jar.store("example.com", "token=t; Secure", 0)
    jar.store("example.com", "area=a; Path=/admin", 0)
    ok = jar.header_for("example.com", "/", False, 1) is None and jar.header_for("example.com", "/", True, 1) == "token=t"
    ok = ok and jar.header_for("example.com", "/admin/users", True, 1) == "area=a; token=t" and jar.header_for("example.com", "/administrator", True, 1) == "token=t"
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | Secure cookies travel only over secure connections; Path limits a cookie to part of the site")

    jar.store("example.com", "token=; Max-Age=0", 5)
    print(f"Test 9: {'PASS' if jar.header_for('example.com', '/', True, 6) is None else 'FAIL'} | Max-Age=0 deletes a cookie (this is how sites log you out)")

    errors = 0
    try:
        parse_set_cookie("=nothing")
    except ValueError:
        errors += 1
    print(f"Test 10: {'PASS' if errors == 1 else 'FAIL'} | a cookie without a name is rejected")


if __name__ == "__main__":
    run_tests()
