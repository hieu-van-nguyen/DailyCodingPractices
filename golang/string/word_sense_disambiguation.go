//go:build ignore

// This problem was asked by Quora.
//
// Word sense disambiguation is the problem of determining which sense a word
// takes on in a particular setting, if that word has multiple meanings. For
// example, in the sentence "I went to get money from the bank", bank probably
// means the place where people deposit money, not the land beside a river or
// lake.
//
// Suppose you are given a list of meanings for several words, formatted like
// so:
//
// {
//     "word_1": ["meaning one", "meaning two", ...],
//     ...
//     "word_n": ["meaning one", "meaning two", ...]
// }
//
// Given a sentence, most of whose words are contained in the meaning list
// above, create an algorithm that determines the likely sense of each possibly
// ambiguous word.
//
// (In Go the meaning list is a map[string][]string.)

package main

import (
	"fmt"
	"os"
	"slices"
	"strings"
)

var stopWords = func() map[string]struct{} {
	set := map[string]struct{}{}
	for _, w := range strings.Split("a an the of to in on at by for with from and or but is are was were be been am i you he she it we they "+
		"my your his her its our their this that these those as if then so not no do does did have has had", " ") {
		set[w] = struct{}{}
	}
	return set
}()

func isWordByte(c byte) bool {
	return (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '\''
}

// tokenize lower-cases the text and returns the maximal runs of [a-z0-9'].
func tokenize(text string) []string {
	text = strings.ToLower(text)
	var words []string
	start := -1
	for i := 0; i <= len(text); i++ {
		if i < len(text) && isWordByte(text[i]) {
			if start < 0 {
				start = i
			}
		} else if start >= 0 {
			words = append(words, text[start:i])
			start = -1
		}
	}
	return words
}

func contentWords(words []string) map[string]struct{} {
	result := map[string]struct{}{}
	for _, word := range words {
		if _, stop := stopWords[word]; !stop {
			result[word] = struct{}{}
		}
	}
	return result
}

// Senses is an insertion-ordered map from word to chosen meaning (Java LinkedHashMap).
type Senses struct {
	keys   []string
	chosen map[string]string
}

func newSenses() *Senses {
	return &Senses{chosen: map[string]string{}}
}

func (s *Senses) put(word, meaning string) {
	if _, ok := s.chosen[word]; !ok {
		s.keys = append(s.keys, word)
	}
	s.chosen[word] = meaning
}

// Get returns the chosen meaning of a word, or "" if the word was not decided.
func (s *Senses) Get(word string) string { return s.chosen[word] }

// Keys returns the decided words in order of first occurrence in the sentence.
func (s *Senses) Keys() []string { return slices.Clone(s.keys) }

// Len returns the number of decided words.
func (s *Senses) Len() int { return len(s.keys) }

func (s *Senses) String() string {
	parts := make([]string, 0, len(s.keys))
	for _, k := range s.keys {
		parts = append(parts, k+"="+s.chosen[k])
	}
	return "{" + strings.Join(parts, ", ") + "}"
}

// Disambiguate is a simplified Lesk algorithm. A word's sense is judged by the company it keeps: for every
// ambiguous word of the sentence, score each of its meanings by how many content words (everything except
// common function words like "the" and "of") the meaning's text shares with the REST of the sentence, and
// pick the meaning with the highest overlap. The word being decided is excluded from its own context, but
// other ambiguous words count, so "bank" is helped by "money" and "deposit".
//
// Ties (including no overlap at all) go to the FIRST listed meaning, so list the most common sense first,
// the usual dictionary convention.
//
// meanings maps word to a list of meaning texts; matching is case-insensitive. Returns an ordered map (in
// order of first occurrence in the sentence) from word to chosen meaning for the words of the sentence that
// appear in meanings (words with an empty list of meanings are skipped; a word appearing twice is decided
// once).
//
// Time Complexity: O(W * M * L) for W sentence words, M meanings each, L words per meaning
// Space Complexity: O(L)
func Disambiguate(sentence string, meanings map[string][]string) *Senses {
	table := map[string][]string{}
	for word, list := range meanings {
		if len(list) > 0 {
			table[strings.ToLower(word)] = list
		}
	}
	words := tokenize(sentence)
	chosen := newSenses()
	for position, word := range words {
		list, known := table[word]
		if !known {
			continue
		}
		if _, done := chosen.chosen[word]; done {
			continue
		}
		rest := slices.Concat(words[:position], words[position+1:])
		context := contentWords(rest)
		bestScore := -1
		bestMeaning := ""
		for _, meaning := range list {
			overlap := 0
			for w := range contentWords(tokenize(meaning)) {
				if _, in := context[w]; in {
					overlap++
				}
			}
			if overlap > bestScore {
				bestScore = overlap
				bestMeaning = meaning
			}
		}
		chosen.put(word, bestMeaning)
	}
	return chosen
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
	meanings := map[string][]string{
		"bank": {"a financial institution where people deposit and borrow money",
			"the land beside a river or lake"},
		"bat": {"a flying nocturnal mammal that lives in caves",
			"a wooden club used to hit the ball in baseball"},
		"spring": {"the season after winter with new flowers",
			"a coiled piece of metal that returns to its shape", "a source of water from the ground"},
		"money": {"currency used to buy things"},
	}

	result := Disambiguate("I went to get money from the bank", meanings)
	check(1, strings.HasPrefix(result.Get("bank"), "a financial institution"),
		"prompt example: bank next to money means the financial institution | Got: "+result.Get("bank"))

	result = Disambiguate("We sat on the bank of the river and watched the lake", meanings)
	check(2, result.Get("bank") == "the land beside a river or lake",
		"river and lake point to the land beside water | Got: "+result.Get("bank"))

	check(3, strings.HasPrefix(Disambiguate("He swung the bat and hit the ball", meanings).Get("bat"), "a wooden club"),
		"hit the ball selects the baseball bat")

	reversedBat := slices.Clone(meanings["bat"])
	slices.Reverse(reversedBat)
	reordered := map[string][]string{"bat": reversedBat}
	result = Disambiguate("The bat is a nocturnal mammal that sleeps in caves", reordered)
	check(4, strings.HasPrefix(result.Get("bat"), "a flying"),
		"the animal sense is chosen even when it is listed second (nocturnal, mammal and caves overlap with it)"+
			" | Got: "+result.Get("bat"))

	check(5, strings.HasPrefix(Disambiguate("The spring was cold, with winter flowers", meanings).Get("spring"), "the season") &&
		strings.HasPrefix(Disambiguate("Water came from a spring in the ground", meanings).Get("spring"), "a source of water"),
		"three senses: season (winter, flowers), water source (water, ground)")

	result = Disambiguate("Nothing here is ambiguous", meanings)
	check(6, result.Len() == 0, "sentences with no listed word give no decisions")

	result = Disambiguate("bank", meanings)
	check(7, strings.HasPrefix(result.Get("bank"), "a financial"),
		"no context at all: ties go to the first listed (most common) sense")

	result = Disambiguate("Bank money, BANK river", meanings)
	check(8, slices.Equal(result.Keys(), []string{"bank", "money"}),
		fmt.Sprintf("case-insensitive, and a word that occurs twice is decided once | Got: %v", result.Keys()))

	withBat := map[string][]string{}
	for k, v := range meanings {
		withBat[k] = v
	}
	withBat["bat"] = []string{"a flying mammal", "a club to hit the ball"}
	result = Disambiguate("I saw the bat near the bank where people deposit money", withBat)
	check(9, strings.HasPrefix(result.Get("bank"), "a financial") && result.Get("bat") == "a flying mammal",
		fmt.Sprintf("several ambiguous words in one sentence are each decided | Got: %v", result))

	emptyMeanings := map[string][]string{"bank": {}}
	check(10, Disambiguate("the bank", emptyMeanings).Len() == 0 && Disambiguate("", meanings).Len() == 0,
		"words with no meanings, and an empty sentence, are skipped")

	if failures > 0 {
		os.Exit(1)
	}
}
