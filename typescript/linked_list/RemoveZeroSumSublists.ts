/*
 * This problem was asked by Amazon.
 *
 * Given a linked list, remove all consecutive nodes that sum to zero. Print
 * out the remaining nodes.
 *
 * For example, suppose you are given the input 3 -> 4 -> -7 -> 5 -> -6 -> 6.
 * In this case, you should first remove 3 -> 4 -> -7, then -6 -> 6, leaving
 * only 5
 */

export {};

/** Singly linked list node. (Java's long values are numbers here: all sums stay far below 2^53.) */
class ListNode {
  val: number;
  next: ListNode | null;

  constructor(val: number, next: ListNode | null = null) {
    this.val = val;
    this.next = next;
  }
}

function fromList(values: number[]): ListNode | null {
  let head: ListNode | null = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], head);
  }
  return head;
}

function toList(head: ListNode | null): number[] {
  const values: number[] = [];
  while (head !== null) {
    values.push(head.val);
    head = head.next;
  }
  return values;
}

/**
 * Prefix sums. If two positions of the list have the same running sum, the nodes between them add up to
 * zero and can be dropped. A dummy node in front stands for "sum 0 before the first element".
 * - Pass 1: walk the list and remember, for each running sum, the LAST node at which it occurs (later
 *   occurrences overwrite earlier ones).
 * - Pass 2: walk again; at each node, with running sum s, link it straight to the node AFTER the last node
 *   whose sum was s, which skips everything between.
 *
 * Taking the LAST occurrence removes the longest zero-sum stretch at once, which also swallows stretches that
 * only appear after other removals (3, 4, -7, 5, -6, 6 ends as just 5 in one sweep). Nodes that remain are
 * the original node objects, in their original order.
 *
 * The result contains no run of consecutive nodes that sums to zero. (When several different removal
 * orders are possible, the one chosen here is the leftmost-longest.) Running sums are exact as long as the
 * total of absolute values stays below 2^53.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function removeZeroSumSublists(head: ListNode | null): ListNode | null {
  const dummy = new ListNode(0, head);
  const lastWithSum = new Map<number, ListNode>();
  let running = 0;
  let node: ListNode | null = dummy;
  while (node !== null) {
    running += node.val;
    lastWithSum.set(running, node);
    node = node.next;
  }

  running = 0;
  node = dummy;
  while (node !== null) {
    running += node.val;
    node.next = (lastWithSum.get(running) as ListNode).next;
    node = node.next;
  }
  return dummy.next;
}

/** Text form of the remaining nodes: 'a -> b -> c', or '(empty)' if nothing is left. */
function remainingText(head: ListNode | null): string {
  const values = toList(head);
  if (values.length === 0) {
    return "(empty)";
  }
  return values.join(" -> ");
}

/** Prints the remaining nodes as 'a -> b -> c', or '(empty)' if nothing is left (output sink is injectable). */
function printRemaining(head: ListNode | null, log: (s: string) => void = (s) => console.log(s)): void {
  log(remainingText(head));
}

function hasZeroSumRun(values: number[]): boolean {
  for (let i = 0; i < values.length; i++) {
    let sum = 0;
    for (let j = i; j < values.length; j++) {
      sum += values[j];
      if (sum === 0) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Independent oracle: every list that can be reached by repeatedly deleting some consecutive run that sums to
 * zero, until no such run remains. (Different deletion orders can end in different lists.)
 * Returned as a map keyed by the comma-joined list.
 */
function reachableResults(values: number[]): Map<string, number[]> {
  const seen = new Set<string>();
  const finals = new Map<string, number[]>();
  const stack: number[][] = [[...values]];
  while (stack.length > 0) {
    const current = stack.pop() as number[];
    const key = current.join(",");
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    let anyMove = false;
    for (let i = 0; i < current.length; i++) {
      let sum = 0;
      for (let j = i; j < current.length; j++) {
        sum += current[j];
        if (sum === 0) {
          anyMove = true;
          stack.push([...current.slice(0, i), ...current.slice(j + 1)]);
        }
      }
    }
    if (!anyMove) {
      finals.set(key, current);
    }
  }
  return finals;
}

// --- Test Suite ---

// Small seeded PRNG (the stream differs from java.util.Random).
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function fmt(values: number[]): string {
  return "[" + values.join(", ") + "]";
}

function sameArray(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const first = toList(removeZeroSumSublists(fromList([3, 4, -7, 5, -6, 6])));
  check(1, sameArray(first, [5]), `prompt example | Expected: [5], Got: ${fmt(first)}`);

  const inputs: number[][] = [
    [], [0], [1], [1, -1], [1, 2, 3], [1, 2, -3, 3, 1], [1, 2, 3, -3, 4], [1, 2, 3, -3, -2], [0, 0, 0],
    [5, -5, 7, -7, 9],
  ];
  const expecteds: number[][] = [
    [], [], [1], [], [1, 2, 3], [3, 1], [1, 2, 4], [1], [], [9],
  ];
  let number = 1;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = toList(removeZeroSumSublists(fromList(inputs[i])));
    const ok = sameArray(result, expecteds[i]) && reachableResults(inputs[i]).has(result.join(","));
    check(number, ok, `${fmt(inputs[i])} | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`);
  }

  number++;
  let printed = "";
  const capture = (s: string): void => {
    printed += s + "\n";
  };
  printRemaining(removeZeroSumSublists(fromList([3, 4, -7, 5, -6, 6, 2])), capture);
  printRemaining(removeZeroSumSublists(fromList([1, -1])), capture);
  check(number, printed === "5 -> 2\n(empty)\n", `the remaining nodes are printed with arrows | Got: "${printed.replaceAll("\n", "\\n")}"`);

  number++;
  const head = fromList([1, 2, -3, 4, 5]);
  const nodes: ListNode[] = [];
  for (let walker = head; walker !== null; walker = walker.next) {
    nodes.push(walker);
  }
  let kept = removeZeroSumSublists(head);
  const keptNodes: ListNode[] = [];
  for (; kept !== null; kept = kept.next) {
    keptNodes.push(kept);
  }
  check(
    number,
    keptNodes.length === 2 && keptNodes[0] === nodes[3] && keptNodes[1] === nodes[4],
    "the surviving nodes are the original node objects, in order",
  );

  number++;
  const rng = mulberry32(120);
  const bad: number[][] = [];
  let shrunk = 0;
  for (let round = 0; round < 1500; round++) {
    const values: number[] = new Array<number>(nextInt(rng, 10)).fill(0);
    for (let i = 0; i < values.length; i++) {
      values[i] = nextInt(rng, 7) - 3;
    }
    const result = toList(removeZeroSumSublists(fromList(values)));
    if (result.length < values.length) {
      shrunk++;
    }
    if (hasZeroSumRun(result) || !reachableResults(values).has(result.join(","))) {
      bad.push(values);
    }
  }
  check(
    number,
    bad.length === 0 && shrunk > 300,
    `1500 seeded random lists: no zero-sum run remains, and the result is one a sequence of removals can reach (${shrunk} lists shrank) | Bad: [${bad.slice(0, 2).map(fmt).join(", ")}]`,
  );

  number++;
  const bigValues: number[] = new Array<number>(100001).fill(0);
  for (let i = 0; i < 50000; i++) {
    bigValues[i] = 1;
    bigValues[50000 + i] = -1;
  }
  bigValues[100000] = 7;
  check(number, sameArray(toList(removeZeroSumSublists(fromList(bigValues))), [7]), "100001 nodes handled without recursion");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
