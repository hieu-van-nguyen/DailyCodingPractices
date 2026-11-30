/*
 * This problem was asked by Google.
 *
 * UTF-8 is a character encoding that maps each symbol to one, two, three, or
 * four bytes.
 *
 * For example, the Euro sign, \u20AC, corresponds to the three bytes 11100010
 * 10000010 10101100. The rules for mapping characters are as follows:
 *
 * For a single-byte character, the first bit must be zero.
 * For an n-byte character, the first byte starts with n ones and a zero. The
 * other n - 1 bytes all start with 10.
 * Visually, this can be represented as follows.
 *
 *  Bytes   |           Byte format
 * -----------------------------------------------
 *    1     | 0xxxxxxx
 *    2     | 110xxxxx 10xxxxxx
 *    3     | 1110xxxx 10xxxxxx 10xxxxxx
 *    4     | 11110xxx 10xxxxxx 10xxxxxx 10xxxxxx
 * Write a program that takes in an array of integers representing byte values,
 * and returns whether it is a valid UTF-8 encoding.
 */

#nullable enable

using System;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace Dcp_bit_manipulation_ValidUtf8;

public static class ValidUtf8
{
    /// <summary>
    /// Returns whether the array of byte values is a valid UTF-8 encoding.
    ///
    /// Scans the bytes once, tracking how many continuation bytes (10xxxxxx) the current character still needs.
    /// With masks:
    /// - expecting a lead byte: 0xxxxxxx is a whole character; 110xxxxx, 1110xxxx and 11110xxx start
    ///   characters of 2, 3 and 4 bytes (1, 2 and 3 continuation bytes to come); anything else (a stray
    ///   10xxxxxx, or 11111xxx) cannot start a character;
    /// - expecting a continuation byte: it must match 10xxxxxx.
    /// Valid iff every byte fits and no character is left unfinished at the end. An empty array encodes no
    /// characters and is valid.
    ///
    /// This checks the STRUCTURE in the prompt's table only. It does not apply the Unicode-level rules that real
    /// decoders add: it accepts overlong encodings (such as C0 80 for NUL), surrogate code points and values above
    /// U+10FFFF, because the prompt's rules allow them.
    ///
    /// Every element must be an integer in 0..255, otherwise <see cref="ArgumentException"/> (that is not a
    /// byte at all, as opposed to an invalid encoding). As in the Python version the check happens while scanning,
    /// so an invalid encoding found earlier returns false before a later non-byte element is looked at.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static bool IsValidUtf8(int[] data)
    {
        int needed = 0;
        foreach (int value in data)
        {
            if (value < 0 || value > 255)
            {
                throw new ArgumentException(value + " is not a byte value");
            }
            if (needed != 0)
            {
                if ((value & 0xC0) != 0x80)
                {
                    return false;
                }
                needed--;
            }
            else if ((value & 0x80) == 0x00)
            {
                continue;
            }
            else if ((value & 0xE0) == 0xC0)
            {
                needed = 1;
            }
            else if ((value & 0xF0) == 0xE0)
            {
                needed = 2;
            }
            else if ((value & 0xF8) == 0xF0)
            {
                needed = 3;
            }
            else
            {
                return false;
            }
        }
        return needed == 0;
    }

    private static readonly Regex Table = new Regex(
            @"\A(?:[\x00-\x7f]|[\xc0-\xdf][\x80-\xbf]|[\xe0-\xef][\x80-\xbf]{2}|[\xf0-\xf7][\x80-\xbf]{3})*\z",
            RegexOptions.CultureInvariant);

    /// <summary>Independent oracle: the prompt's table written as a regular expression over raw bytes (as Latin-1 chars).</summary>
    public static bool IsValidUtf8ByRegex(int[] data)
    {
        StringBuilder raw = new StringBuilder();
        foreach (int value in data)
        {
            raw.Append((char)value);
        }
        return Table.IsMatch(raw.ToString());
    }

    /// <summary>The BCL's strict UTF-8 decoder, used only as a cross-check in the tests.</summary>
    public static bool IsValidUtf8Strict(int[] data)
    {
        byte[] bytes = new byte[data.Length];
        for (int i = 0; i < bytes.Length; i++)
        {
            bytes[i] = (byte)data[i];
        }
        try
        {
            new UTF8Encoding(false, true).GetString(bytes);
            return true;
        }
        catch (DecoderFallbackException)
        {
            return false;
        }
    }
}

// --- Test Suite ---

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        unchecked
        {
            seed = (seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
            return (int)(seed >>> (48 - bits));
        }
    }

    public int NextInt()
    {
        return Next(32);
    }

    public int NextInt(int bound)
    {
        if (bound <= 0)
        {
            throw new ArgumentException("bound must be positive");
        }
        int r = Next(31);
        int m = bound - 1;
        if ((bound & m) == 0)
        {
            return (int)((bound * (long)r) >> 31);
        }
        for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
        {
        }
        return r;
    }
}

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

    private static string B(bool v)
    {
        return v ? "true" : "false";
    }

    private static int[] Unsigned(byte[] bytes)
    {
        int[] output = new int[bytes.Length];
        for (int i = 0; i < output.Length; i++)
        {
            output[i] = (int)bytes[i];
        }
        return output;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[] euro = {0b11100010, 0b10000010, 0b10101100};
        Check(1, ValidUtf8.IsValidUtf8(euro), "the prompt's Euro sign | Expected: true");
        Check(2, ValidUtf8.IsValidUtf8(Unsigned(Encoding.UTF8.GetBytes("\u20AC"))),
                "the bytes .NET produces for the Euro sign match");

        (string Name, int[] Data, bool Expected)[] cases =
        {
            ("empty array", new int[] {}, true),
            ("ASCII", new int[] {72, 105}, true),
            ("two-byte character", new int[] {0xC3, 0xA9}, true),
            ("four-byte character", new int[] {0xF0, 0x9F, 0x98, 0x80}, true),
            ("mixed lengths", new int[] {0x41, 0xC3, 0xA9, 0xE2, 0x82, 0xAC, 0xF0, 0x9F, 0x98, 0x80, 0x7A}, true),
            ("stray continuation byte", new int[] {0x80}, false),
            ("continuation byte after ASCII", new int[] {0x41, 0xA9}, false),
            ("truncated 2-byte character", new int[] {0xC3}, false),
            ("truncated 3-byte character", new int[] {0xE2, 0x82}, false),
            ("truncated 4-byte at the end", new int[] {0x41, 0xF0, 0x9F, 0x98}, false),
            ("lead byte where a continuation is needed", new int[] {0xE2, 0x82, 0x41}, false),
            ("5-byte lead 11111000", new int[] {0xF8, 0x80, 0x80, 0x80, 0x80}, false),
            ("0xFF", new int[] {0xFF}, false),
            ("two lead bytes in a row", new int[] {0xC3, 0xC3, 0xA9}, false),
            ("too many continuation bytes", new int[] {0xC3, 0xA9, 0xA9}, false),
        };
        int number = 2;
        foreach (var c in cases)
        {
            number++;
            bool result = ValidUtf8.IsValidUtf8(c.Data);
            bool expected = c.Expected;
            Check(number, result == expected, c.Name + " | Expected: " + B(expected) + ", Got: " + B(result));
        }

        number++;
        Check(number, ValidUtf8.IsValidUtf8(new int[] {0xC0, 0x80}) && !ValidUtf8.IsValidUtf8Strict(new int[] {0xC0, 0x80}),
                "documented leniency: the overlong C0 80 matches the prompt's table, though the BCL's strict decoder rejects it");

        // The Python version also rejects non-int elements (1.5, "a", None); an int[] cannot hold those, so only
        // out-of-range values remain to be tested.
        number++;
        int accepted = 0;
        foreach (int[] badData in new int[][] {new int[] {256}, new int[] {-1}, new int[] {int.MaxValue}, new int[] {int.MinValue}})
        {
            try
            {
                ValidUtf8.IsValidUtf8(badData);
                accepted++;
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(number, accepted == 0, "non-byte values raise ArgumentException (type checks of the Python test do not apply to int[]) | Accepted: " + accepted);

        JavaRandom rng = new JavaRandom(101);
        int[] pool = {0x00, 0x41, 0x7F, 0x80, 0xA9, 0xBF, 0xC0, 0xC3, 0xDF, 0xE0, 0xE2, 0xEF, 0xF0, 0xF4, 0xF7, 0xF8, 0xFF, 0x82, 0xAC, 0x9F, 0x98};

        number++;
        int bad = 0;
        int validCount = 0;
        int invalidCount = 0;
        for (int round = 0; round < 5000; round++)
        {
            int[] data = new int[rng.NextInt(7)];
            for (int i = 0; i < data.Length; i++)
            {
                data[i] = pool[rng.NextInt(pool.Length)];
            }
            bool result = ValidUtf8.IsValidUtf8(data);
            if (result)
            {
                validCount++;
            }
            else
            {
                invalidCount++;
            }
            if (result != ValidUtf8.IsValidUtf8ByRegex(data))
            {
                bad++;
            }
        }
        Check(number, bad == 0 && validCount > 300 && invalidCount > 300,
                "5000 seeded random byte arrays equal the regex form of the prompt's table (" + validCount + " valid, "
                        + invalidCount + " invalid) | Bad: " + bad);

        number++;
        int[] widePool = new int[pool.Length + 256];
        Array.Copy(pool, 0, widePool, 0, pool.Length);
        for (int i = 0; i < 256; i++)
        {
            widePool[pool.Length + i] = i;
        }
        bad = 0;
        int strictAccepts = 0;
        int lenientOnly = 0;
        for (int round = 0; round < 3000; round++)
        {
            int[] data = new int[rng.NextInt(6)];
            for (int i = 0; i < data.Length; i++)
            {
                data[i] = widePool[rng.NextInt(widePool.Length)];
            }
            bool ours = ValidUtf8.IsValidUtf8(data);
            bool strict = ValidUtf8.IsValidUtf8Strict(data);
            if (strict)
            {
                strictAccepts++;
            }
            if (ours && !strict)
            {
                lenientOnly++;
            }
            if (strict && !ours)
            {
                bad++;
            }
        }
        Check(number, bad == 0 && strictAccepts > 100 && lenientOnly > 0,
                "anything the BCL's strict decoder accepts is accepted here (" + strictAccepts + " such arrays; " + lenientOnly
                        + " accepted only by the more lenient structural check) | Bad: " + bad);

        number++;
        bad = 0;
        for (int round = 0; round < 1000; round++)
        {
            StringBuilder text = new StringBuilder();
            int length = rng.NextInt(7);
            for (int i = 0; i < length; i++)
            {
                int codePoint;
                switch (rng.NextInt(4))
                {
                    case 0:
                        codePoint = 0x20 + rng.NextInt(0x7E - 0x20 + 1);
                        break;
                    case 1:
                        codePoint = 0xA0 + rng.NextInt(0x7FF - 0xA0 + 1);
                        break;
                    case 2:
                        codePoint = 0x800 + rng.NextInt(0xD7FF - 0x800 + 1);
                        break;
                    default:
                        codePoint = 0x10000 + rng.NextInt(0x10FFFF - 0x10000 + 1);
                        break;
                }
                text.Append(char.ConvertFromUtf32(codePoint));
            }
            if (!ValidUtf8.IsValidUtf8(Unsigned(Encoding.UTF8.GetBytes(text.ToString()))))
            {
                bad++;
            }
        }
        Check(number, bad == 0, "1000 random strings encoded by the BCL's own encoder are accepted | Bad: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
