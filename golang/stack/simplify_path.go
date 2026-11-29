//go:build ignore

// This problem was asked by Quora.
//
// Given an absolute pathname that may have . or .. as part of it, return
// the shortest standardized path.
//
// For example, given "/usr/bin/../bin/./scripts/../", return "/usr/bin/"

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"strings"
)

// ErrNotAbsolute is returned when the path does not start with "/".
var ErrNotAbsolute = errors.New("path must be absolute")

// SimplifyPath processes the components left to right with a stack: "" and "."
// change nothing (they come from doubled slashes and the current directory), ".."
// pops the last directory if there is one (at the root it stays at the root, as in
// a real file system), and anything else is pushed. Joining the stack gives the
// result.
//
// The prompt's expected output keeps a trailing slash ("/usr/bin/"). By default
// (trailingSlash is nil) the slash is kept only when the input shows it was written
// as a directory, i.e. it ends in "/", "/." or "/..", so a result is never longer
// than it needs to be: "/a/b/c" stays "/a/b/c". Pass a pointer to true or false to
// force either form. The root is always "/".
//
// Returns ErrNotAbsolute when the path is not absolute.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func SimplifyPath(path string, trailingSlash *bool) (string, error) {
	if !strings.HasPrefix(path, "/") {
		return "", ErrNotAbsolute
	}

	var keepSlash bool
	if trailingSlash != nil {
		keepSlash = *trailingSlash
	} else {
		keepSlash = strings.HasSuffix(path, "/") || strings.HasSuffix(path, "/.") || strings.HasSuffix(path, "/..")
	}

	var stack []string
	for _, part := range strings.Split(path, "/") {
		if part == "" || part == "." {
			continue
		}
		if part == ".." {
			if len(stack) > 0 {
				stack = stack[:len(stack)-1]
			}
		} else {
			stack = append(stack, part)
		}
	}

	if len(stack) == 0 {
		return "/", nil
	}
	result := "/" + strings.Join(stack, "/")
	if keepSlash {
		result += "/"
	}
	return result, nil
}

// SimplifyPathDefault is SimplifyPath with the trailing slash kept only if the input
// shows a directory (the Java one-argument overload).
func SimplifyPathDefault(path string) (string, error) {
	return SimplifyPath(path, nil)
}

// posixNormpath is an independent oracle: a port of Python's posixpath.normpath for
// absolute paths (never produces a trailing slash).
func posixNormpath(path string) string {
	initialSlashes := 0
	if strings.HasPrefix(path, "/") {
		initialSlashes = 1
	}
	// POSIX gives exactly two leading slashes a special meaning; three or more collapse to one.
	if initialSlashes == 1 && strings.HasPrefix(path, "//") && !strings.HasPrefix(path, "///") {
		initialSlashes = 2
	}
	var newComps []string
	for _, comp := range strings.Split(path, "/") {
		if comp == "" || comp == "." {
			continue
		}
		lastIsDots := len(newComps) > 0 && newComps[len(newComps)-1] == ".."
		if comp != ".." || (initialSlashes == 0 && len(newComps) == 0) || lastIsDots {
			newComps = append(newComps, comp)
		} else if len(newComps) > 0 {
			newComps = newComps[:len(newComps)-1]
		}
	}
	joined := strings.Join(newComps, "/")
	if initialSlashes > 0 {
		joined = strings.Repeat("/", initialSlashes) + joined
	}
	if joined == "" {
		return "."
	}
	return joined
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
	cases := [][2]string{
		{"/usr/bin/../bin/./scripts/../", "/usr/bin/"},
		{"/", "/"},
		{"/a/b/c", "/a/b/c"}, // no trailing slash in, none out
		{"/a/./b/./c/", "/a/b/c/"},
		{"/a//b///c", "/a/b/c"},
		{"/..", "/"}, // cannot go above the root
		{"/../../a", "/a"},
		{"/a/b/../../..", "/"},
		{"/a/b/..", "/a/"}, // ends in "..": written as a directory
		{"/a/b/.", "/a/b/"},
		{"/a/../b/../c", "/c"},
		{"/home/./user/../docs/./notes.txt", "/home/docs/notes.txt"},
		{"/a/.../b", "/a/.../b"}, // "..." is an ordinary name
	}

	testNumber := 0
	for _, c := range cases {
		testNumber++
		result, _ := SimplifyPathDefault(c[0])
		check(testNumber, result == c[1], fmt.Sprintf("\"%s\" | Expected: \"%s\", Got: \"%s\"", c[0], c[1], result))
	}

	testNumber++
	yes, no := true, false
	forcedOff, _ := SimplifyPath("/usr/bin/../bin/./scripts/../", &no)
	forcedOn, _ := SimplifyPath("/a/b", &yes)
	check(testNumber, forcedOff == "/usr/bin" && forcedOn == "/a/b/",
		fmt.Sprintf("trailingSlash can be forced either way | Expected: (/usr/bin, /a/b/), Got: (%s, %s)", forcedOff, forcedOn))

	testNumber++
	if _, err := SimplifyPathDefault("usr/bin"); errors.Is(err, ErrNotAbsolute) {
		check(testNumber, true, "relative path returns ErrNotAbsolute")
	} else {
		check(testNumber, false, "relative path | Expected: ErrNotAbsolute")
	}

	testNumber++
	rng := rand.New(rand.NewSource(42))
	choices := []string{"a", "b", "c", ".", "..", ""}
	var bad []string
	for round := 0; round < 500; round++ {
		count := rng.Intn(10)
		// Same as Python's "/" + "/".join(parts): each part is preceded by a slash, and no parts gives "/".
		var sb strings.Builder
		for i := 0; i < count; i++ {
			sb.WriteByte('/')
			sb.WriteString(choices[rng.Intn(len(choices))])
		}
		path := sb.String()
		if count == 0 {
			path = "/"
		}
		if strings.HasPrefix(path, "//") && !strings.HasPrefix(path, "///") {
			continue // POSIX gives exactly two leading slashes a special meaning
		}
		expected := posixNormpath(path)
		got, _ := SimplifyPath(path, &no)
		if got != expected {
			bad = append(bad, path+" -> "+expected)
		}
	}
	check(testNumber, len(bad) == 0, fmt.Sprintf("500 seeded random paths match posixpath.normpath | Bad: %v",
		bad[:min(2, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
