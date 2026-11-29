//go:build ignore

// This problem was asked by Stripe.
//
// Write a function to flatten a nested dictionary. Namespace the keys with
// a period.
//
// For example, given the following dictionary:
//
// {
//     "key": 3,
//     "foo": {
//         "a": 5,
//         "bar": {
//             "baz": 8
//         }
//     }
// }
//
// it should become:
//
// {
//     "key": 3,
//     "foo.a": 5,
//     "foo.bar.baz": 8
// }
//
// You can assume keys do not contain dots in them, i.e. no clobbering will
// occur.

package main

import (
	"fmt"
	"os"
	"slices"
	"strings"
)

// Dict is an insertion-ordered dictionary (the counterpart of Java's LinkedHashMap): Go maps have no order, so
// the keys are kept in a slice next to the map. Values may be nil, ints, slices ([]any), or nested *Dict.
type Dict struct {
	keys   []any
	values map[any]any
}

// NewDict returns an empty dictionary.
func NewDict() *Dict {
	return &Dict{values: map[any]any{}}
}

// Set stores value under key, keeping the position of an existing key.
func (d *Dict) Set(key, value any) {
	if _, exists := d.values[key]; !exists {
		d.keys = append(d.keys, key)
	}
	d.values[key] = value
}

// Get returns the value for key and whether it is present.
func (d *Dict) Get(key any) (any, bool) {
	v, ok := d.values[key]
	return v, ok
}

// Len is the number of entries.
func (d *Dict) Len() int { return len(d.keys) }

// Keys returns the keys in insertion order.
func (d *Dict) Keys() []any { return slices.Clone(d.keys) }

// Values returns the values in insertion order.
func (d *Dict) Values() []any {
	result := make([]any, 0, len(d.keys))
	for _, k := range d.keys {
		result = append(result, d.values[k])
	}
	return result
}

// String renders the dictionary like Java's Map.toString.
func (d *Dict) String() string {
	parts := make([]string, 0, len(d.keys))
	for _, k := range d.keys {
		parts = append(parts, fmt.Sprintf("%v=%s", k, show(d.values[k])))
	}
	return "{" + strings.Join(parts, ", ") + "}"
}

func show(v any) string {
	switch x := v.(type) {
	case nil:
		return "null"
	case []any:
		parts := make([]string, len(x))
		for i, e := range x {
			parts[i] = show(e)
		}
		return "[" + strings.Join(parts, ", ") + "]"
	default:
		return fmt.Sprint(x)
	}
}

// frame is one level of the explicit stack: a dictionary, the position of the next entry to visit in it, and
// the dotted key leading to it.
type frame struct {
	dict   *Dict
	pos    int
	prefix string
}

// Flatten flattens with "." as the separator.
func Flatten(nested *Dict) *Dict {
	return FlattenWithSeparator(nested, ".")
}

// FlattenWithSeparator does a depth-first walk using an explicit stack of frames (so very deep nesting can't
// overflow the call stack), building each key from the path of keys leading to a non-dictionary value.
// Insertion order of the original dictionaries is preserved in the result.
//
// An empty nested dictionary is kept as a leaf value (an empty dictionary) under its dotted key rather than
// silently disappearing. Non-dictionary values, including slices and nil, are leaves. Keys are turned into
// text with fmt.Sprint (Java's String.valueOf). The input is not modified.
//
// Time Complexity: O(total number of keys)
// Space Complexity: O(depth) for the stack, plus the output
func FlattenWithSeparator(nested *Dict, separator string) *Dict {
	flat := NewDict()
	stack := []frame{{dict: nested}}
	for len(stack) > 0 {
		top := &stack[len(stack)-1]
		if top.pos >= len(top.dict.keys) {
			stack = stack[:len(stack)-1]
			continue
		}
		key := top.dict.keys[top.pos]
		top.pos++
		value := top.dict.values[key]
		var fullKey string
		if top.prefix == "" {
			fullKey = fmt.Sprint(key)
		} else {
			fullKey = top.prefix + separator + fmt.Sprint(key)
		}
		if child, isDict := value.(*Dict); isDict && child.Len() > 0 {
			stack = append(stack, frame{dict: child, prefix: fullKey})
		} else {
			flat.Set(fullKey, value)
		}
	}
	return flat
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

// valueEqual compares values like Java equals: dictionaries ignore order, slices compare elementwise.
func valueEqual(a, b any) bool {
	switch x := a.(type) {
	case *Dict:
		y, ok := b.(*Dict)
		if !ok || x.Len() != y.Len() {
			return false
		}
		for k, v := range x.values {
			w, present := y.values[k]
			if !present || !valueEqual(v, w) {
				return false
			}
		}
		return true
	case []any:
		y, ok := b.([]any)
		return ok && slices.EqualFunc(x, y, valueEqual)
	default:
		return a == b
	}
}

// dict builds an insertion-ordered dictionary from alternating keys and values (nil values allowed).
func dict(keysAndValues ...any) *Dict {
	result := NewDict()
	for i := 0; i < len(keysAndValues); i += 2 {
		result.Set(keysAndValues[i], keysAndValues[i+1])
	}
	return result
}

func promptInput() *Dict {
	return dict("key", 3, "foo", dict("a", 5, "bar", dict("baz", 8)))
}

func main() {
	input := promptInput()
	result := Flatten(input)
	expected := dict("key", 3, "foo.a", 5, "foo.bar.baz", 8)
	check(1, valueEqual(result, expected), fmt.Sprintf("prompt example | Expected: %v, Got: %v", expected, result))
	check(2, slices.Equal(result.Keys(), []any{"key", "foo.a", "foo.bar.baz"}),
		fmt.Sprintf("key order follows the original | Got: %v", result.Keys()))

	check(3, valueEqual(Flatten(dict()), dict()), "empty dict")
	check(4, valueEqual(Flatten(dict("a", 1)), dict("a", 1)), "already flat")

	result = Flatten(dict("a", dict(), "b", dict("c", dict())))
	check(5, valueEqual(result, dict("a", dict(), "b.c", dict())),
		fmt.Sprintf("empty nested dicts are kept as leaves | Got: %v", result))

	result = Flatten(dict("a", []any{1, 2}, "b", dict("c", nil, "d", 0)))
	check(6, valueEqual(result, dict("a", []any{1, 2}, "b.c", nil, "b.d", 0)),
		fmt.Sprintf("lists and falsy values are leaves | Got: %v", result))

	result = FlattenWithSeparator(dict("a", dict("b", 1)), "/")
	check(7, valueEqual(result, dict("a/b", 1)), fmt.Sprintf("custom separator | Got: %v", result))

	snapshot := promptInput()
	Flatten(input)
	check(8, valueEqual(input, snapshot), "input is not modified")

	deep := NewDict()
	leaf := deep
	for i := 0; i < 5000; i++ {
		child := NewDict()
		leaf.Set("k", child)
		leaf = child
	}
	leaf.Set("end", 1)
	result = Flatten(deep)
	onlyKey := result.Keys()[0].(string)
	dots := strings.Count(onlyKey, ".")
	check(9, valueEqual(result.Values(), []any{1}) && dots == 5000, "5000 levels deep without recursion")

	// Extra (Java-only) check: keys that are not strings are converted with fmt.Sprint.
	result = Flatten(dict(1, dict(2, "x"), 3, "y"))
	check(10, valueEqual(result, dict("1.2", "x", "3", "y")),
		fmt.Sprintf("non-string keys are converted to text | Got: %v", result))

	if failures > 0 {
		os.Exit(1)
	}
}
