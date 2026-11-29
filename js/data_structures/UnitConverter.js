/*
 * This problem was asked by Jane Street.
 *
 * The United States uses the imperial system of weights and measures, which
 * means that there are many different, seemingly arbitrary units to measure
 * distance. There are 12 inches in a foot, 3 feet in a yard, 22 yards in a
 * chain, and so on.
 *
 * Create a data structure that can efficiently convert a certain quantity of
 * one unit to the correct amount of any other unit. You should also allow for
 * additional units to be added to the system.
 */

"use strict";

/** Thrown for an unknown unit (Java's NoSuchElementException). */
class NoSuchElementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

function bigAbs(n) {
  return n < 0n ? -n : n;
}

function bigGcd(a, b) {
  let x = bigAbs(a);
  let y = bigAbs(b);
  while (y !== 0n) {
    [x, y] = [y, x % y];
  }
  return x;
}

/**
 * Exact rational number (BigInt numerator / positive denominator, always in lowest terms); it plays the
 * role of Python's fractions.Fraction. Build one with Fraction.of(numerator, denominator = 1), which accepts
 * safe-integer Numbers or BigInts; a zero denominator throws RangeError (Java's ArithmeticException).
 */
class Fraction {
  static ZERO = new Fraction(0n, 1n);
  static ONE = new Fraction(1n, 1n);

  #num;
  #den;

  /** Internal: takes BigInts; use Fraction.of. */
  constructor(numerator, denominator) {
    let n = numerator;
    let d = denominator;
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = bigGcd(n, d);
    if (g !== 0n && g !== 1n) {
      n /= g;
      d /= g;
    }
    this.#num = n;
    this.#den = d;
  }

  static of(numerator, denominator = 1n) {
    const n = BigInt(numerator);
    const d = BigInt(denominator);
    if (d === 0n) {
      throw new RangeError("zero denominator");
    }
    return new Fraction(n, d);
  }

  multiply(other) {
    return new Fraction(this.#num * other.#num, this.#den * other.#den);
  }

  /** A zero divisor throws RangeError. */
  divide(other) {
    if (other.#num === 0n) {
      throw new RangeError("division by zero");
    }
    return new Fraction(this.#num * other.#den, this.#den * other.#num);
  }

  signum() {
    return this.#num > 0n ? 1 : this.#num < 0n ? -1 : 0;
  }

  compareTo(other) {
    const left = this.#num * other.#den;
    const right = other.#num * this.#den;
    return left < right ? -1 : left > right ? 1 : 0;
  }

  equals(other) {
    return other instanceof Fraction && this.#num === other.#num && this.#den === other.#den;
  }

  toString() {
    return this.#den === 1n ? this.#num.toString() : `${this.#num}/${this.#den}`;
  }
}

/** The unit's root and how many roots equal one of that unit. */
class RootRatio {
  constructor(root, inRoots) {
    this.root = root;
    this.inRoots = inRoots;
  }
}

/**
 * Converts between units that are related by fixed ratios, with units added one relationship at a time:
 * addRelation("foot", 12, "inch") records that 1 foot = 12 inch.
 *
 * Structure: a weighted union-find forest. Every unit points to a parent and stores `ratio`, the number
 * of PARENT units in one of itself. Units in the same family share a root, and the product of ratios along a
 * unit's path to the root says how many roots equal one of it. A conversion is then just two such products
 * divided: quantity * (from -> root) / (to -> root). Path compression flattens the paths as they are traversed, so
 * repeated conversions are close to O(1) (amortised O(alpha(n)), without having to search a graph for a route
 * each time).
 *
 * Everything is kept as exact Fractions, so converting 1 mile to inches and back returns exactly 1,
 * with no floating point drift. Adding a relationship that joins two existing families merges them; one that
 * contradicts what is already known (for example 1 foot = 13 inch) throws RangeError, as
 * does a non-positive ratio. An unknown unit throws NoSuchElementError.
 */
class UnitConverter {
  #parent = new Map();
  #ratio = new Map(); // how many of the parent unit equal ONE of this unit

  contains(unit) {
    return this.#parent.has(unit);
  }

  /** All known units in sorted order. */
  units() {
    return [...this.#parent.keys()].sort(); // default string sort = UTF-16 order, like Java's TreeSet<String>
  }

  /** Adds a unit with no relationships yet (it can only convert to itself until related to another). */
  addUnit(unit) {
    if (!this.#parent.has(unit)) {
      this.#parent.set(unit, unit);
      this.#ratio.set(unit, Fraction.ONE);
    }
  }

  /** Returns the root of the unit's family and flattens the path (iteratively, so very long chains are fine). */
  #find(unit) {
    if (!this.#parent.has(unit)) {
      throw new NoSuchElementError(`unknown unit '${unit}'`);
    }
    const path = [];
    let current = unit;
    while (this.#parent.get(current) !== current) {
      path.push(current);
      current = this.#parent.get(current);
    }
    const root = current;
    let running = Fraction.ONE;
    for (let i = path.length - 1; i >= 0; i--) { // from the node nearest the root outward
      const node = path[i];
      running = running.multiply(this.#ratio.get(node));
      this.#ratio.set(node, running);
      this.#parent.set(node, root);
    }
    return root;
  }

  #toRoot(unit) {
    const root = this.#find(unit);
    return new RootRatio(root, unit === root ? Fraction.ONE : this.#ratio.get(unit));
  }

  /**
   * Records that 1 `unit` = `amount` `other`. `amount` is a Fraction, or an integer (Number/BigInt).
   * Either unit may be new.
   */
  addRelation(unit, amount, other) {
    const ratio = amount instanceof Fraction ? amount : Fraction.of(amount);
    if (ratio.signum() <= 0) {
      throw new RangeError("the ratio must be positive");
    }
    this.addUnit(unit);
    this.addUnit(other);
    const u = this.#toRoot(unit);
    const o = this.#toRoot(other);
    if (u.root === o.root) {
      if (!u.inRoots.equals(ratio.multiply(o.inRoots))) {
        throw new RangeError(`1 ${unit} = ${ratio} ${other} contradicts the ratios already known`);
      }
      return;
    }
    // Attach unit's root under other's root. One unit root equals (amount * otherInRoots / unitInRoots) other roots.
    this.#parent.set(u.root, o.root);
    this.#ratio.set(u.root, ratio.multiply(o.inRoots).divide(u.inRoots));
  }

  /**
   * `quantity` (a Fraction or an integer) of `fromUnit` expressed in `toUnit`, as an exact Fraction.
   * NoSuchElementError if a unit is unknown; RangeError if the two units are
   * not related (for example a length and a weight).
   */
  convert(quantity, fromUnit, toUnit) {
    const amount = quantity instanceof Fraction ? quantity : Fraction.of(quantity);
    const from = this.#toRoot(fromUnit);
    const to = this.#toRoot(toUnit);
    if (from.root !== to.root) {
      throw new RangeError(`'${fromUnit}' and '${toUnit}' are not related`);
    }
    return amount.multiply(from.inRoots).divide(to.inRoots);
  }

  /** The chain of units from the prompt, extended with furlongs and miles. */
  static imperialLengths() {
    const converter = new UnitConverter();
    converter.addRelation("foot", 12, "inch");
    converter.addRelation("yard", 3, "foot");
    converter.addRelation("chain", 22, "yard");
    converter.addRelation("furlong", 10, "chain");
    converter.addRelation("mile", 8, "furlong");
    return converter;
  }
}

/** One raw relationship: 1 unit = amount other. */
class Relation {
  constructor(unit, amount, other) {
    this.unit = unit;
    this.amount = amount;
    this.other = other;
  }
}

/**
 * Independent oracle: keep the raw relations as a graph (1 a = r b gives the edge a -> b with factor r and
 * b -> a with 1/r) and multiply the factors along a path found by depth-first search.
 */
function convertBySearch(relations, quantity, fromUnit, toUnit) {
  const graph = new Map();
  const edgesOf = (unit) => {
    if (!graph.has(unit)) graph.set(unit, []);
    return graph.get(unit);
  };
  for (const r of relations) {
    edgesOf(r.unit).push({ to: r.other, factor: r.amount });
    edgesOf(r.other).push({ to: r.unit, factor: Fraction.ONE.divide(r.amount) });
  }
  const stack = [{ unit: fromUnit, value: quantity }];
  const seen = new Set([fromUnit]);
  while (stack.length > 0) {
    const step = stack.pop();
    if (step.unit === toUnit) {
      return step.value;
    }
    for (const edge of graph.get(step.unit) ?? []) {
      if (!seen.has(edge.to)) {
        seen.add(edge.to);
        stack.push({ unit: edge.to, value: step.value.multiply(edge.factor) });
      }
    }
  }
  throw new RangeError("not related");
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
class SeededRandom {
  #state;

  constructor(seed) {
    this.#state = seed >>> 0;
  }

  #next32() {
    this.#state = (this.#state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.#state ^ (this.#state >>> 15), 1 | this.#state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextInt(bound) {
    return Math.floor((this.#next32() / 4294967296) * bound);
  }

  nextDouble() {
    return this.#next32() / 4294967296;
  }

  nextBoolean() {
    return this.#next32() >= 2147483648;
  }
}

/** In-place Fisher-Yates shuffle driven by the seeded generator (stands in for Collections.shuffle). */
function shuffle(list, rng) {
  for (let i = list.length; i > 1; i--) {
    const j = rng.nextInt(i);
    [list[i - 1], list[j]] = [list[j], list[i - 1]];
  }
}

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function f(n, d = 1) {
  return Fraction.of(n, d);
}

function runTests() {
  const imperial = UnitConverter.imperialLengths();
  check(1, imperial.convert(1, "foot", "inch").equals(f(12)) && imperial.convert(1, "yard", "foot").equals(f(3))
    && imperial.convert(1, "chain", "yard").equals(f(22)),
  "the prompt's relationships: 12 in/ft, 3 ft/yd, 22 yd/chain");
  check(2, imperial.convert(1, "mile", "inch").equals(f(63360)) && imperial.convert(1, "mile", "foot").equals(f(5280)),
    "chaining: a mile is 5280 feet and 63360 inches");
  check(3, imperial.convert(63360, "inch", "mile").equals(f(1)) && imperial.convert(5280, "foot", "mile").equals(f(1)),
    "the reverse direction is exact (no floating point drift)");
  check(4, imperial.convert(1, "inch", "chain").equals(f(1, 792)) && imperial.convert(3, "yard", "yard").equals(f(3)),
    "one inch is exactly 1/792 chain, and a unit converts to itself");

  imperial.addRelation("rod", f(11, 2), "yard");
  imperial.addRelation("league", 3, "mile");
  check(5, imperial.convert(4, "rod", "foot").equals(f(66)) && imperial.convert(1, "league", "foot").equals(f(15840))
    && imperial.convert(1, "chain", "rod").equals(f(4)),
  "units can be added later, by relating them to any unit already known (rod = 5.5 yd, league = 3 mi)");

  const weights = new UnitConverter();
  weights.addRelation("pound", 16, "ounce");
  weights.addRelation("stone", 14, "pound");
  weights.addRelation("ton", 160, "stone");
  let ok = weights.convert(1, "ton", "ounce").equals(f(35840));
  let unrelated = throwsError(() => weights.convert(1, "pound", "inch"), NoSuchElementError);
  check(6, ok && unrelated, "weights work too, and an unknown unit throws NoSuchElementError");

  const separate = new UnitConverter();
  separate.addRelation("foot", 12, "inch");
  separate.addRelation("pound", 16, "ounce");
  unrelated = throwsError(() => separate.convert(1, "foot", "ounce"), RangeError);
  separate.addRelation("hand", 4, "inch");
  ok = separate.convert(3, "foot", "hand").equals(f(9)) && unrelated;
  check(7, ok, "unrelated families throw RangeError until a relationship links them (here the "
    + "families stay apart, then a new unit joins one)");

  const merge = new UnitConverter();
  merge.addRelation("b", 2, "a");
  merge.addRelation("d", 3, "c");
  merge.addRelation("c", 5, "a"); // joins the two families: 1 c = 5 a, so 1 d = 15 a and 1 b = 2 a
  ok = merge.convert(1, "d", "b").equals(f(15, 2)) && merge.convert(1, "b", "d").equals(f(2, 15));
  check(8, ok, "a relationship between two existing families merges them (1 d = 7.5 b)");

  const badActions = [
    () => imperial.addRelation("foot", 13, "inch"),
    () => imperial.addRelation("inch", 2, "foot"),
    () => imperial.addRelation("yard", 0, "foot"),
    () => imperial.addRelation("yard", -3, "foot"),
    () => imperial.addRelation("mile", 5000, "foot"),
  ];
  const errors = [];
  for (const action of badActions) {
    if (!throwsError(action, RangeError)) {
      errors.push("accepted");
    }
  }
  ok = errors.length === 0 && imperial.convert(1, "foot", "inch").equals(f(12))
    && imperial.convert(1, "mile", "foot").equals(f(5280));
  check(9, ok, "contradictory or non-positive relationships throw RangeError and leave the "
    + "existing ratios intact");

  const rng = new SeededRandom(136);
  const bad = [];
  for (let round = 0; round < 300; round++) {
    const count = 2 + rng.nextInt(8);
    const names = [];
    const value = new Map(); // each unit's hidden size
    for (let i = 0; i < count; i++) {
      names.push(`u${i}`);
      const numerator = 1 + rng.nextInt(12);
      const denominator = 1 + rng.nextInt(12);
      value.set(`u${i}`, f(numerator, denominator));
    }
    const converter = new UnitConverter();
    const relations = [];
    const order = [...names];
    shuffle(order, rng);
    for (let index = 1; index < order.length; index++) {
      const unit = order[index];
      const other = order[rng.nextInt(index)];
      const r = value.get(unit).divide(value.get(other));
      relations.push(new Relation(unit, r, other));
      converter.addRelation(unit, r, other);
    }
    for (let extra = 0; extra < 5; extra++) { // extra, consistent relationships between known units
      const i = rng.nextInt(count);
      const j = (i + 1 + rng.nextInt(count - 1)) % count;
      const unit = names[i];
      const other = names[j];
      converter.addRelation(unit, value.get(unit).divide(value.get(other)), other);
    }
    for (let q = 0; q < 20; q++) {
      const i = rng.nextInt(count);
      const j = (i + 1 + rng.nextInt(count - 1)) % count;
      const a = names[i];
      const b = names[j];
      const numerator = 1 + rng.nextInt(50);
      const denominator = 1 + rng.nextInt(7);
      const quantity = f(numerator, denominator);
      const got = converter.convert(quantity, a, b);
      if (!got.equals(convertBySearch(relations, quantity, a, b))
        || !got.equals(quantity.multiply(value.get(a)).divide(value.get(b)))) {
        bad.push(`${a}->${b}`);
      }
    }
  }
  check(10, bad.length === 0, "300 seeded random unit systems (added in random order, with consistent extras): "
    + `every conversion equals both a graph search and the hidden true ratio | Bad: [${bad.slice(0, 2).join(", ")}]`);

  const chain = new UnitConverter();
  for (let i = 1; i < 20000; i++) {
    chain.addRelation(`u${i}`, 2, `u${i - 1}`);
  }
  const power = 2n ** 19999n;
  ok = chain.convert(1, "u19999", "u0").equals(Fraction.of(power))
    && chain.convert(Fraction.of(power), "u0", "u19999").equals(f(1));
  check(11, ok, "a chain of 20000 units converts end to end (and the paths get compressed on the way)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
