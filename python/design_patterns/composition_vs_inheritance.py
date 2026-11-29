"""
This problem was asked by Google.

Explain the difference between composition and inheritance. In which cases would you use each?

This is a conceptual question, so the "solution" is the explanation below plus runnable
examples whose behaviour the tests check.

THE EXPLANATION
Inheritance models "is-a": a subclass IS a more specific kind of its parent, gets
all of the parent's behaviour for free and can override parts of it. A Dog is an
Animal.
Composition models "has-a" (or "uses-a"): an object is built from other objects
and delegates work to them. A Car has an Engine; a Duck has a way of flying.

Trade-offs
  - Inheritance is fixed at class-definition time, couples the subclass tightly to
    its parent's internals (change the parent and every child may break: the
    "fragile base class" problem), and a single hierarchy cannot express several
    independent variations without an explosion of classes.
  - Composition is chosen at run time (parts can be swapped), couples objects only
    through small interfaces, and combines freely: N behaviours x M behaviours
    need N + M classes, not N x M.

When to use which
  - Use inheritance when the relationship is a true, stable "is-a" that honours
    the parent's contract everywhere (Liskov substitution), you want polymorphism
    through a shared type, and the parent was designed to be extended.
  - Use composition when you just want to reuse behaviour, when behaviour must
    vary or change at run time, when there are several independent axes of
    variation, or when the "is-a" is doubtful. The common advice is "favour
    composition over inheritance", keeping inheritance for shallow, genuine
    taxonomies and interfaces.

THE EXAMPLES
1. Inheritance done right: Shape -> Circle / Square sharing a described() method.
2. Inheritance going wrong: a Penguin that "is a" FlyingBird must refuse to fly.
3. Composition: a Duck that HAS a flying behaviour and a quacking behaviour, which
   can be swapped while the program runs.
"""

import math


# --- 1. Inheritance: a genuine, stable "is-a" ---

class Shape:
    def area(self):
        raise NotImplementedError

    def described(self):
        return f"{type(self).__name__} with area {self.area():.2f}"


class Circle(Shape):
    def __init__(self, radius):
        self.radius = radius

    def area(self):
        return math.pi * self.radius ** 2


class Square(Shape):
    def __init__(self, side):
        self.side = side

    def area(self):
        return self.side ** 2


# --- 2. Inheritance used for reuse breaks the contract ---

class FlyingBird:
    def fly(self):
        return "flap flap"


class Penguin(FlyingBird):
    def fly(self):
        raise NotImplementedError("penguins cannot fly")     # violates what callers expect of a FlyingBird


# --- 3. Composition: behaviours are parts that can be chosen and swapped ---

class FlyWithWings:
    def fly(self):
        return "flap flap"


class CannotFly:
    def fly(self):
        return "stays on the ground"


class Quack:
    def sound(self):
        return "quack"


class Squeak:
    def sound(self):
        return "squeak"


class Duck:
    def __init__(self, name, flying, sound):
        self.name = name
        self.flying = flying
        self.noise = sound

    def perform(self):
        return f"{self.name}: {self.flying.fly()}, {self.noise.sound()}"


# --- Test Suite ---

def run_tests():
    shapes = [Circle(1), Square(2)]
    described = [shape.described() for shape in shapes]
    print(f"Test 1: {'PASS' if described == ['Circle with area 3.14', 'Square with area 4.00'] and all(isinstance(s, Shape) for s in shapes) else 'FAIL'} | inheritance: Circle and Square are Shapes and reuse described() | Got: {described}")

    try:
        Shape().area()
        ok = False
    except NotImplementedError:
        ok = True
    print(f"Test 2: {'PASS' if ok else 'FAIL'} | the parent declares the contract that every child must fulfil")

    def make_all_fly(birds):
        return [bird.fly() for bird in birds]

    try:
        make_all_fly([FlyingBird(), Penguin()])
        ok = False
    except NotImplementedError:
        ok = True
    print(f"Test 3: {'PASS' if ok else 'FAIL'} | a wrong 'is-a': code that works for every FlyingBird breaks on Penguin (Liskov substitution violated)")

    mallard = Duck("mallard", FlyWithWings(), Quack())
    rubber = Duck("rubber duck", CannotFly(), Squeak())
    print(f"Test 4: {'PASS' if mallard.perform() == 'mallard: flap flap, quack' and rubber.perform() == 'rubber duck: stays on the ground, squeak' else 'FAIL'} | composition: two ducks built from different parts, no class per combination")

    mallard.flying = CannotFly()
    print(f"Test 5: {'PASS' if mallard.perform() == 'mallard: stays on the ground, quack' else 'FAIL'} | composition: a behaviour is swapped at run time (an injured mallard), impossible with a fixed subclass")

    flyers, voices = (FlyWithWings, CannotFly), (Quack, Squeak)
    ducks = [Duck(f"d{i}{j}", fly(), voice()) for i, fly in enumerate(flyers) for j, voice in enumerate(voices)]
    combinations = {(type(d.flying), type(d.noise)) for d in ducks}
    parts = len(flyers) + len(voices)
    print(f"Test 6: {'PASS' if parts == 4 and len(combinations) == 4 else 'FAIL'} | 2 flying parts x 2 sound parts: 4 classes cover all 4 combinations (with inheritance it would be 1 class per combination, and the gap grows multiplicatively)")


if __name__ == "__main__":
    run_tests()
