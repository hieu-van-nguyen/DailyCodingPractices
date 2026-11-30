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

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace Dcp_hashing_UrlShortener;

public class UrlShortener
{
    public const string Alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    public const int CodeLength = 6;

    private readonly Dictionary<string, string> urlToCode = new Dictionary<string, string>();
    private readonly Dictionary<string, string> codeToUrl = new Dictionary<string, string>();
    private readonly Func<string> codeGenerator;

    /// <summary>
    /// Not a hashing-based scheme (there is no hash of the URL -- just a random code with collision detection and
    /// retry); it lives alongside FileSyncDelta under hashing/ because both solve "two resources need a short,
    /// collision-aware mapping between each other."
    ///
    /// Keeps two maps so both directions are O(1): url -> short code, and short code -> url. Shorten() is
    /// idempotent per the prompt's hint -- shortening the same url twice returns the same code instead of minting
    /// (and leaking) a new one.
    ///
    /// Time Complexity: O(1) expected per call (random-code collisions are rare; the retry loop terminates in
    /// O(1) expected tries)
    /// Space Complexity: O(n), one entry pair per shortened url
    /// </summary>
    public UrlShortener() : this(null)
    {
    }

    /// <summary>Uses the given supplier for new codes (tests force collisions this way); null means random codes.</summary>
    public UrlShortener(Func<string>? codeGenerator)
    {
        this.codeGenerator = codeGenerator ?? new Func<string>(RandomCode);
    }

    private static string RandomCode()
    {
        StringBuilder code = new StringBuilder(CodeLength);
        for (int i = 0; i < CodeLength; i++)
        {
            code.Append(Alphabet[Random.Shared.Next(Alphabet.Length)]);
        }
        return code.ToString();
    }

    /// <summary>Returns the six-character code for the url; the same url always gets the same code.</summary>
    public string Shorten(string url)
    {
        if (urlToCode.TryGetValue(url, out string? existing))
        {
            return existing;
        }

        string code = codeGenerator();
        while (codeToUrl.ContainsKey(code))
        {
            code = codeGenerator();
        }

        urlToCode[url] = code;
        codeToUrl[code] = url;
        return code;
    }

    /// <summary>Returns the original url for the code, or null if no such code was issued.</summary>
    public string? Restore(string shortCode)
    {
        return codeToUrl.TryGetValue(shortCode, out string? url) ? url : null;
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

    private static bool IsValidCode(string code)
    {
        if (code.Length != UrlShortener.CodeLength)
        {
            return false;
        }
        foreach (char c in code)
        {
            if (UrlShortener.Alphabet.IndexOf(c) < 0)
            {
                return false;
            }
        }
        return true;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        UrlShortener shortener = new UrlShortener();

        string code1 = shortener.Shorten("https://example.com/a");
        Check(1, IsValidCode(code1), "shorten() returns a 6-char alphanumeric code | Got: " + code1);

        string? restored1 = shortener.Restore(code1);
        Check(2, "https://example.com/a" == restored1,
                "restore() round-trips | Expected: https://example.com/a, Got: " + (restored1 ?? "null"));

        string code2 = shortener.Shorten("https://example.com/a");
        Check(3, code2 == code1, "shorten() is idempotent | Expected: " + code1 + ", Got: " + code2);

        string? missing = shortener.Restore("zzzzzz");
        Check(4, missing == null, "restore(unknown) | Expected: null, Got: " + (missing ?? "null"));

        List<string> forced = new List<string> { "AAAAAA", "AAAAAA", "BBBBBB" };
        UrlShortener collisionShortener = new UrlShortener(() =>
        {
            string head = forced[0];
            forced.RemoveAt(0);
            return head;
        });
        string firstCode = collisionShortener.Shorten("https://a.com");
        string secondCode = collisionShortener.Shorten("https://b.com");
        bool collisionHandled = firstCode == "AAAAAA" && secondCode == "BBBBBB"
                && secondCode != firstCode;
        Check(5, collisionHandled, "Collision retry yields distinct codes | first=" + firstCode + ", second=" + secondCode);
        Check(6, "https://b.com" == collisionShortener.Restore("BBBBBB"),
                "Second url restores correctly after collision retry");

        UrlShortener many = new UrlShortener();
        HashSet<string> codes = new HashSet<string>();
        bool allValid = true;
        bool allRestore = true;
        for (int i = 0; i < 20_000; i++)
        {
            string url = "https://example.com/page/" + i;
            string code = many.Shorten(url);
            allValid &= IsValidCode(code);
            allRestore &= url == many.Restore(code);
            codes.Add(code);
        }
        Check(7, allValid && allRestore && codes.Count == 20_000,
                "20000 distinct urls get 20000 distinct valid codes that all restore | Distinct: " + codes.Count);

        return failures > 0 ? 1 : 0;
    }
}
