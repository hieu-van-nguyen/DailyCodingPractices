//go:build ignore

// This problem was asked by Microsoft.
//
// Given a clock time in hh:mm format, determine, to the nearest degree, the
// angle between the hour and the minute hands.
//
// Bonus: When, during the course of a day, will the angle be zero?

package main

import (
	"errors"
	"fmt"
	"math/big"
	"os"
	"strconv"
	"strings"
)

// Exact non-negative rational numbers are represented with *big.Rat (always in
// lowest terms), standing in for Python's fractions.Fraction. The values here
// are always at least 0, except for the intermediate 360 - gap, which is also
// non-negative.

func frac(numerator, denominator int64) *big.Rat {
	return big.NewRat(numerator, denominator)
}

func fracOf(value int64) *big.Rat {
	return big.NewRat(value, 1)
}

func plus(a, b *big.Rat) *big.Rat  { return new(big.Rat).Add(a, b) }
func minus(a, b *big.Rat) *big.Rat { return new(big.Rat).Sub(a, b) }
func times(a, b *big.Rat) *big.Rat { return new(big.Rat).Mul(a, b) }

// floor returns the largest integer not greater than the value.
func floor(r *big.Rat) *big.Int {
	// The denominator is positive, so Euclidean division is floor division.
	return new(big.Int).Div(r.Num(), r.Denom())
}

// Overlap is a moment of the day when the hands overlap: exact minutes after
// midnight plus 'HH:MM:SS'.
type Overlap struct {
	Minutes *big.Rat
	Text    string
}

// parse parses 'hh:mm' into hours and minutes; malformed or out-of-range
// input returns an error.
func parse(time string) (int, int, error) {
	parts := strings.Split(time, ":")
	if len(parts) != 2 {
		return 0, 0, fmt.Errorf("time must look like hh:mm, got %q", time)
	}
	hours, err1 := parseInt(parts[0])
	minutes, err2 := parseInt(parts[1])
	if err1 != nil || err2 != nil {
		return 0, 0, fmt.Errorf("time must look like hh:mm, got %q", time)
	}
	if !(0 <= hours && hours <= 23 && 0 <= minutes && minutes <= 59) {
		return 0, 0, errors.New("time out of range: " + time)
	}
	return hours, minutes, nil
}

// parseInt is like strconv.Atoi but, as Python's int() does, tolerates
// surrounding whitespace.
func parseInt(text string) (int, error) {
	return strconv.Atoi(strings.TrimSpace(text))
}

// ExactAngle is the angle between the hands as an exact fraction of degrees,
// always in [0, 180]. The minute hand turns 6 degrees per minute; the hour
// hand turns 30 degrees per hour plus 0.5 degree per minute (it creeps
// between the numbers). The two hand positions differ by |hour - minute|, and
// the angle between them is the smaller of that and 360 minus that.
func ExactAngle(time string) (*big.Rat, error) {
	h, m, err := parse(time)
	if err != nil {
		return nil, err
	}
	hourHand := plus(fracOf(int64(30*(h%12))), frac(int64(m), 2))
	minuteHand := fracOf(int64(6 * m))
	gap := new(big.Rat).Abs(minus(hourHand, minuteHand))
	other := minus(fracOf(360), gap)
	if gap.Cmp(other) <= 0 {
		return gap, nil
	}
	return other, nil
}

// ClockAngle is the angle to the NEAREST WHOLE degree, as an int. Half a
// degree is possible (every odd minute puts the exact angle on x.5), and
// round-half-to-even would send halves to the even neighbour, so the rule used
// here is explicit: halves round UP (3:15 is 7.5 degrees, so 8; 12:01 is 5.5,
// so 6). Malformed or out-of-range times return an error.
//
// Time Complexity: O(1)
// Space Complexity: O(1)
func ClockAngle(time string) (int, error) {
	exact, err := ExactAngle(time)
	if err != nil {
		return 0, err
	}
	return int(floor(plus(exact, frac(1, 2))).Int64()), nil
}

// TimesHandsOverlap is the bonus: the moments in a 24-hour day when the angle
// is zero.
//
// Measured in minutes after midnight, t, the minute hand is at 6t degrees and
// the hour hand at 0.5t (both mod 360). They coincide when 5.5t is a multiple
// of 360, i.e. t = 720k / 11 minutes = k * 65.4545... minutes: every 12/11 of
// an hour. Starting at k = 0 (midnight) and stopping before the day ends, k
// runs over 0..21, so the hands overlap 22 times a day (11 times in each
// half-day), and not once an hour: the second time is 01:05:27, the third
// 02:10:55, and so on.
//
// Returns a list of 22 (exact minutes after midnight, 'HH:MM:SS' rounded to
// the nearest second) pairs.
func TimesHandsOverlap() []Overlap {
	var moments []Overlap
	for k := int64(0); k < 22; k++ {
		minutes := frac(720*k, 11)
		totalSeconds := floor(plus(times(minutes, fracOf(60)), frac(1, 2))).Int64()
		hours := totalSeconds / 3600
		remainder := totalSeconds % 3600
		mins := remainder / 60
		secs := remainder % 60
		moments = append(moments, Overlap{minutes, fmt.Sprintf("%02d:%02d:%02d", hours, mins, secs)})
	}
	return moments
}

// ClockAngleByHalfDegrees is an independent oracle: all-integer arithmetic in
// half degrees (hour hand 60 per hour + 1 per minute, minute hand 12 per
// minute).
func ClockAngleByHalfDegrees(time string) (int, error) {
	h, m, err := parse(time)
	if err != nil {
		return 0, err
	}
	gap := (h%12)*60 + m - m*12
	if gap < 0 {
		gap = -gap
	}
	gap = min(gap, 720-gap)
	return (gap + 1) / 2, nil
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

// angleAt is the angle between the hands at an exact time (minutes after midnight), for any rational time.
func angleAt(minutesAfterMidnight *big.Rat) *big.Rat {
	hourHand := mod360(times(minutesAfterMidnight, frac(1, 2)))
	minuteHand := mod360(times(minutesAfterMidnight, fracOf(6)))
	gap := new(big.Rat).Abs(minus(hourHand, minuteHand))
	other := minus(fracOf(360), gap)
	if gap.Cmp(other) <= 0 {
		return gap
	}
	return other
}

func mod360(value *big.Rat) *big.Rat {
	turns := fracOf(new(big.Int).Div(floor(value), big.NewInt(360)).Int64())
	return minus(value, times(turns, fracOf(360)))
}

func main() {
	timesList := []string{"12:00", "03:00", "06:00", "09:00", "12:30", "03:15", "00:01", "11:59", "06:30", "15:00",
		"23:59", "00:00", "02:20", "07:45"}
	expected := []int{0, 90, 180, 90, 165, 8, 6, 6, 15, 90, 6, 0, 50, 38}
	number := 0
	for i := range timesList {
		number++
		result, err := ClockAngle(timesList[i])
		check(number, err == nil && result == expected[i], fmt.Sprintf("%s | Expected: %d, Got: %d", timesList[i], expected[i], result))
	}

	number++
	a315, _ := ExactAngle("03:15")
	a1201, _ := ExactAngle("12:01")
	check(number, a315 != nil && a1201 != nil && a315.Cmp(frac(15, 2)) == 0 && a1201.Cmp(frac(11, 2)) == 0,
		"exact angles: 3:15 is 7.5 degrees and 12:01 is 5.5 degrees (halves round up)")

	number++
	var bad []string
	for hours := 0; hours < 24; hours++ {
		for minutes := 0; minutes < 60; minutes++ {
			time := fmt.Sprintf("%02d:%02d", hours, minutes)
			angle, _ := ClockAngle(time)
			oracle, _ := ClockAngleByHalfDegrees(time)
			exact, _ := ExactAngle(time)
			later, _ := ExactAngle(fmt.Sprintf("%02d:%02d", (hours+12)%24, minutes))
			if angle != oracle || !(0 <= angle && angle <= 180) || exact.Cmp(later) != 0 {
				bad = append(bad, time)
			}
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("all 1440 times match the half-degree integer oracle, stay within 0-180, and are "+
		"the same 12 hours later | Bad: %v", bad[:min(3, len(bad))]))

	number++
	var accepted []string
	// Java also tried null; Go strings cannot be nil, so the empty string stands in for it.
	badTimes := []string{"24:00", "12:60", "-1:30", "1230", "12:3x", "", "1:2:3"}
	for _, badTime := range badTimes {
		if _, err := ClockAngle(badTime); err == nil {
			accepted = append(accepted, badTime)
		}
	}
	check(number, len(accepted) == 0, fmt.Sprintf("malformed or out-of-range times return an error (empty string "+
		"standing in for null) | Accepted: %v", accepted))

	number++
	moments := TimesHandsOverlap()
	var texts []string
	for _, moment := range moments {
		texts = append(texts, moment.Text)
	}
	first4 := []string{"00:00:00", "01:05:27", "02:10:55", "03:16:22"}
	ok := len(moments) == 22 && strings.Join(texts[:4], ",") == strings.Join(first4, ",") &&
		texts[11] == "12:00:00" && texts[21] == "22:54:33"
	check(number, ok, fmt.Sprintf("bonus: 22 overlaps a day, the second at 01:05:27, and noon is one of them | Got: %v ... %s",
		texts[:4], texts[21]))

	number++
	momentSet := map[string]bool{}
	zeroAtAll := true
	for _, moment := range moments {
		momentSet[moment.Minutes.RatString()] = true
		zeroAtAll = zeroAtAll && angleAt(moment.Minutes).Sign() == 0
	}
	nonzeroElsewhere := true
	for t := int64(0); t < 1440*4; t++ {
		quarter := frac(t, 4)
		if !momentSet[quarter.RatString()] && angleAt(quarter).Sign() == 0 {
			nonzeroElsewhere = false
		}
	}
	check(number, zeroAtAll && nonzeroElsewhere,
		"the angle is exactly 0 at each of the 22 times, and not at any other quarter-minute of the day")

	number++
	spacing := map[string]bool{}
	for i := 0; i < 21; i++ {
		spacing[minus(moments[i+1].Minutes, moments[i].Minutes).RatString()] = true
	}
	want := frac(720, 11)
	check(number, len(spacing) == 1 && spacing[want.RatString()] &&
		minus(fracOf(1440), moments[21].Minutes).Cmp(want) == 0,
		"consecutive overlaps are exactly 720/11 minutes (65 5/11) apart, wrapping to midnight")

	if failures > 0 {
		os.Exit(1)
	}
}
