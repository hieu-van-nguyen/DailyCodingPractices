//go:build ignore

// This problem was asked by Coinbase.
//
// Write a function that takes in a number, string, list, or dictionary and returns its JSON encoding. It should also handle nulls.
//
// For example, given the following input:
//
// [None, 123, ["a", "b"], {"c":"d"}]
// You should return the following, as a string:
//
// '[null, 123, ["a", "b"], {"c": "d"}]'
//
// (In Go the input is listOf(nil, 123, listOf("a", "b"), mapOf("c", "d")), an any value built from nil, bool,
// integer, *big.Int, float, string, *List, Tuple and *OrderedMap values, and the result is the string
// [null, 123, ["a", "b"], {"c": "d"}].)

package main

import (
	"errors"
	"fmt"
	"math"
	"math/big"
	"math/rand"
	"os"
	"strconv"
	"strings"
	"unicode/utf16"
)

// Sentinel errors standing in for the Java exception types.
var (
	// ErrIllegalArgument is Java's IllegalArgumentException (Python ValueError).
	ErrIllegalArgument = errors.New("illegal argument")
	// ErrClassCast is Java's ClassCastException (Python TypeError).
	ErrClassCast = errors.New("class cast")
)

// List is Java's mutable List (a pointer, so that a list can contain itself and be detected).
type List struct {
	Items []any
}

// Tuple is Java's Object[] (Python's tuple). It is a value type, so it can only be part of a cycle through a
// *List or *OrderedMap, which are tracked.
type Tuple []any

type mapEntry struct {
	Key   any
	Value any
}

// OrderedMap is Java's LinkedHashMap: iteration follows insertion order.
type OrderedMap struct {
	entries []mapEntry
	index   map[any]int
}

// NewOrderedMap creates an empty OrderedMap.
func NewOrderedMap() *OrderedMap {
	return &OrderedMap{index: map[any]int{}}
}

// Put sets key to value, keeping the original position of an existing key.
func (m *OrderedMap) Put(key, value any) {
	if i, found := m.index[key]; found {
		m.entries[i].Value = value
		return
	}
	m.index[key] = len(m.entries)
	m.entries = append(m.entries, mapEntry{key, value})
}

// Get returns the value stored for key.
func (m *OrderedMap) Get(key any) (any, bool) {
	i, found := m.index[key]
	if !found {
		return nil, false
	}
	return m.entries[i].Value, true
}

// Len returns the number of entries.
func (m *OrderedMap) Len() int {
	return len(m.entries)
}

// encodeString quotes a string: escapes quotes, backslashes and control characters; non-ASCII becomes a
// backslash-u escape with four lowercase hex digits (a surrogate pair above U+FFFF, which is exactly what the
// UTF-16 units of a Java string already are).
func encodeString(text string, out *strings.Builder) {
	out.WriteByte('"')
	for _, r := range text {
		switch {
		case r == '"':
			out.WriteString("\\\"")
		case r == '\\':
			out.WriteString("\\\\")
		case r == '\n':
			out.WriteString("\\n")
		case r == '\r':
			out.WriteString("\\r")
		case r == '\t':
			out.WriteString("\\t")
		case r == '\b':
			out.WriteString("\\b")
		case r == '\f':
			out.WriteString("\\f")
		case r >= 32 && r < 127:
			out.WriteRune(r)
		case r >= 0x10000:
			hi, lo := utf16.EncodeRune(r)
			fmt.Fprintf(out, "\\u%04x\\u%04x", hi, lo)
		default:
			fmt.Fprintf(out, "\\u%04x", r)
		}
	}
	out.WriteByte('"')
}

// pythonFloatRepr formats a finite float64 exactly like Python's repr(float): the shortest digit string that
// reads back to the same double, in fixed notation for decimal exponents -4..15 (always with a ".0" or
// fraction) and otherwise as d[.ddd]e+XX / e-XX with at least two exponent digits.
func pythonFloatRepr(value float64) string {
	if value == 0 {
		if math.Signbit(value) {
			return "-0.0"
		}
		return "0.0"
	}
	abs := math.Abs(value)
	digits := ""
	exponent := 0
	for precision := 1; precision <= 17; precision++ {
		candidate := strconv.FormatFloat(abs, 'e', precision-1, 64)
		if parsed, _ := strconv.ParseFloat(candidate, 64); parsed == abs {
			e := strings.IndexByte(candidate, 'e')
			digits = strings.ReplaceAll(candidate[:e], ".", "")
			exponent, _ = strconv.Atoi(candidate[e+1:])
			break
		}
	}
	for len(digits) > 1 && strings.HasSuffix(digits, "0") {
		digits = digits[:len(digits)-1]
	}
	var out strings.Builder
	if value < 0 {
		out.WriteByte('-')
	}
	if exponent >= -4 && exponent < 16 {
		if exponent >= 0 {
			if len(digits) <= exponent+1 {
				out.WriteString(digits)
				out.WriteString(strings.Repeat("0", exponent+1-len(digits)))
				out.WriteString(".0")
			} else {
				out.WriteString(digits[:exponent+1])
				out.WriteByte('.')
				out.WriteString(digits[exponent+1:])
			}
		} else {
			out.WriteString("0.")
			out.WriteString(strings.Repeat("0", -exponent-1))
			out.WriteString(digits)
		}
	} else {
		out.WriteByte(digits[0])
		if len(digits) > 1 {
			out.WriteByte('.')
			out.WriteString(digits[1:])
		}
		out.WriteByte('e')
		if exponent < 0 {
			out.WriteByte('-')
		} else {
			out.WriteByte('+')
		}
		magnitude := exponent
		if magnitude < 0 {
			magnitude = -magnitude
		}
		if magnitude < 10 {
			out.WriteByte('0')
		}
		out.WriteString(strconv.Itoa(magnitude))
	}
	return out.String()
}

// ToJson is a recursive encoder producing the same text as Python's json.dumps with default settings (", "
// between items, ": " between key and value):
// nil -> null; bool -> true/false; int/int8/int16/int32/int64/*big.Int -> their decimal digits;
// float64/float32 -> Python's float repr; string -> a quoted, escaped string; *List and Tuple (Python's list
// and tuple) -> [..]; *OrderedMap -> {..} with string keys, in insertion order.
//
// NaN and the infinities have no JSON form and return an error wrapping ErrIllegalArgument (Python
// ValueError), as do containers that contain themselves (checked with the identities of the containers on
// the current path). Anything unsupported, or a map key that is not a string, returns an error wrapping
// ErrClassCast (Python TypeError).
//
// Time Complexity: O(n) in the size of the encoded text
// Space Complexity: O(depth) for the recursion plus the output
func ToJson(value any) (string, error) {
	var out strings.Builder
	if err := encode(value, map[any]bool{}, &out); err != nil {
		return "", err
	}
	return out.String(), nil
}

func encodeFloat(d float64, out *strings.Builder) error {
	if math.IsNaN(d) || math.IsInf(d, 0) {
		return fmt.Errorf("%w: %s cannot be encoded in JSON", ErrIllegalArgument, javaDouble(d))
	}
	out.WriteString(pythonFloatRepr(d))
	return nil
}

func encode(item any, path map[any]bool, out *strings.Builder) error {
	switch v := item.(type) {
	case nil:
		out.WriteString("null")
	case bool:
		out.WriteString(strconv.FormatBool(v))
	case int, int8, int16, int32, int64:
		fmt.Fprint(out, v)
	case *big.Int:
		out.WriteString(v.String())
	case float64:
		return encodeFloat(v, out)
	case float32:
		// Same as Java: go through the shortest decimal text of the float.
		d, _ := strconv.ParseFloat(strconv.FormatFloat(float64(v), 'g', -1, 32), 64)
		return encodeFloat(d, out)
	case string:
		encodeString(v, out)
	case *List:
		if path[v] {
			return fmt.Errorf("%w: circular reference", ErrIllegalArgument)
		}
		path[v] = true
		if err := encodeMembers(v.Items, path, out); err != nil {
			return err
		}
		delete(path, v)
	case Tuple:
		return encodeMembers(v, path, out)
	case *OrderedMap:
		if path[v] {
			return fmt.Errorf("%w: circular reference", ErrIllegalArgument)
		}
		path[v] = true
		out.WriteByte('{')
		for i, entry := range v.entries {
			key, isString := entry.Key.(string)
			if !isString {
				return fmt.Errorf("%w: dictionary keys must be strings, got %s", ErrClassCast, javaString(entry.Key))
			}
			if i > 0 {
				out.WriteString(", ")
			}
			encodeString(key, out)
			out.WriteString(": ")
			if err := encode(entry.Value, path, out); err != nil {
				return err
			}
		}
		out.WriteByte('}')
		delete(path, v)
	default:
		return fmt.Errorf("%w: %T is not JSON serialisable", ErrClassCast, item)
	}
	return nil
}

func encodeMembers(members []any, path map[any]bool, out *strings.Builder) error {
	out.WriteByte('[')
	for i, member := range members {
		if i > 0 {
			out.WriteString(", ")
		}
		if err := encode(member, path, out); err != nil {
			return err
		}
	}
	out.WriteByte(']')
	return nil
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

// parser is a minimal JSON reader (the stand-in for Python's json.loads): ints become *big.Int, other numbers
// float64, lists []any and objects *OrderedMap. Failures panic and are turned into errors by parseJSON.
type parser struct {
	text string
	pos  int
}

func parseJSON(text string) (result any, err error) {
	defer func() {
		if r := recover(); r != nil {
			result, err = nil, fmt.Errorf("parse error: %v", r)
		}
	}()
	p := &parser{text: text}
	result = p.value()
	if p.pos != len(text) {
		panic(fmt.Sprintf("trailing text at %d", p.pos))
	}
	return result, nil
}

func (p *parser) expect(literal string) {
	if !strings.HasPrefix(p.text[p.pos:], literal) {
		panic(fmt.Sprintf("expected %s at %d", literal, p.pos))
	}
	p.pos += len(literal)
}

func isIntLiteral(number string) bool {
	digits := strings.TrimPrefix(number, "-")
	if digits == "" {
		return false
	}
	for i := 0; i < len(digits); i++ {
		if digits[i] < '0' || digits[i] > '9' {
			return false
		}
	}
	return true
}

func (p *parser) value() any {
	c := p.text[p.pos]
	switch c {
	case 'n':
		p.expect("null")
		return nil
	case 't':
		p.expect("true")
		return true
	case 'f':
		p.expect("false")
		return false
	case '"':
		return p.str()
	case '[':
		p.pos++
		list := []any{}
		if p.text[p.pos] == ']' {
			p.pos++
			return list
		}
		for {
			list = append(list, p.value())
			if p.text[p.pos] == ',' {
				p.expect(", ")
			} else {
				p.expect("]")
				return list
			}
		}
	case '{':
		p.pos++
		m := NewOrderedMap()
		if p.text[p.pos] == '}' {
			p.pos++
			return m
		}
		for {
			key := p.str()
			p.expect(": ")
			m.Put(key, p.value())
			if p.text[p.pos] == ',' {
				p.expect(", ")
			} else {
				p.expect("}")
				return m
			}
		}
	}
	start := p.pos
	for p.pos < len(p.text) && strings.IndexByte("+-.0123456789eE", p.text[p.pos]) >= 0 {
		p.pos++
	}
	number := p.text[start:p.pos]
	if number == "" {
		panic(fmt.Sprintf("unexpected character at %d", start))
	}
	if isIntLiteral(number) {
		n, _ := new(big.Int).SetString(number, 10)
		return n
	}
	d, err := strconv.ParseFloat(number, 64)
	if err != nil {
		panic(err.Error())
	}
	return d
}

func (p *parser) str() string {
	p.expect("\"")
	var sb strings.Builder
	for p.text[p.pos] != '"' {
		c := p.text[p.pos]
		p.pos++
		if c != '\\' {
			sb.WriteByte(c)
			continue
		}
		escape := p.text[p.pos]
		p.pos++
		switch escape {
		case 'n':
			sb.WriteByte('\n')
		case 'r':
			sb.WriteByte('\r')
		case 't':
			sb.WriteByte('\t')
		case 'b':
			sb.WriteByte('\b')
		case 'f':
			sb.WriteByte('\f')
		case 'u':
			unit := p.hex4()
			// A UTF-16 surrogate pair (two escapes) is one Go rune.
			if utf16.IsSurrogate(unit) && strings.HasPrefix(p.text[p.pos:], "\\u") {
				save := p.pos
				p.pos += 2
				if combined := utf16.DecodeRune(unit, p.hex4()); combined != '\uFFFD' {
					unit = combined
				} else {
					p.pos = save
				}
			}
			sb.WriteRune(unit)
		default:
			sb.WriteByte(escape)
		}
	}
	p.pos++
	return sb.String()
}

func (p *parser) hex4() rune {
	n, err := strconv.ParseUint(p.text[p.pos:p.pos+4], 16, 32)
	if err != nil {
		panic(err.Error())
	}
	p.pos += 4
	return rune(n)
}

// normalize converts a Go value to the shape parser produces, so the two can be compared with jsonEqual.
func normalize(item any) any {
	switch v := item.(type) {
	case int:
		return big.NewInt(int64(v))
	case int8:
		return big.NewInt(int64(v))
	case int16:
		return big.NewInt(int64(v))
	case int32:
		return big.NewInt(int64(v))
	case int64:
		return big.NewInt(v)
	case float32:
		d, _ := strconv.ParseFloat(strconv.FormatFloat(float64(v), 'g', -1, 32), 64)
		return d
	case Tuple:
		return normalize(&List{Items: v})
	case *List:
		result := make([]any, 0, len(v.Items))
		for _, member := range v.Items {
			result = append(result, normalize(member))
		}
		return result
	case *OrderedMap:
		result := NewOrderedMap()
		for _, entry := range v.entries {
			result.Put(entry.Key, normalize(entry.Value))
		}
		return result
	}
	return item
}

// jsonEqual is Java's equals on the parsed shapes (maps compare without regard to order, doubles by bits).
func jsonEqual(a, b any) bool {
	switch x := a.(type) {
	case nil:
		return b == nil
	case bool:
		y, ok := b.(bool)
		return ok && x == y
	case string:
		y, ok := b.(string)
		return ok && x == y
	case float64:
		y, ok := b.(float64)
		return ok && math.Float64bits(x) == math.Float64bits(y)
	case *big.Int:
		y, ok := b.(*big.Int)
		return ok && x.Cmp(y) == 0
	case []any:
		y, ok := b.([]any)
		if !ok || len(x) != len(y) {
			return false
		}
		for i := range x {
			if !jsonEqual(x[i], y[i]) {
				return false
			}
		}
		return true
	case *OrderedMap:
		y, ok := b.(*OrderedMap)
		if !ok || x.Len() != y.Len() {
			return false
		}
		for _, entry := range x.entries {
			other, found := y.Get(entry.Key)
			if !found || !jsonEqual(entry.Value, other) {
				return false
			}
		}
		return true
	}
	return false
}

func isAscii(text string) bool {
	for i := 0; i < len(text); i++ {
		if text[i] >= 128 {
			return false
		}
	}
	return true
}

func mapOf(keysAndValues ...any) *OrderedMap {
	m := NewOrderedMap()
	for i := 0; i < len(keysAndValues); i += 2 {
		m.Put(keysAndValues[i].(string), keysAndValues[i+1])
	}
	return m
}

func listOf(members ...any) *List {
	return &List{Items: append([]any{}, members...)}
}

// thrownBy returns the error produced by ToJson(value), or nil if it encoded without error.
func thrownBy(value any) error {
	_, err := ToJson(value)
	return err
}

var alphabet = []string{"a", "Z", " ", "\"", "\\", "\n", "\u00e9", "\u4e2d", "\U0001F600", "\u0000", "/"}

func randomString(rng *rand.Rand, maxLength int) string {
	var sb strings.Builder
	length := rng.Intn(maxLength + 1)
	for i := 0; i < length; i++ {
		sb.WriteString(alphabet[rng.Intn(len(alphabet))])
	}
	return sb.String()
}

func randomValue(rng *rand.Rand, depth int) any {
	bound := 5
	if depth < 4 {
		bound = 8
	}
	switch rng.Intn(bound) {
	case 0:
		return nil
	case 1:
		return rng.Intn(2) == 1
	case 2:
		return int64(rng.Float64()*2_000_000_000_001.0) - 1_000_000_000_000
	case 3:
		choices := []float64{(rng.Float64()*2 - 1) * 1e6, 1e-7, 123456789.125, 1e300}
		return choices[rng.Intn(len(choices))]
	case 4:
		return randomString(rng, 6)
	case 5, 6:
		length := rng.Intn(5)
		list := &List{}
		for i := 0; i < length; i++ {
			list.Items = append(list.Items, randomValue(rng, depth+1))
		}
		return list
	default:
		length := rng.Intn(5)
		m := NewOrderedMap()
		for i := 0; i < length; i++ {
			key := randomString(rng, 3)
			m.Put(key, randomValue(rng, depth+1))
		}
		return m
	}
}

// javaDouble renders a float64 like Java's Double.toString.
func javaDouble(d float64) string {
	switch {
	case math.IsNaN(d):
		return "NaN"
	case math.IsInf(d, 1):
		return "Infinity"
	case math.IsInf(d, -1):
		return "-Infinity"
	case d == 0:
		if math.Signbit(d) {
			return "-0.0"
		}
		return "0.0"
	}
	abs := math.Abs(d)
	if abs >= 1e-3 && abs < 1e7 {
		text := strconv.FormatFloat(d, 'f', -1, 64)
		if !strings.Contains(text, ".") {
			text += ".0"
		}
		return text
	}
	text := strconv.FormatFloat(d, 'e', -1, 64)
	e := strings.IndexByte(text, 'e')
	mantissa := text[:e]
	if !strings.Contains(mantissa, ".") {
		mantissa += ".0"
	}
	exponent, _ := strconv.Atoi(text[e+1:])
	return mantissa + "E" + strconv.Itoa(exponent)
}

// javaString renders a value like Java's String.valueOf / Arrays.deepToString (for messages only).
func javaString(value any) string {
	switch v := value.(type) {
	case nil:
		return "null"
	case string:
		return v
	case float64:
		return javaDouble(v)
	case float32:
		return javaDouble(float64(v))
	case *big.Int:
		return v.String()
	case *List:
		return javaString(Tuple(v.Items))
	case Tuple:
		parts := make([]string, len(v))
		for i, member := range v {
			parts[i] = javaString(member)
		}
		return "[" + strings.Join(parts, ", ") + "]"
	case *OrderedMap:
		parts := make([]string, len(v.entries))
		for i, entry := range v.entries {
			parts[i] = javaString(entry.Key) + "=" + javaString(entry.Value)
		}
		return "{" + strings.Join(parts, ", ") + "}"
	}
	return fmt.Sprint(value)
}

func describe(value any) string {
	if s, ok := value.(string); ok {
		encoded, _ := ToJson(s)
		return encoded
	}
	return javaString(value)
}

func listString(items []string) string {
	return "[" + strings.Join(items, ", ") + "]"
}

func main() {
	listResult, _ := ToJson(listOf(nil, 123, listOf("a", "b"), mapOf("c", "d")))
	expectedPrompt := "[null, 123, [\"a\", \"b\"], {\"c\": \"d\"}]"
	check(1, listResult == expectedPrompt, "prompt example | Got: "+listResult)

	negativeZero := math.Copysign(0, -1)
	testCases := []struct {
		value    any
		expected string
	}{
		{nil, "null"}, {true, "true"}, {false, "false"}, {0, "0"}, {-17, "-17"}, {3.5, "3.5"}, {1e22, "1e+22"},
		{negativeZero, "-0.0"},
		{"", "\"\""}, {"hi", "\"hi\""}, {listOf(), "[]"}, {mapOf(), "{}"},
		{Tuple{1, 2}, "[1, 2]"}, // a Python tuple
		{listOf(listOf(), mapOf()), "[[], {}]"},
		{"say \"hi\"\n\ttab\\", "\"say \\\"hi\\\"\\n\\ttab\\\\\""}, {"caf\u00e9", "\"caf\\u00e9\""},
		{"\U0001F600", "\"\\ud83d\\ude00\""}, {"\u0001", "\"\\u0001\""},
		{mapOf("a", listOf(1, mapOf("b", nil)), "c", true), "{\"a\": [1, {\"b\": null}], \"c\": true}"},
		{new(big.Int).Exp(big.NewInt(10), big.NewInt(30), nil), "1000000000000000000000000000000"},
	}
	testNumber := 1
	for _, testCase := range testCases {
		testNumber++
		encoded, err := ToJson(testCase.value)
		// json.dumps is not available in Go's standard library with this text format: reading the text back and
		// comparing with the value stands in for it.
		parsed, parseErr := parseJSON(encoded)
		readsBack := err == nil && parseErr == nil && jsonEqual(parsed, normalize(testCase.value))
		check(testNumber, encoded == testCase.expected && readsBack && isAscii(encoded),
			describe(testCase.value)+" | Expected: "+testCase.expected+", Got: "+encoded)
	}

	testNumber++
	var outcomes []string
	rejected := []struct {
		value any
		want  error
	}{
		{math.NaN(), ErrIllegalArgument}, {math.Inf(1), ErrIllegalArgument},
		{math.Inf(-1), ErrIllegalArgument},
		{func() any { m := NewOrderedMap(); m.Put(1, "a"); return m }(), ErrClassCast},
		{map[any]struct{}{1: {}, 2: {}}, ErrClassCast}, // a Java Set
		{struct{}{}, ErrClassCast},                     // a plain Object
		{[]byte{'x'}, ErrClassCast},                    // a byte[]
	}
	for _, entry := range rejected {
		if err := thrownBy(entry.value); !errors.Is(err, entry.want) {
			outcomes = append(outcomes, describe(entry.value))
		}
	}
	loop := &List{}
	loop.Items = append(loop.Items, loop)
	if !errors.Is(thrownBy(loop), ErrIllegalArgument) {
		outcomes = append(outcomes, "circular list")
	}
	selfMap := NewOrderedMap()
	selfMap.Put("me", listOf(selfMap))
	if !errors.Is(thrownBy(selfMap), ErrIllegalArgument) {
		outcomes = append(outcomes, "circular map")
	}
	shared := listOf(1)
	sharedText, _ := ToJson(listOf(shared, shared))
	okShared := sharedText == "[[1], [1]]"
	check(testNumber, len(outcomes) == 0 && okShared,
		"NaN/inf, non-string keys, sets, byte arrays, objects and circular references are rejected; the same "+
			"list used twice (not circular) is fine | Accepted: "+listString(outcomes))

	testNumber++
	rng := rand.New(rand.NewSource(184))
	var bad []string
	for i := 0; i < 1500; i++ {
		value := randomValue(rng, 0)
		encoded, err := ToJson(value)
		ok := false
		if err == nil {
			if parsed, parseErr := parseJSON(encoded); parseErr == nil {
				ok = jsonEqual(parsed, normalize(value)) && isAscii(encoded)
			}
		}
		if !ok {
			bad = append(bad, encoded)
		}
	}
	check(testNumber, len(bad) == 0,
		"1500 seeded random nested values: the text is pure ASCII and a JSON reader reads it back to the same "+
			"value | Bad: "+listString(bad[:min(1, len(bad))]))

	// Extra: Python's float repr rules (fixed notation for exponents -4..15, shortest round-trip digits).
	testNumber++
	// Runtime sum: the constant expression 0.1 + 0.2 would be folded exactly to 0.3 by the Go compiler.
	tenth, fifth := 0.1, 0.2
	third := 1.0
	third /= 3
	floats := []struct {
		value    float64
		expected string
	}{
		{0.1, "0.1"}, {100.0, "100.0"}, {1e15, "1000000000000000.0"}, {1e16, "1e+16"}, {1.5e16, "1.5e+16"},
		{0.0001, "0.0001"}, {0.00001, "1e-05"}, {1e-7, "1e-07"}, {1e300, "1e+300"}, {123456789.125, "123456789.125"},
		{math.SmallestNonzeroFloat64, "5e-324"}, {math.MaxFloat64, "1.7976931348623157e+308"}, {-2.5e-10, "-2.5e-10"},
		{third, "0.3333333333333333"}, {tenth + fifth, "0.30000000000000004"}, {2e-3, "0.002"},
	}
	var wrong []string
	for _, entry := range floats {
		got, _ := ToJson(entry.value)
		if got != entry.expected {
			wrong = append(wrong, javaDouble(entry.value)+" -> "+got)
		}
	}
	check(testNumber, len(wrong) == 0, "floats are written exactly like Python's repr | Wrong: "+listString(wrong))

	if failures > 0 {
		os.Exit(1)
	}
}
