/*
 * This problem was asked by Microsoft.
 *
 * Describe and give an example of each of the following types of
 * polymorphism:
 *
 * - Ad-hoc polymorphism
 * - Parametric polymorphism
 * - Subtype polymorphism
 *
 * This is a conceptual question, so the "solution" is three short, runnable
 * demonstrations whose behaviour the tests check -- the descriptions live
 * in each section's comment.
 */

"use strict";

// ---------------------------------------------------------------------------
// 1. Ad-hoc polymorphism (overloading)
//
// One name, several *unrelated* implementations, chosen by the argument's
// type. Nothing connects the implementations except the name; each type
// gets behaviour written specifically for it, and unsupported types can
// simply have none (or a default). (Python picks the implementation at run
// time with functools.singledispatch; Java overloads are resolved by the
// compiler from the static type, with describe(Object) as the default. JS has
// no overloading, so describe() picks the implementation at run time from the
// argument's type, like singledispatch, with the generic branch as the default.)
// ---------------------------------------------------------------------------

function describe(value) {
  if (Number.isInteger(value)) {
    return `the integer ${value}`;
  }
  if (typeof value === "string") {
    return `the string '${value}' of length ${value.length}`;
  }
  if (Array.isArray(value)) {
    return `a list of ${value.length} items`;
  }
  return `something else: ${value}`;
}

// ---------------------------------------------------------------------------
// 2. Parametric polymorphism (generics)
//
// ONE implementation that works identically for every type, because it
// never inspects the element type -- the type is a parameter (T). first()
// and Box below contain no type-specific code at all.
// ---------------------------------------------------------------------------

/** First element of the list (RangeError when empty, like Python's IndexError). */
function first(items) {
  if (items.length === 0) {
    throw new RangeError("Index 0 out of bounds for length 0");
  }
  return items[0];
}

class Box {
  constructor(content) {
    this.content = content;
  }

  map(fn) {
    return new Box(fn(this.content));
  }
}

// ---------------------------------------------------------------------------
// 3. Subtype polymorphism (inheritance / interface polymorphism)
//
// Code written against a base type works with any subtype, and each
// subtype supplies its own behaviour for the shared method; which one
// runs is decided at run time by the object's actual class.
// ---------------------------------------------------------------------------

/** The base type only declares the interface: speak() throws, like Python's NotImplementedError. */
class Animal {
  speak() {
    throw new Error("not implemented");
  }
}

class Dog extends Animal {
  speak() {
    return "Woof";
  }
}

class Cat extends Animal {
  speak() {
    return "Meow";
  }
}

function chorus(animals) {
  const sounds = [];
  for (const animal of animals) {
    if (!(animal instanceof Animal)) {
      throw new TypeError("not an Animal");
    }
    sounds.push(animal.speak());
  }
  return sounds;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** True if fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function runTests() {
  // Ad-hoc: different type -> different, independently written behaviour.
  const results = [describe(7), describe("hey"), describe([1, 2, 3]), describe(2.5)];
  const expected = ["the integer 7", "the string 'hey' of length 3", "a list of 3 items", "something else: 2.5"];
  check(1, arraysEqual(results, expected), `ad-hoc: overloading picks an implementation per type | Got: [${results.join(", ")}]`);

  // Parametric: the same method, unchanged, works for any element type and hands back exactly what it was given.
  const sentinel = {};
  const ok2 =
    first([1, 2]) === 1 &&
    first(["x", "y", "z"]) === "x" &&
    first([null, 1]) === null &&
    first([sentinel]) === sentinel;
  check(2, ok2, "parametric: first() is one implementation for ints, chars, null, arbitrary objects");

  const boxed = new Box(3).map((n) => n * 2).map(String);
  const ok3 = boxed.content === "6" && new Box([1]).map((list) => list.length).content === 1;
  check(3, ok3, `parametric: Box<T> holds and maps any type | Got: '${boxed.content}'`);

  // Subtype: one call site, behaviour decided by the runtime class.
  const animals = [new Dog(), new Cat(), new Dog()];
  const sounds = chorus(animals);
  check(4, arraysEqual(sounds, ["Woof", "Meow", "Woof"]), `subtype: chorus() works on any Animal | Got: [${sounds.join(", ")}]`);

  const ok5 =
    animals.every((a) => a instanceof Animal) &&
    Object.hasOwn(Dog.prototype, "speak") &&
    Object.hasOwn(Cat.prototype, "speak") &&
    Dog.prototype.speak !== Cat.prototype.speak;
  check(5, ok5, "subtype: Dog and Cat are Animals with their own speak()");

  if (throwsError(() => new Animal().speak(), Error)) {
    check(6, true, "the base type only declares the interface (speak throws an Error, like UnsupportedOperationException)");
  } else {
    check(6, false, "base class speak() | Expected: Error, Got: no exception");
  }

  // Contrast: ad-hoc dispatch has no common supertype requirement, while subtype dispatch does. JS has no static
  // types, so passing a non-Animal fails at run time (TypeError, the analogue of Java's ClassCastException).
  if (throwsError(() => chorus([{}]), TypeError)) {
    check(7, true, "subtype polymorphism needs the shared interface; ad-hoc (describe) accepted any type");
  } else {
    check(7, false, "non-Animal passed to chorus | Expected: TypeError, Got: no exception");
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
