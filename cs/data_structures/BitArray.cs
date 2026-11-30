/*
 * This problem was asked by Amazon.
 *
 * Implement a bit array.
 *
 * A bit array is a space efficient array that holds a value of 1 or 0 at
 * each index.
 *
 * init(size): initialize the array with size
 * set(i, val): updates index at i with val where val is either 1 or 0.
 * get(i): gets the value at index i
 */

#nullable enable

using System;
using System.Globalization;
using System.Text;

namespace Dcp_data_structures_BitArray;

/// <summary>The 48-bit LCG of java.util.Random, so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
        return unchecked((int)(seed >>> (48 - bits)));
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
            r = (int)((bound * (long)r) >> 31);
        }
        else
        {
            for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
            {
            }
        }
        return r;
    }

    public bool NextBoolean()
    {
        return Next(1) != 0;
    }
}

/// <summary>
/// Packs 8 bits per byte into a byte[], so size bits take ceil(size / 8) bytes instead of one object (or
/// even one byte) per bit. Bit i lives in byte i / 8 at position i % 8. The constructor is init(size).
///
/// All bits start at 0. Out-of-range indices throw IndexOutOfRangeException (Java: IndexOutOfBoundsException)
/// and values other than 0 or 1 throw ArgumentException; a negative size throws ArgumentException.
///
/// Time Complexity: O(1) per get/set
/// Space Complexity: O(size / 8)
/// </summary>
public class BitArray
{
    private readonly int size;
    private readonly byte[] bytes;

    public BitArray(int size)
    {
        if (size < 0)
        {
            throw new ArgumentException("size must be non-negative");
        }
        this.size = size;
        this.bytes = new byte[(int)(((long)size + 7) / 8)];     // long arithmetic: size + 7 can overflow an int
    }

    /// <summary>Number of bits.</summary>
    public int Size()
    {
        return size;
    }

    /// <summary>Number of bytes backing the array (for tests).</summary>
    public int ByteCount()
    {
        return bytes.Length;
    }

    private void CheckIndex(int i)
    {
        if (i < 0 || i >= size)
        {
            throw new IndexOutOfRangeException("index " + i + " out of range for size " + size);
        }
    }

    /// <summary>Sets the bit at index i to val (0 or 1). The index is validated before the value, as in the Python.</summary>
    public void Set(int i, int val)
    {
        CheckIndex(i);
        if (val != 0 && val != 1)
        {
            throw new ArgumentException("val must be 0 or 1");
        }
        if (val == 1)
        {
            bytes[i / 8] |= unchecked((byte)(1 << (i % 8)));
        }
        else
        {
            bytes[i / 8] &= unchecked((byte)~(1 << (i % 8)));
        }
    }

    /// <summary>Returns the bit (0 or 1) at index i.</summary>
    public int Get(int i)
    {
        CheckIndex(i);
        return (bytes[i / 8] >> (i % 8)) & 1;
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

    private static string Render(BitArray bits)
    {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < bits.Size(); i++)
        {
            sb.Append(i == 0 ? "" : ", ").Append(bits.Get(i));
        }
        return sb.Append("]").ToString();
    }

    private static string? ExpectThrows(Action call, Type type)
    {
        try
        {
            call();
            return "no exception";
        }
        catch (Exception e)
        {
            return type.IsInstanceOfType(e) ? null : e.GetType().Name;
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        BitArray bits = new BitArray(20);
        bool allZero = true;
        for (int i = 0; i < 20; i++)
        {
            allZero &= bits.Get(i) == 0;
        }
        Check(1, allZero, "all bits start at 0");

        foreach (int index in new int[] { 0, 7, 8, 19 })
        {
            bits.Set(index, 1);
        }
        bool matches = true;
        for (int i = 0; i < 20; i++)
        {
            int expected = (i == 0 || i == 7 || i == 8 || i == 19) ? 1 : 0;
            matches &= bits.Get(i) == expected;
        }
        Check(2, matches, "bits at byte boundaries (0, 7, 8, 19) | Got: " + Render(bits));

        bits.Set(7, 0);
        Check(3, bits.Get(7) == 0 && bits.Get(0) == 1 && bits.Get(8) == 1, "clearing one bit leaves its neighbours alone");

        bits.Set(8, 1);
        bits.Set(8, 1);
        Check(4, bits.Get(8) == 1, "setting an already-set bit is idempotent");

        bits.Set(3, 0);
        Check(5, bits.Get(3) == 0, "clearing an already-clear bit is idempotent");

        Check(6, bits.ByteCount() == 3, "20 bits use 3 bytes | Got: " + bits.ByteCount());

        string? problem = ExpectThrows(() => bits.Get(20), typeof(IndexOutOfRangeException));
        Check(7, problem == null, "get(20) throws IndexOutOfRangeException" + (problem == null ? "" : " | Got: " + problem));
        problem = ExpectThrows(() => bits.Set(-1, 1), typeof(IndexOutOfRangeException));
        Check(8, problem == null, "set(-1, 1) throws IndexOutOfRangeException" + (problem == null ? "" : " | Got: " + problem));
        problem = ExpectThrows(() => bits.Set(0, 2), typeof(ArgumentException));
        Check(9, problem == null, "set(0, 2) throws ArgumentException" + (problem == null ? "" : " | Got: " + problem));

        BitArray empty = new BitArray(0);
        Check(10, empty.Size() == 0 && empty.ByteCount() == 0, "size 0");

        // Extra Java cases: the sign bit of a byte (bit 7), a negative size, and a randomized comparison.
        BitArray signBits = new BitArray(16);
        signBits.Set(7, 1);
        signBits.Set(15, 1);
        bool signOk = signBits.Get(7) == 1 && signBits.Get(15) == 1 && signBits.Get(6) == 0 && signBits.Get(14) == 0;
        signBits.Set(7, 0);
        signOk &= signBits.Get(7) == 0 && signBits.Get(15) == 1;
        Check(11, signOk, "bit 7 of a byte (the sign bit of a Java byte) sets, reads and clears correctly");

        problem = ExpectThrows(() => new BitArray(-1), typeof(ArgumentException));
        Check(12, problem == null, "a negative size throws ArgumentException" + (problem == null ? "" : " | Got: " + problem));

        JavaRandom rng = new JavaRandom(88);
        int size = 1003;
        BitArray subject = new BitArray(size);
        bool[] oracle = new bool[size];
        int bad = 0;
        for (int step = 0; step < 20_000; step++)
        {
            int idx = rng.NextInt(size);
            if (rng.NextBoolean())
            {
                int val = rng.NextInt(2);
                subject.Set(idx, val);
                oracle[idx] = val == 1;
            }
            else if (subject.Get(idx) != (oracle[idx] ? 1 : 0))
            {
                bad++;
            }
        }
        for (int i = 0; i < size; i++)
        {
            if (subject.Get(i) != (oracle[i] ? 1 : 0))
            {
                bad++;
            }
        }
        Check(13, bad == 0 && subject.ByteCount() == 126, "20000 seeded random set/get operations match a boolean[] | Bad: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
