/*
 * This problem was asked by Google.
 *
 * Explain the difference between composition and inheritance. In which cases would you use each?
 *
 * This is a conceptual question, so the "solution" is the explanation below plus runnable
 * examples whose behaviour the tests check.
 *
 * THE EXPLANATION
 * Inheritance models "is-a": a subclass IS a more specific kind of its parent, gets
 * all of the parent's behaviour for free and can override parts of it. A Dog is an
 * Animal.
 * Composition models "has-a" (or "uses-a"): an object is built from other objects
 * and delegates work to them. A Car has an Engine; a Duck has a way of flying.
 *
 * Trade-offs
 *   - Inheritance is fixed at class-definition time, couples the subclass tightly to
 *     its parent's internals (change the parent and every child may break: the
 *     "fragile base class" problem), and a single hierarchy cannot express several
 *     independent variations without an explosion of classes.
 *   - Composition is chosen at run time (parts can be swapped), couples objects only
 *     through small interfaces, and combines freely: N behaviours x M behaviours
 *     need N + M classes, not N x M.
 *
 * When to use which
 *   - Use inheritance when the relationship is a true, stable "is-a" that honours
 *     the parent's contract everywhere (Liskov substitution), you want polymorphism
 *     through a shared type, and the parent was designed to be extended.
 *   - Use composition when you just want to reuse behaviour, when behaviour must
 *     vary or change at run time, when there are several independent axes of
 *     variation, or when the "is-a" is doubtful. The common advice is "favour
 *     composition over inheritance", keeping inheritance for shallow, genuine
 *     taxonomies and interfaces.
 *
 * THE EXAMPLES
 * 1. Inheritance done right: Shape -> Circle / Square sharing a described() method.
 * 2. Inheritance going wrong: a Penguin that "is a" FlyingBird must refuse to fly.
 * 3. Composition: a Duck that HAS a flying behaviour and a quacking behaviour, which
 *    can be swapped while the program runs.
 */

"use strict";

// --- 1. Inheritance: a genuine, stable "is-a" ---

/** The parent declares the contract that every child must fulfil (area) and shares described(). */
class Shape {
  constructor() {
    if (new.target === Shape) {
      throw new TypeError("Shape is abstract and cannot be instantiated");
    }
  }

  /** Abstract: every child must override. */
  area() {
    throw new Error("not implemented");
  }

  described() {
    return `${this.constructor.name} with area ${this.area().toFixed(2)}`;
  }
}

class Circle extends Shape {
  constructor(radius) {
    super();
    this.radius = radius;
  }

  area() {
    return Math.PI * this.radius * this.radius;
  }
}

class Square extends Shape {
  constructor(side) {
    super();
    this.side = side;
  }

  area() {
    return this.side * this.side;
  }
}

// --- 2. Inheritance used for reuse breaks the contract ---

class FlyingBird {
  fly() {
    return "flap flap";
  }
}

class Penguin extends FlyingBird {
  fly() {
    // violates what callers expect of a FlyingBird
    throw new Error("penguins cannot fly");
  }
}

// --- 3. Composition: behaviours are parts that can be chosen and swapped ---
// FlyBehavior is any object with fly(); SoundBehavior is any object with sound().

class FlyWithWings {
  fly() {
    return "flap flap";
  }
}

class CannotFly {
  fly() {
    return "stays on the ground";
  }
}

class Quack {
  sound() {
    return "quack";
  }
}

class Squeak {
  sound() {
    return "squeak";
  }
}

class Duck {
  constructor(name, flying, sound) {
    this.name = name;
    this.flying = flying;
    this.noise = sound;
  }

  setFlying(flying) {
    this.flying = flying;
  }

  getFlying() {
    return this.flying;
  }

  getNoise() {
    return this.noise;
  }

  perform() {
    return `${this.name}: ${this.flying.fly()}, ${this.noise.sound()}`;
  }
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

function runTests() {
  const shapes = [new Circle(1), new Square(2)];
  const described = shapes.map((shape) => shape.described());
  check(
    1,
    described.length === 2 && described[0] === "Circle with area 3.14" && described[1] === "Square with area 4.00",
    `inheritance: Circle and Square are Shapes and reuse described() | Got: [${described.join(", ")}]`,
  );

  // Java checks the abstract modifiers through reflection; in JS the abstract contract is enforced at run time:
  // Shape cannot be instantiated and its area() has no implementation.
  const ok2 = throwsError(() => new Shape(), TypeError) && throwsError(() => Shape.prototype.area.call({}), Error);
  check(
    2,
    ok2,
    "the parent declares the contract that every child must fulfil (Shape is abstract, area() is abstract)",
  );

  const birds = [new FlyingBird(), new Penguin()];
  const ok3 = throwsError(() => {
    const results = [];
    for (const bird of birds) {
      results.push(bird.fly());
    }
  }, Error);
  check(
    3,
    ok3,
    "a wrong 'is-a': code that works for every FlyingBird breaks on Penguin (Liskov substitution violated)",
  );

  const mallard = new Duck("mallard", new FlyWithWings(), new Quack());
  const rubber = new Duck("rubber duck", new CannotFly(), new Squeak());
  check(
    4,
    mallard.perform() === "mallard: flap flap, quack" && rubber.perform() === "rubber duck: stays on the ground, squeak",
    "composition: two ducks built from different parts, no class per combination",
  );

  mallard.setFlying(new CannotFly());
  check(
    5,
    mallard.perform() === "mallard: stays on the ground, quack",
    "composition: a behaviour is swapped at run time (an injured mallard), impossible with a fixed subclass",
  );

  const flyers = [() => new FlyWithWings(), () => new CannotFly()];
  const voices = [() => new Quack(), () => new Squeak()];
  const ducks = [];
  for (let i = 0; i < flyers.length; i++) {
    for (let j = 0; j < voices.length; j++) {
      ducks.push(new Duck(`d${i}${j}`, flyers[i](), voices[j]()));
    }
  }
  const combinations = new Set();
  for (const duck of ducks) {
    combinations.add(`${duck.getFlying().constructor.name}|${duck.getNoise().constructor.name}`);
  }
  const parts = flyers.length + voices.length;
  check(
    6,
    parts === 4 && combinations.size === 4,
    "2 flying parts x 2 sound parts: 4 classes cover all 4 combinations (with inheritance it would be 1 " +
      "class per combination, and the gap grows multiplicatively)",
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
