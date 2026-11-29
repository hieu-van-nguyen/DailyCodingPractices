// This problem was asked by Microsoft.
//
// Given a clock time in hh:mm format, determine, to the nearest degree, the
// angle between the hour and the minute hands.
//
// Bonus: When, during the course of a day, will the angle be zero?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::collections::HashSet;
use std::fmt;

fn gcd(a: i128, b: i128) -> i128 {
    let mut x = a;
    let mut y = b;
    while y != 0 {
        let r = x % y;
        x = y;
        y = r;
    }
    x
}

/// Exact rational number (numerator / positive denominator, in lowest terms), standing in for Python's
/// `fractions.Fraction`. The values here are always at least 0, except for the intermediate differences.
/// i128 is ample: every numerator and denominator in this program stays far below 2^64.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct Fraction {
    num: i128,
    den: i128,
}

impl Fraction {
    /// Builds a normalised fraction; the denominator must not be zero.
    pub fn new(numerator: i128, denominator: i128) -> Fraction {
        assert!(denominator != 0, "zero denominator");
        let mut n = numerator;
        let mut d = denominator;
        if d < 0 {
            n = -n;
            d = -d;
        }
        let g = gcd(n.abs(), d.abs());
        if g != 0 && g != 1 {
            n /= g;
            d /= g;
        }
        Fraction { num: n, den: d }
    }

    pub fn of(value: i128) -> Fraction {
        Fraction::new(value, 1)
    }

    pub fn plus(&self, other: &Fraction) -> Fraction {
        Fraction::new(self.num * other.den + other.num * self.den, self.den * other.den)
    }

    pub fn minus(&self, other: &Fraction) -> Fraction {
        Fraction::new(self.num * other.den - other.num * self.den, self.den * other.den)
    }

    pub fn times(&self, other: &Fraction) -> Fraction {
        Fraction::new(self.num * other.num, self.den * other.den)
    }

    pub fn times60(&self) -> Fraction {
        self.times(&Fraction::of(60))
    }

    pub fn abs(&self) -> Fraction {
        Fraction::new(self.num.abs(), self.den)
    }

    /// Largest integer not greater than this value.
    pub fn floor(&self) -> i128 {
        self.num.div_euclid(self.den)
    }

    pub fn compare(&self, other: &Fraction) -> Ordering {
        (self.num * other.den).cmp(&(other.num * self.den))
    }
}

impl fmt::Display for Fraction {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        if self.den == 1 {
            write!(f, "{}", self.num)
        } else {
            write!(f, "{}/{}", self.num, self.den)
        }
    }
}

/// A moment of the day when the hands overlap: exact minutes after midnight plus 'HH:MM:SS'.
pub struct Overlap {
    pub minutes: Fraction,
    pub text: String,
}

fn parse_int(text: &str) -> Result<i32, String> {
    match text.trim().parse::<i32>() {
        Ok(v) => Ok(v),
        Err(_) => Err(format!("not a number: {}", text)),
    }
}

/// Parses 'hh:mm' into (hours, minutes); malformed or out-of-range input (or None, the null case) is an Err.
fn parse(time: Option<&str>) -> Result<(i32, i32), String> {
    let text = match time {
        None => return Err("time must look like hh:mm, got null".to_string()),
        Some(s) => s,
    };
    let parts: Vec<&str> = text.split(':').collect();
    if parts.len() != 2 {
        return Err(format!("time must look like hh:mm, got {}", text));
    }
    let hours = match parse_int(parts[0]) {
        Ok(v) => v,
        Err(_) => return Err(format!("time must look like hh:mm, got {}", text)),
    };
    let minutes = match parse_int(parts[1]) {
        Ok(v) => v,
        Err(_) => return Err(format!("time must look like hh:mm, got {}", text)),
    };
    if !(0 <= hours && hours <= 23 && 0 <= minutes && minutes <= 59) {
        return Err(format!("time out of range: {}", text));
    }
    Ok((hours, minutes))
}

/// The angle between the hands as an exact fraction of degrees, always in [0, 180]. The minute hand turns 6
/// degrees per minute; the hour hand turns 30 degrees per hour plus 0.5 degree per minute (it creeps between
/// the numbers). The two hand positions differ by |hour - minute|, and the angle between them is the smaller
/// of that and 360 minus that.
pub fn exact_angle_opt(time: Option<&str>) -> Result<Fraction, String> {
    let (h, m) = parse(time)?;
    let hour_hand = Fraction::of(30 * ((h % 12) as i128)).plus(&Fraction::new(m as i128, 2));
    let minute_hand = Fraction::of(6 * (m as i128));
    let gap = hour_hand.minus(&minute_hand).abs();
    let other = Fraction::of(360).minus(&gap);
    if gap.compare(&other) != Ordering::Greater {
        Ok(gap)
    } else {
        Ok(other)
    }
}

pub fn exact_angle(time: &str) -> Result<Fraction, String> {
    exact_angle_opt(Some(time))
}

/// The angle to the NEAREST WHOLE degree, as an i32. Half a degree is possible (every odd minute puts the
/// exact angle on x.5), and round-half-even would send halves to the even neighbour, so the rule used here
/// is explicit: halves round UP (3:15 is 7.5 degrees, so 8; 12:01 is 5.5, so 6). Malformed or out-of-range
/// times (or None) are an Err.
///
/// Time Complexity: O(1)
/// Space Complexity: O(1)
pub fn clock_angle_opt(time: Option<&str>) -> Result<i32, String> {
    let exact = exact_angle_opt(time)?;
    let rounded = exact.plus(&Fraction::new(1, 2)).floor();
    Ok(rounded as i32)
}

pub fn clock_angle(time: &str) -> Result<i32, String> {
    clock_angle_opt(Some(time))
}

/// Bonus: the moments in a 24-hour day when the angle is zero.
///
/// Measured in minutes after midnight, t, the minute hand is at 6t degrees and the hour hand at 0.5t (both
/// mod 360). They coincide when 5.5t is a multiple of 360, i.e. t = 720k / 11 minutes = k * 65.4545...
/// minutes: every 12/11 of an hour. Starting at k = 0 (midnight) and stopping before the day ends, k runs
/// over 0..21, so the hands overlap 22 times a day (11 times in each half-day), and not once an hour: the
/// second time is 01:05:27, the third 02:10:55, and so on.
///
/// Returns a list of 22 (exact minutes after midnight, 'HH:MM:SS' rounded to the nearest second) pairs.
pub fn times_hands_overlap() -> Vec<Overlap> {
    let mut moments: Vec<Overlap> = Vec::new();
    for k in 0..22i128 {
        let minutes = Fraction::new(720 * k, 11);
        let total_seconds: i128 = minutes.times60().plus(&Fraction::new(1, 2)).floor();
        let hours = total_seconds / 3600;
        let remainder = total_seconds % 3600;
        let mins = remainder / 60;
        let secs = remainder % 60;
        moments.push(Overlap {
            minutes: minutes,
            text: format!("{:02}:{:02}:{:02}", hours, mins, secs),
        });
    }
    moments
}

/// Independent oracle: all-integer arithmetic in half degrees (hour hand 60 per hour + 1 per minute, minute
/// hand 12 per minute).
pub fn clock_angle_by_half_degrees(time: &str) -> Result<i32, String> {
    let (h, m) = parse(Some(time))?;
    let mut gap = ((h % 12) * 60 + m - m * 12).abs();
    gap = std::cmp::min(gap, 720 - gap);
    Ok((gap + 1) / 2)
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!("Test {}: {} | {}", number, if ok { "PASS" } else { "FAIL" }, description);
        if !ok {
            self.failures += 1;
        }
    }
}

/// Angle between the hands at an exact time (minutes after midnight), for any rational time.
fn angle_at(minutes_after_midnight: &Fraction) -> Fraction {
    let hour_hand = mod360(&minutes_after_midnight.times(&Fraction::new(1, 2)));
    let minute_hand = mod360(&minutes_after_midnight.times(&Fraction::of(6)));
    let gap = hour_hand.minus(&minute_hand).abs();
    let other = Fraction::of(360).minus(&gap);
    if gap.compare(&other) != Ordering::Greater {
        gap
    } else {
        other
    }
}

fn mod360(value: &Fraction) -> Fraction {
    let turns = Fraction::of(value.floor() / 360);
    value.minus(&turns.times(&Fraction::of(360)))
}

fn main() {
    let mut t = Tester { failures: 0 };

    let times: Vec<&str> = vec![
        "12:00", "03:00", "06:00", "09:00", "12:30", "03:15", "00:01", "11:59", "06:30", "15:00", "23:59",
        "00:00", "02:20", "07:45",
    ];
    let expected: Vec<i32> = vec![0, 90, 180, 90, 165, 8, 6, 6, 15, 90, 6, 0, 50, 38];
    let mut number: u32 = 0;
    for i in 0..times.len() {
        number += 1;
        let result = clock_angle(times[i]).unwrap();
        t.check(
            number,
            result == expected[i],
            &format!("{} | Expected: {}, Got: {}", times[i], expected[i], result),
        );
    }

    number += 1;
    t.check(
        number,
        exact_angle("03:15") == Ok(Fraction::new(15, 2)) && exact_angle("12:01") == Ok(Fraction::new(11, 2)),
        "exact angles: 3:15 is 7.5 degrees and 12:01 is 5.5 degrees (halves round up)",
    );

    number += 1;
    let mut bad: Vec<String> = Vec::new();
    for hours in 0..24 {
        for minutes in 0..60 {
            let time = format!("{:02}:{:02}", hours, minutes);
            let angle = clock_angle(&time).unwrap();
            let twelve_later = format!("{:02}:{:02}", (hours + 12) % 24, minutes);
            if angle != clock_angle_by_half_degrees(&time).unwrap()
                || !(0 <= angle && angle <= 180)
                || exact_angle(&time) != exact_angle(&twelve_later)
            {
                bad.push(time.clone());
            }
        }
    }
    let shown_bad = std::cmp::min(3, bad.len());
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "all 1440 times match the half-degree integer oracle, stay within 0-180, and are the same 12 hours later | Bad: {:?}",
            &bad[..shown_bad]
        ),
    );

    number += 1;
    let mut errors: Vec<String> = Vec::new();
    let bad_times: Vec<Option<&str>> = vec![
        Some("24:00"),
        Some("12:60"),
        Some("-1:30"),
        Some("1230"),
        Some("12:3x"),
        Some(""),
        Some("1:2:3"),
        None,
    ];
    for bad_time in bad_times.iter() {
        if clock_angle_opt(*bad_time).is_ok() {
            errors.push(format!("{:?}", bad_time));
        }
    }
    t.check(
        number,
        errors.is_empty(),
        &format!(
            "malformed or out-of-range times raise an error (None included) | Accepted: {:?}",
            errors
        ),
    );

    number += 1;
    let moments = times_hands_overlap();
    let mut texts: Vec<String> = Vec::new();
    for moment in moments.iter() {
        texts.push(moment.text.clone());
    }
    let first_four: Vec<String> = vec![
        "00:00:00".to_string(),
        "01:05:27".to_string(),
        "02:10:55".to_string(),
        "03:16:22".to_string(),
    ];
    let ok = moments.len() == 22
        && texts[0..4].to_vec() == first_four
        && texts[11] == "12:00:00"
        && texts[21] == "22:54:33";
    t.check(
        number,
        ok,
        &format!(
            "bonus: 22 overlaps a day, the second at 01:05:27, and noon is one of them | Got: {:?} ... {}",
            &texts[0..4],
            texts[21]
        ),
    );

    number += 1;
    let mut moment_set: HashSet<Fraction> = HashSet::new();
    let mut zero_at_all = true;
    for moment in moments.iter() {
        moment_set.insert(moment.minutes);
        zero_at_all = zero_at_all && angle_at(&moment.minutes) == Fraction::of(0);
    }
    let mut nonzero_elsewhere = true;
    for q in 0..(1440 * 4) {
        let quarter = Fraction::new(q as i128, 4);
        if !moment_set.contains(&quarter) && angle_at(&quarter) == Fraction::of(0) {
            nonzero_elsewhere = false;
        }
    }
    t.check(
        number,
        zero_at_all && nonzero_elsewhere,
        "the angle is exactly 0 at each of the 22 times, and not at any other quarter-minute of the day",
    );

    number += 1;
    let mut spacing: HashSet<Fraction> = HashSet::new();
    for i in 0..21 {
        spacing.insert(moments[i + 1].minutes.minus(&moments[i].minutes));
    }
    let step = Fraction::new(720, 11);
    t.check(
        number,
        spacing.len() == 1
            && spacing.contains(&step)
            && Fraction::of(1440).minus(&moments[21].minutes) == step,
        "consecutive overlaps are exactly 720/11 minutes (65 5/11) apart, wrapping to midnight",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
