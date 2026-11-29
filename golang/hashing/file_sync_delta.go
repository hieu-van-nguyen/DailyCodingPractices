//go:build ignore

// This problem was asked by Google.
//
// Implement a file syncing algorithm for two computers over a low-bandwidth
// network. What if we know the files in the two computers are mostly the
// same?

package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"math/rand"
	"os"
)

// BlockSize is the default block size.
const BlockSize = 4

// Action is the kind of a sync instruction.
type Action int

const (
	// Copy takes a block of the data the receiver already has.
	Copy Action = iota
	// Literal carries raw bytes that must be transmitted.
	Literal
)

// Instruction is one instruction of a sync plan: either CopyInstruction(index) (take block index of the data the
// receiver already has) or LiteralInstruction(bytes) (the raw bytes, which must be transmitted).
type Instruction struct {
	Action  Action
	Index   int    // index of the old block to copy (Copy only)
	Literal []byte // the transmitted bytes (Literal only)
}

// CopyInstruction builds a copy(index) instruction.
func CopyInstruction(index int) Instruction {
	return Instruction{Action: Copy, Index: index}
}

// LiteralInstruction builds a literal(bytes) instruction (the bytes are copied).
func LiteralInstruction(data []byte) Instruction {
	return Instruction{Action: Literal, Index: -1, Literal: bytes.Clone(data)}
}

// String renders the instruction like the Java toString.
func (in Instruction) String() string {
	if in.Action == Copy {
		return fmt.Sprintf("copy(%d)", in.Index)
	}
	return "literal(" + string(in.Literal) + ")"
}

func hashBlock(block []byte) string {
	sum := sha256.Sum256(block)
	return hex.EncodeToString(sum[:])
}

func split(data []byte, blockSize int) [][]byte {
	var blocks [][]byte
	for i := 0; i < len(data); i += blockSize {
		blocks = append(blocks, bytes.Clone(data[i:min(len(data), i+blockSize)]))
	}
	return blocks
}

var errBlockSize = errors.New("blockSize must be at least 1")

// ComputeSyncPlan is a simplified version of the rsync idea: instead of resending the whole file, split the
// data the receiver already has (oldData) into fixed-size blocks and hash each one. Then walk the
// sender's newData in the same fixed-size blocks: if a chunk's hash matches an old block, transmit
// just a tiny copy(index) reference instead of the raw bytes; otherwise transmit the literal bytes.
// Only the delta (hashes plus literal/copy instructions) needs to cross the low-bandwidth link, not the whole
// file.
//
// Simplification: matches are block-aligned only (no rolling window), so an insertion/deletion that shifts
// later content out of alignment with the old block boundaries will fall back to literal blocks for
// everything after the shift. A production implementation (true rsync) uses a rolling checksum to find
// matches at any byte offset.
//
// Time Complexity: O(n + m), where n/m are the lengths of old/new data
// Space Complexity: O(n) for the old-block hash index
func ComputeSyncPlan(oldData, newData []byte) ([]Instruction, error) {
	return ComputeSyncPlanWithBlockSize(oldData, newData, BlockSize)
}

// ComputeSyncPlanWithBlockSize is ComputeSyncPlan with an explicit block size (< 1 is an error).
func ComputeSyncPlanWithBlockSize(oldData, newData []byte, blockSize int) ([]Instruction, error) {
	if blockSize < 1 {
		return nil, errBlockSize
	}
	oldBlocks := split(oldData, blockSize)
	hashToIndex := map[string]int{}
	for index, block := range oldBlocks {
		if _, seen := hashToIndex[hashBlock(block)]; !seen {
			hashToIndex[hashBlock(block)] = index
		}
	}

	plan := []Instruction{}
	for _, chunk := range split(newData, blockSize) {
		oldIndex, found := hashToIndex[hashBlock(chunk)]
		if found && bytes.Equal(oldBlocks[oldIndex], chunk) {
			plan = append(plan, CopyInstruction(oldIndex))
		} else {
			plan = append(plan, LiteralInstruction(chunk))
		}
	}
	return plan, nil
}

// ApplySyncPlan reconstructs the new file on the receiving side: for each copy(index) instruction, pull the
// corresponding block straight out of the data already on disk; for each literal(bytes) instruction,
// use the bytes that were actually transmitted. Deliberately independent of ComputeSyncPlan: it must
// work from the plan alone, the way a real receiver (which never sees newData) would.
func ApplySyncPlan(oldData []byte, plan []Instruction) ([]byte, error) {
	return ApplySyncPlanWithBlockSize(oldData, plan, BlockSize)
}

// ApplySyncPlanWithBlockSize is ApplySyncPlan with an explicit block size (< 1 is an error).
func ApplySyncPlanWithBlockSize(oldData []byte, plan []Instruction, blockSize int) ([]byte, error) {
	if blockSize < 1 {
		return nil, errBlockSize
	}
	oldBlocks := split(oldData, blockSize)
	var result bytes.Buffer
	for _, instruction := range plan {
		if instruction.Action == Copy {
			if instruction.Index < 0 || instruction.Index >= len(oldBlocks) {
				return nil, fmt.Errorf("index %d out of bounds for %d blocks", instruction.Index, len(oldBlocks))
			}
			result.Write(oldBlocks[instruction.Index])
		} else {
			result.Write(instruction.Literal)
		}
	}
	return result.Bytes(), nil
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

func all(plan []Instruction, action Action) bool {
	for _, instruction := range plan {
		if instruction.Action != action {
			return false
		}
	}
	return true
}

func anyAction(plan []Instruction, action Action) bool {
	for _, instruction := range plan {
		if instruction.Action == action {
			return true
		}
	}
	return false
}

// mustPlan and mustApply fail loudly: the tests below only use valid block sizes and plans.
func mustPlan(oldData, newData []byte) []Instruction {
	plan, err := ComputeSyncPlan(oldData, newData)
	if err != nil {
		panic(err)
	}
	return plan
}

func mustApply(oldData []byte, plan []Instruction) []byte {
	result, err := ApplySyncPlan(oldData, plan)
	if err != nil {
		panic(err)
	}
	return result
}

func main() {
	oldData := []byte("the quick brown fox jumps over the lazy dog")

	// Identical files: every block should be a copy reference.
	plan1 := mustPlan(oldData, oldData)
	reconstructed1 := mustApply(oldData, plan1)
	check(1, all(plan1, Copy) && bytes.Equal(reconstructed1, oldData),
		"Identical files -> all copy instructions, round-trips")

	// Completely different file: every block should be literal.
	newData2 := []byte("zzzz!!!!####^^^^@@@@&&&&****~~~~")
	plan2 := mustPlan(oldData, newData2)
	reconstructed2 := mustApply(oldData, plan2)
	check(2, all(plan2, Literal) && bytes.Equal(reconstructed2, newData2),
		"Completely different file -> all literal, round-trips")

	// Mostly-same file with a block-aligned change in the middle: the unaffected blocks before/after should
	// still be copies.
	newData3 := []byte("the quick GREEN fox jumps over the lazy dog")
	plan3 := mustPlan(oldData, newData3)
	reconstructed3 := mustApply(oldData, plan3)
	hasMix := anyAction(plan3, Copy) && anyAction(plan3, Literal)
	check(3, hasMix && bytes.Equal(reconstructed3, newData3),
		"Partial change -> mix of copy/literal, round-trips")

	// Empty old file: nothing to copy from, everything must be literal.
	plan4 := mustPlan([]byte{}, newData2)
	reconstructed4 := mustApply([]byte{}, plan4)
	check(4, all(plan4, Literal) && bytes.Equal(reconstructed4, newData2),
		"Empty old file -> all literal, round-trips")

	// Empty new file: empty plan, empty reconstruction.
	plan5 := mustPlan(oldData, []byte{})
	reconstructed5 := mustApply(oldData, plan5)
	check(5, len(plan5) == 0 && len(reconstructed5) == 0, "Empty new file -> empty plan, empty round-trip")

	// Extra (Java-only) checks: a shifted insertion still round-trips, and bad block sizes are rejected.
	shifted := []byte("XX" + string(oldData))
	plan6 := mustPlan(oldData, shifted)
	check(6, bytes.Equal(mustApply(oldData, plan6), shifted),
		"an insertion that shifts block alignment still round-trips (via literals)")

	// Seed 77 kept from Java.
	rng := rand.New(rand.NewSource(77))
	bad := 0
	for round := 0; round < 300; round++ {
		before := make([]byte, rng.Intn(40))
		for i := range before {
			before[i] = byte('a' + rng.Intn(3))
		}
		after := bytes.Clone(before)
		for i := range after {
			if rng.Intn(10) == 0 {
				after[i] = byte('a' + rng.Intn(3))
			}
		}
		blockSize := 1 + rng.Intn(6)
		plan, err := ComputeSyncPlanWithBlockSize(before, after, blockSize)
		if err != nil {
			bad++
			continue
		}
		rebuilt, err := ApplySyncPlanWithBlockSize(before, plan, blockSize)
		if err != nil || !bytes.Equal(rebuilt, after) {
			bad++
		}
	}
	check(7, bad == 0, fmt.Sprintf("300 seeded random edits with random block sizes all round-trip | Bad: %d", bad))

	_, err := ComputeSyncPlanWithBlockSize(oldData, oldData, 0)
	check(8, err != nil, "block size < 1 is rejected with an error")

	if failures > 0 {
		os.Exit(1)
	}
}
