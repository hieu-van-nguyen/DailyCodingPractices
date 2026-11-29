//go:build ignore

// This problem was asked by Jane Street.
//
// The United States uses the imperial system of weights and measures, which
// means that there are many different, seemingly arbitrary units to measure
// distance. There are 12 inches in a foot, 3 feet in a yard, 22 yards in a
// chain, and so on.
//
// Create a data structure that can efficiently convert a certain quantity of
// one unit to the correct amount of any other unit. You should also allow for
// additional units to be added to the system.
package main

import (
	"errors"
	"fmt"
	"math/big"
	"math/rand"
	"os"
	"sort"
)

// Sentinel errors: ErrIllegalArgument plays the role of IllegalArgumentException, ErrNoSuchElement the role of
// NoSuchElementException and ErrZeroDenominator the role of ArithmeticException.
var (
	ErrIllegalArgument = errors.New("illegal argument")
	ErrNoSuchElement   = errors.New("no such element")
	ErrZeroDenominator = errors.New("zero denominator")
)

// Fraction is an exact rational number (big integer numerator / positive denominator, always in lowest terms); it
// plays the role of Python's fractions.Fraction. Values are immutable and must be built with the constructors.
type Fraction struct {
	r *big.Rat
}

// FractionOne is the fraction 1.
func FractionOne() Fraction { return Fraction{big.NewRat(1, 1)} }

// FractionOf builds numerator / denominator; a zero denominator returns ErrZeroDenominator.
func FractionOf(numerator, denominator int64) (Fraction, error) {
	if denominator == 0 {
		return Fraction{}, ErrZeroDenominator
	}
	return Fraction{big.NewRat(numerator, denominator)}, nil
}

// FractionOfInt builds the whole number value.
func FractionOfInt(value int64) Fraction {
	return Fraction{big.NewRat(value, 1)}
}

// FractionOfBig builds the whole number value from a big integer.
func FractionOfBig(value *big.Int) Fraction {
	return Fraction{new(big.Rat).SetInt(value)}
}

// Multiply returns f * other.
func (f Fraction) Multiply(other Fraction) Fraction {
	return Fraction{new(big.Rat).Mul(f.r, other.r)}
}

// Divide returns f / other; a zero divisor returns ErrZeroDenominator.
func (f Fraction) Divide(other Fraction) (Fraction, error) {
	if other.r.Sign() == 0 {
		return Fraction{}, fmt.Errorf("%w: division by zero", ErrZeroDenominator)
	}
	return Fraction{new(big.Rat).Quo(f.r, other.r)}, nil
}

// Signum returns -1, 0 or 1.
func (f Fraction) Signum() int { return f.r.Sign() }

// Compare returns -1, 0 or 1 as f is less than, equal to or greater than other.
func (f Fraction) Compare(other Fraction) int { return f.r.Cmp(other.r) }

// Equal reports whether the two fractions are the same number.
func (f Fraction) Equal(other Fraction) bool { return f.r.Cmp(other.r) == 0 }

func (f Fraction) String() string { return f.r.RatString() }

// UnitConverter converts between units that are related by fixed ratios, with units added one relationship at a
// time: AddRelation("foot", 12, "inch") records that 1 foot = 12 inch.
//
// Structure: a weighted union-find forest. Every unit points to a parent and stores ratio, the number of PARENT
// units in one of itself. Units in the same family share a root, and the product of ratios along a unit's path to
// the root says how many roots equal one of it. A conversion is then just two such products divided:
// quantity * (from -> root) / (to -> root). Path compression flattens the paths as they are traversed, so
// repeated conversions are close to O(1) (amortised O(alpha(n)), without having to search a graph for a route
// each time).
//
// Everything is kept as exact Fractions, so converting 1 mile to inches and back returns exactly 1, with no
// floating point drift. Adding a relationship that joins two existing families merges them; one that contradicts
// what is already known (for example 1 foot = 13 inch) returns ErrIllegalArgument, as does a non-positive ratio.
// An unknown unit returns ErrNoSuchElement.
type UnitConverter struct {
	parent map[string]string
	ratio  map[string]Fraction // how many of the parent unit equal ONE of this unit
}

// NewUnitConverter returns a converter with no units.
func NewUnitConverter() *UnitConverter {
	return &UnitConverter{parent: make(map[string]string), ratio: make(map[string]Fraction)}
}

// Contains reports whether the unit is known.
func (c *UnitConverter) Contains(unit string) bool {
	_, ok := c.parent[unit]
	return ok
}

// Units returns all known units in sorted order.
func (c *UnitConverter) Units() []string {
	units := make([]string, 0, len(c.parent))
	for unit := range c.parent {
		units = append(units, unit)
	}
	sort.Strings(units)
	return units
}

// AddUnit adds a unit with no relationships yet (it can only convert to itself until related to another).
func (c *UnitConverter) AddUnit(unit string) {
	if _, ok := c.parent[unit]; !ok {
		c.parent[unit] = unit
		c.ratio[unit] = FractionOne()
	}
}

// find returns the root of the unit's family and flattens the path (iteratively, so very long chains are fine).
func (c *UnitConverter) find(unit string) (string, error) {
	if _, ok := c.parent[unit]; !ok {
		return "", fmt.Errorf("%w: unknown unit '%s'", ErrNoSuchElement, unit)
	}
	var path []string
	current := unit
	for c.parent[current] != current {
		path = append(path, current)
		current = c.parent[current]
	}
	root := current
	running := FractionOne()
	for i := len(path) - 1; i >= 0; i-- { // from the node nearest the root outward
		node := path[i]
		running = running.Multiply(c.ratio[node])
		c.ratio[node] = running
		c.parent[node] = root
	}
	return root, nil
}

// rootRatio is a unit's root and how many roots equal one of that unit.
type rootRatio struct {
	root    string
	inRoots Fraction
}

func (c *UnitConverter) toRoot(unit string) (rootRatio, error) {
	root, err := c.find(unit)
	if err != nil {
		return rootRatio{}, err
	}
	if unit == root {
		return rootRatio{root, FractionOne()}, nil
	}
	return rootRatio{root, c.ratio[unit]}, nil
}

// AddRelationInt records that 1 unit = amount other (whole-number ratio).
func (c *UnitConverter) AddRelationInt(unit string, amount int64, other string) error {
	return c.AddRelation(unit, FractionOfInt(amount), other)
}

// AddRelation records that 1 unit = amount other. Either unit may be new.
func (c *UnitConverter) AddRelation(unit string, amount Fraction, other string) error {
	if amount.Signum() <= 0 {
		return fmt.Errorf("%w: the ratio must be positive", ErrIllegalArgument)
	}
	c.AddUnit(unit)
	c.AddUnit(other)
	u, err := c.toRoot(unit)
	if err != nil {
		return err
	}
	o, err := c.toRoot(other)
	if err != nil {
		return err
	}
	if u.root == o.root {
		if !u.inRoots.Equal(amount.Multiply(o.inRoots)) {
			return fmt.Errorf("%w: 1 %s = %s %s contradicts the ratios already known",
				ErrIllegalArgument, unit, amount, other)
		}
		return nil
	}
	// Attach unit's root under other's root. One unit root equals (amount * otherInRoots / unitInRoots) other roots.
	r, err := amount.Multiply(o.inRoots).Divide(u.inRoots)
	if err != nil {
		return err
	}
	c.parent[u.root] = o.root
	c.ratio[u.root] = r
	return nil
}

// ConvertInt converts a whole-number quantity of fromUnit into toUnit.
func (c *UnitConverter) ConvertInt(quantity int64, fromUnit, toUnit string) (Fraction, error) {
	return c.Convert(FractionOfInt(quantity), fromUnit, toUnit)
}

// Convert returns quantity of fromUnit expressed in toUnit, as an exact Fraction. ErrNoSuchElement if a unit is
// unknown; ErrIllegalArgument if the two units are not related (for example a length and a weight).
func (c *UnitConverter) Convert(quantity Fraction, fromUnit, toUnit string) (Fraction, error) {
	from, err := c.toRoot(fromUnit)
	if err != nil {
		return Fraction{}, err
	}
	to, err := c.toRoot(toUnit)
	if err != nil {
		return Fraction{}, err
	}
	if from.root != to.root {
		return Fraction{}, fmt.Errorf("%w: '%s' and '%s' are not related", ErrIllegalArgument, fromUnit, toUnit)
	}
	return quantity.Multiply(from.inRoots).Divide(to.inRoots)
}

// ImperialLengths builds the chain of units from the prompt, extended with furlongs and miles.
func ImperialLengths() *UnitConverter {
	converter := NewUnitConverter()
	for _, rel := range []struct {
		unit   string
		amount int64
		other  string
	}{{"foot", 12, "inch"}, {"yard", 3, "foot"}, {"chain", 22, "yard"}, {"furlong", 10, "chain"}, {"mile", 8, "furlong"}} {
		if err := converter.AddRelationInt(rel.unit, rel.amount, rel.other); err != nil {
			panic(err)
		}
	}
	return converter
}

// Relation is one raw relationship: 1 unit = amount other.
type Relation struct {
	Unit   string
	Amount Fraction
	Other  string
}

type edge struct {
	to     string
	factor Fraction
}

type step struct {
	unit  string
	value Fraction
}

// ConvertBySearch is an independent oracle: keep the raw relations as a graph (1 a = r b gives the edge a -> b
// with factor r and b -> a with 1/r) and multiply the factors along a path found by depth-first search.
func ConvertBySearch(relations []Relation, quantity Fraction, fromUnit, toUnit string) (Fraction, error) {
	graph := make(map[string][]edge)
	for _, r := range relations {
		graph[r.Unit] = append(graph[r.Unit], edge{r.Other, r.Amount})
		inverse, err := FractionOne().Divide(r.Amount)
		if err != nil {
			return Fraction{}, err
		}
		graph[r.Other] = append(graph[r.Other], edge{r.Unit, inverse})
	}
	stack := []step{{fromUnit, quantity}}
	seen := map[string]struct{}{fromUnit: {}}
	for len(stack) > 0 {
		current := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		if current.unit == toUnit {
			return current.value, nil
		}
		for _, e := range graph[current.unit] {
			if _, dup := seen[e.to]; !dup {
				seen[e.to] = struct{}{}
				stack = append(stack, step{e.to, current.value.Multiply(e.factor)})
			}
		}
	}
	return Fraction{}, fmt.Errorf("%w: not related", ErrIllegalArgument)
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

// f builds the whole number n.
func f(n int64) Fraction {
	return FractionOfInt(n)
}

// fd builds n / d for a non-zero d.
func fd(n, d int64) Fraction {
	fr, err := FractionOf(n, d)
	if err != nil {
		panic(err)
	}
	return fr
}

// conv converts a whole-number quantity; a failed conversion yields a zero-value Fraction that is not Equal to
// anything the tests expect, so errors show up as FAIL lines.
func conv(c *UnitConverter, quantity int64, from, to string) Fraction {
	result, err := c.ConvertInt(quantity, from, to)
	if err != nil {
		return Fraction{r: new(big.Rat).SetInt64(-1 << 62)}
	}
	return result
}

// convF is conv for a Fraction quantity.
func convF(c *UnitConverter, quantity Fraction, from, to string) Fraction {
	result, err := c.Convert(quantity, from, to)
	if err != nil {
		return Fraction{r: new(big.Rat).SetInt64(-1 << 62)}
	}
	return result
}

// mustRelate adds a relation that is expected to be valid.
func mustRelate(err error) {
	if err != nil {
		panic(err)
	}
}

func main() {
	imperial := ImperialLengths()
	check(1, conv(imperial, 1, "foot", "inch").Equal(f(12)) && conv(imperial, 1, "yard", "foot").Equal(f(3)) &&
		conv(imperial, 1, "chain", "yard").Equal(f(22)),
		"the prompt's relationships: 12 in/ft, 3 ft/yd, 22 yd/chain")
	check(2, conv(imperial, 1, "mile", "inch").Equal(f(63360)) && conv(imperial, 1, "mile", "foot").Equal(f(5280)),
		"chaining: a mile is 5280 feet and 63360 inches")
	check(3, conv(imperial, 63360, "inch", "mile").Equal(f(1)) && conv(imperial, 5280, "foot", "mile").Equal(f(1)),
		"the reverse direction is exact (no floating point drift)")
	check(4, conv(imperial, 1, "inch", "chain").Equal(fd(1, 792)) && conv(imperial, 3, "yard", "yard").Equal(f(3)),
		"one inch is exactly 1/792 chain, and a unit converts to itself")

	mustRelate(imperial.AddRelation("rod", fd(11, 2), "yard"))
	mustRelate(imperial.AddRelationInt("league", 3, "mile"))
	check(5, conv(imperial, 4, "rod", "foot").Equal(f(66)) && conv(imperial, 1, "league", "foot").Equal(f(15840)) &&
		conv(imperial, 1, "chain", "rod").Equal(f(4)),
		"units can be added later, by relating them to any unit already known (rod = 5.5 yd, league = 3 mi)")

	weights := NewUnitConverter()
	mustRelate(weights.AddRelationInt("pound", 16, "ounce"))
	mustRelate(weights.AddRelationInt("stone", 14, "pound"))
	mustRelate(weights.AddRelationInt("ton", 160, "stone"))
	ok := conv(weights, 1, "ton", "ounce").Equal(f(35840))
	_, err := weights.ConvertInt(1, "pound", "inch")
	unrelated := errors.Is(err, ErrNoSuchElement)
	check(6, ok && unrelated, "weights work too, and an unknown unit returns ErrNoSuchElement")

	separate := NewUnitConverter()
	mustRelate(separate.AddRelationInt("foot", 12, "inch"))
	mustRelate(separate.AddRelationInt("pound", 16, "ounce"))
	_, err = separate.ConvertInt(1, "foot", "ounce")
	unrelated = errors.Is(err, ErrIllegalArgument)
	mustRelate(separate.AddRelationInt("hand", 4, "inch"))
	ok = conv(separate, 3, "foot", "hand").Equal(f(9)) && unrelated
	check(7, ok, "unrelated families return ErrIllegalArgument until a relationship links them (here the "+
		"families stay apart, then a new unit joins one)")

	merge := NewUnitConverter()
	mustRelate(merge.AddRelationInt("b", 2, "a"))
	mustRelate(merge.AddRelationInt("d", 3, "c"))
	mustRelate(merge.AddRelationInt("c", 5, "a")) // joins the two families: 1 c = 5 a, so 1 d = 15 a and 1 b = 2 a
	ok = conv(merge, 1, "d", "b").Equal(fd(15, 2)) && conv(merge, 1, "b", "d").Equal(fd(2, 15))
	check(8, ok, "a relationship between two existing families merges them (1 d = 7.5 b)")

	badActions := []func() error{
		func() error { return imperial.AddRelationInt("foot", 13, "inch") },
		func() error { return imperial.AddRelationInt("inch", 2, "foot") },
		func() error { return imperial.AddRelationInt("yard", 0, "foot") },
		func() error { return imperial.AddRelationInt("yard", -3, "foot") },
		func() error { return imperial.AddRelationInt("mile", 5000, "foot") },
	}
	var accepted []string
	for _, action := range badActions {
		if err := action(); err == nil {
			accepted = append(accepted, "accepted")
		} else if !errors.Is(err, ErrIllegalArgument) {
			panic(err)
		}
	}
	ok = len(accepted) == 0 && conv(imperial, 1, "foot", "inch").Equal(f(12)) &&
		conv(imperial, 1, "mile", "foot").Equal(f(5280))
	check(9, ok, "contradictory or non-positive relationships return ErrIllegalArgument and leave the "+
		"existing ratios intact")

	rng := rand.New(rand.NewSource(136))
	var bad []string
	for round := 0; round < 300; round++ {
		count := 2 + rng.Intn(8)
		names := make([]string, 0, count)
		value := make(map[string]Fraction) // each unit's hidden size
		for i := 0; i < count; i++ {
			name := fmt.Sprintf("u%d", i)
			names = append(names, name)
			n := int64(1 + rng.Intn(12))
			d := int64(1 + rng.Intn(12))
			value[name] = fd(n, d)
		}
		converter := NewUnitConverter()
		var relations []Relation
		order := append([]string(nil), names...)
		rng.Shuffle(len(order), func(i, j int) { order[i], order[j] = order[j], order[i] })
		for index := 1; index < len(order); index++ {
			unit := order[index]
			other := order[rng.Intn(index)]
			r, _ := value[unit].Divide(value[other])
			relations = append(relations, Relation{unit, r, other})
			mustRelate(converter.AddRelation(unit, r, other))
		}
		for extra := 0; extra < 5; extra++ { // extra, consistent relationships between known units
			i := rng.Intn(count)
			j := (i + 1 + rng.Intn(count-1)) % count
			unit := names[i]
			other := names[j]
			r, _ := value[unit].Divide(value[other])
			mustRelate(converter.AddRelation(unit, r, other))
		}
		for q := 0; q < 20; q++ {
			i := rng.Intn(count)
			j := (i + 1 + rng.Intn(count-1)) % count
			a := names[i]
			b := names[j]
			qn := int64(1 + rng.Intn(50))
			qd := int64(1 + rng.Intn(7))
			quantity := fd(qn, qd)
			got := convF(converter, quantity, a, b)
			bySearch, serr := ConvertBySearch(relations, quantity, a, b)
			truth, _ := quantity.Multiply(value[a]).Divide(value[b])
			if serr != nil || !got.Equal(bySearch) || !got.Equal(truth) {
				bad = append(bad, a+"->"+b)
			}
		}
	}
	shown := bad
	if len(shown) > 2 {
		shown = shown[:2]
	}
	check(10, len(bad) == 0, fmt.Sprintf("300 seeded random unit systems (added in random order, with consistent extras): "+
		"every conversion equals both a graph search and the hidden true ratio | Bad: %v", shown))

	chain := NewUnitConverter()
	for i := 1; i < 20000; i++ {
		mustRelate(chain.AddRelationInt(fmt.Sprintf("u%d", i), 2, fmt.Sprintf("u%d", i-1)))
	}
	power := new(big.Int).Lsh(big.NewInt(1), 19999)
	ok = conv(chain, 1, "u19999", "u0").Equal(FractionOfBig(power)) &&
		convF(chain, FractionOfBig(power), "u0", "u19999").Equal(f(1))
	check(11, ok, "a chain of 20000 units converts end to end (and the paths get compressed on the way)")

	if failures > 0 {
		os.Exit(1)
	}
}
