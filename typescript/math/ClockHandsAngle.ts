/*
 * This problem was asked by Microsoft.
 *
 * Given a clock time in hh:mm format, determine, to the nearest degree, the
 * angle between the hour and the minute hands.
 *
 * Bonus: When, during the course of a day, will the angle be zero?
 */

export {};

function bigAbs(x: bigint): bigint {
  return x < 0n ? -x : x;
}

function bigGcd(a: bigint, b: bigint): bigint {
  a = bigAbs(a);
  b = bigAbs(b);
  while (b !== 0n) {
    [a, b] = [b, a % b];
  }
  return a;
}

/**
 * Exact non-negative rational number (bigint numerator / positive denominator, in lowest terms), standing
 * in for Python's `fractions.Fraction`. The values here are always at least 0, except for the
 * intermediate `360 - gap`, which is also non-negative.
 */
class Fraction {
  readonly num: bigint;
  readonly den: bigint;

  private constructor(numerator: bigint, denominator: bigint) {
    let n = numerator;
    let d = denominator;
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = bigGcd(n, d);
    if (g !== 0n && g !== 1n) {
      n = n / g;
      d = d / g;
    }
    this.num = n;
    this.den = d;
  }

  /** Fraction numerator/denominator (denominator defaults to 1). Values are bigint-safe. */
  static of(numerator: number | bigint, denominator: number | bigint = 1): Fraction {
    if (BigInt(denominator) === 0n) {
      throw new RangeError("zero denominator");
    }
    return new Fraction(BigInt(numerator), BigInt(denominator));
  }

  plus(other: Fraction): Fraction {
    return new Fraction(this.num * other.den + other.num * this.den, this.den * other.den);
  }

  minus(other: Fraction): Fraction {
    return new Fraction(this.num * other.den - other.num * this.den, this.den * other.den);
  }

  times(other: Fraction): Fraction {
    return new Fraction(this.num * other.num, this.den * other.den);
  }

  times60(): Fraction {
    return this.times(Fraction.of(60));
  }

  abs(): Fraction {
    return new Fraction(bigAbs(this.num), this.den);
  }

  /** Largest integer not greater than this value. */
  floor(): bigint {
    const mod = ((this.num % this.den) + this.den) % this.den;
    return (this.num - mod) / this.den;
  }

  compareTo(other: Fraction): number {
    const l = this.num * other.den;
    const r = other.num * this.den;
    return l < r ? -1 : l > r ? 1 : 0;
  }

  equals(other: Fraction): boolean {
    return this.num === other.num && this.den === other.den;
  }

  toString(): string {
    return this.den === 1n ? this.num.toString() : `${this.num}/${this.den}`;
  }
}

/** A moment of the day when the hands overlap: exact minutes after midnight plus 'HH:MM:SS'. */
class Overlap {
  readonly minutes: Fraction;
  readonly text: string;

  constructor(minutes: Fraction, text: string) {
    this.minutes = minutes;
    this.text = text;
  }
}

const INT_MIN = -2147483648n;
const INT_MAX = 2147483647n;

/** Like Integer.parseInt but, as Python's int() does, tolerates surrounding whitespace. */
function parseInt32(text: string): number {
  const t = text.trim();
  if (!/^[+-]?[0-9]+$/.test(t)) {
    throw new SyntaxError(`For input string: "${text}"`);
  }
  const v = BigInt(t);
  if (v < INT_MIN || v > INT_MAX) {
    throw new SyntaxError(`For input string: "${text}"`);
  }
  return Number(v);
}

/** Parses 'hh:mm' into [hours, minutes]; malformed or out-of-range input throws Error (IllegalArgumentException). */
function parse(time: string | null | undefined): [number, number] {
  let hours: number;
  let minutes: number;
  try {
    if (time === null || time === undefined) {
      throw new SyntaxError("null");
    }
    const parts = time.split(":");
    if (parts.length !== 2) {
      throw new SyntaxError("expected exactly one colon");
    }
    hours = parseInt32(parts[0]);
    minutes = parseInt32(parts[1]);
  } catch (e: unknown) {
    if (e instanceof SyntaxError) {
      throw new Error(`time must look like hh:mm, got ${time}`);
    }
    throw e;
  }
  if (!(0 <= hours && hours <= 23 && 0 <= minutes && minutes <= 59)) {
    throw new Error(`time out of range: ${time}`);
  }
  return [hours, minutes];
}

/**
 * The angle between the hands as an exact fraction of degrees, always in [0, 180]. The minute hand turns 6
 * degrees per minute; the hour hand turns 30 degrees per hour plus 0.5 degree per minute (it creeps between
 * the numbers). The two hand positions differ by |hour - minute|, and the angle between them is the smaller
 * of that and 360 minus that.
 */
function exactAngle(time: string | null): Fraction {
  const hm = parse(time);
  const hourHand = Fraction.of(30 * (hm[0] % 12)).plus(Fraction.of(hm[1], 2));
  const minuteHand = Fraction.of(6 * hm[1]);
  const gap = hourHand.minus(minuteHand).abs();
  const other = Fraction.of(360).minus(gap);
  return gap.compareTo(other) <= 0 ? gap : other;
}

/**
 * The angle to the NEAREST WHOLE degree, as an int. Half a degree is possible (every odd minute puts the
 * exact angle on x.5), and `Math.round`-style banker's rounding would be ambiguous, so the rule used here
 * is explicit: halves round UP (3:15 is 7.5 degrees, so 8; 12:01 is 5.5, so 6). Malformed or out-of-range
 * times throw Error (IllegalArgumentException).
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function clockAngle(time: string | null): number {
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
 * Returns a list of 22 (exact minutes after midnight, 'HH:MM:SS' rounded to the nearest second) pairs.
 */
function timesHandsOverlap(): Overlap[] {
  const moments: Overlap[] = [];
  for (let k = 0; k < 22; k++) {
    const minutes = Fraction.of(720 * k, 11);
    const totalSeconds = Number(minutes.times60().plus(Fraction.of(1, 2)).floor());
    const hours = Math.trunc(totalSeconds / 3600);
    const remainder = totalSeconds % 3600;
    const mins = Math.trunc(remainder / 60);
    const secs = remainder % 60;
    moments.push(new Overlap(minutes, `${pad2(hours)}:${pad2(mins)}:${pad2(secs)}`));
  }
  return moments;
}

/** Java String.format("%02d", n) for non-negative n. */
function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Independent oracle: all-integer arithmetic in half degrees (hour hand 60 per hour + 1 per minute, minute
 * hand 12 per minute).
 */
function clockAngleByHalfDegrees(time: string | null): number {
  const hm = parse(time);
  let gap = Math.abs((hm[0] % 12) * 60 + hm[1] - hm[1] * 12);
  gap = Math.min(gap, 720 - gap);
  return Math.trunc((gap + 1) / 2);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Angle between the hands at an exact time (minutes after midnight), for any rational time. */
function angleAt(minutesAfterMidnight: Fraction): Fraction {
  const hourHand = mod360(minutesAfterMidnight.times(Fraction.of(1, 2)));
  const minuteHand = mod360(minutesAfterMidnight.times(Fraction.of(6)));
  const gap = hourHand.minus(minuteHand).abs();
  const other = Fraction.of(360).minus(gap);
  return gap.compareTo(other) <= 0 ? gap : other;
}

function mod360(value: Fraction): Fraction {
  const turns = Fraction.of(value.floor() / 360n);
  return value.minus(turns.times(Fraction.of(360)));
}

/** Java List.toString style: [a, b]. */
function fmtList(values: (string | null)[]): string {
  return `[${values.join(", ")}]`;
}

function main(): void {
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
  const bad: string[] = [];
  for (let hours = 0; hours < 24; hours++) {
    for (let minutes = 0; minutes < 60; minutes++) {
      const time = `${pad2(hours)}:${pad2(minutes)}`;
      const angle = clockAngle(time);
      if (angle !== clockAngleByHalfDegrees(time) || !(0 <= angle && angle <= 180)
        || !exactAngle(time).equals(exactAngle(`${pad2((hours + 12) % 24)}:${pad2(minutes)}`))) {
        bad.push(time);
      }
    }
  }
  check(number, bad.length === 0, "all 1440 times match the half-degree integer oracle, stay within 0-180, and are "
    + `the same 12 hours later | Bad: ${fmtList(bad.slice(0, 3))}`);

  number++;
  const errors: (string | null)[] = [];
  const badTimes: (string | null)[] = ["24:00", "12:60", "-1:30", "1230", "12:3x", "", "1:2:3", null];
  for (const badTime of badTimes) {
    try {
      clockAngle(badTime);
      errors.push(badTime);
    } catch (e: unknown) {
      // expected
      if (!(e instanceof Error)) {
        throw e;
      }
    }
  }
  check(number, errors.length === 0, "malformed or out-of-range times raise IllegalArgumentException (null "
    + `included) | Accepted: ${fmtList(errors)}`);

  number++;
  const moments = timesHandsOverlap();
  const texts = moments.map((m) => m.text);
  const ok = moments.length === 22
    && JSON.stringify(texts.slice(0, 4)) === JSON.stringify(["00:00:00", "01:05:27", "02:10:55", "03:16:22"])
    && texts[11] === "12:00:00" && texts[21] === "22:54:33";
  check(number, ok, "bonus: 22 overlaps a day, the second at 01:05:27, and noon is one of them | Got: "
    + `${fmtList(texts.slice(0, 4))} ... ${texts[21]}`);

  number++;
  const momentSet = new Set<string>();   // Fraction.toString() is canonical (lowest terms), so it works as a key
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
  const spacing = new Set<string>();
  for (let i = 0; i < 21; i++) {
    spacing.add(moments[i + 1].minutes.minus(moments[i].minutes).toString());
  }
  const spacingOk = spacing.size === 1 && spacing.has(Fraction.of(720, 11).toString());
  check(number, spacingOk
    && Fraction.of(1440).minus(moments[21].minutes).equals(Fraction.of(720, 11)),
  "consecutive overlaps are exactly 720/11 minutes (65 5/11) apart, wrapping to midnight");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
