/*
 * This problem was asked by Dropbox.
 *
 * A Boolean formula can be said to be satisfiable if there is a way to assign
 * truth values to each variable such that the entire formula evaluates to
 * true.
 *
 * For example, suppose we have the following formula, where the symbol ¬ is
 * used to denote negation:
 *
 * (¬c OR b) AND (b OR c) AND (¬b OR c) AND (¬c OR ¬a)
 *
 * One way to satisfy this formula would be to let a = False, b = True, and c
 * = True.
 *
 * This type of formula, with AND statements joining tuples containing exactly
 * one OR, is known as 2-CNF.
 *
 * Given a 2-CNF formula, find a way to assign truth values to satisfy it, or
 * return False if this is impossible.
 *
 * (In TypeScript, solve2Sat returns a Map from variable name to boolean, or null when the formula cannot be
 * satisfied.)
 */

export {};

const NOT_SIGN = "\u00AC";   // the negation sign used in the prompt
const AND = /\bAND\b/i;
const OR = /\bOR\b/i;
const VARIABLE = /^[A-Za-z_]\w*$/;

/** "a" becomes "~a" and "~a" becomes "a". */
function negate(literal: string): string {
  return literal.startsWith("~") ? literal.substring(1) : "~" + literal;
}

function stripParentheses(text: string): string {
  let start = 0;
  let end = text.length;
  while (start < end && (text.charAt(start) === "(" || text.charAt(start) === ")")) {
    start++;
  }
  while (end > start && (text.charAt(end - 1) === "(" || text.charAt(end - 1) === ")")) {
    end--;
  }
  return text.substring(start, end);
}

/**
 * Reads a formula written like the prompt's: clauses joined by AND, each clause a parenthesised pair joined
 * by OR, negation written with the not sign, ~ or ! in front of a variable (also the word NOT). Returns a
 * list of clause arrays of literals, where a literal is a variable name or "~name". Malformed input throws
 * an Error.
 */
function parseFormula(text: string): string[][] {
  const clauses: string[][] = [];
  for (const rawChunk of text.split(AND)) {
    const chunk = stripParentheses(rawChunk.trim()).trim();
    if (chunk.length === 0) {
      throw new Error(`empty clause in '${text}'`);
    }
    const literals: string[] = [];
    for (const rawPart of chunk.split(OR)) {
      let part = rawPart.trim();
      let negated = false;
      while (true) {
        if (part.length > 0 && (part.startsWith(NOT_SIGN) || part.startsWith("~") || part.startsWith("!"))) {
          negated = !negated;
          part = part.substring(1).trim();
        } else if (part.toUpperCase().startsWith("NOT ")) {
          negated = !negated;
          part = part.substring(4).trim();
        } else {
          break;
        }
      }
      if (!VARIABLE.test(part)) {
        throw new Error(`bad variable '${part}' in clause '${chunk}'`);
      }
      literals.push(negated ? "~" + part : part);
    }
    if (literals.length !== 1 && literals.length !== 2) {
      throw new Error(`a 2-CNF clause has one or two literals: '${chunk}'`);
    }
    clauses.push(literals);
  }
  return clauses;
}

class Frame {
  readonly node: string;
  readonly neighbours: string[];
  pos: number = 0;

  constructor(node: string, neighbours: string[]) {
    this.node = node;
    this.neighbours = neighbours;
  }
}

/**
 * Iterative Tarjan. Returns a map from node to component number; components are numbered in the order they
 * are completed, which is a REVERSE topological order of the condensation (a component with no way out is
 * numbered first).
 */
function stronglyConnectedComponents(graph: Map<string, string[]>, nodes: string[]): Map<string, number> {
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const component = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  let counter = 0;
  let components = 0;
  for (const root of nodes) {
    if (index.has(root)) {
      continue;
    }
    index.set(root, counter);
    low.set(root, counter);
    counter++;
    stack.push(root);
    onStack.add(root);
    const work: Frame[] = [];
    work.push(new Frame(root, graph.get(root) ?? []));
    while (work.length > 0) {
      const frame = work[work.length - 1];
      const node = frame.node;
      let descended = false;
      while (frame.pos < frame.neighbours.length) {
        const next = frame.neighbours[frame.pos++];
        if (!index.has(next)) {
          index.set(next, counter);
          low.set(next, counter);
          counter++;
          stack.push(next);
          onStack.add(next);
          work.push(new Frame(next, graph.get(next) ?? []));
          descended = true;
          break;
        }
        if (onStack.has(next)) {
          low.set(node, Math.min(low.get(node)!, index.get(next)!));
        }
      }
      if (descended) {
        continue;
      }
      work.pop();
      if (work.length > 0) {
        const parent = work[work.length - 1].node;
        low.set(parent, Math.min(low.get(parent)!, low.get(node)!));
      }
      if (low.get(node) === index.get(node)) {
        while (true) {
          const member = stack.pop()!;
          onStack.delete(member);
          component.set(member, components);
          if (member === node) {
            break;
          }
        }
        components++;
      }
    }
  }
  return component;
}

function variableName(literal: string): string {
  let i = 0;
  while (i < literal.length && literal.charAt(i) === "~") {
    i++;
  }
  return literal.substring(i);
}

/**
 * Solves a 2-CNF formula in linear time with the implication graph. A clause (x OR y) says "if x is false
 * then y must be true" and "if y is false then x must be true": add the edges ~x -> y and ~y -> x. (A
 * one-literal clause (x) is (x OR x): the single edge ~x -> x.) Following edges, truth is forced forward.
 * - If some variable x and its negation ~x lie in the SAME strongly connected component, then x implies ~x
 *   and ~x implies x: no assignment works, so the formula is unsatisfiable (return null).
 * - Otherwise an assignment exists, and one is read off the components: set x true when its component is
 *   completed before ~x's in Tarjan's order, i.e. when x lies later in topological order (nearer the sinks).
 *   Truth then only ever flows from true to true literals, so no clause can be left with both literals
 *   false.
 *
 * `clauses` is a list of arrays of one or two literals, where a literal is a variable name or
 * "~name" for its negation (see parseFormula to read the prompt's text form); other clause sizes
 * throw an Error. Returns a map {variable to boolean} covering every variable in the
 * formula, or null if it cannot be satisfied.
 *
 * Time Complexity: O(V + C) for V variables and C clauses
 * Space Complexity: O(V + C)
 */
function solve2Sat(clauses: string[][]): Map<string, boolean> | null {
  const graph = new Map<string, string[]>();
  const variables: string[] = [];
  const seen = new Set<string>();
  const addEdge = (from: string, to: string): void => {
    const list = graph.get(from);
    if (list === undefined) {
      graph.set(from, [to]);
    } else {
      list.push(to);
    }
  };
  for (const clause of clauses) {
    if (clause.length !== 1 && clause.length !== 2) {
      throw new Error("a 2-CNF clause has one or two literals");
    }
    const first = clause[0];
    const second = clause[clause.length - 1];
    for (const literal of clause) {
      const name = variableName(literal);
      if (!seen.has(name)) {
        seen.add(name);
        variables.push(name);
      }
    }
    addEdge(negate(first), second);
    addEdge(negate(second), first);
  }

  const nodes: string[] = [];
  for (const name of variables) {
    nodes.push(name);
    nodes.push("~" + name);
  }
  const component = stronglyConnectedComponents(graph, nodes);
  const assignment = new Map<string, boolean>();
  for (const name of variables) {
    const positive = component.get(name)!;
    const negative = component.get("~" + name)!;
    if (positive === negative) {
      return null;
    }
    assignment.set(name, positive < negative);
  }
  return assignment;
}

/** True if every clause has at least one true literal under `assignment`. */
function satisfies(clauses: string[][], assignment: Map<string, boolean>): boolean {
  const valueOf = (name: string): boolean => {
    const v = assignment.get(name);
    if (v === undefined) {
      throw new Error(`no value for ${name}`);
    }
    return v;
  };
  for (const clause of clauses) {
    let any = false;
    for (const literal of clause) {
      const value = literal.startsWith("~") ? !valueOf(literal.substring(1)) : valueOf(literal);
      if (value) {
        any = true;
        break;
      }
    }
    if (!any) {
      return false;
    }
  }
  return true;
}

/**
 * Independent oracle: try every assignment of the variables. (Java used a long bit mask; a number is fine
 * here because the variable count stays far below 53.)
 */
function isSatisfiableByBruteForce(clauses: string[][]): boolean {
  const sorted = new Set<string>();
  for (const clause of clauses) {
    for (const literal of clause) {
      sorted.add(variableName(literal));
    }
  }
  const names = [...sorted].sort();
  const total = 2 ** names.length;
  for (let bits = 0; bits < total; bits++) {
    const assignment = new Map<string, boolean>();
    for (let i = 0; i < names.length; i++) {
      assignment.set(names[i], Math.floor(bits / 2 ** i) % 2 === 1);
    }
    if (satisfies(clauses, assignment)) {
      return true;
    }
  }
  return false;
}

// --- Test Suite ---

/** Seeded PRNG (Java's Random stream is not reproduced). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function sameClauses(actual: string[][], expected: string[][]): boolean {
  if (actual.length !== expected.length) {
    return false;
  }
  for (let i = 0; i < expected.length; i++) {
    if (JSON.stringify(actual[i]) !== JSON.stringify(expected[i])) {
      return false;
    }
  }
  return true;
}

/** Java Map.toString style. */
function fmtMap(m: Map<string, boolean>): string {
  return "{" + [...m.entries()].map(([k, v]) => `${k}=${v}`).join(", ") + "}";
}

function show(clauses: string[][]): string {
  return "[" + clauses.map((clause) => "[" + clause.join(", ") + "]").join(", ") + "]";
}

function main(): void {
  const n = NOT_SIGN;
  const formula = `(${n}c OR b) AND (b OR c) AND (${n}b OR c) AND (${n}c OR ${n}a)`;
  const clauses = parseFormula(formula);
  check(1, sameClauses(clauses, [["~c", "b"], ["b", "c"], ["~b", "c"], ["~c", "~a"]]),
    `the prompt's formula parses into its four clauses | Got: ${show(clauses)}`);

  const result = solve2Sat(clauses);
  check(2, result !== null && result.size === 3 && result.get("c") === true && result.get("b") === true
      && result.get("a") === false,
    `prompt example: the only solution is a = False, b = True, c = True | Got: ${result === null ? "null" : fmtMap(result)}`);

  const texts: string[] = [
    `(a OR a) AND (${n}a OR ${n}a)`,                                  // x and not x
    `(a OR b) AND (${n}a OR b) AND (a OR ${n}b) AND (${n}a OR ${n}b)`,
    "(a OR b)",
    `(${n}a OR b) AND (${n}b OR c) AND (${n}c OR ${n}a)`,
    `(a OR b) AND (${n}a OR c) AND (${n}b OR c) AND (${n}c OR ${n}a)`,
    `(${n}x OR y) AND (${n}y OR z) AND (${n}z OR ${n}x) AND (x OR x)`,
    `(a) AND (${n}a OR b) AND (${n}b OR c)`,
  ];
  const satisfiableExpected: boolean[] = [false, false, true, true, true, false, true];
  let testNumber = 2;
  for (let i = 0; i < texts.length; i++) {
    testNumber++;
    const parsed = parseFormula(texts[i]);
    const solved = solve2Sat(parsed);
    const ok = (solved === null) === (!satisfiableExpected[i]) && (solved === null || satisfies(parsed, solved))
      && satisfiableExpected[i] === isSatisfiableByBruteForce(parsed);
    check(testNumber, ok, `${texts[i]} | Satisfiable: ${satisfiableExpected[i]}, Got: ${solved === null ? "False" : fmtMap(solved)}`);
  }

  testNumber++;
  const empty = solve2Sat([]);
  check(testNumber, empty !== null && empty.size === 0,
    "an empty formula is trivially satisfied by the empty assignment");

  testNumber++;
  const parserOk = sameClauses(parseFormula("(NOT a OR !b) AND (~c or d)"), [["~a", "~b"], ["~c", "d"]])
    && sameClauses(parseFormula(`(${n}${n}a OR b)`), [["a", "b"]]);
  check(testNumber, parserOk, "the parser accepts NOT, !, ~ and the negation sign (case-insensitive OR/AND, double negation)");

  testNumber++;
  const accepted: string[] = [];
  for (const bad of ["", "(a OR b OR c)", "(a OR )", "(a AND)", "(a OR 3b)", "(a b)"]) {
    try {
      parseFormula(bad);
      accepted.push(bad);
    } catch (_e: unknown) {
      // rejected, as required
    }
  }
  check(testNumber, accepted.length === 0,
    `malformed formulas (3-literal clause, empty parts, bad names) raise an Error | Accepted: [${accepted.join(", ")}]`);

  testNumber++;
  const rng = mulberry32(141);
  let bad = 0;
  let satCount = 0;
  let unsatCount = 0;
  const signs = ["", "~"];
  const sizes = [1, 2, 2, 2];
  for (let round = 0; round < 3000; round++) {
    const vars = 1 + nextInt(rng, 6);
    const clauseList: string[][] = [];
    const count = nextInt(rng, 13);
    for (let c = 0; c < count; c++) {
      const literals: string[] = new Array<string>(sizes[nextInt(rng, sizes.length)]);
      for (let k = 0; k < literals.length; k++) {
        literals[k] = signs[nextInt(rng, 2)] + "v" + nextInt(rng, vars);
      }
      clauseList.push(literals);
    }
    const solved = solve2Sat(clauseList);
    const expected = isSatisfiableByBruteForce(clauseList);
    if (expected) {
      satCount++;
    } else {
      unsatCount++;
    }
    if ((solved !== null) !== expected || (solved !== null && !satisfies(clauseList, solved))) {
      bad++;
    }
  }
  check(testNumber, bad === 0 && satCount > 300 && unsatCount > 300,
    "3000 seeded random 2-CNF formulas: satisfiable exactly when brute force says so, and every assignment "
      + `returned really satisfies the formula (${satCount} satisfiable, ${unsatCount} not) | Bad: ${bad}`);

  testNumber++;
  const steps = 50_000;
  const chain: string[][] = [];                                  // x0 -> x1 -> ... -> x50000
  for (let i = 0; i < steps; i++) {
    chain.push([`~x${i}`, `x${i + 1}`]);
  }
  const forced: string[][] = [...chain];
  forced.push(["x0"]);
  const forcedResult = solve2Sat(forced);
  const contradictory: string[][] = [...forced];
  contradictory.push([`~x${steps}`]);
  const contradiction = solve2Sat(contradictory);
  let allTrue = forcedResult !== null;
  for (let i = 0; allTrue && i <= steps; i++) {
    allTrue = forcedResult!.get(`x${i}`) === true;
  }
  check(testNumber, allTrue && contradiction === null,
    "a 50000-step chain of implications (no recursion): x0 forces everything true, and adding 'not x50000' "
      + "makes it unsatisfiable");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
