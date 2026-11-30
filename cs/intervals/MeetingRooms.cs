/*
 * This problem was asked by Snapchat.
 *
 * Given an array of time intervals (start, end) for classroom lectures
 * (possibly overlapping), find the minimum number of rooms required.
 *
 * For example, given [(30, 75), (0, 50), (60, 150)], you should return 2.
 */

#nullable enable
using System;
using System.Globalization;
using System.Linq;

namespace Dcp_intervals_MeetingRooms;

public static class MeetingRooms
{
    /// <summary>
    /// Split starts and ends into two sorted arrays and sweep them together. Every start we encounter needs a
    /// room; every end we encounter before the next start frees one up. The running count's peak is the answer.
    /// Each interval is a {start, end} pair; the input is not modified.
    ///
    /// Time Complexity: O(n log n)
    /// Space Complexity: O(n)
    /// </summary>
    public static int MinMeetingRooms(long[][] intervals)
    {
        if (intervals.Length == 0)
        {
            return 0;
        }

        long[] starts = new long[intervals.Length];
        long[] ends = new long[intervals.Length];
        for (int i = 0; i < intervals.Length; i++)
        {
            starts[i] = intervals[i][0];
            ends[i] = intervals[i][1];
        }
        Array.Sort(starts);
        Array.Sort(ends);

        int rooms = 0;
        int maxRooms = 0;
        int s = 0;
        int e = 0;

        while (s < starts.Length)
        {
            if (starts[s] < ends[e])
            {
                rooms++;
                maxRooms = Math.Max(maxRooms, rooms);
                s++;
            }
            else
            {
                rooms--;
                e++;
            }
        }

        return maxRooms;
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

    // Arrays.deepToString for long[][]
    private static string Show(long[][] jobs)
    {
        return "[" + string.Join(", ", jobs.Select(row => "[" + string.Join(", ", row) + "]")) + "]";
    }

    private static long[] P(long start, long end)
    {
        return new long[] { start, end };
    }

    private static long[][] A(params long[][] intervals)
    {
        return intervals;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][][] inputs = new long[][][]
        {
            A(P(30, 75), P(0, 50), P(60, 150)),
            A(),
            A(P(0, 10)),
            A(P(0, 10), P(10, 20)),                 // back-to-back, not overlapping
            A(P(0, 10), P(5, 15), P(10, 20)),
            A(P(0, 30), P(5, 10), P(15, 20)),
            A(P(0, 5), P(0, 5), P(0, 5)),            // all identical, fully overlapping
        };
        int[] expecteds = new int[] { 2, 0, 1, 1, 2, 2, 3 };
        for (int i = 0; i < inputs.Length; i++)
        {
            int result = MeetingRooms.MinMeetingRooms(inputs[i]);
            Check(i + 1, result == expecteds[i],
                "Input: " + Show(inputs[i]) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        return failures > 0 ? 1 : 0;
    }
}
