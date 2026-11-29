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

export {};

// ---------------------------------------------------------------------------
// 1. Ad-hoc polymorphism (overloading)
//
// One name, several *unrelated* implementations, chosen by the argument's
// type. Nothing connects the implementations except the name; each type
// gets behaviour written specifically for it, and unsupported types can
// simply have none (or a default). (Python picks the implementation at run
// time with functools.singledispatch; Java overloads are resolved by the
// compiler from the static type, with describe(Object) as the default. TypeScript
// types are erased, so the overload signatures below are only for the type
// checker and the implementation dispatches on the runtime type, like singledispatch.)
// ---------------------------------------------------------------------------

function describe(value: number): string;
function describe(value: string): string;
function describe(value: readonly unknown[]): string;
function describe(value: unknown): string;
function describe(value: unknown): string {
  if (typeof value === "number" && Number.isInteger(value)) {
    return `the integer ${value}`;
  }
  if (typeof value === "string") {
    return `the string '${value}' of length ${value.length}`;
  }
  if (Array.isArray(value)) {
    return `a list of ${value.length} items`;
  }
  return `something else: ${String(value)}`;
}

// ---------------------------------------------------------------------------
// 2. Parametric polymorphism (generics)
//
// ONE implementation that works identically for every type, because it
// never inspects the element type -- the type is a parameter (T). first()
// and Box below contain no type-specific code at all.
// ---------------------------------------------------------------------------

/** First element of the list (RangeError when empty, like Java's IndexOutOfBoundsException / Python's IndexError). */
function first<T>(items: readonly T[]): T {
  if (items.length === 0) {
    throw new RangeError("Index 0 out of bounds for length 0");
  }
  return items[0] as T;
}

class Box<T> {
  readonly content: T;

  constructor(content: T) {
    this.content = content;
  }

  map<R>(fn: (value: T) => R): Box<R> {
    return new Box<R>(fn(this.content));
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
  speak(): string {
    throw new Error("not implemented"); // Java's UnsupportedOperationException
  }
}

class Dog extends Animal {
  override speak(): string {
    return "Woof";
  }
}

class Cat extends Animal {
  override speak(): string {
    return "Meow";
  }
}

/** Java's ClassCastException: the checked cast to Animal that fails at run time. */
class ClassCastError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ClassCastError";
  }
}

function chorus(animals: readonly Animal[]): string[] {
  const sounds: string[] = [];
  for (const animal of animals) {
    if (!(animal instanceof Animal)) {
      throw new ClassCastError("object cannot be cast to Animal"); // what Java does on the implicit cast
    }
    sounds.push(animal.speak());
  }
  return sounds;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List.toString() style. */
function fmt(items: readonly unknown[]): string {
  return "[" + items.map(String).join(", ") + "]";
}

function sameList(a: readonly unknown[], b: readonly unknown[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function main(): void {
  // Ad-hoc: different type -> different, independently written behaviour.
  const results = [describe(7), describe("hey"), describe([1, 2, 3]), describe(2.5)];
  const expected = ["the integer 7", "the string 'hey' of length 3", "a list of 3 items", "something else: 2.5"];
  check(1, sameList(results, expected), `ad-hoc: overloading picks an implementation per type | Got: ${fmt(results)}`);

  // Parametric: the same method, unchanged, works for any element type and hands back exactly what it was given.
  const sentinel = {};
  let ok =
    first([1, 2]) === 1 && first(["x", "y", "z"]) === "x" && first([null, 1]) === null && first([sentinel]) === sentinel;
  check(2, ok, "parametric: first() is one implementation for ints, chars, null, arbitrary objects");

  const boxed: Box<string> = new Box(3).map((n) => n * 2).map(String);
  ok = boxed.content === "6" && new Box([1]).map((list) => list.length).content === 1;
  check(3, ok, `parametric: Box<T> holds and maps any type | Got: '${boxed.content}'`);

  // Subtype: one call site, behaviour decided by the runtime class.
  const animals: Animal[] = [new Dog(), new Cat(), new Dog()];
  const sounds = chorus(animals);
  check(4, sameList(sounds, ["Woof", "Meow", "Woof"]), `subtype: chorus() works on any Animal | Got: ${fmt(sounds)}`);

  // Dog.class.getMethod("speak").getDeclaringClass() -> own (non-inherited) speak on each prototype
  ok =
    animals.every((a) => a instanceof Animal) &&
    Object.hasOwn(Dog.prototype, "speak") &&
    Object.hasOwn(Cat.prototype, "speak") &&
    Dog.prototype.speak !== Cat.prototype.speak;
  check(5, ok, "subtype: Dog and Cat are Animals with their own speak()");

  try {
    new Animal().speak();
    check(6, false, "base class speak() | Expected: UnsupportedOperationException, Got: no exception");
  } catch (e: unknown) {
    check(6, e instanceof Error, "the base type only declares the interface (speak throws UnsupportedOperationException)");
  }

  // Contrast: ad-hoc dispatch has no common supertype requirement, while subtype dispatch does. TypeScript rejects a
  // non-Animal at compile time; a deliberately polluted array shows the runtime failure.
  try {
    const plain: unknown[] = [{}];
    chorus(plain as Animal[]);
    check(7, false, "non-Animal passed to chorus | Expected: ClassCastException, Got: no exception");
  } catch (e: unknown) {
    check(7, e instanceof ClassCastError, "subtype polymorphism needs the shared interface; ad-hoc (describe) accepted any type");
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
