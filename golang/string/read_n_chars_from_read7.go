//go:build ignore

// This problem was asked by Microsoft.
//
// Using a read7() method that returns 7 characters from a file, implement
// readN(n) which reads n characters.
//
// For example, given a file with the content "Hello world", three read7()
// returns "Hello w", "orld" and then "".

package main

import (
	"fmt"
	"os"
	"strings"
)

// FileReader wraps a read7()-like primitive and buffers whatever it over-reads so later ReadN() calls can pick up
// exactly where the previous one left off. The buffer is the crux of the problem: a read7() chunk rarely
// lines up with the caller's requested n, so leftover characters from one call must persist as state into
// the next. (An empty chunk signals end of file; Java's null chunk has no Go counterpart.)
//
// Time Complexity: O(n) per ReadN(n) call (amortized across read7() calls, each character is buffered
// and consumed exactly once)
// Space Complexity: O(1) extra beyond the up-to-6-character buffer
type FileReader struct {
	read7     func() string
	buffer    string
	exhausted bool
}

// NewFileReader creates a FileReader over the given read7 primitive.
func NewFileReader(read7 func() string) *FileReader {
	return &FileReader{read7: read7}
}

// ReadN reads up to n characters (fewer only when the file ends); n <= 0 returns "".
func (r *FileReader) ReadN(n int) string {
	var result strings.Builder
	remaining := n

	for remaining > 0 {
		if r.buffer != "" {
			count := min(remaining, len(r.buffer))
			result.WriteString(r.buffer[:count])
			r.buffer = r.buffer[count:]
			remaining -= count
		} else if !r.exhausted {
			chunk := r.read7()
			if chunk == "" {
				r.exhausted = true
			} else {
				r.buffer = chunk
			}
		} else {
			break
		}
	}

	return result.String()
}

// MakeRead7 builds a read7()-like function that walks through a fixed (ASCII) string.
func MakeRead7(content string) func() string {
	position := 0
	return func() string {
		end := min(len(content), position+7)
		chunk := content[position:end]
		position += len(chunk)
		return chunk
	}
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
	// Reproduces the prompt's exact read7() sequence: "Hello w", "orld", "".
	prompt := MakeRead7("Hello world")
	c1, c2, c3 := prompt(), prompt(), prompt()
	check(1, c1 == "Hello w" && c2 == "orld" && c3 == "",
		"MakeRead7 yields the prompt's chunks \"Hello w\", \"orld\", \"\"")

	reader := NewFileReader(MakeRead7("Hello world"))

	result1 := reader.ReadN(3)
	check(2, result1 == "Hel", fmt.Sprintf("ReadN(3) | Expected: Hel, Got: \"%s\"", result1))

	// Leftover "lo w" from the first read7() call must carry over.
	result2 := reader.ReadN(3)
	check(3, result2 == "lo ", fmt.Sprintf("ReadN(3) (buffered leftover) | Expected: 'lo ', Got: \"%s\"", result2))

	// Remaining content is "world" (5 chars); asking for 10 should yield just those 5.
	result3 := reader.ReadN(10)
	check(4, result3 == "world", fmt.Sprintf("ReadN(10) past end of file | Expected: world, Got: \"%s\"", result3))

	// Further reads after exhaustion return empty.
	result4 := reader.ReadN(5)
	check(5, result4 == "", fmt.Sprintf("ReadN(5) after exhaustion | Expected: '', Got: \"%s\"", result4))

	// A single ReadN() call spanning multiple read7() calls.
	reader2 := NewFileReader(MakeRead7("abcdefghij"))
	result5 := reader2.ReadN(9)
	check(6, result5 == "abcdefghi",
		fmt.Sprintf("ReadN(9) spanning two read7() calls | Expected: abcdefghi, Got: \"%s\"", result5))

	// Extra: n = 0 and negative n read nothing and consume nothing.
	reader3 := NewFileReader(MakeRead7("abc"))
	a, b, c := reader3.ReadN(0), reader3.ReadN(-2), reader3.ReadN(5)
	check(7, a == "" && b == "" && c == "abc", "ReadN(0) and ReadN(-2) return \"\" without consuming input")

	if failures > 0 {
		os.Exit(1)
	}
}
