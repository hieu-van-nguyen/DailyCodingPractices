/*
 * This problem was asked by Google.
 *
 * Implement a file syncing algorithm for two computers over a low-bandwidth
 * network. What if we know the files in the two computers are mostly the
 * same?
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;

namespace Dcp_hashing_FileSyncDelta;

public static class FileSyncDelta
{
    public const int BLOCK_SIZE = 4;

    /// <summary>
    /// One instruction of a sync plan: either Copy(index) (take block index of the data the receiver
    /// already has) or Literal(bytes) (the raw bytes, which must be transmitted).
    /// </summary>
    public sealed class Instruction
    {
        public enum Action { COPY, LITERAL }

        private readonly Action action;
        private readonly int index;
        private readonly byte[]? literal;

        private Instruction(Action action, int index, byte[]? literal)
        {
            this.action = action;
            this.index = index;
            this.literal = literal;
        }

        public static Instruction Copy(int index)
        {
            return new Instruction(Action.COPY, index, null);
        }

        public static Instruction Literal(byte[] bytes)
        {
            return new Instruction(Action.LITERAL, -1, (byte[])bytes.Clone());
        }

        public Action GetAction()
        {
            return action;
        }

        /// <summary>Index of the old block to copy (COPY only).</summary>
        public int GetIndex()
        {
            return index;
        }

        /// <summary>The transmitted bytes (LITERAL only).</summary>
        public byte[] GetLiteral()
        {
            return (byte[])literal!.Clone();
        }

        public override bool Equals(object? o)
        {
            if (o is not Instruction other || action != other.action || index != other.index)
            {
                return false;
            }
            if (literal == null || other.literal == null)
            {
                return literal == null && other.literal == null;
            }
            return literal.SequenceEqual(other.literal);
        }

        public override int GetHashCode()
        {
            int literalHash = 0;
            if (literal != null)
            {
                literalHash = 1;
                foreach (byte b in literal)
                {
                    literalHash = unchecked(31 * literalHash + (sbyte)b);
                }
            }
            return unchecked(31 * (31 * action.GetHashCode() + index) + literalHash);
        }

        public override string ToString()
        {
            return action == Action.COPY ? "copy(" + index + ")"
                    : "literal(" + Encoding.Latin1.GetString(literal!) + ")";
        }
    }

    private static string HashBlock(byte[] block)
    {
        return Convert.ToHexString(SHA256.HashData(block)).ToLowerInvariant();
    }

    private static List<byte[]> Split(byte[] data, int blockSize)
    {
        List<byte[]> blocks = new List<byte[]>();
        for (int i = 0; i < data.Length; i += blockSize)
        {
            int end = Math.Min(data.Length, i + blockSize);
            byte[] block = new byte[end - i];
            Array.Copy(data, i, block, 0, end - i);
            blocks.Add(block);
        }
        return blocks;
    }

    /// <summary>
    /// A simplified version of the rsync idea: instead of resending the whole file, split the data the
    /// receiver already has (oldData) into fixed-size blocks and hash each one. Then walk the
    /// sender's newData in the same fixed-size blocks: if a chunk's hash matches an old block, transmit
    /// just a tiny Copy(index) reference instead of the raw bytes; otherwise transmit the literal bytes.
    /// Only the delta (hashes plus literal/copy instructions) needs to cross the low-bandwidth link, not the whole
    /// file.
    ///
    /// Simplification: matches are block-aligned only (no rolling window), so an insertion/deletion that shifts
    /// later content out of alignment with the old block boundaries will fall back to literal blocks for
    /// everything after the shift. A production implementation (true rsync) uses a rolling checksum to find
    /// matches at any byte offset.
    ///
    /// Time Complexity: O(n + m), where n/m are the lengths of old/new data
    /// Space Complexity: O(n) for the old-block hash index
    /// </summary>
    public static List<Instruction> ComputeSyncPlan(byte[] oldData, byte[] newData)
    {
        return ComputeSyncPlan(oldData, newData, BLOCK_SIZE);
    }

    public static List<Instruction> ComputeSyncPlan(byte[] oldData, byte[] newData, int blockSize)
    {
        if (blockSize < 1)
        {
            throw new ArgumentException("blockSize must be at least 1");
        }
        List<byte[]> oldBlocks = Split(oldData, blockSize);
        Dictionary<string, int> hashToIndex = new Dictionary<string, int>();
        for (int index = 0; index < oldBlocks.Count; index++)
        {
            hashToIndex.TryAdd(HashBlock(oldBlocks[index]), index);
        }

        List<Instruction> plan = new List<Instruction>();
        foreach (byte[] chunk in Split(newData, blockSize))
        {
            if (hashToIndex.TryGetValue(HashBlock(chunk), out int oldIndex) && oldBlocks[oldIndex].SequenceEqual(chunk))
            {
                plan.Add(Instruction.Copy(oldIndex));
            }
            else
            {
                plan.Add(Instruction.Literal(chunk));
            }
        }
        return plan;
    }

    /// <summary>
    /// Reconstructs the new file on the receiving side: for each Copy(index) instruction, pull the
    /// corresponding block straight out of the data already on disk; for each Literal(bytes) instruction,
    /// use the bytes that were actually transmitted. Deliberately independent of ComputeSyncPlan: it must
    /// work from the plan alone, the way a real receiver (which never sees newData) would.
    /// </summary>
    public static byte[] ApplySyncPlan(byte[] oldData, List<Instruction> plan)
    {
        return ApplySyncPlan(oldData, plan, BLOCK_SIZE);
    }

    public static byte[] ApplySyncPlan(byte[] oldData, List<Instruction> plan, int blockSize)
    {
        if (blockSize < 1)
        {
            throw new ArgumentException("blockSize must be at least 1");
        }
        List<byte[]> oldBlocks = Split(oldData, blockSize);
        MemoryStream result = new MemoryStream();
        foreach (Instruction instruction in plan)
        {
            byte[] bytes = instruction.GetAction() == Instruction.Action.COPY
                    ? oldBlocks[instruction.GetIndex()] : instruction.GetLiteral();
            result.Write(bytes, 0, bytes.Length);
        }
        return result.ToArray();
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
            int u = r;
            while (true)
            {
                r = u % bound;
                if (unchecked(u - r + m) >= 0)
                {
                    break;
                }
                u = Next(31);
            }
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

    private static byte[] Bytes(string text)
    {
        return Encoding.Latin1.GetBytes(text);
    }

    private static bool AllOf(List<FileSyncDelta.Instruction> plan, FileSyncDelta.Instruction.Action action)
    {
        foreach (FileSyncDelta.Instruction instruction in plan)
        {
            if (instruction.GetAction() != action)
            {
                return false;
            }
        }
        return true;
    }

    private static bool AnyOf(List<FileSyncDelta.Instruction> plan, FileSyncDelta.Instruction.Action action)
    {
        foreach (FileSyncDelta.Instruction instruction in plan)
        {
            if (instruction.GetAction() == action)
            {
                return true;
            }
        }
        return false;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        byte[] oldData = Bytes("the quick brown fox jumps over the lazy dog");

        // Identical files: every block should be a copy reference.
        List<FileSyncDelta.Instruction> plan1 = FileSyncDelta.ComputeSyncPlan(oldData, oldData);
        byte[] reconstructed1 = FileSyncDelta.ApplySyncPlan(oldData, plan1);
        Check(1, AllOf(plan1, FileSyncDelta.Instruction.Action.COPY) && reconstructed1.SequenceEqual(oldData),
                "Identical files -> all copy instructions, round-trips");

        // Completely different file: every block should be literal.
        byte[] newData2 = Bytes("zzzz!!!!####^^^^@@@@&&&&****~~~~");
        List<FileSyncDelta.Instruction> plan2 = FileSyncDelta.ComputeSyncPlan(oldData, newData2);
        byte[] reconstructed2 = FileSyncDelta.ApplySyncPlan(oldData, plan2);
        Check(2, AllOf(plan2, FileSyncDelta.Instruction.Action.LITERAL) && reconstructed2.SequenceEqual(newData2),
                "Completely different file -> all literal, round-trips");

        // Mostly-same file with a block-aligned change in the middle: the unaffected blocks before/after should
        // still be copies.
        byte[] newData3 = Bytes("the quick GREEN fox jumps over the lazy dog");
        List<FileSyncDelta.Instruction> plan3 = FileSyncDelta.ComputeSyncPlan(oldData, newData3);
        byte[] reconstructed3 = FileSyncDelta.ApplySyncPlan(oldData, plan3);
        bool hasMix = AnyOf(plan3, FileSyncDelta.Instruction.Action.COPY) && AnyOf(plan3, FileSyncDelta.Instruction.Action.LITERAL);
        Check(3, hasMix && reconstructed3.SequenceEqual(newData3),
                "Partial change -> mix of copy/literal, round-trips");

        // Empty old file: nothing to copy from, everything must be literal.
        List<FileSyncDelta.Instruction> plan4 = FileSyncDelta.ComputeSyncPlan(new byte[0], newData2);
        byte[] reconstructed4 = FileSyncDelta.ApplySyncPlan(new byte[0], plan4);
        Check(4, AllOf(plan4, FileSyncDelta.Instruction.Action.LITERAL) && reconstructed4.SequenceEqual(newData2),
                "Empty old file -> all literal, round-trips");

        // Empty new file: empty plan, empty reconstruction.
        List<FileSyncDelta.Instruction> plan5 = FileSyncDelta.ComputeSyncPlan(oldData, new byte[0]);
        byte[] reconstructed5 = FileSyncDelta.ApplySyncPlan(oldData, plan5);
        Check(5, plan5.Count == 0 && reconstructed5.Length == 0, "Empty new file -> empty plan, empty round-trip");

        // Extra (Java-only) checks: a shifted insertion still round-trips, and bad block sizes are rejected.
        byte[] shifted = Bytes("XX" + Encoding.Latin1.GetString(oldData));
        List<FileSyncDelta.Instruction> plan6 = FileSyncDelta.ComputeSyncPlan(oldData, shifted);
        Check(6, FileSyncDelta.ApplySyncPlan(oldData, plan6).SequenceEqual(shifted),
                "an insertion that shifts block alignment still round-trips (via literals)");

        JavaRandom rng = new JavaRandom(77);
        int bad = 0;
        for (int round = 0; round < 300; round++)
        {
            byte[] before = new byte[rng.NextInt(40)];
            for (int i = 0; i < before.Length; i++)
            {
                before[i] = (byte)('a' + rng.NextInt(3));
            }
            byte[] after = (byte[])before.Clone();
            for (int i = 0; i < after.Length; i++)
            {
                if (rng.NextInt(10) == 0)
                {
                    after[i] = (byte)('a' + rng.NextInt(3));
                }
            }
            int blockSize = 1 + rng.NextInt(6);
            if (!FileSyncDelta.ApplySyncPlan(before, FileSyncDelta.ComputeSyncPlan(before, after, blockSize), blockSize).SequenceEqual(after))
            {
                bad++;
            }
        }
        Check(7, bad == 0, "300 seeded random edits with random block sizes all round-trip | Bad: " + bad);

        bool rejected = false;
        try
        {
            FileSyncDelta.ComputeSyncPlan(oldData, oldData, 0);
        }
        catch (ArgumentException)
        {
            rejected = true;
        }
        Check(8, rejected, "block size < 1 raises IllegalArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
