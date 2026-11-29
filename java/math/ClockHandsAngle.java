/*
 * This problem was asked by Microsoft.
 *
 * Given a clock time in hh:mm format, determine, to the nearest degree, the
 * angle between the hour and the minute hands.
 *
 * Bonus: When, during the course of a day, will the angle be zero?
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public final class ClockHandsAngle {

    private ClockHandsAngle() {
    }

    /**
     * Exact non-negative rational number (BigInteger numerator / positive denominator, in lowest terms), standing
     * in for Python's {@code fractions.Fraction}. The values here are always at least 0, except for the
     * intermediate {@code 360 - gap}, which is also non-negative.
     */
    public static final class Fraction implements Comparable<Fraction> {
        private final BigInteger num;
        private final BigInteger den;

        private Fraction(BigInteger numerator, BigInteger denominator) {
            BigInteger n = numerator;
            BigInteger d = denominator;
            if (d.signum() < 0) {
                n = n.negate();
                d = d.negate();
            }
            BigInteger g = n.gcd(d);
            if (g.signum() != 0 && !g.equals(BigInteger.ONE)) {
                n = n.divide(g);
                d = d.divide(g);
            }
            this.num = n;
            this.den = d;
        }

        public static Fraction of(long numerator, long denominator) {
            if (denominator == 0) {
                throw new ArithmeticException("zero denominator");
            }
            return new Fraction(BigInteger.valueOf(numerator), BigInteger.valueOf(denominator));
        }

        public static Fraction of(long value) {
            return of(value, 1);
        }

        public Fraction plus(Fraction other) {
            return new Fraction(num.multiply(other.den).add(other.num.multiply(den)), den.multiply(other.den));
        }

        public Fraction minus(Fraction other) {
            return new Fraction(num.multiply(other.den).subtract(other.num.multiply(den)), den.multiply(other.den));
        }

        public Fraction times(Fraction other) {
            return new Fraction(num.multiply(other.num), den.multiply(other.den));
        }

        public Fraction times60() {
            return times(of(60));
        }

        public Fraction abs() {
            return new Fraction(num.abs(), den);
        }

        /** Largest integer not greater than this value. */
        public BigInteger floor() {
            return num.subtract(num.mod(den)).divide(den);
        }

        @Override
        public int compareTo(Fraction other) {
            return num.multiply(other.den).compareTo(other.num.multiply(den));
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Fraction && num.equals(((Fraction) o).num) && den.equals(((Fraction) o).den);
        }

        @Override
        public int hashCode() {
            return 31 * num.hashCode() + den.hashCode();
        }

        @Override
        public String toString() {
            return den.equals(BigInteger.ONE) ? num.toString() : num + "/" + den;
        }
    }

    /** A moment of the day when the hands overlap: exact minutes after midnight plus 'HH:MM:SS'. */
    public record Overlap(Fraction minutes, String text) {
    }

    /** Parses 'hh:mm' into {hours, minutes}; malformed or out-of-range input throws IllegalArgumentException. */
    private static int[] parse(String time) {
        int hours;
        int minutes;
        try {
            if (time == null) {
                throw new NumberFormatException("null");
            }
            String[] parts = time.split(":", -1);
            if (parts.length != 2) {
                throw new NumberFormatException("expected exactly one colon");
            }
            hours = parseInt(parts[0]);
            minutes = parseInt(parts[1]);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("time must look like hh:mm, got " + time);
        }
        if (!(0 <= hours && hours <= 23 && 0 <= minutes && minutes <= 59)) {
            throw new IllegalArgumentException("time out of range: " + time);
        }
        return new int[]{hours, minutes};
    }

    /** Like Integer.parseInt but, as Python's int() does, tolerates surrounding whitespace. */
    private static int parseInt(String text) {
        return Integer.parseInt(text.strip());
    }

    /**
     * The angle between the hands as an exact fraction of degrees, always in [0, 180]. The minute hand turns 6
     * degrees per minute; the hour hand turns 30 degrees per hour plus 0.5 degree per minute (it creeps between
     * the numbers). The two hand positions differ by |hour - minute|, and the angle between them is the smaller
     * of that and 360 minus that.
     */
    public static Fraction exactAngle(String time) {
        int[] hm = parse(time);
        Fraction hourHand = Fraction.of(30L * (hm[0] % 12)).plus(Fraction.of(hm[1], 2));
        Fraction minuteHand = Fraction.of(6L * hm[1]);
        Fraction gap = hourHand.minus(minuteHand).abs();
        Fraction other = Fraction.of(360).minus(gap);
        return gap.compareTo(other) <= 0 ? gap : other;
    }

    /**
     * The angle to the NEAREST WHOLE degree, as an int. Half a degree is possible (every odd minute puts the
     * exact angle on x.5), and {@code Math.rint} would send halves to the even neighbour, so the rule used here
     * is explicit: halves round UP (3:15 is 7.5 degrees, so 8; 12:01 is 5.5, so 6). Malformed or out-of-range
     * times throw {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(1)
     * <p>Space Complexity: O(1)
     */
    public static int clockAngle(String time) {
        return exactAngle(time).plus(Fraction.of(1, 2)).floor().intValueExact();
    }

    /**
     * Bonus: the moments in a 24-hour day when the angle is zero.
     *
     * <p>Measured in minutes after midnight, t, the minute hand is at 6t degrees and the hour hand at 0.5t (both
     * mod 360). They coincide when 5.5t is a multiple of 360, i.e. t = 720k / 11 minutes = k * 65.4545...
     * minutes: every 12/11 of an hour. Starting at k = 0 (midnight) and stopping before the day ends, k runs
     * over 0..21, so the hands overlap 22 times a day (11 times in each half-day), and not once an hour: the
     * second time is 01:05:27, the third 02:10:55, and so on.
     *
     * <p>Returns a list of 22 (exact minutes after midnight, 'HH:MM:SS' rounded to the nearest second) pairs.
     */
    public static List<Overlap> timesHandsOverlap() {
        List<Overlap> moments = new ArrayList<>();
        for (int k = 0; k < 22; k++) {
            Fraction minutes = Fraction.of(720L * k, 11);
            long totalSeconds = minutes.times60().plus(Fraction.of(1, 2)).floor().longValueExact();
            long hours = totalSeconds / 3600;
            long remainder = totalSeconds % 3600;
            long mins = remainder / 60;
            long secs = remainder % 60;
            moments.add(new Overlap(minutes, String.format("%02d:%02d:%02d", hours, mins, secs)));
        }
        return moments;
    }

    /**
     * Independent oracle: all-integer arithmetic in half degrees (hour hand 60 per hour + 1 per minute, minute
     * hand 12 per minute).
     */
    public static int clockAngleByHalfDegrees(String time) {
        int[] hm = parse(time);
        int gap = Math.abs((hm[0] % 12) * 60 + hm[1] - hm[1] * 12);
        gap = Math.min(gap, 720 - gap);
        return (gap + 1) / 2;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Angle between the hands at an exact time (minutes after midnight), for any rational time. */
    private static Fraction angleAt(Fraction minutesAfterMidnight) {
        Fraction hourHand = mod360(minutesAfterMidnight.times(Fraction.of(1, 2)));
        Fraction minuteHand = mod360(minutesAfterMidnight.times(Fraction.of(6)));
        Fraction gap = hourHand.minus(minuteHand).abs();
        Fraction other = Fraction.of(360).minus(gap);
        return gap.compareTo(other) <= 0 ? gap : other;
    }

    private static Fraction mod360(Fraction value) {
        Fraction turns = Fraction.of(value.floor().divide(BigInteger.valueOf(360)).longValueExact());
        return value.minus(turns.times(Fraction.of(360)));
    }

    public static void main(String[] args) {
        String[] times = {"12:00", "03:00", "06:00", "09:00", "12:30", "03:15", "00:01", "11:59", "06:30", "15:00",
            "23:59", "00:00", "02:20", "07:45"};
        int[] expected = {0, 90, 180, 90, 165, 8, 6, 6, 15, 90, 6, 0, 50, 38};
        int number = 0;
        for (int i = 0; i < times.length; i++) {
            number++;
            int result = clockAngle(times[i]);
            check(number, result == expected[i], times[i] + " | Expected: " + expected[i] + ", Got: " + result);
        }

        number++;
        check(number, exactAngle("03:15").equals(Fraction.of(15, 2)) && exactAngle("12:01").equals(Fraction.of(11, 2)),
                "exact angles: 3:15 is 7.5 degrees and 12:01 is 5.5 degrees (halves round up)");

        number++;
        List<String> bad = new ArrayList<>();
        for (int hours = 0; hours < 24; hours++) {
            for (int minutes = 0; minutes < 60; minutes++) {
                String time = String.format("%02d:%02d", hours, minutes);
                int angle = clockAngle(time);
                if (angle != clockAngleByHalfDegrees(time) || !(0 <= angle && angle <= 180)
                        || !exactAngle(time).equals(exactAngle(String.format("%02d:%02d", (hours + 12) % 24, minutes)))) {
                    bad.add(time);
                }
            }
        }
        check(number, bad.isEmpty(), "all 1440 times match the half-degree integer oracle, stay within 0-180, and are "
                + "the same 12 hours later | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        number++;
        List<String> errors = new ArrayList<>();
        String[] badTimes = {"24:00", "12:60", "-1:30", "1230", "12:3x", "", "1:2:3", null};
        for (String badTime : badTimes) {
            try {
                clockAngle(badTime);
                errors.add(badTime);
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(number, errors.isEmpty(), "malformed or out-of-range times raise IllegalArgumentException (null "
                + "included) | Accepted: " + errors);

        number++;
        List<Overlap> moments = timesHandsOverlap();
        List<String> texts = new ArrayList<>();
        for (Overlap moment : moments) {
            texts.add(moment.text());
        }
        boolean ok = moments.size() == 22 && texts.subList(0, 4).equals(List.of("00:00:00", "01:05:27", "02:10:55", "03:16:22"))
                && texts.get(11).equals("12:00:00") && texts.get(21).equals("22:54:33");
        check(number, ok, "bonus: 22 overlaps a day, the second at 01:05:27, and noon is one of them | Got: "
                + texts.subList(0, 4) + " ... " + texts.get(21));

        number++;
        Set<Fraction> momentSet = new HashSet<>();
        boolean zeroAtAll = true;
        for (Overlap moment : moments) {
            momentSet.add(moment.minutes());
            zeroAtAll &= angleAt(moment.minutes()).equals(Fraction.of(0));
        }
        boolean nonzeroElsewhere = true;
        for (int t = 0; t < 1440 * 4; t++) {
            Fraction quarter = Fraction.of(t, 4);
            if (!momentSet.contains(quarter) && angleAt(quarter).equals(Fraction.of(0))) {
                nonzeroElsewhere = false;
            }
        }
        check(number, zeroAtAll && nonzeroElsewhere,
                "the angle is exactly 0 at each of the 22 times, and not at any other quarter-minute of the day");

        number++;
        Set<Fraction> spacing = new HashSet<>();
        for (int i = 0; i < 21; i++) {
            spacing.add(moments.get(i + 1).minutes().minus(moments.get(i).minutes()));
        }
        check(number, spacing.equals(Set.of(Fraction.of(720, 11)))
                        && Fraction.of(1440).minus(moments.get(21).minutes()).equals(Fraction.of(720, 11)),
                "consecutive overlaps are exactly 720/11 minutes (65 5/11) apart, wrapping to midnight");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
