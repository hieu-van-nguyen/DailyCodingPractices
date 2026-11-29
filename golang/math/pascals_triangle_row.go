//go:build ignore

// This problem was asked by Stitch Fix.
//
// Pascal's triangle is a triangular array of integers constructed with the
// following formula:
//
// - The first row consists of the number 1.
// - For each subsequent row, each element is the sum of the numbers directly
//   above it, on either side.
//
// For example, here are the first few rows:
//
//     1
//    1 1
//   1 2 1
//  1 3 3 1
// 1 4 6 4 1
//
// Given an input k, return the kth row of Pascal's triangle.
//
// Bonus: Can you do this using only O(k) space?

package main

import (
	"errors"
	"fmt"
	"math/big"
	"os"
	"slices"
	"strings"
)

var errKTooSmall = errors.New("k must be at least 1")

// PascalRow returns row k of Pascal's triangle. Rows are numbered from 1, as in the prompt: row 1 is
// [1], row 2 is [1, 1], row 5 is [1, 4, 6, 4, 1]. (The common 0-indexed convention would call that
// row 4.) Entries are *big.Int because they grow like 2^k (the tests go to row 1001).
//
// O(k) space, no stored triangle: keep one slice and turn row r into row r + 1 in place. Extend the
// row by a 0, then walk from the right, adding each element's left neighbour into it
// (row[j] += row[j-1]). Going right to left means row[j-1] is still last row's value when it is used.
//
// Returns an error for k < 1.
//
// Time Complexity: O(k^2)
// Space Complexity: O(k)
func PascalRow(k int) ([]*big.Int, error) {
	if k < 1 {
		return nil, errKTooSmall
	}
	row := make([]*big.Int, k)
	for i := range row {
		row[i] = big.NewInt(0)
	}
	row[0].SetInt64(1)
	for length := 1; length < k; length++ {
		// row currently holds `length` entries; the new entry at index `length` starts as 0
		for j := length; j > 0; j-- {
			row[j].Add(row[j], row[j-1])
		}
	}
	return row, nil
}

// PascalRowByFormula returns the same row in O(k) time and space from the binomial coefficients:
// entry j of row k is C(k-1, j), and each coefficient follows from the previous one,
// C(n, j+1) = C(n, j) * (n-j) / (j+1), an exact integer division at every step.
func PascalRowByFormula(k int) ([]*big.Int, error) {
	if k < 1 {
		return nil, errKTooSmall
	}
	n := k - 1
	row := make([]*big.Int, k)
	row[0] = big.NewInt(1)
	for j := 0; j < n; j++ {
		next := new(big.Int).Mul(row[j], big.NewInt(int64(n-j)))
		next.Quo(next, big.NewInt(int64(j+1)))
		row[j+1] = next
	}
	return row, nil
}

// PascalTriangle is an independent oracle: the whole triangle built row by row from the prompt's rule.
func PascalTriangle(rows int) [][]*big.Int {
	triangle := make([][]*big.Int, rows)
	triangle[0] = []*big.Int{big.NewInt(1)}
	for r := 1; r < rows; r++ {
		previous := triangle[r-1]
		next := make([]*big.Int, len(previous)+1)
		next[0] = big.NewInt(1)
		for i := 0; i < len(previous)-1; i++ {
			next[i+1] = new(big.Int).Add(previous[i], previous[i+1])
		}
		next[len(previous)] = big.NewInt(1)
		triangle[r] = next
	}
	return triangle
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

func big64(values ...int64) []*big.Int {
	result := make([]*big.Int, len(values))
	for i, v := range values {
		result[i] = big.NewInt(v)
	}
	return result
}

func rowEqual(a, b []*big.Int) bool {
	return slices.EqualFunc(a, b, func(x, y *big.Int) bool { return x.Cmp(y) == 0 })
}

func rowString(row []*big.Int) string {
	parts := make([]string, len(row))
	for i, v := range row {
		parts[i] = v.String()
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func reversedRow(row []*big.Int) []*big.Int {
	result := make([]*big.Int, len(row))
	for i := range row {
		result[i] = row[len(row)-1-i]
	}
	return result
}

func sumRow(row []*big.Int) *big.Int {
	sum := big.NewInt(0)
	for _, v := range row {
		sum.Add(sum, v)
	}
	return sum
}

func pow2(exp int64) *big.Int {
	return new(big.Int).Lsh(big.NewInt(1), uint(exp))
}

func main() {
	expectedRows := [][]*big.Int{big64(1), big64(1, 1), big64(1, 2, 1), big64(1, 3, 3, 1), big64(1, 4, 6, 4, 1)}
	for k := 1; k <= len(expectedRows); k++ {
		result, _ := PascalRow(k)
		check(k, rowEqual(result, expectedRows[k-1]), fmt.Sprintf("row %d (the prompt's triangle) | Expected: %s, Got: %s",
			k, rowString(expectedRows[k-1]), rowString(result)))
	}

	sixth, _ := PascalRow(6)
	check(6, rowEqual(sixth, big64(1, 5, 10, 10, 5, 1)), "row 6 | Got: "+rowString(sixth))

	triangle := PascalTriangle(40)
	ok := true
	for k := 1; k <= 40; k++ {
		a, _ := PascalRow(k)
		b, _ := PascalRowByFormula(k)
		ok = ok && rowEqual(a, triangle[k-1]) && rowEqual(triangle[k-1], b)
	}
	check(7, ok, "rows 1-40 equal the full triangle and the binomial formula")

	ok = true
	for k := 1; k < 30; k++ {
		row, _ := PascalRow(k)
		ok = ok && sumRow(row).Cmp(pow2(int64(k-1))) == 0 && rowEqual(row, reversedRow(row))
	}
	check(8, ok, "each row sums to 2^(k-1) and is symmetric")

	row, _ := PascalRowByFormula(1001)
	sum := sumRow(row)
	central := big.NewInt(1) // C(1000, 500) = (501 * ... * 1000) / 500!
	factorial500 := big.NewInt(1)
	for i := 1; i <= 500; i++ {
		central.Mul(central, big.NewInt(int64(500+i)))
		factorial500.Mul(factorial500, big.NewInt(int64(i)))
	}
	central.Quo(central, factorial500)
	byAdding, _ := PascalRow(1001)
	ok = sum.Cmp(pow2(1000)) == 0 && rowEqual(row, byAdding) && row[500].Cmp(central) == 0
	check(9, ok, "row 1001: both methods agree, sum 2^1000, middle entry C(1000, 500)")

	var errs []string
	for _, bad := range []int{0, -3} {
		if _, err := PascalRow(bad); err == nil {
			errs = append(errs, fmt.Sprintf("PascalRow(%d)", bad))
		}
		if _, err := PascalRowByFormula(bad); err == nil {
			errs = append(errs, fmt.Sprintf("PascalRowByFormula(%d)", bad))
		}
	}
	check(10, len(errs) == 0, fmt.Sprintf("k < 1 returns an error in both versions | Accepted: %v", errs))

	if failures > 0 {
		os.Exit(1)
	}
}
