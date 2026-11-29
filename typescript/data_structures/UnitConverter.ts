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

export {};

class IllegalArgumentError extends Error {}

class NoSuchElementError extends Error {}

class ArithmeticError extends Error {}

function bigAbs(x: bigint): bigint {
  return x < 0n ? -x : x;
}

function bigGcd(a: bigint, b: bigint): bigint {
  let x = bigAbs(a);
  let y = bigAbs(b);
  while (y !== 0n) {
    [x, y] = [y, x % y];
  }
  return x;
}

/**
 * Exact rational number (bigint numerator / positive denominator, always in lowest terms); it plays the
 * role of Python's `fractions.Fraction`.
 */
class Fraction {
  static readonly ZERO: Fraction = new Fraction(0n, 1n);
  static readonly ONE: Fraction = new Fraction(1n, 1n);

  private readonly num: bigint;
  private readonly den: bigint;

  private constructor(numerator: bigint, denominator: bigint) {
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
    this.num = n;
    this.den = d;
  }

  /** Builds numerator / denominator (denominator defaults to 1); a zero denominator throws ArithmeticError. */
  static of(numerator: number | bigint, denominator: number | bigint = 1n): Fraction {
    const d = BigInt(denominator);
    if (d === 0n) {
      throw new ArithmeticError("zero denominator");
    }
    return new Fraction(BigInt(numerator), d);
  }

  multiply(other: Fraction): Fraction {
    return new Fraction(this.num * other.num, this.den * other.den);
  }

  /** A zero divisor throws ArithmeticError. */
  divide(other: Fraction): Fraction {
    if (other.num === 0n) {
      throw new ArithmeticError("division by zero");
    }
    return new Fraction(this.num * other.den, this.den * other.num);
  }

  signum(): number {
    return this.num > 0n ? 1 : this.num < 0n ? -1 : 0;
  }

  compareTo(other: Fraction): number {
    const a = this.num * other.den;
    const b = other.num * this.den;
    return a < b ? -1 : a > b ? 1 : 0;
  }

  equals(other: unknown): boolean {
    return other instanceof Fraction && this.num === other.num && this.den === other.den;
  }

  toString(): string {
    return this.den === 1n ? this.num.toString() : `${this.num}/${this.den}`;
  }
}

/** The unit's root and how many roots equal one of that unit. */
interface RootRatio {
  readonly root: string;
  readonly inRoots: Fraction;
}

/** One raw relationship: 1 unit = amount other. */
interface Relation {
  readonly unit: string;
  readonly amount: Fraction;
  readonly other: string;
}

interface Edge {
  readonly to: string;
  readonly factor: Fraction;
}

interface Step {
  readonly unit: string;
  readonly value: Fraction;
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
 * contradicts what is already known (for example 1 foot = 13 inch) throws IllegalArgumentError, as
 * does a non-positive ratio. An unknown unit throws NoSuchElementError.
 *
 * Time Complexity: addRelation and convert are amortised O(alpha(n)) union-find steps (plus exact bigint arithmetic)
 * Space Complexity: O(n) for n units
 */
class UnitConverter {
  private readonly parent: Map<string, string> = new Map<string, string>();
  // how many of the parent unit equal ONE of this unit
  private readonly ratio: Map<string, Fraction> = new Map<string, Fraction>();

  contains(unit: string): boolean {
    return this.parent.has(unit);
  }

  /** All known units in sorted order. */
  units(): string[] {
    return [...this.parent.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  }

  /** Adds a unit with no relationships yet (it can only convert to itself until related to another). */
  addUnit(unit: string): void {
    if (!this.parent.has(unit)) {
      this.parent.set(unit, unit);
      this.ratio.set(unit, Fraction.ONE);
    }
  }

  /** Returns the root of the unit's family and flattens the path (iteratively, so very long chains are fine). */
  private find(unit: string): string {
    if (!this.parent.has(unit)) {
      throw new NoSuchElementError(`unknown unit '${unit}'`);
    }
    const path: string[] = [];
    let current = unit;
    while ((this.parent.get(current) as string) !== current) {
      path.push(current);
      current = this.parent.get(current) as string;
    }
    const root = current;
    let running = Fraction.ONE;
    for (let i = path.length - 1; i >= 0; i--) { // from the node nearest the root outward
      const node = path[i];
      running = running.multiply(this.ratio.get(node) as Fraction);
      this.ratio.set(node, running);
      this.parent.set(node, root);
    }
    return root;
  }

  private toRoot(unit: string): RootRatio {
    const root = this.find(unit);
    return { root, inRoots: unit === root ? Fraction.ONE : (this.ratio.get(unit) as Fraction) };
  }

  /** Records that 1 `unit` = `amount` `other` (amount is a whole number or an exact Fraction). Either unit may be new. */
  addRelation(unit: string, amount: number | Fraction, other: string): void {
    const exactAmount = amount instanceof Fraction ? amount : Fraction.of(amount);
    if (exactAmount.signum() <= 0) {
      throw new IllegalArgumentError("the ratio must be positive");
    }
    this.addUnit(unit);
    this.addUnit(other);
    const u = this.toRoot(unit);
    const o = this.toRoot(other);
    if (u.root === o.root) {
      if (!u.inRoots.equals(exactAmount.multiply(o.inRoots))) {
        throw new IllegalArgumentError(`1 ${unit} = ${exactAmount} ${other} contradicts the ratios already known`);
      }
      return;
    }
    // Attach unit's root under other's root. One unit root equals (amount * otherInRoots / unitInRoots) other roots.
    this.parent.set(u.root, o.root);
    this.ratio.set(u.root, exactAmount.multiply(o.inRoots).divide(u.inRoots));
  }

  /**
   * `quantity` of `fromUnit` expressed in `toUnit`, as an exact Fraction.
   * NoSuchElementError if a unit is unknown; IllegalArgumentError if the two units are
   * not related (for example a length and a weight).
   */
  convert(quantity: number | Fraction, fromUnit: string, toUnit: string): Fraction {
    const exactQuantity = quantity instanceof Fraction ? quantity : Fraction.of(quantity);
    const from = this.toRoot(fromUnit);
    const to = this.toRoot(toUnit);
    if (from.root !== to.root) {
      throw new IllegalArgumentError(`'${fromUnit}' and '${toUnit}' are not related`);
    }
    return exactQuantity.multiply(from.inRoots).divide(to.inRoots);
  }

  /** The chain of units from the prompt, extended with furlongs and miles. */
  static imperialLengths(): UnitConverter {
    const converter = new UnitConverter();
    converter.addRelation("foot", 12, "inch");
    converter.addRelation("yard", 3, "foot");
    converter.addRelation("chain", 22, "yard");
    converter.addRelation("furlong", 10, "chain");
    converter.addRelation("mile", 8, "furlong");
    return converter;
  }
}

/**
 * Independent oracle: keep the raw relations as a graph (1 a = r b gives the edge a -> b with factor r and
 * b -> a with 1/r) and multiply the factors along a path found by depth-first search.
 */
function convertBySearch(relations: Relation[], quantity: Fraction, fromUnit: string, toUnit: string): Fraction {
  const graph = new Map<string, Edge[]>();
  const edgesOf = (unit: string): Edge[] => {
    let list = graph.get(unit);
    if (list === undefined) {
      list = [];
      graph.set(unit, list);
    }
    return list;
  };
  for (const r of relations) {
    edgesOf(r.unit).push({ to: r.other, factor: r.amount });
    edgesOf(r.other).push({ to: r.unit, factor: Fraction.ONE.divide(r.amount) });
  }
  const stack: Step[] = [{ unit: fromUnit, value: quantity }];
  const seen = new Set<string>([fromUnit]);
  while (stack.length > 0) {
    const step = stack.pop() as Step;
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
  throw new IllegalArgumentError("not related");
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function f(n: number, d: number = 1): Fraction {
  return Fraction.of(n, d);
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function main(): void {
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
  let unrelated: boolean;
  try {
    weights.convert(1, "pound", "inch");
    unrelated = false;
  } catch (expected: unknown) {
    if (!(expected instanceof NoSuchElementError)) {
      throw expected;
    }
    unrelated = true;
  }
  check(6, ok && unrelated, "weights work too, and an unknown unit throws NoSuchElementException");

  const separate = new UnitConverter();
  separate.addRelation("foot", 12, "inch");
  separate.addRelation("pound", 16, "ounce");
  try {
    separate.convert(1, "foot", "ounce");
    unrelated = false;
  } catch (expected: unknown) {
    if (!(expected instanceof IllegalArgumentError)) {
      throw expected;
    }
    unrelated = true;
  }
  separate.addRelation("hand", 4, "inch");
  ok = separate.convert(3, "foot", "hand").equals(f(9)) && unrelated;
  check(7, ok, "unrelated families throw IllegalArgumentException until a relationship links them (here the "
    + "families stay apart, then a new unit joins one)");

  const merge = new UnitConverter();
  merge.addRelation("b", 2, "a");
  merge.addRelation("d", 3, "c");
  merge.addRelation("c", 5, "a"); // joins the two families: 1 c = 5 a, so 1 d = 15 a and 1 b = 2 a
  ok = merge.convert(1, "d", "b").equals(f(15, 2)) && merge.convert(1, "b", "d").equals(f(2, 15));
  check(8, ok, "a relationship between two existing families merges them (1 d = 7.5 b)");

  const badActions: Array<() => void> = [];
  badActions.push(() => imperial.addRelation("foot", 13, "inch"));
  badActions.push(() => imperial.addRelation("inch", 2, "foot"));
  badActions.push(() => imperial.addRelation("yard", 0, "foot"));
  badActions.push(() => imperial.addRelation("yard", -3, "foot"));
  badActions.push(() => imperial.addRelation("mile", 5000, "foot"));
  const errors: string[] = [];
  for (const action of badActions) {
    try {
      action();
      errors.push("accepted");
    } catch (expected: unknown) {
      if (!(expected instanceof IllegalArgumentError)) {
        throw expected;
      }
      // expected
    }
  }
  ok = errors.length === 0 && imperial.convert(1, "foot", "inch").equals(f(12))
    && imperial.convert(1, "mile", "foot").equals(f(5280));
  check(9, ok, "contradictory or non-positive relationships throw IllegalArgumentException and leave the "
    + "existing ratios intact");

  const next = mulberry32(136);
  const nextInt = (n: number): number => Math.floor(next() * n);
  const bad: string[] = [];
  for (let round = 0; round < 300; round++) {
    const count = 2 + nextInt(8);
    const names: string[] = [];
    const value = new Map<string, Fraction>(); // each unit's hidden size
    for (let i = 0; i < count; i++) {
      names.push(`u${i}`);
      value.set(`u${i}`, f(1 + nextInt(12), 1 + nextInt(12)));
    }
    const converter = new UnitConverter();
    const relations: Relation[] = [];
    const order = [...names];
    for (let i = order.length - 1; i > 0; i--) { // Fisher-Yates shuffle
      const j = nextInt(i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (let index = 1; index < order.length; index++) {
      const unit = order[index];
      const other = order[nextInt(index)];
      const r = (value.get(unit) as Fraction).divide(value.get(other) as Fraction);
      relations.push({ unit, amount: r, other });
      converter.addRelation(unit, r, other);
    }
    for (let extra = 0; extra < 5; extra++) { // extra, consistent relationships between known units
      const i = nextInt(count);
      const j = (i + 1 + nextInt(count - 1)) % count;
      const unit = names[i];
      const other = names[j];
      converter.addRelation(unit, (value.get(unit) as Fraction).divide(value.get(other) as Fraction), other);
    }
    for (let q = 0; q < 20; q++) {
      const i = nextInt(count);
      const j = (i + 1 + nextInt(count - 1)) % count;
      const a = names[i];
      const b = names[j];
      const quantity = f(1 + nextInt(50), 1 + nextInt(7));
      const got = converter.convert(quantity, a, b);
      if (!got.equals(convertBySearch(relations, quantity, a, b))
        || !got.equals(quantity.multiply(value.get(a) as Fraction).divide(value.get(b) as Fraction))) {
        bad.push(`${a}->${b}`);
      }
    }
  }
  check(10, bad.length === 0, "300 seeded random unit systems (added in random order, with consistent extras): "
    + "every conversion equals both a graph search and the hidden true ratio | Bad: "
    + `[${bad.slice(0, Math.min(2, bad.length)).join(", ")}]`);

  const chain = new UnitConverter();
  for (let i = 1; i < 20_000; i++) {
    chain.addRelation(`u${i}`, 2, `u${i - 1}`);
  }
  const power = 2n ** 19999n;
  ok = chain.convert(1, "u19999", "u0").equals(Fraction.of(power))
    && chain.convert(Fraction.of(power), "u0", "u19999").equals(f(1));
  check(11, ok, "a chain of 20000 units converts end to end (and the paths get compressed on the way)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
