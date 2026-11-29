/*
 * This problem was asked by Uber.
 *
 * A rule looks like this:
 *
 * A NE B
 *
 * This means this means point A is located northeast of point B.
 *
 * A SW C
 *
 * means that A is southwest of C.
 *
 * Given a list of rules, check if the sum of the rules validate. For
 * example:
 *
 * A N B
 * B NE C
 * C N A
 *
 * does not validate, since A cannot be both north and south of C.
 *
 * A NW B
 * A N B
 *
 * is considered valid.
 */

export {};

/** Thrown for an unknown direction name (Java: NoSuchElementException). */
class NoSuchElementError extends Error {}

/** One rule "a direction b": point a lies in the given compass direction (N, S, E, W, NE, NW, SE, SW) of b. */
class Rule<P> {
  readonly a: P;
  readonly direction: string;
  readonly b: P;

  constructor(a: P, direction: string, b: P) {
    this.a = a;
    this.direction = direction;
    this.b = b;
  }

  toString(): string {
    return `(${String(this.a)}, ${this.direction}, ${String(this.b)})`;
  }
}

/** (dy, dx) per direction: +1 means "greater than" on that axis, -1 "less than", 0 unconstrained. */
const DIRECTION_DELTAS: ReadonlyMap<string, readonly [number, number]> = new Map<string, readonly [number, number]>([
  ["N", [1, 0]],
  ["S", [-1, 0]],
  ["E", [0, 1]],
  ["W", [0, -1]],
  ["NE", [1, 1]],
  ["NW", [1, -1]],
  ["SE", [-1, 1]],
  ["SW", [-1, -1]],
]);

function addNode<P>(graph: Map<P, P[]>, u: P): P[] {
  let list = graph.get(u);
  if (list === undefined) {
    list = [];
    graph.set(u, list);
  }
  return list;
}

function addEdge<P>(graph: Map<P, P[]>, u: P, v: P): void {
  addNode(graph, u).push(v);
  addNode(graph, v);
}

/** Colour-based depth-first cycle detection, iterative so very long chains cannot overflow the stack. */
function hasCycle<P>(graph: Map<P, P[]>): boolean {
  const white = 0;
  const gray = 1;
  const black = 2;
  const color = new Map<P, number>();
  for (const node of graph.keys()) {
    color.set(node, white);
  }
  for (const root of graph.keys()) {
    if (color.get(root) !== white) {
      continue;
    }
    // Each frame is a node plus the index of its next unvisited neighbour (an explicit iterator).
    const nodes: P[] = [];
    const positions: number[] = [];
    color.set(root, gray);
    nodes.push(root);
    positions.push(0);
    while (nodes.length > 0) {
      const top = nodes.length - 1;
      const neighbours = graph.get(nodes[top]) as P[];
      if (positions[top] < neighbours.length) {
        const neighbor = neighbours[positions[top]++];
        const c = color.get(neighbor) as number;
        if (c === gray) {
          return true;
        }
        if (c === white) {
          color.set(neighbor, gray);
          nodes.push(neighbor);
          positions.push(0);
        }
      } else {
        color.set(nodes.pop() as P, black);
        positions.pop();
      }
    }
  }
  return false;
}

/**
 * Each rule "A dir B" implies strict-inequality constraints on A and B's (unknown) coordinates along one or
 * both axes -- e.g. "N" means A.y > B.y, "NE" means both A.y > B.y and A.x > B.x. Model each axis as its
 * own directed "greater than" graph (edge u -> v means u > v on that axis) and add the implied edge(s) for
 * every rule. The rules are jointly satisfiable (some assignment of coordinates exists) exactly when neither
 * graph has a cycle -- a cycle would require some point to be strictly greater than itself. An unknown
 * direction name throws NoSuchElementError (Python: KeyError).
 *
 * Time Complexity: O(n + m), where n is the number of points and m the number of rules
 * Space Complexity: O(n + m)
 */
function rulesAreValid<P>(rules: readonly Rule<P>[]): boolean {
  const yGraph = new Map<P, P[]>();
  const xGraph = new Map<P, P[]>();

  for (const rule of rules) {
    const delta = DIRECTION_DELTAS.get(rule.direction);
    if (delta === undefined) {
      throw new NoSuchElementError(`unknown direction: ${rule.direction}`);
    }
    const a = rule.a;
    const b = rule.b;
    const dy = delta[0];
    const dx = delta[1];
    if (dy === 1) {
      addEdge(yGraph, a, b);
    } else if (dy === -1) {
      addEdge(yGraph, b, a);
    } else {
      addNode(yGraph, a);
      addNode(yGraph, b);
    }

    if (dx === 1) {
      addEdge(xGraph, a, b);
    } else if (dx === -1) {
      addEdge(xGraph, b, a);
    } else {
      addNode(xGraph, a);
      addNode(xGraph, b);
    }
  }

  return !hasCycle(yGraph) && !hasCycle(xGraph);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function r(a: string, direction: string, b: string): Rule<string> {
  return new Rule<string>(a, direction, b);
}

/** Java-style List.toString(): [a, b]. */
function fmt(list: readonly unknown[]): string {
  return `[${list.map(String).join(", ")}]`;
}

function main(): void {
  const ruleSets: Array<Array<Rule<string>>> = [
    [r("A", "N", "B"), r("B", "NE", "C"), r("C", "N", "A")],
    [r("A", "NW", "B"), r("A", "N", "B")],
    [r("A", "N", "B"), r("A", "N", "B")],        // duplicate rule, no contradiction
    [r("A", "N", "B"), r("B", "N", "A")],        // direct 2-cycle: A>B and B>A on the y-axis
    [r("A", "E", "B"), r("B", "E", "C")],        // transitive chain, no contradiction
    [],                                          // no rules at all
  ];
  const expected: boolean[] = [false, true, true, false, true, true];
  for (let i = 0; i < ruleSets.length; i++) {
    const result = rulesAreValid(ruleSets[i]);
    check(i + 1, result === expected[i], `rules=${fmt(ruleSets[i])} | Expected: ${expected[i]}, Got: ${result}`);
  }

  // Extra checks.
  let number = ruleSets.length;

  number++;
  check(number, rulesAreValid([r("A", "N", "B"), r("B", "E", "A")])
      && !rulesAreValid([r("A", "NE", "B"), r("B", "NW", "A")]),
    "the two axes are independent: A N B + B E A is fine, A NE B + B NW A contradicts on the y-axis");

  number++;
  check(number, !rulesAreValid([r("A", "N", "A")]) && !rulesAreValid([r("A", "SW", "B"), r("B", "SW", "A")]),
    "a point north of itself, and mutual southwest rules, are contradictions");

  number++;
  let threw = false;
  try {
    rulesAreValid([r("A", "UP", "B")]);
  } catch (e: unknown) {
    threw = e instanceof NoSuchElementError;
  }
  check(number, threw, "an unknown direction name throws NoSuchElementException");

  number++;
  const chain: Array<Rule<number>> = [];
  for (let i = 0; i < 100_000; i++) {
    chain.push(new Rule<number>(i, "N", i + 1));
  }
  const chainValid = rulesAreValid(chain);
  chain.push(new Rule<number>(100_000, "N", 0));
  check(number, chainValid && !rulesAreValid(chain), "a 100000-rule chain is valid, and closing it into a ring is not (no recursion)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
