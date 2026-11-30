/*
 * This problem was asked by Triplebyte.
 *
 * Implement a data structure which carries out the following operations
 * without resizing the underlying array:
 *
 * add(value): Add a value to the set of values.
 * check(value): Check whether a value is in the set.
 * The check method may return occasional false positives (in other words,
 * incorrectly identifying an element as part of the set), but should always
 * correctly identify a true element.
 */

#nullable enable
using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;
using System.Security.Cryptography;
using System.Text;

namespace Dcp_hashing_BloomFilter;

/// <summary>
/// A Bloom filter: a fixed array of numBits bits and numHashes hash functions. Add sets
/// the bit at each of the value's hash positions; Check answers true only if ALL of those bits are set. A
/// value that was added always finds its own bits set, so there are never false negatives; a value that was not
/// added may happen to find every one of its bits set by other values, which is the allowed occasional false
/// positive. The array never grows, and the memory is the same however many values are added (the false-positive
/// rate simply rises as it fills).
///
/// The k positions come from ONE strong hash split into two numbers (double hashing:
/// position_i = h1 + i * h2 mod m). SHA-256 (truncated to 16 bytes) is used because object.GetHashCode() of
/// arbitrary objects need not be stable between runs, which would make behaviour differ between runs. (The Python
/// original uses blake2b, so the exact bit positions differ.)
///
/// Values are keyed by their type and string form, so 1, 1.0, "1" and
/// a list holding 1 are four different values. Anything with a stable string form (numbers, strings,
/// lists of them, ...) works.
///
/// Add / Check: O(numHashes) time, O(1) extra space.
/// </summary>
public class BloomFilter
{
    private readonly int numBits;
    private readonly int numHashes;
    internal readonly byte[] bits;
    private int count;                              // number of Add() calls

    public BloomFilter(int numBits, int numHashes)
    {
        if (numBits < 1 || numHashes < 1)
        {
            throw new ArgumentException("numBits and numHashes must be at least 1");
        }
        this.numBits = numBits;
        this.numHashes = numHashes;
        this.bits = new byte[(int)(((long)numBits + 7) / 8)];
    }

    /// <summary>Sizes the filter with the standard formulas: m = -n ln p / (ln 2)^2 bits, k = (m / n) ln 2 hashes.</summary>
    public static BloomFilter ForCapacity(int expectedItems, double falsePositiveRate)
    {
        if (expectedItems < 1 || !(0 < falsePositiveRate && falsePositiveRate < 1))
        {
            throw new ArgumentException("need expectedItems >= 1 and 0 < falsePositiveRate < 1");
        }
        double ln2 = Math.Log(2);
        long bitCount = (long)Math.Ceiling(-expectedItems * Math.Log(falsePositiveRate) / (ln2 * ln2));
        if (bitCount > int.MaxValue - 8)
        {
            throw new ArgumentException("filter would be too large");
        }
        // Round-half-to-even, like Math.rint and Python's round().
        long hashes = Math.Max(1L, (long)Math.Round((double)bitCount / expectedItems * ln2, MidpointRounding.ToEven));
        return new BloomFilter((int)bitCount, (int)Math.Min(hashes, (long)int.MaxValue));
    }

    public int NumBits()
    {
        return numBits;
    }

    public int NumHashes()
    {
        return numHashes;
    }

    /// <summary>Number of Add() calls so far.</summary>
    public int Count()
    {
        return count;
    }

    private static string JavaDouble(double d)
    {
        if (d == Math.Floor(d) && Math.Abs(d) < 1e7)
        {
            return d.ToString("F1", CultureInfo.InvariantCulture);
        }
        return d.ToString("R", CultureInfo.InvariantCulture);
    }

    /// <summary>String form of a value; sequences (but not strings) print like [a, b, c].</summary>
    private static string Stringify(object value)
    {
        if (value is string text)
        {
            return text;
        }
        if (value is double number)
        {
            return JavaDouble(number);
        }
        if (value is IEnumerable sequence)
        {
            var parts = new List<string>();
            foreach (object? item in sequence)
            {
                parts.Add(item == null ? "null" : Stringify(item));
            }
            return "[" + string.Join(", ", parts) + "]";
        }
        return Convert.ToString(value, CultureInfo.InvariantCulture) ?? "";
    }

    private int[] Positions(object value)
    {
        string key = value.GetType().FullName + ":" + Stringify(value);
        byte[] digest = SHA256.HashData(Encoding.UTF8.GetBytes(key));
        long first = 0;
        long step = 0;
        for (int i = 0; i < 8; i++)
        {
            first = (first << 8) | (long)(digest[i] & 0xFF);
            step = (step << 8) | (long)(digest[8 + i] & 0xFF);
        }
        step |= 1;                                      // odd, so it never gets stuck on a short cycle
        long m = numBits;
        long firstMod = (long)((ulong)first % (ulong)m);
        long stepMod = (long)((ulong)step % (ulong)m);
        int[] result = new int[numHashes];
        for (int i = 0; i < numHashes; i++)
        {
            result[i] = (int)((firstMod + (i % m) * stepMod) % m);   // both factors < 2^31, so no overflow
        }
        return result;
    }

    public void Add(object value)
    {
        foreach (int position in Positions(value))
        {
            bits[position >> 3] |= (byte)(1 << (position & 7));
        }
        count++;
    }

    /// <summary>True if the value may be in the set (never a false negative); false if it is definitely not.</summary>
    public bool Check(object value)
    {
        foreach (int position in Positions(value))
        {
            if ((((int)bits[position >> 3] >> (position & 7)) & 1) == 0)
            {
                return false;
            }
        }
        return true;
    }

    /// <summary>Same as Check, the counterpart of Python's in operator.</summary>
    public bool Contains(object value)
    {
        return Check(value);
    }

    /// <summary>The theoretical chance that a value NOT in the set is reported present, given what was added so far.</summary>
    public double ExpectedFalsePositiveRate()
    {
        return Math.Pow(1 - Math.Exp(-(double)numHashes * count / numBits), numHashes);
    }

    public int BitsSet()
    {
        int total = 0;
        foreach (byte b in bits)
        {
            total += BitOperations.PopCount((uint)(b & 0xFF));
        }
        return total;
    }
}

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
        return unchecked((int)(seed >>> (48 - bits)));
    }

    public long NextLong()
    {
        return ((long)Next(32) << 32) + Next(32);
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

    private static string JavaDouble(double d)
    {
        if (d == Math.Floor(d) && Math.Abs(d) < 1e7)
        {
            return d.ToString("F1", CultureInfo.InvariantCulture);
        }
        return d.ToString("R", CultureInfo.InvariantCulture);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        var empty = new BloomFilter(1024, 4);
        bool anyPresent = false;
        for (int v = 0; v < 1000; v++)
        {
            anyPresent |= empty.Check(v);
        }
        Check(1, !anyPresent && empty.BitsSet() == 0, "a new filter reports nothing as present");

        var bloom = new BloomFilter(256, 3);
        foreach (string word in new string[] { "apple", "banana", "cherry" })
        {
            bloom.Add(word);
        }
        Check(2, bloom.Contains("apple") && bloom.Contains("banana") && bloom.Contains("cherry"),
                "values that were added are found");

        Check(3, !bloom.Check("durian"), "a value that was not added is (here) correctly absent");

        bloom = new BloomFilter(2048, 3);
        bloom.Add(1);
        Check(4, bloom.Check(1) && !bloom.Check("1") && !bloom.Check(1.0) && !bloom.Check(new List<int> { 1 }),
                "1, \"1\", 1.0 and [1] are different values");

        var rng = new JavaRandom(118);
        bloom = new BloomFilter(4096, 4);
        var items = new List<string>();
        for (int i = 0; i < 5000; i++)
        {
            items.Add("user-" + (rng.NextLong() & ((1L << 40) - 1)).ToString(CultureInfo.InvariantCulture));
        }
        foreach (string item in items)
        {
            bloom.Add(item);
        }
        var missed = new List<string>();
        foreach (string item in items)
        {
            if (!bloom.Check(item))
            {
                missed.Add(item);
            }
        }
        Check(5, missed.Count == 0,
                "no false negatives, even when the filter is badly overfilled (5000 values in 4096 bits) | Missed: "
                        + "[" + string.Join(", ", missed.GetRange(0, Math.Min(2, missed.Count))) + "]");

        bloom = new BloomFilter(64, 3);
        byte[] storage = bloom.bits;
        int size = bloom.bits.Length;
        for (int i = 0; i < 10_000; i++)
        {
            bloom.Add(i);
        }
        Check(6, ReferenceEquals(bloom.bits, storage) && bloom.bits.Length == size && size == 8,
                "the underlying array is never resized or replaced (" + size + " bytes before and after 10000 adds)");

        bool allYes = true;
        for (int i = 2000; i < 3000; i++)
        {
            allYes &= bloom.Check(i);
        }
        Check(7, allYes && bloom.Check("never added"),
                "a saturated filter says yes to everything: false positives are the price of the fixed size");

        bloom = BloomFilter.ForCapacity(1000, 0.01);
        var members = new List<string>();
        for (int i = 0; i < 1000; i++)
        {
            members.Add("member-" + i);
        }
        foreach (string member in members)
        {
            bloom.Add(member);
        }
        int strangers = 20_000;
        int falsePositives = 0;
        for (int i = 0; i < strangers; i++)
        {
            if (bloom.Check("stranger-" + i))
            {
                falsePositives++;
            }
        }
        double measured = (double)falsePositives / strangers;
        double predicted = bloom.ExpectedFalsePositiveRate();
        bool allMembers = true;
        foreach (string member in members)
        {
            allMembers &= bloom.Check(member);
        }
        bool ok = allMembers && measured < 0.02 && Math.Abs(measured - predicted) < 0.01;
        Check(8, ok, "sized for 1000 values at 1%: " + bloom.NumBits() + " bits, " + bloom.NumHashes()
                + " hashes; measured false-positive rate " + measured.ToString("F4", CultureInfo.InvariantCulture)
                + " vs predicted " + predicted.ToString("F4", CultureInfo.InvariantCulture));

        var first = new BloomFilter(500, 3);
        var second = new BloomFilter(500, 3);
        for (int v = 0; v < 50; v++)
        {
            first.Add(v);
            second.Add(v);
        }
        Check(9, first.bits.SequenceEqual(second.bits),
                "the same adds give the same bits in every run (hashing is not randomised)");

        var errors = new List<string>();
        int[][] badSizes = { new int[] { 0, 3 }, new int[] { 10, 0 } };
        foreach (int[] sizes in badSizes)
        {
            try
            {
                _ = new BloomFilter(sizes[0], sizes[1]);
                errors.Add("[" + string.Join(", ", sizes) + "]");
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        int[] badItems = { 0, 10, 10 };
        double[] badRates = { 0.01, 0, 1 };
        for (int i = 0; i < badItems.Length; i++)
        {
            try
            {
                BloomFilter.ForCapacity(badItems[i], badRates[i]);
                errors.Add("(" + badItems[i] + ", " + JavaDouble(badRates[i]) + ")");
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        try
        {
            BloomFilter.ForCapacity(10, double.NaN);
            errors.Add("NaN rate");
        }
        catch (ArgumentException)
        {
            // expected
        }
        Check(10, errors.Count == 0,
                "invalid sizes raise ArgumentException | Accepted: [" + string.Join(", ", errors) + "]");

        return failures > 0 ? 1 : 0;
    }
}
