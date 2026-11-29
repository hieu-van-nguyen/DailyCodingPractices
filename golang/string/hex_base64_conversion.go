//go:build ignore

// This problem was asked by Paypal.
//
// Read this Wikipedia article on Base64 encoding.
//
// Implement a function that converts a hex string to base64.
//
// For example, the string:
//
// deadbeef
// should produce:
//
// 3q2+7w==
//
// This problem was asked by Google.
//
// Yesterday you implemented a function that encodes a hexadecimal string into Base64.
//
// Write a function to decode a Base64 string back to a hexadecimal string.
//
// For example, the following string:
//
// 3q2+7w==
// should produce:
//
// deadbeef

package main

import (
	"encoding/base64"
	"encoding/hex"
	"errors"
	"fmt"
	"math/rand"
	"os"
	"strings"
)

// Alphabet is the standard Base64 alphabet.
const Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
const hexDigits = "0123456789abcdef"

func hexValue(c rune) int {
	switch {
	case c >= '0' && c <= '9':
		return int(c - '0')
	case c >= 'a' && c <= 'f':
		return int(c-'a') + 10
	case c >= 'A' && c <= 'F':
		return int(c-'A') + 10
	}
	return -1
}

// HexToBase64 packs every 3 bytes (24 bits) into 4 characters of 6 bits each.
//
//  1. Turn each pair of hex digits into one byte.
//  2. For each group of 3 bytes, glue them into a 24-bit number and cut it into four 6-bit values, each an
//     index into the 64-character alphabet.
//  3. A final group of 1 byte gives 2 characters and is padded with '=='; a final group of 2 bytes gives
//     3 characters and one '='.
//
// deadbeef -> bytes DE AD BE EF -> '3q2+' for DE AD BE, then EF alone -> '7w' + '==' = 3q2+7w==.
//
// Hex digits may be upper or lower case. An odd number of digits or a non-hex character (signs, spaces and
// underscores included) returns an error. No encoding/base64 is used in the solution.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func HexToBase64(hexString string) (string, error) {
	digits := []rune(hexString)
	if len(digits)%2 != 0 {
		return "", errors.New("a hex string needs an even number of digits")
	}
	data := make([]int, len(digits)/2)
	for i := range data {
		high := hexValue(digits[2*i])
		low := hexValue(digits[2*i+1])
		if high < 0 || low < 0 {
			return "", errors.New("not a hexadecimal string")
		}
		data[i] = high*16 + low
	}
	var output strings.Builder
	for start := 0; start < len(data); start += 3 {
		chunk := min(3, len(data)-start)
		padding := 3 - chunk
		bits := 0
		for i := 0; i < 3; i++ {
			next := 0
			if i < chunk {
				next = data[start+i]
			}
			bits = (bits << 8) | next
		}
		for shift, produced := 18, 0; produced < 4-padding; shift, produced = shift-6, produced+1 {
			output.WriteByte(Alphabet[(bits>>shift)&63])
		}
		output.WriteString(strings.Repeat("=", padding))
	}
	return output.String(), nil
}

// Base64ToHex is the inverse: every 4 characters hold 24 bits, i.e. 3 bytes.
//
//  1. Validate: the length is a multiple of 4, '=' appears only as 1 or 2 padding characters at the very
//     end, and everything else is in the alphabet.
//  2. Look each character up to get its 6 bits, join the four values into a 24-bit number and split it
//     into 3 bytes; with '==' keep only the first byte, with '=' the first two.
//  3. Write every byte as two lowercase hex digits.
//
// 3q2+7w== -> DE AD BE EF -> deadbeef.
//
// Returns an error for any malformed input (bad length, characters outside the alphabet, misplaced padding).
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func Base64ToHex(encodedString string) (string, error) {
	encoded := []rune(encodedString)
	if len(encoded)%4 != 0 {
		return "", errors.New("a base64 string has a length that is a multiple of 4")
	}
	bodyLength := len(encoded)
	for bodyLength > 0 && encoded[bodyLength-1] == '=' {
		bodyLength--
	}
	padding := len(encoded) - bodyLength
	if padding > 2 {
		return "", errors.New("too much padding")
	}
	for i := 0; i < bodyLength; i++ {
		if strings.IndexRune(Alphabet, encoded[i]) < 0 {
			return "", errors.New("invalid base64 character")
		}
	}
	var result strings.Builder
	for start := 0; start < len(encoded); start += 4 {
		count := 0
		bits := 0
		for i := start; i < start+4; i++ {
			c := encoded[i]
			if c != '=' {
				bits = (bits << 6) | strings.IndexRune(Alphabet, c)
				count++
			}
		}
		bits <<= 6 * (4 - count)
		bytes := count * 6 / 8
		for b := 0; b < bytes; b++ {
			value := (bits >> (16 - 8*b)) & 0xFF
			result.WriteByte(hexDigits[value>>4])
			result.WriteByte(hexDigits[value&15])
		}
	}
	return result.String(), nil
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

// oracleEncode uses the standard library (test oracle only).
func oracleEncode(hexText string) string {
	raw, _ := hex.DecodeString(hexText)
	return base64.StdEncoding.EncodeToString(raw)
}

func main() {
	result, _ := HexToBase64("deadbeef")
	check(1, result == "3q2+7w==", "prompt example: deadbeef -> 3q2+7w== | Got: "+result)

	result, _ = Base64ToHex("3q2+7w==")
	check(2, result == "deadbeef", "prompt example: 3q2+7w== -> deadbeef | Got: "+result)

	cases := [][2]string{{"", ""}, {"00", "AA=="}, {"ff", "/w=="}, {"0000", "AAA="}, {"ffff", "//8="}, {"000000", "AAAA"},
		{"ffffff", "////"}, {"4d616e", "TWFu"}, {"4d61", "TWE="}, {"4d", "TQ=="}, {"DEADBEEF", "3q2+7w=="}}
	number := 2
	for _, c := range cases {
		number++
		result, _ = HexToBase64(c[0])
		check(number, result == c[1] && result == oracleEncode(c[0]), fmt.Sprintf("'%s' | Expected: '%s', Got: '%s'", c[0], c[1], result))
	}

	number++
	var accepted strings.Builder
	for _, bad := range []string{"abc", "zz", "0g", "+1", " 1", "1_", "-1"} {
		if _, err := HexToBase64(bad); err == nil {
			accepted.WriteString(bad + " ")
		}
	}
	check(number, accepted.Len() == 0, fmt.Sprintf("odd length and non-hex input (including signs, spaces, underscores) raise IllegalArgumentException | Accepted: [%s]", accepted.String()))

	number++
	accepted.Reset()
	for _, bad := range []string{"abc", "ab", "a===", "====", "ab=c", "=abc", "ab!d", "ab d", "ab-_", "A===", "\u00e9bcd"} {
		if _, err := Base64ToHex(bad); err == nil {
			accepted.WriteString(bad + " ")
		}
	}
	check(number, accepted.Len() == 0, fmt.Sprintf("bad length, bad characters and misplaced padding raise IllegalArgumentException when decoding | Accepted: [%s]", accepted.String()))

	number++
	rng := rand.New(rand.NewSource(186))
	badCount := 0
	for round := 0; round < 2000; round++ {
		data := make([]byte, rng.Intn(41))
		rng.Read(data)
		hexText := hex.EncodeToString(data)
		encoded, _ := HexToBase64(hexText)
		back, _ := Base64ToHex(encoded)
		if encoded != base64.StdEncoding.EncodeToString(data) || back != hexText {
			badCount++
		}
	}
	check(number, badCount == 0, fmt.Sprintf("2000 seeded random byte strings (every length mod 3): encoding equals encoding/base64 and decoding returns the original hex | Bad: %d", badCount))

	number++
	data := make([]byte, 256*400)
	for i := range data {
		data[i] = byte(i)
	}
	hexText := hex.EncodeToString(data)
	encoded := base64.StdEncoding.EncodeToString(data)
	mine, _ := HexToBase64(hexText)
	back, _ := Base64ToHex(encoded)
	check(number, mine == encoded && back == hexText, "102400 bytes round trip")

	if failures > 0 {
		os.Exit(1)
	}
}
