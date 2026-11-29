// This problem was asked by Google.
//
// Explain the difference between composition and inheritance. In which cases would you use each?
//
// This is a conceptual question, so the "solution" is the explanation below plus runnable
// examples whose behaviour the tests check.
//
// THE EXPLANATION
// Inheritance models "is-a": a subclass IS a more specific kind of its parent, gets
// all of the parent's behaviour for free and can override parts of it. A Dog is an
// Animal.
// Composition models "has-a" (or "uses-a"): an object is built from other objects
// and delegates work to them. A Car has an Engine; a Duck has a way of flying.
//
// Trade-offs
//   - Inheritance is fixed at class-definition time, couples the subclass tightly to
//     its parent's internals (change the parent and every child may break: the
//     "fragile base class" problem), and a single hierarchy cannot express several
//     independent variations without an explosion of classes.
//   - Composition is chosen at run time (parts can be swapped), couples objects only
//     through small interfaces, and combines freely: N behaviours x M behaviours
//     need N + M classes, not N x M.
//
// When to use which
//   - Use inheritance when the relationship is a true, stable "is-a" that honours
//     the parent's contract everywhere (Liskov substitution), you want polymorphism
//     through a shared type, and the parent was designed to be extended.
//   - Use composition when you just want to reuse behaviour, when behaviour must
//     vary or change at run time, when there are several independent axes of
//     variation, or when the "is-a" is doubtful. The common advice is "favour
//     composition over inheritance", keeping inheritance for shallow, genuine
//     taxonomies and interfaces.
//
// THE EXAMPLES
// 1. Inheritance done right: Shape -> Circle / Square sharing a described() method.
// 2. Inheritance going wrong: a Penguin that "is a" FlyingBird must refuse to fly.
// 3. Composition: a Duck that HAS a flying behaviour and a quacking behaviour, which
//    can be swapped while the program runs.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

// --- 1. Inheritance: a genuine, stable "is-a" ---

/// The parent declares the contract that every child must fulfil (name, area) and shares described().
/// (Rust has no class inheritance; a trait with a default method is the nearest equivalent of an abstract base.)
pub trait Shape {
    fn name(&self) -> String;

    fn area(&self) -> f64;

    fn described(&self) -> String {
        format!("{} with area {:.2}", self.name(), self.area())
    }
}

pub struct Circle {
    radius: f64,
}

impl Circle {
    pub fn new(radius: f64) -> Circle {
        Circle { radius }
    }
}

impl Shape for Circle {
    fn name(&self) -> String {
        "Circle".to_string()
    }

    fn area(&self) -> f64 {
        std::f64::consts::PI * self.radius * self.radius
    }
}

pub struct Square {
    side: f64,
}

impl Square {
    pub fn new(side: f64) -> Square {
        Square { side }
    }
}

impl Shape for Square {
    fn name(&self) -> String {
        "Square".to_string()
    }

    fn area(&self) -> f64 {
        self.side * self.side
    }
}

// --- 2. Inheritance used for reuse breaks the contract ---

/// The "parent" type: everything that is a FlyingBird must be able to fly.
pub trait FlyingBird {
    fn fly(&self) -> Result<String, String>;
}

/// The plain parent behaviour.
pub struct PlainFlyingBird;

impl FlyingBird for PlainFlyingBird {
    fn fly(&self) -> Result<String, String> {
        Ok("flap flap".to_string())
    }
}

pub struct Penguin;

impl FlyingBird for Penguin {
    fn fly(&self) -> Result<String, String> {
        // violates what callers expect of a FlyingBird (Java: UnsupportedOperationException)
        Err("penguins cannot fly".to_string())
    }
}

// --- 3. Composition: behaviours are parts that can be chosen and swapped ---

pub trait FlyBehavior {
    fn fly(&self) -> String;
    /// The part's own type name (stands in for Java's runtime class).
    fn kind(&self) -> &'static str;
}

pub trait SoundBehavior {
    fn sound(&self) -> String;
    fn kind(&self) -> &'static str;
}

pub struct FlyWithWings;

impl FlyBehavior for FlyWithWings {
    fn fly(&self) -> String {
        "flap flap".to_string()
    }

    fn kind(&self) -> &'static str {
        "FlyWithWings"
    }
}

pub struct CannotFly;

impl FlyBehavior for CannotFly {
    fn fly(&self) -> String {
        "stays on the ground".to_string()
    }

    fn kind(&self) -> &'static str {
        "CannotFly"
    }
}

pub struct Quack;

impl SoundBehavior for Quack {
    fn sound(&self) -> String {
        "quack".to_string()
    }

    fn kind(&self) -> &'static str {
        "Quack"
    }
}

pub struct Squeak;

impl SoundBehavior for Squeak {
    fn sound(&self) -> String {
        "squeak".to_string()
    }

    fn kind(&self) -> &'static str {
        "Squeak"
    }
}

pub struct Duck {
    name: String,
    flying: Box<dyn FlyBehavior>,
    noise: Box<dyn SoundBehavior>,
}

impl Duck {
    pub fn new(name: &str, flying: Box<dyn FlyBehavior>, sound: Box<dyn SoundBehavior>) -> Duck {
        Duck { name: name.to_string(), flying, noise: sound }
    }

    pub fn set_flying(&mut self, flying: Box<dyn FlyBehavior>) {
        self.flying = flying;
    }

    pub fn flying_kind(&self) -> &'static str {
        self.flying.kind()
    }

    pub fn noise_kind(&self) -> &'static str {
        self.noise.kind()
    }

    pub fn perform(&self) -> String {
        format!("{}: {}, {}", self.name, self.flying.fly(), self.noise.sound())
    }
}

fn make_fly_with_wings() -> Box<dyn FlyBehavior> {
    Box::new(FlyWithWings)
}

fn make_cannot_fly() -> Box<dyn FlyBehavior> {
    Box::new(CannotFly)
}

fn make_quack() -> Box<dyn SoundBehavior> {
    Box::new(Quack)
}

fn make_squeak() -> Box<dyn SoundBehavior> {
    Box::new(Squeak)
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

fn main() {
    let mut t = Tester { failures: 0 };

    let mut shapes: Vec<Box<dyn Shape>> = Vec::new();
    shapes.push(Box::new(Circle::new(1.0)));
    shapes.push(Box::new(Square::new(2.0)));
    let mut described: Vec<String> = Vec::new();
    for shape in shapes.iter() {
        described.push(shape.described());
    }
    let expected: Vec<String> = vec!["Circle with area 3.14".to_string(), "Square with area 4.00".to_string()];
    t.check(
        1,
        described == expected,
        &format!("inheritance: Circle and Square are Shapes and reuse described() | Got: {:?}", described),
    );

    // Java checks through reflection that Shape is abstract (Python: instantiating Shape raises
    // NotImplementedError). In Rust the trait's required methods enforce the contract at compile time and a bare
    // trait cannot be instantiated, so the nearest runtime check is that every child fulfils the contract through
    // the shared trait object type: each reports its own name and a positive area.
    let mut contract_ok: bool = shapes.len() == 2;
    for shape in shapes.iter() {
        if shape.name().is_empty() || !(shape.area() > 0.0) {
            contract_ok = false;
        }
    }
    t.check(
        2,
        contract_ok,
        "the parent declares the contract that every child must fulfil (Shape requires name() and area(); no child can omit them)",
    );

    let mut birds: Vec<Box<dyn FlyingBird>> = Vec::new();
    birds.push(Box::new(PlainFlyingBird));
    birds.push(Box::new(Penguin));
    let mut results: Vec<String> = Vec::new();
    let mut broke: bool = false;
    for bird in birds.iter() {
        match bird.fly() {
            Ok(s) => results.push(s),
            Err(_) => {
                broke = true;
                break;
            }
        }
    }
    t.check(
        3,
        broke,
        "a wrong 'is-a': code that works for every FlyingBird breaks on Penguin (Liskov substitution violated)",
    );

    let mallard_name = "mallard";
    let mut mallard = Duck::new(mallard_name, Box::new(FlyWithWings), Box::new(Quack));
    let rubber = Duck::new("rubber duck", Box::new(CannotFly), Box::new(Squeak));
    t.check(
        4,
        mallard.perform() == "mallard: flap flap, quack"
            && rubber.perform() == "rubber duck: stays on the ground, squeak",
        "composition: two ducks built from different parts, no class per combination",
    );

    mallard.set_flying(Box::new(CannotFly));
    t.check(
        5,
        mallard.perform() == "mallard: stays on the ground, quack",
        "composition: a behaviour is swapped at run time (an injured mallard), impossible with a fixed subclass",
    );

    let mut flyers: Vec<fn() -> Box<dyn FlyBehavior>> = Vec::new();
    flyers.push(make_fly_with_wings);
    flyers.push(make_cannot_fly);
    let mut voices: Vec<fn() -> Box<dyn SoundBehavior>> = Vec::new();
    voices.push(make_quack);
    voices.push(make_squeak);
    let mut ducks: Vec<Duck> = Vec::new();
    for i in 0..flyers.len() {
        for j in 0..voices.len() {
            let duck_name: String = format!("d{}{}", i, j);
            ducks.push(Duck::new(&duck_name, flyers[i](), voices[j]()));
        }
    }
    let mut combinations: HashSet<(String, String)> = HashSet::new();
    for duck in ducks.iter() {
        combinations.insert((duck.flying_kind().to_string(), duck.noise_kind().to_string()));
    }
    let parts: usize = flyers.len() + voices.len();
    t.check(
        6,
        parts == 4 && combinations.len() == 4,
        "2 flying parts x 2 sound parts: 4 classes cover all 4 combinations (with inheritance it would be 1 class per combination, and the gap grows multiplicatively)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
