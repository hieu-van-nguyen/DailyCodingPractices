//go:build ignore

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
// `ParseSetCookie` reads a Set-Cookie header, `CookieJar` is the browser's
// storage (it applies domain, path, expiry and Secure rules before attaching
// cookies), and `SessionServer` is a toy website that keeps your login behind a
// random ticket.

package main

import (
	"crypto/rand"
	"errors"
	"fmt"
	"os"
	"reflect"
	"slices"
	"strconv"
	"strings"
)

var errNoCookieName = errors.New("a cookie needs a name")

// ParsedCookie is a parsed Set-Cookie header. Domain is nil when the header had no Domain attribute;
// MaxAge is nil when it had no Max-Age.
type ParsedCookie struct {
	Name     string
	Value    string
	Path     string
	Domain   *string
	MaxAge   *int64
	Secure   bool
	HttpOnly bool
}

// String formats like a Java record: ParsedCookie[name=..., ...].
func (c ParsedCookie) String() string {
	domain, maxAge := "null", "null"
	if c.Domain != nil {
		domain = *c.Domain
	}
	if c.MaxAge != nil {
		maxAge = strconv.FormatInt(*c.MaxAge, 10)
	}
	return fmt.Sprintf("ParsedCookie[name=%s, value=%s, path=%s, domain=%s, maxAge=%s, secure=%t, httpOnly=%t]",
		c.Name, c.Value, c.Path, domain, maxAge, c.Secure, c.HttpOnly)
}

// splitPair splits "key=value" at the first '=' (the value is "" when there is no '=').
func splitPair(s string) (string, string) {
	if eq := strings.IndexByte(s, '='); eq >= 0 {
		return s[:eq], s[eq+1:]
	}
	return s, ""
}

// ParseSetCookie turns 'sid=abc; Path=/; Max-Age=60; Secure' into name, value, path, max age,
// secure, ... A header without a cookie name returns an error, and so does a non-numeric Max-Age.
func ParseSetCookie(header string) (ParsedCookie, error) {
	parts := strings.Split(header, ";")
	for i := range parts {
		parts[i] = strings.TrimSpace(parts[i])
	}
	name, value := splitPair(parts[0])
	if name == "" {
		return ParsedCookie{}, errNoCookieName
	}
	cookie := ParsedCookie{Name: name, Value: value, Path: "/"}
	for _, part := range parts[1:] {
		rawKey, setting := splitPair(part)
		switch strings.ToLower(rawKey) {
		case "path":
			if setting == "" {
				cookie.Path = "/"
			} else {
				cookie.Path = setting
			}
		case "domain":
			domain := strings.ToLower(strings.TrimLeft(setting, "."))
			cookie.Domain = &domain
		case "max-age":
			maxAge, err := strconv.ParseInt(setting, 10, 64)
			if err != nil {
				return ParsedCookie{}, fmt.Errorf("bad Max-Age: %w", err)
			}
			cookie.MaxAge = &maxAge
		case "secure":
			cookie.Secure = true
		case "httponly":
			cookie.HttpOnly = true
		default:
			// unknown attributes are ignored
		}
	}
	return cookie, nil
}

type cookieKey struct{ domain, path, name string }

type storedCookie struct {
	name, value, path, domain string
	expires                   *int64
	secure, hostOnly          bool
}

// CookieJar is the browser's cookie storage. now is passed in so that time can be simulated.
// (Java used a LinkedHashMap; insertion order is never observed because headers are sorted.)
type CookieJar struct {
	cookies map[cookieKey]storedCookie // (domain, path, name) -> cookie
}

// NewCookieJar returns an empty jar.
func NewCookieJar() *CookieJar {
	return &CookieJar{cookies: map[cookieKey]storedCookie{}}
}

func domainMatches(host, domain string) bool {
	return host == domain || strings.HasSuffix(host, "."+domain)
}

// Store stores the cookie; returns false when the site may not set it (a Domain for some other site).
// An error means the header could not be parsed.
func (j *CookieJar) Store(host, header string, now int64) (bool, error) {
	cookie, err := ParseSetCookie(header)
	if err != nil {
		return false, err
	}
	lowerHost := strings.ToLower(host)
	domain := lowerHost
	if cookie.Domain != nil {
		domain = *cookie.Domain
	}
	if !domainMatches(lowerHost, domain) {
		return false, nil // a site may not set cookies for other sites
	}
	key := cookieKey{domain, cookie.Path, cookie.Name}
	if cookie.MaxAge != nil && *cookie.MaxAge <= 0 {
		delete(j.cookies, key) // Max-Age=0 means "delete it"
		return true, nil
	}
	var expires *int64
	if cookie.MaxAge != nil {
		e := now + *cookie.MaxAge
		expires = &e
	}
	j.cookies[key] = storedCookie{
		name: cookie.Name, value: cookie.Value, path: cookie.Path, domain: domain,
		expires: expires, secure: cookie.Secure, hostOnly: cookie.Domain == nil,
	}
	return true, nil
}

// HeaderFor returns the Cookie header the browser would send for this request; ok is false when
// there is nothing to send.
func (j *CookieJar) HeaderFor(host, path string, secure bool, now int64) (string, bool) {
	lowerHost := strings.ToLower(host)
	var sent []string
	for key, cookie := range j.cookies {
		if cookie.expires != nil && *cookie.expires <= now {
			delete(j.cookies, key)
			continue
		}
		domainOK := domainMatches(lowerHost, cookie.domain)
		if cookie.hostOnly {
			domainOK = lowerHost == cookie.domain
		}
		pathOK := path == cookie.path || strings.HasPrefix(path, strings.TrimRight(cookie.path, "/")+"/")
		if domainOK && pathOK && (secure || !cookie.secure) {
			sent = append(sent, cookie.name+"="+cookie.value)
		}
	}
	if len(sent) == 0 {
		return "", false
	}
	slices.Sort(sent)
	return strings.Join(sent, "; "), true
}

// Clear throws every cookie away.
func (j *CookieJar) Clear() {
	clear(j.cookies)
}

// SessionServer is a toy website: log in once, and the cookie ticket identifies you afterwards.
type SessionServer struct {
	Host     string
	sessions map[string]string
}

// NewSessionServer returns a server for the host.
func NewSessionServer(host string) *SessionServer {
	return &SessionServer{Host: host, sessions: map[string]string{}}
}

// Login creates a session and returns the Set-Cookie header carrying its random ticket.
func (s *SessionServer) Login(user string) string {
	bytes := make([]byte, 8)
	if _, err := rand.Read(bytes); err != nil {
		panic(err)
	}
	var ticket strings.Builder
	for _, b := range bytes {
		fmt.Fprintf(&ticket, "%02x", b)
	}
	s.sessions[ticket.String()] = user
	return "sid=" + ticket.String() + "; Path=/; HttpOnly; Max-Age=3600"
}

// Whoami returns the user behind the ticket in this Cookie header; ok is false for a stranger
// (an empty header means no Cookie header was sent).
func (s *SessionServer) Whoami(cookieHeader string) (string, bool) {
	for _, pair := range strings.Split(cookieHeader, ";") {
		name, value := splitPair(strings.TrimSpace(pair))
		if user, found := s.sessions[value]; name == "sid" && found {
			return user, true
		}
	}
	return "", false
}

// --- Test Suite ---

var failures int

func check(number int, ok bool, description string) {
	status := "PASS"
	if !ok {
		status = "FAIL"
		failures++
	}
	fmt.Printf("Test %d: %s | %s\n", number, status, description)
}

func strPtr(s string) *string { return &s }
func i64Ptr(v int64) *int64   { return &v }

// mustStore stores a cookie and reports whether it was accepted (header parse errors are test bugs).
func mustStore(jar *CookieJar, host, header string, now int64) bool {
	accepted, err := jar.Store(host, header, now)
	if err != nil {
		panic(err)
	}
	return accepted
}

// headerIs reports whether the jar sends exactly the wanted header.
func headerIs(jar *CookieJar, host, path string, secure bool, now int64, want string) bool {
	got, ok := jar.HeaderFor(host, path, secure, now)
	return ok && got == want
}

func noHeader(jar *CookieJar, host, path string, secure bool, now int64) bool {
	_, ok := jar.HeaderFor(host, path, secure, now)
	return !ok
}

func main() {
	cookie, err := ParseSetCookie("sid=abc123; Path=/shop; Max-Age=60; Secure; HttpOnly; Domain=.Example.com")
	want := ParsedCookie{"sid", "abc123", "/shop", strPtr("example.com"), i64Ptr(60), true, true}
	ok := err == nil && reflect.DeepEqual(cookie, want)
	check(1, ok, "a Set-Cookie header is a name, a value and rules | Got: "+cookie.String())

	server := NewSessionServer("shop.example.com")
	jar := NewCookieJar()
	stranger, _ := jar.HeaderFor(server.Host, "/", true, 0)
	_, known := server.Whoami(stranger)
	ok = !known
	mustStore(jar, server.Host, server.Login("ada"), 0)
	header, _ := jar.HeaderFor(server.Host, "/cart", true, 10)
	user, known := server.Whoami(header)
	check(2, ok && known && user == "ada",
		"before login the site sees a stranger; after login the browser shows the ticket and the site "+
			"recognises 'ada' | Cookie header: "+header)

	check(3, noHeader(jar, "other.org", "/", true, 10) && noHeader(jar, "evil.example.net", "/", true, 10),
		"the ticket is only shown to the site that issued it")

	check(4, !noHeader(jar, server.Host, "/", true, 3599) && noHeader(jar, server.Host, "/", true, 3600),
		"the ticket expires after its Max-Age of 3600 seconds")

	jar.Clear()
	cleared, _ := jar.HeaderFor(server.Host, "/", true, 20)
	_, known = server.Whoami(cleared)
	check(5, !known,
		"clearing cookies makes you a stranger again (the site still has the session, but you cannot show the ticket)")

	jar = NewCookieJar()
	ok = mustStore(jar, "example.com", "pref=dark; Domain=example.com", 0) &&
		headerIs(jar, "www.example.com", "/", true, 1, "pref=dark")
	exact, _ := jar.HeaderFor("example.com", "/", true, 1)
	ok = ok && mustStore(jar, "example.com", "host=1", 0) &&
		headerIs(jar, "www.example.com", "/", true, 1, "pref=dark")
	exact, _ = jar.HeaderFor("example.com", "/", true, 1)
	ok = ok && strings.Contains(exact, "host=1")
	check(6, ok, "a Domain cookie is shared with subdomains; a cookie without Domain stays with the exact host")

	jar = NewCookieJar()
	refused := !mustStore(jar, "evil.com", "sid=1; Domain=bank.com", 0)
	check(7, refused && noHeader(jar, "bank.com", "/", true, 1),
		"a site cannot plant a cookie for a different site")

	jar = NewCookieJar()
	mustStore(jar, "example.com", "token=t; Secure", 0)
	mustStore(jar, "example.com", "area=a; Path=/admin", 0)
	ok = noHeader(jar, "example.com", "/", false, 1) && headerIs(jar, "example.com", "/", true, 1, "token=t")
	ok = ok && headerIs(jar, "example.com", "/admin/users", true, 1, "area=a; token=t") &&
		headerIs(jar, "example.com", "/administrator", true, 1, "token=t")
	check(8, ok, "Secure cookies travel only over secure connections; Path limits a cookie to part of the site")

	mustStore(jar, "example.com", "token=; Max-Age=0", 5)
	check(9, noHeader(jar, "example.com", "/", true, 6),
		"Max-Age=0 deletes a cookie (this is how sites log you out)")

	errCount := 0
	if _, err := ParseSetCookie("=nothing"); errors.Is(err, errNoCookieName) {
		errCount++
	}
	check(10, errCount == 1, "a cookie without a name is rejected")

	if failures > 0 {
		os.Exit(1)
	}
}
