/*
 * This problem was asked by Microsoft.
 *
 * Given a clock time in hh:mm format, determine, to the nearest degree, the
 * angle between the hour and the minute hands.
 *
 * Bonus: When, during the course of a day, will the angle be zero?
 */

"use strict";

function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a;
}

/**
 * Exact rational number (BigInt numerator / positive denominator, in lowest terms), standing in for Python's
 * fractions.Fraction. The values here are always at least 0, except for the intermediate 360 - gap, which is
 * also non-negative.
 */
class Fraction {
  constructor(numerator, denominator) {
    let n = numerator;
    let d = denominator;
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d);
    if (g !== 0n && g !== 1n) {
      n /= g;
      d /= g;
    }
    this.num = n;
    this.den = d;
  }

  /** Fraction.of(numerator, denominator = 1); accepts Numbers (integers) or BigInts. */
  static of(numerator, denominator = 1) {
    const d = BigInt(denominator);
    if (d === 0n) {
      throw new RangeError("zero denominator");
    }
    return new Fraction(BigInt(numerator), d);
  }

  plus(other) {
    return new Fraction(this.num * other.den + other.num * this.den, this.den * other.den);
  }

  minus(other) {
    return new Fraction(this.num * other.den - other.num * this.den, this.den * other.den);
  }

  times(other) {
    return new Fraction(this.num * other.num, this.den * other.den);
  }

  times60() {
    return this.times(Fraction.of(60));
  }

  abs() {
    return new Fraction(this.num < 0n ? -this.num : this.num, this.den);
  }

  /** Largest integer (BigInt) not greater than this value. */
  floor() {
    const mod = ((this.num % this.den) + this.den) % this.den;
    return (this.num - mod) / this.den;
  }

  compareTo(other) {
    const left = this.num * other.den;
    const right = other.num * this.den;
    return left < right ? -1 : left > right ? 1 : 0;
  }

  equals(other) {
    return other instanceof Fraction && this.num === other.num && this.den === other.den;
  }

  toString() {
    return this.den === 1n ? this.num.toString() : `${this.num}/${this.den}`;
  }
}

/** Parses 'hh:mm' into [hours, minutes]; malformed or out-of-range input throws RangeError. */
function parse(time) {
  if (typeof time !== "string") {
    throw new RangeError(`time must look like hh:mm, got ${time}`);
  }
  const parts = time.split(":");
  if (parts.length !== 2) {
    throw new RangeError(`time must look like hh:mm, got ${time}`);
  }
  const hours = parseInt10(parts[0], time);
  const minutes = parseInt10(parts[1], time);
  if (!(hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59)) {
    throw new RangeError(`time out of range: ${time}`);
  }
  return [hours, minutes];
}

/** Like Integer.parseInt but, as Python's int() does, tolerates surrounding whitespace. */
function parseInt10(text, time) {
  const stripped = text.trim();
  if (!/^[+-]?[0-9]+$/.test(stripped)) {
    throw new RangeError(`time must look like hh:mm, got ${time}`);
  }
  return Number(stripped);
}

/**
 * The angle between the hands as an exact fraction of degrees, always in [0, 180]. The minute hand turns 6
 * degrees per minute; the hour hand turns 30 degrees per hour plus 0.5 degree per minute (it creeps between
 * the numbers). The two hand positions differ by |hour - minute|, and the angle between them is the smaller
 * of that and 360 minus that.
 *
 * @param {string} time 'hh:mm'
 * @returns {Fraction} the exact angle
 */
function exactAngle(time) {
  const [hours, minutes] = parse(time);
  const hourHand = Fraction.of(30 * (hours % 12)).plus(Fraction.of(minutes, 2));
  const minuteHand = Fraction.of(6 * minutes);
  const gap = hourHand.minus(minuteHand).abs();
  const other = Fraction.of(360).minus(gap);
  return gap.compareTo(other) <= 0 ? gap : other;
}

/**
 * The angle to the NEAREST WHOLE degree, as an integer. Half a degree is possible (every odd minute puts the
 * exact angle on x.5), and Math.round would be fine for non-negative halves but the rule is stated explicitly:
 * halves round UP (3:15 is 7.5 degrees, so 8; 12:01 is 5.5, so 6). Malformed or out-of-range times throw
 * RangeError.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 *
 * @param {string} time 'hh:mm'
 * @returns {number} whole degrees
 */
function clockAngle(time) {
  return Number(exactAngle(time).plus(Fraction.of(1, 2)).floor());
}

/**
 * Bonus: the moments in a 24-hour day when the angle is zero.
 *
 * Measured in minutes after midnight, t, the minute hand is at 6t degrees and the hour hand at 0.5t (both
 * mod 360). They coincide when 5.5t is a multiple of 360, i.e. t = 720k / 11 minutes = k * 65.4545...
 * minutes: every 12/11 of an hour. Starting at k = 0 (midnight) and stopping before the day ends, k runs
 * over 0..21, so the hands overlap 22 times a day (11 times in each half-day), and not once an hour: the
 * second time is 01:05:27, the third 02:10:55, and so on.
 *
 * Returns a list of 22 {minutes, text} pairs: exact minutes after midnight (a Fraction) and 'HH:MM:SS'
 * rounded to the nearest second.
 */
function timesHandsOverlap() {
  const moments = [];
  const pad = (v) => String(v).padStart(2, "0");
  for (let k = 0; k < 22; k++) {
    const minutes = Fraction.of(720 * k, 11);
    const totalSeconds = Number(minutes.times60().plus(Fraction.of(1, 2)).floor());
    const hours = Math.floor(totalSeconds / 3600);
    const remainder = totalSeconds % 3600;
    const mins = Math.floor(remainder / 60);
    const secs = remainder % 60;
    moments.push({ minutes, text: `${pad(hours)}:${pad(mins)}:${pad(secs)}` });
  }
  return moments;
}

/**
 * Independent oracle: all-integer arithmetic in half degrees (hour hand 60 per hour + 1 per minute, minute
 * hand 12 per minute).
 */
function clockAngleByHalfDegrees(time) {
  const [hours, minutes] = parse(time);
  let gap = Math.abs((hours % 12) * 60 + minutes - minutes * 12);
  gap = Math.min(gap, 720 - gap);
  return Math.floor((gap + 1) / 2);
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** True when fn() throws an instance of ErrorClass (any other outcome is false). */
function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function toStr(a) {
  return `[${a.join(", ")}]`;
}

function setsEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const x of a) {
    if (!b.has(x)) return false;
  }
  return true;
}

/** Angle between the hands at an exact time (minutes after midnight), for any rational time. */
function angleAt(minutesAfterMidnight) {
  const hourHand = mod360(minutesAfterMidnight.times(Fraction.of(1, 2)));
  const minuteHand = mod360(minutesAfterMidnight.times(Fraction.of(6)));
  const gap = hourHand.minus(minuteHand).abs();
  const other = Fraction.of(360).minus(gap);
  return gap.compareTo(other) <= 0 ? gap : other;
}

function mod360(value) {
  const turns = Fraction.of(value.floor() / 360n);
  return value.minus(turns.times(Fraction.of(360)));
}

function runTests() {
  const pad = (v) => String(v).padStart(2, "0");
  const times = ["12:00", "03:00", "06:00", "09:00", "12:30", "03:15", "00:01", "11:59", "06:30", "15:00",
    "23:59", "00:00", "02:20", "07:45"];
  const expected = [0, 90, 180, 90, 165, 8, 6, 6, 15, 90, 6, 0, 50, 38];
  let number = 0;
  for (let i = 0; i < times.length; i++) {
    number++;
    const result = clockAngle(times[i]);
    check(number, result === expected[i], `${times[i]} | Expected: ${expected[i]}, Got: ${result}`);
  }

  number++;
  check(number, exactAngle("03:15").equals(Fraction.of(15, 2)) && exactAngle("12:01").equals(Fraction.of(11, 2)),
    "exact angles: 3:15 is 7.5 degrees and 12:01 is 5.5 degrees (halves round up)");

  number++;
  const bad = [];
  for (let hours = 0; hours < 24; hours++) {
    for (let minutes = 0; minutes < 60; minutes++) {
      const time = `${pad(hours)}:${pad(minutes)}`;
      const angle = clockAngle(time);
      if (angle !== clockAngleByHalfDegrees(time) || !(angle >= 0 && angle <= 180)
          || !exactAngle(time).equals(exactAngle(`${pad((hours + 12) % 24)}:${pad(minutes)}`))) {
        bad.push(time);
      }
    }
  }
  check(number, bad.length === 0, "all 1440 times match the half-degree integer oracle, stay within 0-180, and are "
    + `the same 12 hours later | Bad: ${toStr(bad.slice(0, 3))}`);

  number++;
  const errors = [];
  const badTimes = ["24:00", "12:60", "-1:30", "1230", "12:3x", "", "1:2:3", null];
  for (const badTime of badTimes) {
    if (!throwsError(() => clockAngle(badTime), RangeError)) {
      errors.push(badTime);
    }
  }
  check(number, errors.length === 0, "malformed or out-of-range times raise RangeError (null "
    + `included) | Accepted: ${toStr(errors)}`);

  number++;
  const moments = timesHandsOverlap();
  const texts = moments.map((m) => m.text);
  const ok = moments.length === 22 && toStr(texts.slice(0, 4)) === "[00:00:00, 01:05:27, 02:10:55, 03:16:22]"
    && texts[11] === "12:00:00" && texts[21] === "22:54:33";
  check(number, ok, "bonus: 22 overlaps a day, the second at 01:05:27, and noon is one of them | Got: "
    + `${toStr(texts.slice(0, 4))} ... ${texts[21]}`);

  number++;
  const momentSet = new Set();
  let zeroAtAll = true;
  for (const moment of moments) {
    momentSet.add(moment.minutes.toString());
    zeroAtAll = zeroAtAll && angleAt(moment.minutes).equals(Fraction.of(0));
  }
  let nonzeroElsewhere = true;
  for (let t = 0; t < 1440 * 4; t++) {
    const quarter = Fraction.of(t, 4);
    if (!momentSet.has(quarter.toString()) && angleAt(quarter).equals(Fraction.of(0))) {
      nonzeroElsewhere = false;
    }
  }
  check(number, zeroAtAll && nonzeroElsewhere,
    "the angle is exactly 0 at each of the 22 times, and not at any other quarter-minute of the day");

  number++;
  const spacing = new Set();
  for (let i = 0; i < 21; i++) {
    spacing.add(moments[i + 1].minutes.minus(moments[i].minutes).toString());
  }
  check(number, setsEqual(spacing, new Set([Fraction.of(720, 11).toString()]))
      && Fraction.of(1440).minus(moments[21].minutes).equals(Fraction.of(720, 11)),
  "consecutive overlaps are exactly 720/11 minutes (65 5/11) apart, wrapping to midnight");

  if (failures > 0) process.exitCode = 1;
}

runTests();
