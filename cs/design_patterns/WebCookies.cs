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
 * `ParseSetCookie` reads a Set-Cookie header, `CookieJar` is the browser's
 * storage (it applies domain, path, expiry and Secure rules before attaching
 * cookies), and `SessionServer` is a toy website that keeps your login behind a
 * random ticket.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Security.Cryptography;

namespace Dcp_design_patterns_WebCookies;

/// <summary>
/// A parsed Set-Cookie header (the Python version returns a dict). Domain is null when the header had no
/// Domain attribute; MaxAge is null when it had no Max-Age.
/// </summary>
public sealed record ParsedCookie(string Name, string Value, string Path, string? Domain, long? MaxAge, bool Secure,
                                  bool HttpOnly)
{
    // Java-style record text, e.g. ParsedCookie[name=sid, value=abc, ...].
    public override string ToString()
    {
        return "ParsedCookie[name=" + Name + ", value=" + Value + ", path=" + Path
            + ", domain=" + (Domain ?? "null")
            + ", maxAge=" + (MaxAge.HasValue ? MaxAge.Value.ToString(CultureInfo.InvariantCulture) : "null")
            + ", secure=" + (Secure ? "true" : "false")
            + ", httpOnly=" + (HttpOnly ? "true" : "false") + "]";
    }
}

public static class WebCookies
{
    /// <summary>
    /// 'sid=abc; Path=/; Max-Age=60; Secure' becomes name, value, path, max age, secure, ... A header without a
    /// cookie name throws ArgumentException, and so does a non-numeric Max-Age (Java's NumberFormatException is an
    /// IllegalArgumentException, so both are ArgumentException here).
    /// </summary>
    public static ParsedCookie ParseSetCookie(string header)
    {
        string[] parts = header.Split(';');
        for (int i = 0; i < parts.Length; i++)
        {
            parts[i] = parts[i].Trim();
        }
        int eq = parts[0].IndexOf('=');
        string name = eq < 0 ? parts[0] : parts[0].Substring(0, eq);
        string value = eq < 0 ? "" : parts[0].Substring(eq + 1);
        if (name.Length == 0)
        {
            throw new ArgumentException("a cookie needs a name");
        }
        string path = "/";
        string? domain = null;
        long? maxAge = null;
        bool secure = false;
        bool httpOnly = false;
        for (int j = 1; j < parts.Length; j++)
        {
            int e = parts[j].IndexOf('=');
            string key = (e < 0 ? parts[j] : parts[j].Substring(0, e)).ToLowerInvariant();
            string setting = e < 0 ? "" : parts[j].Substring(e + 1);
            switch (key)
            {
                case "path":
                    path = setting.Length == 0 ? "/" : setting;
                    break;
                case "domain":
                    domain = StripLeadingDots(setting).ToLowerInvariant();
                    break;
                case "max-age":
                    if (!long.TryParse(setting, NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out long parsedAge))
                    {
                        throw new ArgumentException("invalid Max-Age: " + setting);
                    }
                    maxAge = parsedAge;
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

    private static string StripLeadingDots(string s)
    {
        int i = 0;
        while (i < s.Length && s[i] == '.')
        {
            i++;
        }
        return s.Substring(i);
    }
}

/// <summary>The browser's cookie storage. now is passed in so that time can be simulated.</summary>
public sealed class CookieJar
{
    private sealed record Key(string Domain, string Path, string Name);

    private sealed record Stored(string Name, string Value, string Path, string Domain, long? Expires, bool Secure,
                                 bool HostOnly);

    // (domain, path, name) -> cookie. Iteration order is not observable (headers are sorted before use).
    private readonly Dictionary<Key, Stored> cookies = new Dictionary<Key, Stored>();

    /// <summary>Stores the cookie; returns false when the site may not set it (a Domain for some other site).</summary>
    public bool Store(string host, string header, long now)
    {
        ParsedCookie cookie = WebCookies.ParseSetCookie(header);
        string lowerHost = host.ToLowerInvariant();
        string domain = cookie.Domain != null ? cookie.Domain : lowerHost;
        if (!(lowerHost == domain || lowerHost.EndsWith("." + domain, StringComparison.Ordinal)))
        {
            return false;                       // a site may not set cookies for other sites
        }
        Key key = new Key(domain, cookie.Path, cookie.Name);
        if (cookie.MaxAge.HasValue && cookie.MaxAge.Value <= 0)
        {
            cookies.Remove(key);                // Max-Age=0 means "delete it"
            return true;
        }
        long? expires = cookie.MaxAge.HasValue ? now + cookie.MaxAge.Value : (long?)null;
        cookies[key] = new Stored(cookie.Name, cookie.Value, cookie.Path, domain, expires,
            cookie.Secure, cookie.Domain == null);
        return true;
    }

    /// <summary>The Cookie header the browser would send for this request, or null.</summary>
    public string? HeaderFor(string host, string path, bool secure, long now)
    {
        string lowerHost = host.ToLowerInvariant();
        List<string> sent = new List<string>();
        List<Key> expired = new List<Key>();
        foreach (KeyValuePair<Key, Stored> entry in cookies)
        {
            Stored cookie = entry.Value;
            if (cookie.Expires.HasValue && cookie.Expires.Value <= now)
            {
                expired.Add(entry.Key);
                continue;
            }
            string domain = cookie.Domain;
            bool domainOk = cookie.HostOnly ? lowerHost == domain
                : (lowerHost == domain || lowerHost.EndsWith("." + domain, StringComparison.Ordinal));
            string cookiePath = cookie.Path;
            bool pathOk = path == cookiePath
                || path.StartsWith(StripTrailingSlashes(cookiePath) + "/", StringComparison.Ordinal);
            if (domainOk && pathOk && (secure || !cookie.Secure))
            {
                sent.Add(cookie.Name + "=" + cookie.Value);
            }
        }
        foreach (Key gone in expired)
        {
            cookies.Remove(gone);
        }
        sent.Sort(StringComparer.Ordinal);
        return sent.Count == 0 ? null : string.Join("; ", sent);
    }

    public void Clear()
    {
        cookies.Clear();
    }

    private static string StripTrailingSlashes(string s)
    {
        int end = s.Length;
        while (end > 0 && s[end - 1] == '/')
        {
            end--;
        }
        return s.Substring(0, end);
    }
}

/// <summary>A toy website: log in once, and the cookie ticket identifies you afterwards.</summary>
public sealed class SessionServer
{
    public readonly string Host;
    private readonly Dictionary<string, string> sessions = new Dictionary<string, string>();

    public SessionServer(string host)
    {
        this.Host = host;
    }

    /// <summary>Creates a session and returns the Set-Cookie header carrying its random ticket.</summary>
    public string Login(string user)
    {
        byte[] bytes = new byte[8];
        RandomNumberGenerator.Fill(bytes);
        string ticket = Convert.ToHexString(bytes).ToLowerInvariant();
        sessions[ticket] = user;
        return "sid=" + ticket + "; Path=/; HttpOnly; Max-Age=3600";
    }

    /// <summary>The user behind the ticket in this Cookie header, or null for a stranger (header may be null).</summary>
    public string? Whoami(string? cookieHeader)
    {
        foreach (string pair in (cookieHeader ?? "").Split(';'))
        {
            string trimmed = pair.Trim();
            int eq = trimmed.IndexOf('=');
            string name = eq < 0 ? trimmed : trimmed.Substring(0, eq);
            string value = eq < 0 ? "" : trimmed.Substring(eq + 1);
            if (name == "sid" && sessions.TryGetValue(value, out string? user))
            {
                return user;
            }
        }
        return null;
    }
}

// --- Test Suite ---

public static class Program
{
    private static int failures = 0;

    private static void Check(int number, bool ok, string description)
    {
        Console.WriteLine($"Test {number}: {(ok ? "PASS" : "FAIL")} | {description}");
        if (!ok)
        {
            failures++;
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        ParsedCookie cookie = WebCookies.ParseSetCookie("sid=abc123; Path=/shop; Max-Age=60; Secure; HttpOnly; Domain=.Example.com");
        bool ok = cookie.Equals(new ParsedCookie("sid", "abc123", "/shop", "example.com", 60L, true, true));
        Check(1, ok, "a Set-Cookie header is a name, a value and rules | Got: " + cookie);

        SessionServer server = new SessionServer("shop.example.com");
        CookieJar jar = new CookieJar();
        ok = server.Whoami(jar.HeaderFor(server.Host, "/", true, 0)) == null;
        jar.Store(server.Host, server.Login("ada"), 0);
        string? header = jar.HeaderFor(server.Host, "/cart", true, 10);
        Check(2, ok && "ada" == server.Whoami(header),
            "before login the site sees a stranger; after login the browser shows the ticket and the site "
                + "recognises 'ada' | Cookie header: " + (header ?? "null"));

        Check(3, jar.HeaderFor("other.org", "/", true, 10) == null
                && jar.HeaderFor("evil.example.net", "/", true, 10) == null,
            "the ticket is only shown to the site that issued it");

        Check(4, jar.HeaderFor(server.Host, "/", true, 3599) != null && jar.HeaderFor(server.Host, "/", true, 3600) == null,
            "the ticket expires after its Max-Age of 3600 seconds");

        jar.Clear();
        Check(5, server.Whoami(jar.HeaderFor(server.Host, "/", true, 20)) == null,
            "clearing cookies makes you a stranger again (the site still has the session, but you cannot show the ticket)");

        jar = new CookieJar();
        ok = jar.Store("example.com", "pref=dark; Domain=example.com", 0)
            && "pref=dark" == jar.HeaderFor("www.example.com", "/", true, 1);
        ok = ok && jar.Store("example.com", "host=1", 0)
            && "pref=dark" == jar.HeaderFor("www.example.com", "/", true, 1)
            && (jar.HeaderFor("example.com", "/", true, 1) ?? "").Contains("host=1", StringComparison.Ordinal);
        Check(6, ok, "a Domain cookie is shared with subdomains; a cookie without Domain stays with the exact host");

        jar = new CookieJar();
        bool refused = !jar.Store("evil.com", "sid=1; Domain=bank.com", 0);
        Check(7, refused && jar.HeaderFor("bank.com", "/", true, 1) == null,
            "a site cannot plant a cookie for a different site");

        jar = new CookieJar();
        jar.Store("example.com", "token=t; Secure", 0);
        jar.Store("example.com", "area=a; Path=/admin", 0);
        ok = jar.HeaderFor("example.com", "/", false, 1) == null && "token=t" == jar.HeaderFor("example.com", "/", true, 1);
        ok = ok && "area=a; token=t" == jar.HeaderFor("example.com", "/admin/users", true, 1)
            && "token=t" == jar.HeaderFor("example.com", "/administrator", true, 1);
        Check(8, ok, "Secure cookies travel only over secure connections; Path limits a cookie to part of the site");

        jar.Store("example.com", "token=; Max-Age=0", 5);
        Check(9, jar.HeaderFor("example.com", "/", true, 6) == null,
            "Max-Age=0 deletes a cookie (this is how sites log you out)");

        int errors = 0;
        try
        {
            WebCookies.ParseSetCookie("=nothing");
        }
        catch (ArgumentException)
        {
            errors++;
        }
        Check(10, errors == 1, "a cookie without a name is rejected");

        return failures > 0 ? 1 : 0;
    }
}
