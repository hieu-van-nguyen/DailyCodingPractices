/*
 * This problem was asked by Microsoft.
 *
 * Given a clock time in hh:mm format, determine, to the nearest degree, the
 * angle between the hour and the minute hands.
 *
 * Bonus: When, during the course of a day, will the angle be zero?
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_math_ClockHandsAngle;

/// <summary>
/// Exact non-negative rational number (BigInteger numerator / positive denominator, in lowest terms), standing
/// in for Python's fractions.Fraction. The values here are always at least 0, except for the
/// intermediate 360 - gap, which is also non-negative.
/// </summary>
public sealed class Fraction : IComparable<Fraction>
{
    private readonly BigInteger num;
    private readonly BigInteger den;

    private Fraction(BigInteger numerator, BigInteger denominator)
    {
        BigInteger n = numerator;
        BigInteger d = denominator;
        if (d.Sign < 0)
        {
            n = BigInteger.Negate(n);
            d = BigInteger.Negate(d);
        }
        BigInteger g = BigInteger.GreatestCommonDivisor(n, d);
        if (!g.IsZero && !g.IsOne)
        {
            n = BigInteger.Divide(n, g);
            d = BigInteger.Divide(d, g);
        }
        this.num = n;
        this.den = d;
    }

    public static Fraction Of(long numerator, long denominator)
    {
        if (denominator == 0)
        {
            throw new ArithmeticException("zero denominator");
        }
        return new Fraction(new BigInteger(numerator), new BigInteger(denominator));
    }

    public static Fraction Of(long value)
    {
        return Of(value, 1);
    }

    public Fraction Plus(Fraction other)
    {
        return new Fraction(num * other.den + other.num * den, den * other.den);
    }

    public Fraction Minus(Fraction other)
    {
        return new Fraction(num * other.den - other.num * den, den * other.den);
    }

    public Fraction Times(Fraction other)
    {
        return new Fraction(num * other.num, den * other.den);
    }

    public Fraction Times60()
    {
        return Times(Of(60));
    }

    public Fraction Abs()
    {
        return new Fraction(BigInteger.Abs(num), den);
    }

    /// <summary>Largest integer not greater than this value.</summary>
    public BigInteger Floor()
    {
        BigInteger r = BigInteger.Remainder(num, den);
        if (r.Sign < 0)
        {
            r += den;   // den is positive, so this gives the non-negative modulus like Java's mod
        }
        return BigInteger.Divide(num - r, den);
    }

    public int CompareTo(Fraction? other)
    {
        if (other is null)
        {
            return 1;
        }
        return (num * other.den).CompareTo(other.num * den);
    }

    public override bool Equals(object? o)
    {
        return o is Fraction f && num == f.num && den == f.den;
    }

    public override int GetHashCode()
    {
        return unchecked(31 * num.GetHashCode() + den.GetHashCode());
    }

    public override string ToString()
    {
        return den.IsOne ? num.ToString(CultureInfo.InvariantCulture) : num.ToString(CultureInfo.InvariantCulture) + "/" + den.ToString(CultureInfo.InvariantCulture);
    }
}

/// <summary>A moment of the day when the hands overlap: exact minutes after midnight plus 'HH:MM:SS'.</summary>
public sealed record Overlap(Fraction Minutes, string Text);

public static class ClockHandsAngle
{
    /// <summary>Parses 'hh:mm' into {hours, minutes}; malformed or out-of-range input throws ArgumentException.</summary>
    private static int[] Parse(string? time)
    {
        int hours = 0;
        int minutes = 0;
        try
        {
            if (time == null)
            {
                throw new FormatException("null");
            }
            string[] parts = time.Split(':');
            if (parts.Length != 2)
            {
                throw new FormatException("expected exactly one colon");
            }
            hours = ParseInt(parts[0]);
            minutes = ParseInt(parts[1]);
        }
        catch (FormatException)
        {
            throw new ArgumentException("time must look like hh:mm, got " + time);
        }
        if (!(0 <= hours && hours <= 23 && 0 <= minutes && minutes <= 59))
        {
            throw new ArgumentException("time out of range: " + time);
        }
        return new int[] {hours, minutes};
    }

    /// <summary>Like int.Parse but, as Python's int() does, tolerates surrounding whitespace.</summary>
    private static int ParseInt(string text)
    {
        if (!int.TryParse(text.Trim(), NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out int value))
        {
            throw new FormatException("not an integer: " + text);
        }
        return value;
    }

    /// <summary>
    /// The angle between the hands as an exact fraction of degrees, always in [0, 180]. The minute hand turns 6
    /// degrees per minute; the hour hand turns 30 degrees per hour plus 0.5 degree per minute (it creeps between
    /// the numbers). The two hand positions differ by |hour - minute|, and the angle between them is the smaller
    /// of that and 360 minus that.
    /// </summary>
    public static Fraction ExactAngle(string? time)
    {
        int[] hm = Parse(time);
        Fraction hourHand = Fraction.Of(30L * (hm[0] % 12)).Plus(Fraction.Of(hm[1], 2));
        Fraction minuteHand = Fraction.Of(6L * hm[1]);
        Fraction gap = hourHand.Minus(minuteHand).Abs();
        Fraction other = Fraction.Of(360).Minus(gap);
        return gap.CompareTo(other) <= 0 ? gap : other;
    }

    /// <summary>
    /// The angle to the NEAREST WHOLE degree, as an int. Half a degree is possible (every odd minute puts the
    /// exact angle on x.5), and Math.Round would send halves to the even neighbour, so the rule used here
    /// is explicit: halves round UP (3:15 is 7.5 degrees, so 8; 12:01 is 5.5, so 6). Malformed or out-of-range
    /// times throw ArgumentException.
    ///
    /// Time Complexity: O(1)
    /// Space Complexity: O(1)
    /// </summary>
    public static int ClockAngle(string? time)
    {
        return (int)ExactAngle(time).Plus(Fraction.Of(1, 2)).Floor();
    }

    /// <summary>
    /// Bonus: the moments in a 24-hour day when the angle is zero.
    ///
    /// Measured in minutes after midnight, t, the minute hand is at 6t degrees and the hour hand at 0.5t (both
    /// mod 360). They coincide when 5.5t is a multiple of 360, i.e. t = 720k / 11 minutes = k * 65.4545...
    /// minutes: every 12/11 of an hour. Starting at k = 0 (midnight) and stopping before the day ends, k runs
    /// over 0..21, so the hands overlap 22 times a day (11 times in each half-day), and not once an hour: the
    /// second time is 01:05:27, the third 02:10:55, and so on.
    ///
    /// Returns a list of 22 (exact minutes after midnight, 'HH:MM:SS' rounded to the nearest second) pairs.
    /// </summary>
    public static List<Overlap> TimesHandsOverlap()
    {
        List<Overlap> moments = new List<Overlap>();
        for (int k = 0; k < 22; k++)
        {
            Fraction minutes = Fraction.Of(720L * k, 11);
            long totalSeconds = (long)minutes.Times60().Plus(Fraction.Of(1, 2)).Floor();
            long hours = totalSeconds / 3600;
            long remainder = totalSeconds % 3600;
            long mins = remainder / 60;
            long secs = remainder % 60;
            moments.Add(new Overlap(minutes, $"{hours:D2}:{mins:D2}:{secs:D2}"));
        }
        return moments;
    }

    /// <summary>
    /// Independent oracle: all-integer arithmetic in half degrees (hour hand 60 per hour + 1 per minute, minute
    /// hand 12 per minute).
    /// </summary>
    public static int ClockAngleByHalfDegrees(string? time)
    {
        int[] hm = Parse(time);
        int gap = Math.Abs((hm[0] % 12) * 60 + hm[1] - hm[1] * 12);
        gap = Math.Min(gap, 720 - gap);
        return (gap + 1) / 2;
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

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    /// <summary>Angle between the hands at an exact time (minutes after midnight), for any rational time.</summary>
    private static Fraction AngleAt(Fraction minutesAfterMidnight)
    {
        Fraction hourHand = Mod360(minutesAfterMidnight.Times(Fraction.Of(1, 2)));
        Fraction minuteHand = Mod360(minutesAfterMidnight.Times(Fraction.Of(6)));
        Fraction gap = hourHand.Minus(minuteHand).Abs();
        Fraction other = Fraction.Of(360).Minus(gap);
        return gap.CompareTo(other) <= 0 ? gap : other;
    }

    private static Fraction Mod360(Fraction value)
    {
        Fraction turns = Fraction.Of((long)BigInteger.Divide(value.Floor(), new BigInteger(360)));
        return value.Minus(turns.Times(Fraction.Of(360)));
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[] times =
        {
            "12:00", "03:00", "06:00", "09:00", "12:30", "03:15", "00:01", "11:59", "06:30", "15:00",
            "23:59", "00:00", "02:20", "07:45",
        };
        int[] expected = {0, 90, 180, 90, 165, 8, 6, 6, 15, 90, 6, 0, 50, 38};
        int number = 0;
        for (int i = 0; i < times.Length; i++)
        {
            number++;
            int result = ClockHandsAngle.ClockAngle(times[i]);
            Check(number, result == expected[i], $"{times[i]} | Expected: {expected[i]}, Got: {result}");
        }

        number++;
        Check(number, ClockHandsAngle.ExactAngle("03:15").Equals(Fraction.Of(15, 2)) && ClockHandsAngle.ExactAngle("12:01").Equals(Fraction.Of(11, 2)),
            "exact angles: 3:15 is 7.5 degrees and 12:01 is 5.5 degrees (halves round up)");

        number++;
        List<string> bad = new List<string>();
        for (int hours = 0; hours < 24; hours++)
        {
            for (int minutes = 0; minutes < 60; minutes++)
            {
                string time = $"{hours:D2}:{minutes:D2}";
                string timeLater = $"{(hours + 12) % 24:D2}:{minutes:D2}";
                int angle = ClockHandsAngle.ClockAngle(time);
                if (angle != ClockHandsAngle.ClockAngleByHalfDegrees(time) || !(0 <= angle && angle <= 180)
                    || !ClockHandsAngle.ExactAngle(time).Equals(ClockHandsAngle.ExactAngle(timeLater)))
                {
                    bad.Add(time);
                }
            }
        }
        Check(number, bad.Count == 0, "all 1440 times match the half-degree integer oracle, stay within 0-180, and are "
            + "the same 12 hours later | Bad: " + Fmt(bad.GetRange(0, Math.Min(3, bad.Count))));

        number++;
        List<string?> errors = new List<string?>();
        string?[] badTimes = {"24:00", "12:60", "-1:30", "1230", "12:3x", "", "1:2:3", null};
        foreach (string? badTime in badTimes)
        {
            try
            {
                ClockHandsAngle.ClockAngle(badTime);
                errors.Add(badTime);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(number, errors.Count == 0, "malformed or out-of-range times raise ArgumentException (null "
            + "included) | Accepted: " + Fmt(errors));

        number++;
        List<Overlap> moments = ClockHandsAngle.TimesHandsOverlap();
        List<string> texts = new List<string>();
        foreach (Overlap moment in moments)
        {
            texts.Add(moment.Text);
        }
        bool ok = moments.Count == 22 && texts.GetRange(0, 4).SequenceEqual(new string[] {"00:00:00", "01:05:27", "02:10:55", "03:16:22"})
            && texts[11] == "12:00:00" && texts[21] == "22:54:33";
        Check(number, ok, "bonus: 22 overlaps a day, the second at 01:05:27, and noon is one of them | Got: "
            + Fmt(texts.GetRange(0, 4)) + " ... " + texts[21]);

        number++;
        HashSet<Fraction> momentSet = new HashSet<Fraction>();
        bool zeroAtAll = true;
        foreach (Overlap moment in moments)
        {
            momentSet.Add(moment.Minutes);
            zeroAtAll &= AngleAt(moment.Minutes).Equals(Fraction.Of(0));
        }
        bool nonzeroElsewhere = true;
        for (int t = 0; t < 1440 * 4; t++)
        {
            Fraction quarter = Fraction.Of(t, 4);
            if (!momentSet.Contains(quarter) && AngleAt(quarter).Equals(Fraction.Of(0)))
            {
                nonzeroElsewhere = false;
            }
        }
        Check(number, zeroAtAll && nonzeroElsewhere,
            "the angle is exactly 0 at each of the 22 times, and not at any other quarter-minute of the day");

        number++;
        HashSet<Fraction> spacing = new HashSet<Fraction>();
        for (int i = 0; i < 21; i++)
        {
            spacing.Add(moments[i + 1].Minutes.Minus(moments[i].Minutes));
        }
        Check(number, spacing.SetEquals(new Fraction[] {Fraction.Of(720, 11)})
                && Fraction.Of(1440).Minus(moments[21].Minutes).Equals(Fraction.Of(720, 11)),
            "consecutive overlaps are exactly 720/11 minutes (65 5/11) apart, wrapping to midnight");

        return failures > 0 ? 1 : 0;
    }
}
