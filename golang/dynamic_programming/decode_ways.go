//go:build ignore

// This problem was asked by Facebook.
//
// Given the mapping a = 1, b = 2, ... z = 26, and an encoded message, count
// the number of ways it can be decoded.
//
// For example, the message '111' would give 3, since it could be decoded as
// 'aaa', 'ka', and 'ak'.
//
// You can assume that the messages are decodable. For example, '001' is not
// allowed.

package main

import (
	"fmt"
	"os"
)

// DecodeWays counts the ways to decode message (nil stands in for Java's null).
//
// Bottom-up DP where dp[i] is the number of ways to decode message[:i]. At each position, a single digit
// contributes dp[i-1] ways if it is nonzero (a lone '0' can't stand alone), and the last two digits
// contribute dp[i-2] ways if they form a valid 10-26 pair.
//
// A nil or empty message gives 0. The result is an int64 (it grows like a Fibonacci number, so it is exact
// for messages of up to about 90 digits).
//
// Time Complexity: O(n)
// Space Complexity: O(1) (two rolling variables instead of a full dp array)
func DecodeWays(message *string) int64 {
	if message == nil || *message == "" {
		return 0
	}

	s := *message
	n := len(s)
	// dp[i-2], dp[i-1] rolled into twoBack / oneBack
	var twoBack int64 = 1 // dp[0]: empty prefix, one way
	var oneBack int64     // dp[1]
	if s[0] != '0' {
		oneBack = 1
	}

	for i := 2; i <= n; i++ {
		var ways int64
		oneDigit := s[i-1]
		twoDigit := s[i-2 : i]

		if oneDigit != '0' {
			ways += oneBack
		}

		if twoDigit >= "10" && twoDigit <= "26" {
			ways += twoBack
		}

		twoBack = oneBack
		oneBack = ways
	}

	return oneBack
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
	// The problem guarantees inputs are always decodable (e.g. '001' is
	// disallowed), so every case below is a well-formed encoded message.
	messages := []string{"111", "12", "226", "10", "27", "1", ""}
	expected := []int64{3, 2, 3, 1, 1, 1, 0}
	for i := range messages {
		result := DecodeWays(&messages[i])
		check(i+1, result == expected[i],
			fmt.Sprintf("Input: '%s' | Expected: %d, Got: %d", messages[i], expected[i], result))
	}

	check(len(messages)+1, DecodeWays(nil) == 0, "nil message is treated like the empty message | Expected: 0")

	if failures > 0 {
		os.Exit(1)
	}
}
