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

export {};

class UnsupportedOperationError extends Error {}

// --- 1. Inheritance: a genuine, stable "is-a" ---

/** The parent declares the contract that every child must fulfil (area) and shares described(). */
abstract class Shape {
  constructor() {
    // `abstract` is erased at runtime, so the "cannot be instantiated" rule is enforced explicitly.
    if (new.target === Shape) {
      throw new TypeError("Shape is abstract and cannot be instantiated");
    }
  }

  abstract area(): number;

  described(): string {
    return `${this.constructor.name} with area ${this.area().toFixed(2)}`;
  }
}

class Circle extends Shape {
  private readonly radius: number;

  constructor(radius: number) {
    super();
    this.radius = radius;
  }

  override area(): number {
    return Math.PI * this.radius * this.radius;
  }
}

class Square extends Shape {
  private readonly side: number;

  constructor(side: number) {
    super();
    this.side = side;
  }

  override area(): number {
    return this.side * this.side;
  }
}

// --- 2. Inheritance used for reuse breaks the contract ---

class FlyingBird {
  fly(): string {
    return "flap flap";
  }
}

class Penguin extends FlyingBird {
  override fly(): string {
    // violates what callers expect of a FlyingBird
    throw new UnsupportedOperationError("penguins cannot fly");
  }
}

// --- 3. Composition: behaviours are parts that can be chosen and swapped ---

interface FlyBehavior {
  fly(): string;
}

interface SoundBehavior {
  sound(): string;
}

class FlyWithWings implements FlyBehavior {
  fly(): string {
    return "flap flap";
  }
}

class CannotFly implements FlyBehavior {
  fly(): string {
    return "stays on the ground";
  }
}

class Quack implements SoundBehavior {
  sound(): string {
    return "quack";
  }
}

class Squeak implements SoundBehavior {
  sound(): string {
    return "squeak";
  }
}

class Duck {
  private readonly name: string;
  private flying: FlyBehavior;
  private readonly noise: SoundBehavior;

  constructor(name: string, flying: FlyBehavior, sound: SoundBehavior) {
    this.name = name;
    this.flying = flying;
    this.noise = sound;
  }

  setFlying(flying: FlyBehavior): void {
    this.flying = flying;
  }

  getFlying(): FlyBehavior {
    return this.flying;
  }

  getNoise(): SoundBehavior {
    return this.noise;
  }

  perform(): string {
    return `${this.name}: ${this.flying.fly()}, ${this.noise.sound()}`;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function main(): void {
  const shapes: Shape[] = [new Circle(1), new Square(2)];
  const described: string[] = [];
  for (const shape of shapes) {
    described.push(shape.described());
  }
  check(1, sameList(described, ["Circle with area 3.14", "Square with area 4.00"]),
    `inheritance: Circle and Square are Shapes and reuse described() | Got: [${described.join(", ")}]`);

  // Python instantiates Shape and sees NotImplementedError; TypeScript erases `abstract` at runtime, so the
  // nearest runtime check is: Shape refuses direct instantiation and does not itself define area().
  let ok: boolean;
  try {
    ok = !Object.getOwnPropertyNames(Shape.prototype).includes("area")
      && Object.getOwnPropertyNames(Shape.prototype).includes("described");
    new (Shape as unknown as new () => Shape)();
    ok = false;
  } catch (expected: unknown) {
    // expected: abstract classes cannot be instantiated
    ok = ok! && expected instanceof TypeError;
  }
  check(2, ok, "the parent declares the contract that every child must fulfil (Shape is abstract, area() is abstract)");

  const birds: FlyingBird[] = [new FlyingBird(), new Penguin()];
  try {
    const results: string[] = [];
    for (const bird of birds) {
      results.push(bird.fly());
    }
    ok = false;
  } catch (expected: unknown) {
    ok = expected instanceof UnsupportedOperationError;
  }
  check(3, ok, "a wrong 'is-a': code that works for every FlyingBird breaks on Penguin (Liskov substitution violated)");

  const mallard = new Duck("mallard", new FlyWithWings(), new Quack());
  const rubber = new Duck("rubber duck", new CannotFly(), new Squeak());
  check(4, mallard.perform() === "mallard: flap flap, quack"
    && rubber.perform() === "rubber duck: stays on the ground, squeak",
  "composition: two ducks built from different parts, no class per combination");

  mallard.setFlying(new CannotFly());
  check(5, mallard.perform() === "mallard: stays on the ground, quack",
    "composition: a behaviour is swapped at run time (an injured mallard), impossible with a fixed subclass");

  const flyers: Array<() => FlyBehavior> = [() => new FlyWithWings(), () => new CannotFly()];
  const voices: Array<() => SoundBehavior> = [() => new Quack(), () => new Squeak()];
  const ducks: Duck[] = [];
  for (let i = 0; i < flyers.length; i++) {
    for (let j = 0; j < voices.length; j++) {
      ducks.push(new Duck(`d${i}${j}`, flyers[i](), voices[j]()));
    }
  }
  // A combination is the pair of part classes (constructors); a Map of Maps keys on class identity.
  const combinations = new Map<Function, Set<Function>>();
  for (const duck of ducks) {
    const flyClass = duck.getFlying().constructor;
    let voiceClasses = combinations.get(flyClass);
    if (voiceClasses === undefined) {
      voiceClasses = new Set<Function>();
      combinations.set(flyClass, voiceClasses);
    }
    voiceClasses.add(duck.getNoise().constructor);
  }
  let combinationCount = 0;
  for (const voiceClasses of combinations.values()) {
    combinationCount += voiceClasses.size;
  }
  const parts = flyers.length + voices.length;
  check(6, parts === 4 && combinationCount === 4,
    "2 flying parts x 2 sound parts: 4 classes cover all 4 combinations (with inheritance it would be 1 "
    + "class per combination, and the gap grows multiplicatively)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
