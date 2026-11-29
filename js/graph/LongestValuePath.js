/*
 * This problem was asked by Google.
 *
 * In a directed graph, each node is assigned an uppercase letter. We define
 * a path's value as the number of most frequently-occurring letter along
 * that path. For example, if a path in the graph goes through "ABACA", the
 * value of the path is 3, since there are 3 occurrences of 'A' on the
 * path.
 *
 * Given a graph with n nodes and m directed edges, return the largest
 * value path of the graph. If the largest value is infinite, then return
 * null.
 *
 * The graph is represented with a string and an edge list. The i-th
 * character represents the uppercase letter of the i-th node. Each tuple
 * in the edge list (i, j) means there is a directed edge from the i-th
 * node to the j-th node. Self-edges are possible, as well as multi-edges.
 *
 * For example, the following input graph:
 *
 * ABACA
 * [(0, 1),
 *  (0, 2),
 *  (2, 3),
 *  (3, 4)]
 *
 * Would have maximum value 3 using the path of vertices [0, 2, 3, 4],
 * (A, A, C, A).
 *
 * The following input graph:
 *
 * A
 * [(0, 0)]
 *
 * Should return null, since we have an infinite loop.
 *
 * (In JavaScript the edge list is an array of [i, j] pairs and the result is a Number, null meaning infinite.)
 */

"use strict";

/**
 * If the graph has any cycle reachable in a path, the path can loop around it forever, driving the value to
 * infinity -- detect that via Kahn's topological sort (in-degree counted per edge occurrence, since multi-edges
 * are allowed): if topological order can't include every node, a cycle exists, so return null.
 *
 * Otherwise, process nodes in topological order with a DP table dp[node][letter] = the maximum count
 * of letter along any path ending at node. Every node starts with a floor of 1 for its own
 * letter (the trivial length-1 path). Each outgoing edge u -> v merges ALL 26 of u's letter counts
 * into v, not just the one matching v's own letter -- every other letter's running count must also carry
 * forward unchanged, since a later node further down the path could match any of them. Only the component
 * matching v's own letter gets the extra +1 for visiting v. The answer is the max single count over every
 * node/letter pair.
 *
 * Letters must be 'A'..'Z'; edge endpoints must be valid node indexes.
 *
 * Time Complexity: O((n + m) * 26)
 * Space Complexity: O(n * 26)
 */
function largestValuePath(letters, edges) {
  const n = letters.length;
  const adjacency = Array.from({ length: n }, () => []);
  const inDegree = new Array(n).fill(0);
  for (const edge of edges) {
    adjacency[edge[0]].push(edge[1]);
    inDegree[edge[1]]++;
  }

  const A = "A".charCodeAt(0);
  const dp = Array.from({ length: n }, () => new Array(26).fill(0));
  for (let node = 0; node < n; node++) {
    dp[node][letters.charCodeAt(node) - A] = 1;
  }

  const queue = [];
  let head = 0;
  for (let node = 0; node < n; node++) {
    if (inDegree[node] === 0) {
      queue.push(node);
    }
  }
  let visitedCount = 0;
  let best = 0;

  while (head < queue.length) {
    const node = queue[head++];
    visitedCount++;
    for (const count of dp[node]) {
      best = Math.max(best, count);
    }

    for (const neighbor of adjacency[node]) {
      const neighborLetterIndex = letters.charCodeAt(neighbor) - A;
      for (let letterIndex = 0; letterIndex < 26; letterIndex++) {
        const bonus = letterIndex === neighborLetterIndex ? 1 : 0;
        const candidate = dp[node][letterIndex] + bonus;
        if (candidate > dp[neighbor][letterIndex]) {
          dp[neighbor][letterIndex] = candidate;
        }
      }
      inDegree[neighbor]--;
      if (inDegree[neighbor] === 0) {
        queue.push(neighbor);
      }
    }
  }

  if (visitedCount !== n) {
    return null;   // a cycle exists -- value is unbounded
  }
  return best;
}

/** Formats nested arrays like Java's Arrays.deepToString. */
function fmt(x) {
  if (Array.isArray(x)) return "[" + x.map(fmt).join(", ") + "]";
  return String(x);
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const lettersList = ["ABACA", "A", "A",
    // Multi-edge between 0 and 1, then 1->2. The duplicate (0,1) edge contributes nothing extra to the
    // *answer* (path value is still 2, from "AAB"'s two A's) but it does need to decrement inDegree[1]
    // exactly as many times as it was counted when building inDegree -- an implementation that de-dupes
    // the adjacency list while still counting in-degree per raw edge occurrence (or vice versa) returns
    // null here instead of 2.
    "AAB", "AAB"];
  const edgeLists = [
    [[0, 1], [0, 2], [2, 3], [3, 4]],
    [[0, 0]],                                  // self-edge -> infinite loop
    [],                                        // single isolated node
    [[0, 1], [0, 1], [1, 2]],
    [[0, 1], [1, 2], [2, 0]],                  // 3-cycle -> infinite loop
  ];
  const expecteds = [3, null, 1, 2, null];
  for (let i = 0; i < lettersList.length; i++) {
    const result = largestValuePath(lettersList[i], edgeLists[i]);
    check(i + 1, result === expecteds[i], "letters=\"" + lettersList[i] + "\", edges="
      + fmt(edgeLists[i]) + " | Expected: " + expecteds[i] + ", Got: " + result);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
