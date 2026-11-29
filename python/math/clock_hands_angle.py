"""
This problem was asked by Microsoft.

Given a clock time in hh:mm format, determine, to the nearest degree, the
angle between the hour and the minute hands.

Bonus: When, during the course of a day, will the angle be zero?
"""

import math
from fractions import Fraction


def _parse(time):
    try:
        hours_text, minutes_text = time.split(":")
        hours, minutes = int(hours_text), int(minutes_text)
    except (ValueError, AttributeError):
        raise ValueError(f"time must look like hh:mm, got {time!r}") from None
    if not (0 <= hours <= 23 and 0 <= minutes <= 59):
        raise ValueError(f"time out of range: {time!r}")
    return hours, minutes


def exact_angle(time):
    """
    The angle between the hands as an exact Fraction of degrees, always in
    [0, 180]. The minute hand turns 6 degrees per minute; the hour hand
    turns 30 degrees per hour plus 0.5 degree per minute (it creeps
    between the numbers). The two hand positions differ by |hour - minute|,
    and the angle between them is the smaller of that and 360 minus that.
    """
    hours, minutes = _parse(time)
    hour_hand = Fraction(30 * (hours % 12)) + Fraction(minutes, 2)
    minute_hand = Fraction(6 * minutes)
    gap = abs(hour_hand - minute_hand)
    return min(gap, 360 - gap)


def clock_angle(time):
    """
    The angle to the NEAREST WHOLE degree, as an int. Half a degree is
    possible (every odd minute puts the exact angle on x.5), and Python's
    round() would send halves to the even neighbour, so the rule used here
    is explicit: halves round UP (3:15 is 7.5 degrees, so 8; 12:01 is 5.5,
    so 6).

    Time Complexity: O(1)
    Space Complexity: O(1)
    """
    exact = exact_angle(time)
    return math.floor(exact + Fraction(1, 2))


def times_hands_overlap():
    """
    Bonus: the moments in a 24-hour day when the angle is zero.

    Measured in minutes after midnight, t, the minute hand is at 6t degrees
    and the hour hand at 0.5t (both mod 360). They coincide when
    5.5t is a multiple of 360, i.e. t = 720k / 11 minutes = k * 65.4545...
    minutes: every 12/11 of an hour. Starting at k = 0 (midnight) and stopping
    before the day ends, k runs over 0..21, so the hands overlap 22 times a
    day (11 times in each half-day), and not once an hour: the second time
    is 01:05:27, the third 02:10:55, and so on.

    Returns a list of 22 (exact minutes after midnight as a Fraction,
    'HH:MM:SS' rounded to the nearest second) pairs.
    """
    moments = []
    for k in range(22):
        minutes = Fraction(720 * k, 11)
        total_seconds = math.floor(minutes * 60 + Fraction(1, 2))
        hours, remainder = divmod(total_seconds, 3600)
        mins, secs = divmod(remainder, 60)
        moments.append((minutes, f"{hours:02d}:{mins:02d}:{secs:02d}"))
    return moments


def clock_angle_by_half_degrees(time):
    """Independent oracle: all-integer arithmetic in half degrees (hour hand 60 per hour + 1 per minute, minute hand 12 per minute)."""
    hours, minutes = _parse(time)
    gap = abs((hours % 12) * 60 + minutes - minutes * 12)
    gap = min(gap, 720 - gap)
    return (gap + 1) // 2


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("12:00", 0), ("03:00", 90), ("06:00", 180), ("09:00", 90), ("12:30", 165),
        ("03:15", 8), ("00:01", 6), ("11:59", 6), ("06:30", 15), ("15:00", 90),
        ("23:59", 6), ("00:00", 0), ("02:20", 50), ("07:45", 38),
    ]
    test_number = 0
    for time, expected in test_cases:
        test_number += 1
        result = clock_angle(time)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {time} | Expected: {expected}, Got: {result}")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if exact_angle('03:15') == Fraction(15, 2) and exact_angle('12:01') == Fraction(11, 2) else 'FAIL'} | exact angles: 3:15 is 7.5 degrees and 12:01 is 5.5 degrees (halves round up)")

    test_number += 1
    bad = []
    for hours in range(24):
        for minutes in range(60):
            time = f"{hours:02d}:{minutes:02d}"
            angle = clock_angle(time)
            if (angle != clock_angle_by_half_degrees(time) or not 0 <= angle <= 180
                    or exact_angle(time) != exact_angle(f"{(hours + 12) % 24:02d}:{minutes:02d}")):
                bad.append(time)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | all 1440 times match the half-degree integer oracle, stay within 0-180, and are the same 12 hours later | Bad: {bad[:3]}")

    test_number += 1
    errors = []
    for bad_time in ("24:00", "12:60", "-1:30", "1230", "12:3x", "", "1:2:3", None):
        try:
            clock_angle(bad_time)
            errors.append(bad_time)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | malformed or out-of-range times raise ValueError | Accepted: {errors}")

    test_number += 1
    moments = times_hands_overlap()
    texts = [text for _, text in moments]
    ok = (len(moments) == 22 and texts[:4] == ["00:00:00", "01:05:27", "02:10:55", "03:16:22"]
          and texts[11] == "12:00:00" and texts[-1] == "22:54:33")
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | bonus: 22 overlaps a day, the second at 01:05:27, and noon is one of them | Got: {texts[:4]} ... {texts[-1]}")

    test_number += 1
    def angle_at(minutes_after_midnight):
        hour_hand = (minutes_after_midnight * Fraction(1, 2)) % 360
        minute_hand = (minutes_after_midnight * 6) % 360
        gap = abs(hour_hand - minute_hand)
        return min(gap, 360 - gap)

    zero_at_all = all(angle_at(minutes) == 0 for minutes, _ in moments)
    nonzero_elsewhere = all(angle_at(Fraction(t, 4)) != 0 for t in range(0, 1440 * 4) if Fraction(t, 4) not in {m for m, _ in moments})
    print(f"Test {test_number}: {'PASS' if zero_at_all and nonzero_elsewhere else 'FAIL'} | the angle is exactly 0 at each of the 22 times, and not at any other quarter-minute of the day")

    test_number += 1
    spacing = {moments[i + 1][0] - moments[i][0] for i in range(21)}
    print(f"Test {test_number}: {'PASS' if spacing == {Fraction(720, 11)} and 1440 - moments[-1][0] == Fraction(720, 11) else 'FAIL'} | consecutive overlaps are exactly 720/11 minutes (65 5/11) apart, wrapping to midnight")


if __name__ == "__main__":
    run_tests()
