//go:build ignore

// This problem was asked by Microsoft.
//
// Implement a URL shortener with the following methods:
//
// shorten(url), which shortens the url into a six-character alphanumeric
// string, such as zLg6wl.
// restore(short), which expands the shortened string into the original
// url. If no such shortened string exists, return nil (ok=false).
//
// Hint: What if we enter the same URL twice?

package main

import (
	"fmt"
	"math/rand"
	"os"
	"strings"
)

const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
const codeLength = 6

// UrlShortener keeps two maps so both directions are O(1): url -> short code,
// and short code -> url. Shorten is idempotent per the prompt's hint --
// shortening the same url twice returns the same code instead of minting
// (and leaking) a new one.
//
// Not a hashing-based scheme (there is no hash of the URL -- just a random
// code with collision detection and retry); it lives alongside FileSyncDelta
// under hashing/ because both solve "two resources need a short,
// collision-aware mapping between each other."
//
// Time Complexity: O(1) expected per call (random-code collisions are rare;
// the retry loop terminates in O(1) expected tries)
// Space Complexity: O(n), one entry pair per shortened url
type UrlShortener struct {
	urlToCode     map[string]string
	codeToUrl     map[string]string
	codeGenerator func() string
}

// NewUrlShortener uses the given generator for new codes (tests force
// collisions this way); nil means random codes.
func NewUrlShortener(codeGenerator func() string) *UrlShortener {
	if codeGenerator == nil {
		codeGenerator = randomCode
	}
	return &UrlShortener{
		urlToCode:     map[string]string{},
		codeToUrl:     map[string]string{},
		codeGenerator: codeGenerator,
	}
}

func randomCode() string {
	var code strings.Builder
	for i := 0; i < codeLength; i++ {
		code.WriteByte(alphabet[rand.Intn(len(alphabet))])
	}
	return code.String()
}

// Shorten returns the six-character code for the url; the same url always
// gets the same code.
func (s *UrlShortener) Shorten(url string) string {
	if existing, ok := s.urlToCode[url]; ok {
		return existing
	}

	code := s.codeGenerator()
	for {
		if _, taken := s.codeToUrl[code]; !taken {
			break
		}
		code = s.codeGenerator()
	}

	s.urlToCode[url] = code
	s.codeToUrl[code] = url
	return code
}

// Restore returns the original url for the code, or ok=false if no such code
// was issued.
func (s *UrlShortener) Restore(shortCode string) (string, bool) {
	url, ok := s.codeToUrl[shortCode]
	return url, ok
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

func isValidCode(code string) bool {
	if len(code) != codeLength {
		return false
	}
	for _, c := range code {
		if !strings.ContainsRune(alphabet, c) {
			return false
		}
	}
	return true
}

func main() {
	shortener := NewUrlShortener(nil)

	code1 := shortener.Shorten("https://example.com/a")
	check(1, isValidCode(code1), "shorten() returns a 6-char alphanumeric code | Got: "+code1)

	restored1, ok1 := shortener.Restore(code1)
	check(2, ok1 && restored1 == "https://example.com/a",
		"restore() round-trips | Expected: https://example.com/a, Got: "+restored1)

	code2 := shortener.Shorten("https://example.com/a")
	check(3, code2 == code1, "shorten() is idempotent | Expected: "+code1+", Got: "+code2)

	missing, found := shortener.Restore("zzzzzz")
	got := "nil"
	if found {
		got = missing
	}
	check(4, !found, "restore(unknown) | Expected: nil, Got: "+got)

	forced := []string{"AAAAAA", "AAAAAA", "BBBBBB"}
	collisionShortener := NewUrlShortener(func() string {
		head := forced[0]
		forced = forced[1:]
		return head
	})
	firstCode := collisionShortener.Shorten("https://a.com")
	secondCode := collisionShortener.Shorten("https://b.com")
	collisionHandled := firstCode == "AAAAAA" && secondCode == "BBBBBB" && secondCode != firstCode
	check(5, collisionHandled, "Collision retry yields distinct codes | first="+firstCode+", second="+secondCode)
	restoredB, okB := collisionShortener.Restore("BBBBBB")
	check(6, okB && restoredB == "https://b.com",
		"Second url restores correctly after collision retry")

	many := NewUrlShortener(nil)
	codes := map[string]struct{}{}
	allValid := true
	allRestore := true
	for i := 0; i < 20_000; i++ {
		url := fmt.Sprintf("https://example.com/page/%d", i)
		code := many.Shorten(url)
		allValid = allValid && isValidCode(code)
		back, ok := many.Restore(code)
		allRestore = allRestore && ok && back == url
		codes[code] = struct{}{}
	}
	check(7, allValid && allRestore && len(codes) == 20_000,
		fmt.Sprintf("20000 distinct urls get 20000 distinct valid codes that all restore | Distinct: %d", len(codes)))

	if failures > 0 {
		os.Exit(1)
	}
}
