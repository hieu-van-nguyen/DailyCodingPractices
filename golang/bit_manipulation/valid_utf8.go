//go:build ignore

// This problem was asked by Google.
//
// UTF-8 is a character encoding that maps each symbol to one, two, three, or
// four bytes.
//
// For example, the Euro sign, U+20AC, corresponds to the three bytes 11100010
// 10000010 10101100. The rules for mapping characters are as follows:
//
// For a single-byte character, the first bit must be zero.
// For an n-byte character, the first byte starts with n ones and a zero. The
// other n - 1 bytes all start with 10.
// Visually, this can be represented as follows.
//
//	Bytes   |           Byte format
//	-----------------------------------------------
//	   1     | 0xxxxxxx
//	   2     | 110xxxxx 10xxxxxx
//	   3     | 1110xxxx 10xxxxxx 10xxxxxx
//	   4     | 11110xxx 10xxxxxx 10xxxxxx 10xxxxxx
//
// Write a program that takes in an array of integers representing byte values,
// and returns whether it is a valid UTF-8 encoding.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"regexp"
	"strings"
	"unicode/utf8"
)

// ErrNotByte is returned for an element outside 0..255 (Java's IllegalArgumentException).
var ErrNotByte = errors.New("not a byte value")

// IsValidUtf8 returns whether the slice of byte values is a valid UTF-8 encoding.
//
// Scans the bytes once, tracking how many continuation bytes (10xxxxxx) the current character still needs.
// With masks:
//   - expecting a lead byte: 0xxxxxxx is a whole character; 110xxxxx, 1110xxxx and 11110xxx start
//     characters of 2, 3 and 4 bytes (1, 2 and 3 continuation bytes to come); anything else (a stray
//     10xxxxxx, or 11111xxx) cannot start a character;
//   - expecting a continuation byte: it must match 10xxxxxx.
//
// Valid iff every byte fits and no character is left unfinished at the end. An empty slice encodes no
// characters and is valid.
//
// This checks the STRUCTURE in the prompt's table only. It does not apply the Unicode-level rules that real
// decoders add: it accepts overlong encodings (such as C0 80 for NUL), surrogate code points and values above
// U+10FFFF, because the prompt's rules allow them.
//
// Every element must be an integer in 0..255, otherwise an error wrapping ErrNotByte is returned (that is
// not a byte at all, as opposed to an invalid encoding). As in the Python version the check happens while
// scanning, so an invalid encoding found earlier returns false before a later non-byte element is looked at.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func IsValidUtf8(data []int) (bool, error) {
	needed := 0
	for _, value := range data {
		if value < 0 || value > 255 {
			return false, fmt.Errorf("%d: %w", value, ErrNotByte)
		}
		if needed != 0 {
			if value&0xC0 != 0x80 {
				return false, nil
			}
			needed--
		} else if value&0x80 == 0x00 {
			continue
		} else if value&0xE0 == 0xC0 {
			needed = 1
		} else if value&0xF0 == 0xE0 {
			needed = 2
		} else if value&0xF8 == 0xF0 {
			needed = 3
		} else {
			return false, nil
		}
	}
	return needed == 0, nil
}

// isValid is a test convenience for inputs known to be real bytes.
func isValid(data []int) bool {
	ok, err := IsValidUtf8(data)
	if err != nil {
		panic(err)
	}
	return ok
}

// The prompt's table written as a regular expression over raw bytes (each byte becomes the code point of the
// same value, i.e. Latin-1, matching Go regexp's code-point semantics).
var table = regexp.MustCompile(`^(?:[\x00-\x7f]|[\xc0-\xdf][\x80-\xbf]|[\xe0-\xef][\x80-\xbf]{2}|[\xf0-\xf7][\x80-\xbf]{3})*$`)

// IsValidUtf8ByRegex is an independent oracle: the prompt's table as a regular expression.
func IsValidUtf8ByRegex(data []int) bool {
	var raw strings.Builder
	for _, value := range data {
		raw.WriteRune(rune(value))
	}
	return table.MatchString(raw.String())
}

// IsValidUtf8Strict uses the standard library's strict UTF-8 validation, only as a cross-check in the tests.
func IsValidUtf8Strict(data []int) bool {
	raw := make([]byte, len(data))
	for i, value := range data {
		raw[i] = byte(value)
	}
	return utf8.Valid(raw)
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

func unsigned(raw []byte) []int {
	out := make([]int, len(raw))
	for i, b := range raw {
		out[i] = int(b)
	}
	return out
}

func main() {
	euro := []int{0b11100010, 0b10000010, 0b10101100}
	check(1, isValid(euro), "the prompt's Euro sign | Expected: true")
	check(2, isValid(unsigned([]byte("\u20ac"))), "the bytes Go produces for the Euro sign match")

	cases := []struct {
		name     string
		data     []int
		expected bool
	}{
		{"empty array", []int{}, true},
		{"ASCII", []int{72, 105}, true},
		{"two-byte character", []int{0xC3, 0xA9}, true},
		{"four-byte character", []int{0xF0, 0x9F, 0x98, 0x80}, true},
		{"mixed lengths", []int{0x41, 0xC3, 0xA9, 0xE2, 0x82, 0xAC, 0xF0, 0x9F, 0x98, 0x80, 0x7A}, true},
		{"stray continuation byte", []int{0x80}, false},
		{"continuation byte after ASCII", []int{0x41, 0xA9}, false},
		{"truncated 2-byte character", []int{0xC3}, false},
		{"truncated 3-byte character", []int{0xE2, 0x82}, false},
		{"truncated 4-byte at the end", []int{0x41, 0xF0, 0x9F, 0x98}, false},
		{"lead byte where a continuation is needed", []int{0xE2, 0x82, 0x41}, false},
		{"5-byte lead 11111000", []int{0xF8, 0x80, 0x80, 0x80, 0x80}, false},
		{"0xFF", []int{0xFF}, false},
		{"two lead bytes in a row", []int{0xC3, 0xC3, 0xA9}, false},
		{"too many continuation bytes", []int{0xC3, 0xA9, 0xA9}, false},
	}
	number := 2
	for _, c := range cases {
		number++
		result := isValid(c.data)
		check(number, result == c.expected, fmt.Sprintf("%s | Expected: %t, Got: %t", c.name, c.expected, result))
	}

	number++
	check(number, isValid([]int{0xC0, 0x80}) && !IsValidUtf8Strict([]int{0xC0, 0x80}),
		"documented leniency: the overlong C0 80 matches the prompt's table, though Go's strict validator rejects it")

	// The Python version also rejects non-int elements (1.5, "a", None); a []int cannot hold those, so only
	// out-of-range values remain to be tested.
	number++
	accepted := 0
	for _, data := range [][]int{{256}, {-1}, {math.MaxInt32}, {math.MinInt32}} {
		if _, err := IsValidUtf8(data); err == nil {
			accepted++
		}
	}
	check(number, accepted == 0,
		fmt.Sprintf("non-byte values return an error (type checks of the Python test do not apply to []int) | Accepted: %d", accepted))

	rng := rand.New(rand.NewSource(101))
	pool := []int{0x00, 0x41, 0x7F, 0x80, 0xA9, 0xBF, 0xC0, 0xC3, 0xDF, 0xE0, 0xE2, 0xEF, 0xF0, 0xF4, 0xF7, 0xF8, 0xFF, 0x82, 0xAC, 0x9F, 0x98}

	number++
	bad := 0
	validCount := 0
	invalidCount := 0
	for round := 0; round < 5000; round++ {
		data := make([]int, rng.Intn(7))
		for i := range data {
			data[i] = pool[rng.Intn(len(pool))]
		}
		result := isValid(data)
		if result {
			validCount++
		} else {
			invalidCount++
		}
		if result != IsValidUtf8ByRegex(data) {
			bad++
		}
	}
	check(number, bad == 0 && validCount > 300 && invalidCount > 300,
		fmt.Sprintf("5000 seeded random byte arrays equal the regex form of the prompt's table (%d valid, %d invalid) | Bad: %d",
			validCount, invalidCount, bad))

	number++
	widePool := append([]int{}, pool...)
	for i := 0; i < 256; i++ {
		widePool = append(widePool, i)
	}
	bad = 0
	strictAccepts := 0
	lenientOnly := 0
	for round := 0; round < 3000; round++ {
		data := make([]int, rng.Intn(6))
		for i := range data {
			data[i] = widePool[rng.Intn(len(widePool))]
		}
		ours := isValid(data)
		strict := IsValidUtf8Strict(data)
		if strict {
			strictAccepts++
		}
		if ours && !strict {
			lenientOnly++
		}
		if strict && !ours {
			bad++
		}
	}
	check(number, bad == 0 && strictAccepts > 100 && lenientOnly > 0,
		fmt.Sprintf("anything Go's strict validator accepts is accepted here (%d such arrays; %d accepted only by the more lenient structural check) | Bad: %d",
			strictAccepts, lenientOnly, bad))

	number++
	bad = 0
	for round := 0; round < 1000; round++ {
		var text strings.Builder
		length := rng.Intn(7)
		for i := 0; i < length; i++ {
			var codePoint int
			switch rng.Intn(4) {
			case 0:
				codePoint = 0x20 + rng.Intn(0x7E-0x20+1)
			case 1:
				codePoint = 0xA0 + rng.Intn(0x7FF-0xA0+1)
			case 2:
				codePoint = 0x800 + rng.Intn(0xD7FF-0x800+1)
			default:
				codePoint = 0x10000 + rng.Intn(0x10FFFF-0x10000+1)
			}
			text.WriteRune(rune(codePoint))
		}
		if !isValid(unsigned([]byte(text.String()))) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("1000 random strings encoded by Go's own encoder are accepted | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
