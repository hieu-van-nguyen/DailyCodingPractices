//go:build ignore

// This problem was asked by Google.
//
// Suppose we represent our file system by a string in the following manner:
//
// The string "dir\n\tsubdir1\n\tsubdir2\n\t\tfile.ext" represents:
//
// dir
//     subdir1
//     subdir2
//         file.ext
//
// The directory dir contains an empty sub-directory subdir1 and a
// sub-directory subdir2 containing a file file.ext.
//
// The string "dir\n\tsubdir1\n\t\tfile1.ext\n\t\tsubsubdir1\n\tsubdir2\n\t\tsubsubdir2\n\t\t\tfile2.ext"
// represents:
//
// dir
//     subdir1
//         file1.ext
//         subsubdir1
//     subdir2
//         subsubdir2
//             file2.ext
//
// The directory dir contains two sub-directories subdir1 and subdir2.
// subdir1 contains a file file1.ext and an empty second-level sub-directory
// subsubdir1. subdir2 contains a second-level sub-directory subsubdir2
// containing a file file2.ext.
//
// We are interested in finding the longest (number of characters) absolute
// path to a file within our file system. For example, in the second example
// above, the longest absolute path is "dir/subdir2/subsubdir2/file2.ext", and
// its length is 32 (not including the double quotes).
//
// Given a string representing the file system in the above format, return
// the length of the longest absolute path to a file in the abstracted file
// system. If there is no file in the system, return 0.
//
// Note:
// The name of a file contains at least a period and an extension.
// The name of a directory or sub-directory will not contain a period.

package main

import (
	"errors"
	"fmt"
	"os"
	"strings"
)

// ErrNoSuchElement is returned for a malformed file system (the counterpart of Java's NoSuchElementException).
var ErrNoSuchElement = errors.New("no such element")

// LongestAbsoluteFilePath returns the length of the longest absolute file path in fs.
//
// Each line's indentation depth (count of leading tabs) tells us where it sits in the tree. We track, per
// depth, the cumulative path length built so far (a "stack" keyed by depth rather than a literal stack,
// since a line can jump back to any shallower depth). Directories extend the length at depth+1 (name + a
// separator); files are only ever candidates for the answer, never extended further.
//
// A line indented deeper than any directory seen so far (a malformed file system) returns an error wrapping
// ErrNoSuchElement, the counterpart of the Python KeyError.
//
// Time Complexity: O(total characters in fs)
// Space Complexity: O(max depth)
func LongestAbsoluteFilePath(fs string) (int, error) {
	if fs == "" {
		return 0, nil
	}

	maxLen := 0
	pathLenAtDepth := map[int]int{0: 0}

	for _, line := range strings.Split(fs, "\n") {
		depth := 0
		for depth < len(line) && line[depth] == '\t' {
			depth++
		}
		name := line[depth:]

		parentLength, found := pathLenAtDepth[depth]
		if !found {
			return 0, fmt.Errorf("%w: no directory at depth %d", ErrNoSuchElement, depth-1)
		}
		if strings.Contains(name, ".") {
			maxLen = max(maxLen, parentLength+len(name))
		} else {
			pathLenAtDepth[depth+1] = parentLength + len(name) + 1
		}
	}

	return maxLen, nil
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
	inputs := []string{
		"dir\n\tsubdir1\n\tsubdir2\n\t\tfile.ext",
		"dir\n\tsubdir1\n\t\tfile1.ext\n\t\tsubsubdir1\n\tsubdir2\n\t\tsubsubdir2\n\t\t\tfile2.ext",
		"dir\n\tsubdir1\n\tsubdir2", // no files anywhere
		"",
		"a.txt", // single file at the root
	}
	expecteds := []int{len("dir/subdir2/file.ext"), 32, 0, 0, len("a.txt")}

	for i := range inputs {
		result, err := LongestAbsoluteFilePath(inputs[i])
		check(i+1, err == nil && result == expecteds[i], fmt.Sprintf("Expected: %d, Got: %d", expecteds[i], result))
	}

	// Extra: a malformed indentation jump is reported like the Python KeyError.
	_, err := LongestAbsoluteFilePath("dir\n\t\tfile.ext")
	check(6, errors.Is(err, ErrNoSuchElement), "indentation deeper than any known directory returns ErrNoSuchElement")

	if failures > 0 {
		os.Exit(1)
	}
}
