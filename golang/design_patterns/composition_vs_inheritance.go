//go:build ignore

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
//  1. Inheritance done right: Shape -> Circle / Square sharing a Described() method.
//  2. Inheritance going wrong: a Penguin that "is a" FlyingBird must refuse to fly.
//  3. Composition: a Duck that HAS a flying behaviour and a quacking behaviour, which
//     can be swapped while the program runs.
//
// Go has no class inheritance: the "inheritance" examples emulate it with struct embedding (the embedded
// type supplies the shared behaviour, the outer type overrides or completes it), while composition uses plain
// fields holding interface values.
package main

import (
	"errors"
	"fmt"
	"os"
	"reflect"
)

// --- 1. Inheritance: a genuine, stable "is-a" ---

// Shape is the contract that every child must fulfil (Area) plus the behaviour the parent shares (Described).
type Shape interface {
	Area() float64
	Described() string
}

// ShapeBase is the "abstract parent": it supplies Described() but leaves Area() to the child, which hands itself
// in as self so the shared method can call the child's Area (like an abstract method called from the base class).
// It has no Area method, so it cannot be used as a Shape on its own.
type ShapeBase struct {
	self interface{ Area() float64 }
}

// Described returns the type name and area, e.g. "Circle with area 3.14".
func (b ShapeBase) Described() string {
	return fmt.Sprintf("%s with area %.2f", reflect.Indirect(reflect.ValueOf(b.self)).Type().Name(), b.self.Area())
}

// Circle is a Shape with a radius.
type Circle struct {
	ShapeBase
	radius float64
}

// NewCircle builds a Circle.
func NewCircle(radius float64) *Circle {
	c := &Circle{radius: radius}
	c.self = c
	return c
}

// Area returns pi * r^2.
func (c *Circle) Area() float64 {
	return 3.141592653589793 * c.radius * c.radius
}

// Square is a Shape with a side length.
type Square struct {
	ShapeBase
	side float64
}

// NewSquare builds a Square.
func NewSquare(side float64) *Square {
	s := &Square{side: side}
	s.self = s
	return s
}

// Area returns side * side.
func (s *Square) Area() float64 {
	return s.side * s.side
}

// --- 2. Inheritance used for reuse breaks the contract ---

// Flyer is what callers expect of every FlyingBird. A failing flight is an error instead of an exception.
type Flyer interface {
	Fly() (string, error)
}

// ErrUnsupportedOperation plays the role of UnsupportedOperationException.
var ErrUnsupportedOperation = errors.New("unsupported operation")

// FlyingBird is the parent: every bird flies.
type FlyingBird struct{}

// Fly returns the sound of flapping.
func (FlyingBird) Fly() (string, error) {
	return "flap flap", nil
}

// Penguin "is a" FlyingBird by embedding it.
type Penguin struct {
	FlyingBird
}

// Fly overrides the parent's method and violates what callers expect of a FlyingBird.
func (Penguin) Fly() (string, error) {
	return "", fmt.Errorf("%w: penguins cannot fly", ErrUnsupportedOperation)
}

// --- 3. Composition: behaviours are parts that can be chosen and swapped ---

// FlyBehavior is a swappable way of flying.
type FlyBehavior interface {
	Fly() string
}

// SoundBehavior is a swappable way of making noise.
type SoundBehavior interface {
	Sound() string
}

// FlyWithWings flies by flapping.
type FlyWithWings struct{}

// Fly returns the flapping sound.
func (FlyWithWings) Fly() string { return "flap flap" }

// CannotFly stays on the ground.
type CannotFly struct{}

// Fly reports that nothing happens.
func (CannotFly) Fly() string { return "stays on the ground" }

// Quack makes a quack.
type Quack struct{}

// Sound returns "quack".
func (Quack) Sound() string { return "quack" }

// Squeak makes a squeak.
type Squeak struct{}

// Sound returns "squeak".
func (Squeak) Sound() string { return "squeak" }

// Duck HAS a flying behaviour (swappable) and a sound behaviour.
type Duck struct {
	name   string
	flying FlyBehavior
	noise  SoundBehavior
}

// NewDuck builds a Duck from its parts.
func NewDuck(name string, flying FlyBehavior, sound SoundBehavior) *Duck {
	return &Duck{name: name, flying: flying, noise: sound}
}

// SetFlying swaps the flying behaviour at run time.
func (d *Duck) SetFlying(flying FlyBehavior) { d.flying = flying }

// Flying returns the current flying behaviour.
func (d *Duck) Flying() FlyBehavior { return d.flying }

// Noise returns the sound behaviour.
func (d *Duck) Noise() SoundBehavior { return d.noise }

// Perform describes what the duck does.
func (d *Duck) Perform() string {
	return d.name + ": " + d.flying.Fly() + ", " + d.noise.Sound()
}

// --- Test Suite ---

var failures int

func check(number int, ok bool, description string) {
	status := "PASS"
	if !ok {
		status = "FAIL"
		failures++
	}
	fmt.Printf("Test %d: %s | %s\n", number, status, description)
}

func main() {
	shapes := []Shape{NewCircle(1), NewSquare(2)}
	var described []string
	for _, shape := range shapes {
		described = append(described, shape.Described())
	}
	check(1, reflect.DeepEqual(described, []string{"Circle with area 3.14", "Square with area 4.00"}),
		fmt.Sprintf("inheritance: Circle and Square are Shapes and reuse Described() | Got: %v", described))

	// Python instantiates Shape and sees NotImplementedError; Java checks the abstract modifiers through
	// reflection. In Go the nearest check is that the base type lacks Area (so it is not a Shape) while its children
	// have it.
	shapeType := reflect.TypeOf((*Shape)(nil)).Elem()
	_, baseHasArea := reflect.TypeOf(ShapeBase{}).MethodByName("Area")
	ok := shapeType.Kind() == reflect.Interface &&
		!baseHasArea && !reflect.TypeOf(ShapeBase{}).Implements(shapeType) &&
		reflect.TypeOf(&Circle{}).Implements(shapeType) && reflect.TypeOf(&Square{}).Implements(shapeType)
	check(2, ok, "the parent declares the contract that every child must fulfil (Shape is an interface, the base has no Area())")

	birds := []Flyer{FlyingBird{}, Penguin{}}
	ok = false
	var results []string
	for _, bird := range birds {
		result, err := bird.Fly()
		if err != nil {
			ok = errors.Is(err, ErrUnsupportedOperation)
			break
		}
		results = append(results, result)
	}
	check(3, ok, "a wrong 'is-a': code that works for every FlyingBird breaks on Penguin (Liskov substitution violated)")

	mallard := NewDuck("mallard", FlyWithWings{}, Quack{})
	rubber := NewDuck("rubber duck", CannotFly{}, Squeak{})
	check(4, mallard.Perform() == "mallard: flap flap, quack" &&
		rubber.Perform() == "rubber duck: stays on the ground, squeak",
		"composition: two ducks built from different parts, no class per combination")

	mallard.SetFlying(CannotFly{})
	check(5, mallard.Perform() == "mallard: stays on the ground, quack",
		"composition: a behaviour is swapped at run time (an injured mallard), impossible with a fixed subclass")

	flyers := []func() FlyBehavior{
		func() FlyBehavior { return FlyWithWings{} },
		func() FlyBehavior { return CannotFly{} },
	}
	voices := []func() SoundBehavior{
		func() SoundBehavior { return Quack{} },
		func() SoundBehavior { return Squeak{} },
	}
	var ducks []*Duck
	for i := range flyers {
		for j := range voices {
			ducks = append(ducks, NewDuck(fmt.Sprintf("d%d%d", i, j), flyers[i](), voices[j]()))
		}
	}
	combinations := make(map[[2]reflect.Type]struct{})
	for _, duck := range ducks {
		combinations[[2]reflect.Type{reflect.TypeOf(duck.Flying()), reflect.TypeOf(duck.Noise())}] = struct{}{}
	}
	parts := len(flyers) + len(voices)
	check(6, parts == 4 && len(combinations) == 4,
		"2 flying parts x 2 sound parts: 4 classes cover all 4 combinations (with inheritance it would be 1 "+
			"class per combination, and the gap grows multiplicatively)")

	if failures > 0 {
		os.Exit(1)
	}
}
