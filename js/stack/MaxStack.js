/*
 * This problem was asked by Amazon.
 *
 * Implement a stack that has the following methods:
 *
 * push(val), which pushes an element onto the stack
 * pop(), which pops off and returns the topmost element of the stack. If
 *     there are no elements in the stack, then it should throw an error or
 *     return null.
 * max(), which returns the maximum value in the stack currently. If there
 *     are no elements in the stack, then it should throw an error or return
 *     null.
 *
 * Each method should run in constant time.
 */

"use strict";

/**
 * A stack with O(1) push, pop and max. Elements must be mutually comparable (numbers or strings, compared with
 * < and >) and non-null. Like the Python original, pop() and max() return null on an empty stack.
 */
class MaxStack {
  constructor() {
    this.stack = [];
    // Parallel stack: maxStack[i] is the max of stack[0..i], so its top is always the current overall max
    // without ever rescanning.
    this.maxStack = [];
  }

  /**
   * Pushes val; the parallel stack records the larger of val and the previous maximum.
   *
   * Time Complexity: O(1) amortized
   */
  push(val) {
    this.stack.push(val);
    let currentMax = val;
    if (this.maxStack.length > 0) {
      const previous = this.maxStack[this.maxStack.length - 1];
      if (previous > val) {
        currentMax = previous;
      }
    }
    this.maxStack.push(currentMax);
  }

  /**
   * Removes and returns the top element, or null if the stack is empty.
   *
   * Time Complexity: O(1)
   */
  pop() {
    if (this.stack.length === 0) {
      return null;
    }
    this.maxStack.pop();
    return this.stack.pop();
  }

  /**
   * Returns the maximum element currently in the stack, or null if it is empty.
   *
   * Time Complexity: O(1)
   */
  max() {
    if (this.maxStack.length === 0) {
      return null;
    }
    return this.maxStack[this.maxStack.length - 1];
  }
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function checkEquals(number, result, expected) {
  check(number, Object.is(result, expected), `Expected: ${expected}, Got: ${result}`);
}

function runTests() {
  const stack = new MaxStack();

  checkEquals(1, stack.max(), null); // empty stack

  stack.push(3);
  checkEquals(2, stack.max(), 3);

  stack.push(1);
  checkEquals(3, stack.max(), 3);

  stack.push(5);
  checkEquals(4, stack.max(), 5);

  checkEquals(5, stack.pop(), 5);
  checkEquals(6, stack.max(), 3); // max reverts after popping the 5

  stack.push(5);
  stack.push(5);
  checkEquals(7, stack.max(), 5);
  checkEquals(8, stack.pop(), 5);
  checkEquals(9, stack.max(), 5); // duplicate max still present

  checkEquals(10, stack.pop(), 5);
  checkEquals(11, stack.pop(), 1);
  checkEquals(12, stack.max(), 3);
  checkEquals(13, stack.pop(), 3);
  checkEquals(14, stack.pop(), null); // popping an empty stack
  checkEquals(15, stack.max(), null); // empty again

  if (failures > 0) process.exitCode = 1;
}

runTests();
