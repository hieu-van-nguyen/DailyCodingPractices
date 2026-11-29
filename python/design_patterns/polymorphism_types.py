"""
This problem was asked by Microsoft.

Describe and give an example of each of the following types of
polymorphism:

- Ad-hoc polymorphism
- Parametric polymorphism
- Subtype polymorphism

This is a conceptual question, so the "solution" is three short, runnable
demonstrations whose behaviour the tests check -- the descriptions live
in each section's docstring.
"""

from functools import singledispatch
from typing import Generic, Sequence, TypeVar

# ---------------------------------------------------------------------------
# 1. Ad-hoc polymorphism (overloading)
#
# One name, several *unrelated* implementations, chosen by the argument's
# type. Nothing connects the implementations except the name; each type
# gets behaviour written specifically for it, and unsupported types can
# simply have none (or a default).
# ---------------------------------------------------------------------------

@singledispatch
def describe(value):
    return f"something else: {value!r}"


@describe.register
def _(value: int):
    return f"the integer {value}"


@describe.register
def _(value: str):
    return f"the string {value!r} of length {len(value)}"


@describe.register
def _(value: list):
    return f"a list of {len(value)} items"


# ---------------------------------------------------------------------------
# 2. Parametric polymorphism (generics)
#
# ONE implementation that works identically for every type, because it
# never inspects the element type -- the type is a parameter (T). `first`
# and `Box` below contain no type-specific code at all.
# ---------------------------------------------------------------------------

T = TypeVar("T")


def first(items: Sequence[T]) -> T:
    return items[0]


class Box(Generic[T]):
    def __init__(self, content: T):
        self.content = content

    def map(self, fn):
        return Box(fn(self.content))


# ---------------------------------------------------------------------------
# 3. Subtype polymorphism (inheritance / interface polymorphism)
#
# Code written against a base type works with any subtype, and each
# subtype supplies its own behaviour for the shared method; which one
# runs is decided at run time by the object's actual class.
# ---------------------------------------------------------------------------

class Animal:
    def speak(self):
        raise NotImplementedError


class Dog(Animal):
    def speak(self):
        return "Woof"


class Cat(Animal):
    def speak(self):
        return "Meow"


def chorus(animals):
    return [animal.speak() for animal in animals]


# --- Test Suite ---

def run_tests():
    # Ad-hoc: different type -> different, independently written behaviour.
    results = [describe(7), describe("hey"), describe([1, 2, 3]), describe(2.5)]
    expected = ["the integer 7", "the string 'hey' of length 3", "a list of 3 items", "something else: 2.5"]
    print(f"Test 1: {'PASS' if results == expected else 'FAIL'} | ad-hoc: singledispatch picks an implementation per type | Got: {results}")

    # Parametric: the same function, unchanged, works for any element type
    # and hands back exactly what it was given.
    sentinel = object()
    ok = (first([1, 2]) == 1 and first("xyz") == "x" and first((None, 1)) is None
          and first([sentinel]) is sentinel)
    print(f"Test 2: {'PASS' if ok else 'FAIL'} | parametric: first() is one implementation for ints, strings, None, arbitrary objects")

    boxed = Box(3).map(lambda n: n * 2).map(str)
    ok = boxed.content == "6" and Box([1]).map(len).content == 1
    print(f"Test 3: {'PASS' if ok else 'FAIL'} | parametric: Box[T] holds and maps any type | Got: {boxed.content!r}")

    # Subtype: one call site, behaviour decided by the runtime class.
    animals = [Dog(), Cat(), Dog()]
    result = chorus(animals)
    print(f"Test 4: {'PASS' if result == ['Woof', 'Meow', 'Woof'] else 'FAIL'} | subtype: chorus() works on any Animal | Got: {result}")

    ok = all(isinstance(a, Animal) for a in animals) and type(animals[0]).speak is not type(animals[1]).speak
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | subtype: Dog and Cat are Animals with their own speak()")

    try:
        Animal().speak()
        print("Test 6: FAIL | base class speak() | Expected: NotImplementedError, Got: no exception")
    except NotImplementedError:
        print("Test 6: PASS | the base type only declares the interface (speak raises NotImplementedError)")

    # Contrast: ad-hoc dispatch has no common supertype requirement, while
    # subtype dispatch does -- a plain object has no speak().
    try:
        chorus([object()])
        print("Test 7: FAIL | non-Animal passed to chorus | Expected: AttributeError, Got: no exception")
    except AttributeError:
        print("Test 7: PASS | subtype polymorphism needs the shared interface; ad-hoc (describe) accepted any type")


if __name__ == "__main__":
    run_tests()
