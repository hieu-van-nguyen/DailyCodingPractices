// This problem was asked by Microsoft.
//
// Describe and give an example of each of the following types of
// polymorphism:
//
// - Ad-hoc polymorphism
// - Parametric polymorphism
// - Subtype polymorphism
//
// This is a conceptual question, so the "solution" is three short, runnable
// demonstrations whose behaviour the tests check -- the descriptions live
// in each section's comment.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::any::Any;
use std::fmt::Display;

// ---------------------------------------------------------------------------
// 1. Ad-hoc polymorphism (overloading)
//
// One name, several *unrelated* implementations, chosen by the argument's
// type. Nothing connects the implementations except the name; each type
// gets behaviour written specifically for it, and unsupported types can
// simply have none (or a default). (Python picks the implementation at run
// time with functools.singledispatch; Java overloads are resolved by the
// compiler from the static type, with describe(Object) as the default.
// Rust has no overloading, so the same idea is a trait with one separately
// written impl per type, and a default impl for "anything else".)
// ---------------------------------------------------------------------------

pub trait Describe {
    fn describe(&self) -> String;
}

/// The default: any displayable value that has no more specific implementation.
pub fn describe_other<T: Display + ?Sized>(value: &T) -> String {
    format!("something else: {}", value)
}

impl Describe for i32 {
    fn describe(&self) -> String {
        format!("the integer {}", self)
    }
}

impl Describe for str {
    fn describe(&self) -> String {
        format!("the string '{}' of length {}", self, self.chars().count())
    }
}

impl<T> Describe for Vec<T> {
    fn describe(&self) -> String {
        format!("a list of {} items", self.len())
    }
}

impl Describe for f64 {
    fn describe(&self) -> String {
        describe_other(self)
    }
}

/// One name for every type that has an implementation; the impl is picked by the argument's type.
pub fn describe<T: Describe + ?Sized>(value: &T) -> String {
    value.describe()
}

// ---------------------------------------------------------------------------
// 2. Parametric polymorphism (generics)
//
// ONE implementation that works identically for every type, because it
// never inspects the element type -- the type is a parameter (T). first()
// and Boxed below contain no type-specific code at all.
// ---------------------------------------------------------------------------

/// First element of the slice (Err when empty, like Python's IndexError).
pub fn first<T>(items: &[T]) -> Result<&T, String> {
    match items.get(0) {
        Some(item) => Ok(item),
        None => Err("index out of bounds: the list is empty".to_string()),
    }
}

/// Java's `Box<T>` (named `Boxed` here so it does not shadow `std::boxed::Box`).
pub struct Boxed<T> {
    pub content: T,
}

impl<T> Boxed<T> {
    pub fn new(content: T) -> Boxed<T> {
        Boxed { content }
    }

    pub fn map<R, F: Fn(T) -> R>(self, f: F) -> Boxed<R> {
        Boxed { content: f(self.content) }
    }
}

// ---------------------------------------------------------------------------
// 3. Subtype polymorphism (inheritance / interface polymorphism)
//
// Code written against a base type works with any subtype, and each
// subtype supplies its own behaviour for the shared method; which one
// runs is decided at run time by the object's actual class.
// (In Rust the "base type" is a trait and the run-time choice is a trait object.)
// ---------------------------------------------------------------------------

/// The base type only declares the interface: speak() fails by default, like Python's NotImplementedError.
pub trait Animal {
    fn speak(&self) -> Result<String, String> {
        Err("not implemented".to_string())
    }
}

/// A plain Animal that does not override speak() (Java's `new Animal()`).
pub struct BaseAnimal;

impl Animal for BaseAnimal {}

pub struct Dog;

impl Animal for Dog {
    fn speak(&self) -> Result<String, String> {
        Ok("Woof".to_string())
    }
}

pub struct Cat;

impl Animal for Cat {
    fn speak(&self) -> Result<String, String> {
        Ok("Meow".to_string())
    }
}

pub fn chorus(animals: &[Box<dyn Animal>]) -> Result<Vec<String>, String> {
    let mut sounds: Vec<String> = Vec::new();
    for animal in animals.iter() {
        sounds.push(animal.speak()?);
    }
    Ok(sounds)
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!("Test {}: {} | {}", number, if ok { "PASS" } else { "FAIL" }, description);
        if !ok {
            self.failures += 1;
        }
    }
}

struct Sentinel {
    id: u32,
}

fn main() {
    let mut t = Tester { failures: 0 };

    // Ad-hoc: different type -> different, independently written behaviour.
    let results: Vec<String> = vec![
        describe(&7i32),
        describe("hey"),
        describe(&vec![1i32, 2, 3]),
        describe(&2.5f64),
    ];
    let expected: Vec<String> = vec![
        "the integer 7".to_string(),
        "the string 'hey' of length 3".to_string(),
        "a list of 3 items".to_string(),
        "something else: 2.5".to_string(),
    ];
    t.check(
        1,
        results == expected,
        &format!("ad-hoc: overloading picks an implementation per type | Got: {:?}", results),
    );

    // Parametric: the same function, unchanged, works for any element type and hands back exactly what it was given.
    let sentinel = Sentinel { id: 42 };
    let sentinel_items: Vec<&Sentinel> = vec![&sentinel];
    let with_null: Vec<Option<i32>> = vec![None, Some(1)];
    let mut ok = *first(&[1i32, 2]).unwrap() == 1
        && *first(&['x', 'y', 'z']).unwrap() == 'x'
        && first(&with_null).unwrap().is_none()
        && std::ptr::eq(*first(&sentinel_items).unwrap(), &sentinel);
    t.check(2, ok, "parametric: first() is one implementation for ints, chars, null (None), arbitrary objects");

    let boxed: Boxed<String> = Boxed::new(3i32).map(|n: i32| n * 2).map(|n: i32| n.to_string());
    let list_len: Boxed<usize> = Boxed::new(vec![1i32]).map(|v: Vec<i32>| v.len());
    ok = boxed.content == "6" && list_len.content == 1;
    t.check(3, ok, &format!("parametric: Boxed<T> holds and maps any type | Got: '{}'", boxed.content));

    // Subtype: one call site, behaviour decided by the runtime class.
    let animals: Vec<Box<dyn Animal>> = vec![Box::new(Dog), Box::new(Cat), Box::new(Dog)];
    let sounds: Vec<String> = chorus(&animals).unwrap();
    let expected_sounds: Vec<String> = vec!["Woof".to_string(), "Meow".to_string(), "Woof".to_string()];
    t.check(
        4,
        sounds == expected_sounds,
        &format!("subtype: chorus() works on any Animal | Got: {:?}", sounds),
    );

    // Java checks `instanceof Animal` and that Dog and Cat declare their own speak(); in Rust the type system
    // guarantees every Box<dyn Animal> is an Animal, so check that each one answers and that the answers differ.
    let dog_sound = Dog.speak().unwrap();
    let cat_sound = Cat.speak().unwrap();
    ok = animals.iter().all(|a| a.speak().is_ok()) && dog_sound != cat_sound;
    t.check(5, ok, "subtype: Dog and Cat are Animals with their own speak()");

    match BaseAnimal.speak() {
        Ok(sound) => t.check(
            6,
            false,
            &format!("base type speak() | Expected: an error, Got: {}", sound),
        ),
        Err(_) => t.check(
            6,
            true,
            "the base type only declares the interface (speak returns an error by default)",
        ),
    }

    // Contrast: ad-hoc dispatch has no common supertype requirement, while subtype dispatch does. Rust rejects a
    // non-Animal at compile time; a value hidden behind `dyn Any` shows the runtime failure (the Java
    // ClassCastException): it cannot be treated as a Dog.
    let plain: &dyn Any = &5i32;
    let cast_fails = plain.downcast_ref::<Dog>().is_none();
    let describe_accepts_any = describe_other(&5i32) == "something else: 5" && describe(&5i32) == "the integer 5";
    t.check(
        7,
        cast_fails && describe_accepts_any,
        "subtype polymorphism needs the shared interface; ad-hoc (describe) accepted any type",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
