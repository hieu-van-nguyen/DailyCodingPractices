//go:build ignore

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

package main

import (
	"errors"
	"fmt"
	"os"
	"reflect"
	"slices"
	"strconv"
	"strings"
	"unicode/utf8"
)

// ---------------------------------------------------------------------------
// 1. Ad-hoc polymorphism (overloading)
//
// One name, several *unrelated* implementations, chosen by the argument's
// type. Nothing connects the implementations except the name; each type
// gets behaviour written specifically for it, and unsupported types can
// simply have none (or a default). (Go has no overloading, so like Python's
// functools.singledispatch the implementation is picked at run time with a
// type switch; Java resolves overloads at compile time from the static type.
// Describe's default branch plays the role of describe(Object).)
// ---------------------------------------------------------------------------

// Describe returns a description written specifically for the argument's type.
func Describe(value any) string {
	switch v := value.(type) {
	case int:
		return "the integer " + strconv.Itoa(v)
	case string:
		return "the string '" + v + "' of length " + strconv.Itoa(utf8.RuneCountInString(v))
	}
	// Any slice, whatever its element type, is "a list" (Java: describe(List<?>)).
	if rv := reflect.ValueOf(value); value != nil && rv.Kind() == reflect.Slice {
		return "a list of " + strconv.Itoa(rv.Len()) + " items"
	}
	return fmt.Sprintf("something else: %v", value)
}

// ---------------------------------------------------------------------------
// 2. Parametric polymorphism (generics)
//
// ONE implementation that works identically for every type, because it
// never inspects the element type -- the type is a parameter (T). First()
// and Box below contain no type-specific code at all.
// ---------------------------------------------------------------------------

var errEmpty = errors.New("index out of range: empty list")

// First returns the first element of the slice (an error when empty, like Python's IndexError).
func First[T any](items []T) (T, error) {
	if len(items) == 0 {
		var zero T
		return zero, errEmpty
	}
	return items[0], nil
}

// Box holds one value of any type.
type Box[T any] struct {
	Content T
}

// NewBox wraps content in a Box.
func NewBox[T any](content T) Box[T] {
	return Box[T]{Content: content}
}

// MapBox applies fn to the box content (Go methods cannot have their own type parameters, so this
// is a function rather than the Java method Box.map).
func MapBox[T, R any](b Box[T], fn func(T) R) Box[R] {
	return Box[R]{Content: fn(b.Content)}
}

// ---------------------------------------------------------------------------
// 3. Subtype polymorphism (inheritance / interface polymorphism)
//
// Code written against a base type works with any subtype, and each
// subtype supplies its own behaviour for the shared method; which one
// runs is decided at run time by the object's actual class.
// ---------------------------------------------------------------------------

var (
	errNotImplemented = errors.New("not implemented")
	errNotAnimal      = errors.New("value is not an Animal")
)

// Animal is the shared interface; Speak may fail, like Java's UnsupportedOperationException.
type Animal interface {
	Speak() (string, error)
}

// BaseAnimal only declares the interface: Speak fails, like Python's NotImplementedError.
type BaseAnimal struct{}

// Speak always fails for the base type.
func (BaseAnimal) Speak() (string, error) { return "", errNotImplemented }

// Dog is an Animal.
type Dog struct{}

// Speak returns the dog's sound.
func (Dog) Speak() (string, error) { return "Woof", nil }

// Cat is an Animal.
type Cat struct{}

// Speak returns the cat's sound.
func (Cat) Speak() (string, error) { return "Meow", nil }

// Chorus collects the sound of every animal; which Speak runs is decided at run time.
func Chorus(animals []Animal) ([]string, error) {
	sounds := make([]string, 0, len(animals))
	for _, animal := range animals {
		sound, err := animal.Speak()
		if err != nil {
			return nil, err
		}
		sounds = append(sounds, sound)
	}
	return sounds, nil
}

// ChorusAny is Chorus over untyped values: anything that is not an Animal fails at run time
// (the Go analogue of the Java ClassCastException from a polluted generic list).
func ChorusAny(items []any) ([]string, error) {
	animals := make([]Animal, 0, len(items))
	for _, item := range items {
		animal, ok := item.(Animal)
		if !ok {
			return nil, fmt.Errorf("%w: %T", errNotAnimal, item)
		}
		animals = append(animals, animal)
	}
	return Chorus(animals)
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
	// Ad-hoc: different type -> different, independently written behaviour.
	results := []string{Describe(7), Describe("hey"), Describe([]int{1, 2, 3}), Describe(2.5)}
	expected := []string{"the integer 7", "the string 'hey' of length 3", "a list of 3 items", "something else: 2.5"}
	check(1, slices.Equal(results, expected), "ad-hoc: overloading picks an implementation per type | Got: ["+strings.Join(results, ", ")+"]")

	// Parametric: the same function, unchanged, works for any element type and hands back exactly what it was given.
	sentinel := new(int)
	i, _ := First([]int{1, 2})
	c, _ := First([]rune{'x', 'y', 'z'})
	n, _ := First([]any{nil, 1})
	s, _ := First([]*int{sentinel})
	ok := i == 1 && c == 'x' && n == nil && s == sentinel
	check(2, ok, "parametric: first() is one implementation for ints, chars, nil, arbitrary objects")

	boxed := MapBox(MapBox(NewBox(3), func(n int) int { return n * 2 }), strconv.Itoa)
	ok = boxed.Content == "6" && MapBox(NewBox([]int{1}), func(l []int) int { return len(l) }).Content == 1
	check(3, ok, "parametric: Box[T] holds and maps any type | Got: '"+boxed.Content+"'")

	// Subtype: one call site, behaviour decided by the runtime type.
	animals := []Animal{Dog{}, Cat{}, Dog{}}
	sounds, _ := Chorus(animals)
	check(4, slices.Equal(sounds, []string{"Woof", "Meow", "Woof"}), "subtype: Chorus() works on any Animal | Got: ["+strings.Join(sounds, ", ")+"]")

	// Java compares the declaring classes of Dog.speak and Cat.speak; here each type is an Animal
	// with its own Speak, so their runtime types and behaviour differ.
	ok = true
	for _, a := range animals {
		_, isAnimal := any(a).(Animal)
		ok = ok && isAnimal
	}
	dogSound, _ := Dog{}.Speak()
	catSound, _ := Cat{}.Speak()
	ok = ok && reflect.TypeOf(Dog{}) != reflect.TypeOf(Cat{}) && dogSound != catSound
	check(5, ok, "subtype: Dog and Cat are Animals with their own speak()")

	if _, err := (BaseAnimal{}).Speak(); errors.Is(err, errNotImplemented) {
		check(6, true, "the base type only declares the interface (Speak returns a not-implemented error)")
	} else {
		check(6, false, "base class Speak | Expected: not-implemented error, Got: no error")
	}

	// Contrast: ad-hoc dispatch has no common supertype requirement, while subtype dispatch does. Go rejects a
	// non-Animal at compile time (the Java ClassCastException test cannot be written); passing an untyped value
	// shows the run-time failure instead.
	_, err := ChorusAny([]any{new(int)})
	if errors.Is(err, errNotAnimal) {
		check(7, true, "subtype polymorphism needs the shared interface; ad-hoc (Describe) accepted any type")
	} else {
		check(7, false, "non-Animal passed to ChorusAny | Expected: errNotAnimal, Got: no error")
	}

	if failures > 0 {
		os.Exit(1)
	}
}
