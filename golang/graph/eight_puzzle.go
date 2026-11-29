//go:build ignore

// This problem was asked by Airbnb.
//
// An 8-puzzle is a game played on a 3 x 3 board of tiles, with the ninth tile
// missing. The remaining tiles are labeled 1 through 8 but shuffled randomly.
// Tiles may slide horizontally or vertically into an empty space, but may not
// be removed from the board.
//
// Design a class to represent the board, and find a series of steps to bring
// the board to the state [[1, 2, 3], [4, 5, 6], [7, 8, None]].
//
// (In Go the board is a [][]*int and nil stands for the empty space: [[1, 2, 3], [4, 5, 6], [7, 8, nil]].)

package main

import (
	"container/heap"
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

const size = 3

var goalFlat = [9]int{1, 2, 3, 4, 5, 6, 7, 8, 0}

// EightPuzzle is a 3 x 3 sliding-tile board, immutable once built. The input rows are a 3 x 3 slice holding
// the numbers 1-8 exactly once and one nil for the empty space, the same format as the prompt's goal
// [[1, 2, 3], [4, 5, 6], [7, 8, nil]]. Internally the board is a flat array read row by row, with 0 standing
// for the empty space.
type EightPuzzle struct {
	tiles [9]int
}

// tile returns a pointer to v, for writing boards in the input format.
func tile(v int) *int {
	return &v
}

var errBadBoard = errors.New("the board must be 3 x 3 with the tiles 1-8 once each and one nil")
var errCannotMove = errors.New("tile is not next to the empty space")

// NewEightPuzzle builds a board; anything but a 3 x 3 arrangement of 1-8 once each plus one nil returns an error.
func NewEightPuzzle(rows [][]*int) (*EightPuzzle, error) {
	ok := rows != nil && len(rows) == size
	var flat [9]int
	var seen [9]bool
	for r := 0; ok && r < size; r++ {
		if len(rows[r]) != size {
			ok = false
			break
		}
		for c := 0; c < size; c++ {
			t := 0
			if rows[r][c] != nil {
				t = *rows[r][c]
			}
			if t < 0 || t >= size*size || seen[t] {
				ok = false
				break
			}
			seen[t] = true
			flat[r*size+c] = t
		}
	}
	if !ok {
		return nil, errBadBoard
	}
	return &EightPuzzle{tiles: flat}, nil
}

// fromFlat is the internal constructor for an already-valid flat arrangement (0 = empty space).
func fromFlat(flat [9]int) *EightPuzzle {
	return &EightPuzzle{tiles: flat}
}

// Goal returns the goal board in the input format (a fresh slice each call).
func Goal() [][]*int {
	return [][]*int{{tile(1), tile(2), tile(3)}, {tile(4), tile(5), tile(6)}, {tile(7), tile(8), nil}}
}

// Rows returns the board in the input format (a new slice, nil for the empty space).
func (p *EightPuzzle) Rows() [][]*int {
	result := make([][]*int, size)
	for r := 0; r < size; r++ {
		result[r] = make([]*int, size)
		for c := 0; c < size; c++ {
			if t := p.tiles[r*size+c]; t != 0 {
				result[r][c] = tile(t)
			}
		}
	}
	return result
}

// Equal reports value equality (a nil board equals nothing).
func (p *EightPuzzle) Equal(other *EightPuzzle) bool {
	return other != nil && p.tiles == other.tiles
}

func formatRows(rows [][]*int) string {
	rowTexts := make([]string, len(rows))
	for r, row := range rows {
		cells := make([]string, len(row))
		for c, cell := range row {
			if cell == nil {
				cells[c] = "null"
			} else {
				cells[c] = fmt.Sprint(*cell)
			}
		}
		rowTexts[r] = "[" + strings.Join(cells, ", ") + "]"
	}
	return "[" + strings.Join(rowTexts, ", ") + "]"
}

func (p *EightPuzzle) String() string {
	return "EightPuzzle(" + formatRows(p.Rows()) + ")"
}

// IsGoal reports whether the board is the goal board.
func (p *EightPuzzle) IsGoal() bool {
	return p.tiles == goalFlat
}

// IsSolvable: sliding a tile sideways never changes the order of the tiles read row by row, and sliding one
// up or down moves it past exactly two others, which flips the count of out-of-order pairs (inversions) by
// an even amount. So the parity of the inversions never changes, and on a board of odd width the goal (zero
// inversions) is reachable exactly when the number of inversions is even. (The empty space is left out of
// the count.)
func (p *EightPuzzle) IsSolvable() bool {
	inversions := 0
	for i := 0; i < len(p.tiles); i++ {
		for j := i + 1; j < len(p.tiles); j++ {
			if p.tiles[i] != 0 && p.tiles[j] != 0 && p.tiles[i] > p.tiles[j] {
				inversions++
			}
		}
	}
	return inversions%2 == 0
}

// Move is a legal move: the tile that slides into the empty space and the board that results.
type Move struct {
	Tile  int
	Board *EightPuzzle
}

// Moves returns the legal moves as (tile, resulting board): each tile next to the empty space may slide into it.
func (p *EightPuzzle) Moves() []Move {
	blank := 0
	for p.tiles[blank] != 0 {
		blank++
	}
	r, c := blank/size, blank%size
	var result []Move
	steps := [][2]int{{-1, 0}, {1, 0}, {0, -1}, {0, 1}}
	for _, step := range steps {
		nr, nc := r+step[0], c+step[1]
		if nr >= 0 && nr < size && nc >= 0 && nc < size {
			other := nr*size + nc
			next := p.tiles
			next[blank] = next[other]
			next[other] = 0
			result = append(result, Move{p.tiles[other], fromFlat(next)})
		}
	}
	return result
}

// Slide returns the board after sliding tile into the empty space; an error if it is not next to it.
func (p *EightPuzzle) Slide(t int) (*EightPuzzle, error) {
	for _, move := range p.Moves() {
		if move.Tile == t {
			return move.Board, nil
		}
	}
	return nil, fmt.Errorf("tile %d cannot move: %w", t, errCannotMove)
}

// Apply applies a series of steps, each the number of the tile to slide, and returns the final board.
func (p *EightPuzzle) Apply(steps []int) (*EightPuzzle, error) {
	board := p
	for _, t := range steps {
		var err error
		board, err = board.Slide(t)
		if err != nil {
			return nil, err
		}
	}
	return board, nil
}

func manhattan(tiles [9]int) int {
	total := 0
	for index, t := range tiles {
		if t != 0 {
			goalRow := (t - 1) / size
			goalCol := (t - 1) % size
			total += abs(index/size-goalRow) + abs(index%size-goalCol)
		}
	}
	return total
}

func abs(x int) int {
	if x < 0 {
		return -x
	}
	return x
}

// encode packs a flat board into one int (base 9, 9^9 fits easily) for use as a map key.
func encode(flat [9]int) int {
	key := 0
	for _, t := range flat {
		key = key*9 + t
	}
	return key
}

func decode(key int) [9]int {
	var flat [9]int
	for i := len(flat) - 1; i >= 0; i-- {
		flat[i] = key % 9
		key /= 9
	}
	return flat
}

type node struct {
	priority, cost, counter int
	tiles                   [9]int
}

type came struct {
	previousKey int
	tile        int
}

// nodeQueue is a min-heap of nodes ordered by (priority, cost, counter).
type nodeQueue []node

func (q nodeQueue) Len() int { return len(q) }
func (q nodeQueue) Less(i, j int) bool {
	a, b := q[i], q[j]
	if a.priority != b.priority {
		return a.priority < b.priority
	}
	if a.cost != b.cost {
		return a.cost < b.cost
	}
	return a.counter < b.counter
}
func (q nodeQueue) Swap(i, j int) { q[i], q[j] = q[j], q[i] }
func (q *nodeQueue) Push(x any)   { *q = append(*q, x.(node)) }
func (q *nodeQueue) Pop() any {
	old := *q
	last := old[len(old)-1]
	*q = old[:len(old)-1]
	return last
}

// Solve finds a SHORTEST series of steps to the goal with A* search. Each step is the number of the tile
// that slides into the empty space; the slice is empty when the board is already solved, and ok is false if
// the board is unsolvable (half of all shuffles are: see IsSolvable).
//
// A* always expands the state with the smallest (steps so far + estimate of the steps left). The estimate
// is the sum over tiles of their Manhattan distance to their goal square, which never overestimates (each
// step moves one tile by one square), so the first time the goal is taken from the queue the route is
// optimal. The hardest boards need 31 steps; the search stays quick because the estimate prunes the 181440
// reachable boards heavily.
//
// Time Complexity: O(b^d) states in the worst case, far fewer in practice
// Space Complexity: O(states visited)
func (p *EightPuzzle) Solve() ([]int, bool) {
	if !p.IsSolvable() {
		return nil, false
	}
	counter := 0
	startKey := encode(p.tiles)
	goalKey := encode(goalFlat)
	bestCost := map[int]int{startKey: 0}
	cameFrom := map[int]came{}
	queue := &nodeQueue{}
	heap.Push(queue, node{manhattan(p.tiles), 0, counter, p.tiles})
	for queue.Len() > 0 {
		current := heap.Pop(queue).(node)
		key := encode(current.tiles)
		if key == goalKey {
			path := []int{}
			c, ok := cameFrom[key]
			for ok {
				path = append(path, c.tile)
				key = c.previousKey
				c, ok = cameFrom[key]
			}
			slices.Reverse(path)
			return path, true
		}
		if current.cost > bestCost[key] {
			continue
		}
		for _, move := range fromFlat(current.tiles).Moves() {
			newCost := current.cost + 1
			nextKey := encode(move.Board.tiles)
			if best, seen := bestCost[nextKey]; !seen || newCost < best {
				bestCost[nextKey] = newCost
				cameFrom[nextKey] = came{key, move.Tile}
				counter++
				heap.Push(queue, node{newCost + manhattan(move.Board.tiles), newCost, counter, move.Board.tiles})
			}
		}
	}
	return nil, false
}

// AllDistancesFromGoal is an independent oracle: a plain breadth-first search from the goal over every board
// that can be reached by sliding. Returns {packed flat tiles: fewest steps} (keys are the base-9 packing used
// internally; see KeyOf). Moves are reversible, so this equals the distance TO the goal.
func AllDistancesFromGoal() map[int]int {
	distance := map[int]int{encode(goalFlat): 0}
	queue := [][9]int{goalFlat}
	for head := 0; head < len(queue); head++ {
		current := queue[head]
		currentDistance := distance[encode(current)]
		for _, move := range fromFlat(current).Moves() {
			key := encode(move.Board.tiles)
			if _, seen := distance[key]; !seen {
				distance[key] = currentDistance + 1
				queue = append(queue, move.Board.tiles)
			}
		}
	}
	return distance
}

// KeyOf is the key of a board in the map returned by AllDistancesFromGoal.
func KeyOf(board *EightPuzzle) int {
	return encode(board.tiles)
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

func mustBoard(rows [][]*int) *EightPuzzle {
	board, err := NewEightPuzzle(rows)
	if err != nil {
		panic(err)
	}
	return board
}

func main() {
	goal := mustBoard(Goal())
	goalSteps, goalOK := goal.Solve()
	check(1, goal.IsGoal() && goalOK && len(goalSteps) == 0 && formatRows(goal.Rows()) == formatRows(Goal()),
		"the goal board needs no steps and prints back in the input format")

	board := mustBoard([][]*int{{tile(1), tile(2), tile(3)}, {tile(4), tile(5), tile(6)}, {tile(7), nil, tile(8)}})
	steps, ok := board.Solve()
	check(2, ok && slices.Equal(steps, []int{8}), fmt.Sprintf("one slide away: tile 8 moves right | Got: %v", steps))

	board = mustBoard([][]*int{{tile(1), tile(2), tile(3)}, {tile(4), tile(5), tile(6)}, {tile(8), tile(7), nil}})
	steps, ok = board.Solve()
	check(3, !board.IsSolvable() && !ok && steps == nil,
		fmt.Sprintf("swapping two tiles of the goal gives an unsolvable board | Got: %v", steps))

	board = mustBoard([][]*int{{tile(1), tile(2), tile(3)}, {tile(4), nil, tile(6)}, {tile(7), tile(5), tile(8)}})
	steps, ok = board.Solve()
	final, _ := board.Apply(steps)
	check(4, ok && len(steps) == 2 && final != nil && final.IsGoal(), fmt.Sprintf("a two-step board | Got: %v", steps))

	errs := []string{}
	malformed := [][][]*int{
		{{tile(1), tile(2), tile(3)}, {tile(4), tile(5), tile(6)}, {tile(7), tile(8), tile(9)}},
		{{tile(1), tile(2)}, {tile(3), nil}},
		{{tile(1), tile(2), tile(3)}, {tile(4), tile(5), tile(6)}, {tile(7), tile(8), tile(8)}},
		{{tile(1), tile(2), tile(3)}, {tile(4), tile(5), tile(6)}, {tile(7), nil, nil}},
	}
	for _, bad := range malformed {
		if _, err := NewEightPuzzle(bad); err == nil {
			errs = append(errs, formatRows(bad))
		}
	}
	check(5, len(errs) == 0, fmt.Sprintf("malformed boards are rejected with an error | Accepted: %v", errs))

	board = mustBoard([][]*int{{tile(1), tile(2), tile(3)}, {tile(4), tile(5), tile(6)}, {tile(7), nil, tile(8)}})
	if _, err := board.Slide(1); errors.Is(err, errCannotMove) {
		check(6, true, "sliding a tile that is not next to the empty space returns an error")
	} else {
		check(6, false, "sliding a tile that is not next to the empty space | Expected: error")
	}

	distance := AllDistancesFromGoal()
	maxDistance := 0
	for _, d := range distance {
		maxDistance = max(maxDistance, d)
	}
	check(7, len(distance) == 181440 && maxDistance == 31,
		fmt.Sprintf("oracle sanity: 181440 = 9!/2 reachable boards, the farthest 31 steps away | Got: %d boards, max %d",
			len(distance), maxDistance))

	rng := rand.New(rand.NewSource(131))
	var bad [][]int
	for round := 0; round < 3000; round++ {
		shuffled := make([]int, 9)
		for i := range shuffled {
			shuffled[i] = i
		}
		rng.Shuffle(len(shuffled), func(i, j int) { shuffled[i], shuffled[j] = shuffled[j], shuffled[i] })
		var flat [9]int
		copy(flat[:], shuffled)
		shuffledBoard := fromFlat(flat)
		_, reachable := distance[KeyOf(shuffledBoard)]
		if shuffledBoard.IsSolvable() != reachable {
			bad = append(bad, shuffled)
		}
	}
	check(8, len(bad) == 0, fmt.Sprintf("the inversion-parity rule agrees with true reachability on 3000 random shuffles | Bad: %v",
		bad[:min(2, len(bad))]))

	badWalks := []string{}
	lengths := map[int]struct{}{}
	for round := 0; round < 40; round++ {
		walker := goal
		previous := -1 // no previous tile yet
		walkLength := 5 + rng.Intn(36)
		for step := 0; step < walkLength; step++ {
			var options []Move
			for _, move := range walker.Moves() {
				if previous == -1 || move.Tile != previous {
					options = append(options, move)
				}
			}
			chosen := options[rng.Intn(len(options))]
			previous = chosen.Tile
			walker = chosen.Board
		}
		found, solved := walker.Solve()
		if !solved {
			badWalks = append(badWalks, walker.String())
			continue
		}
		lengths[len(found)] = struct{}{}
		end, _ := walker.Apply(found)
		if len(found) != distance[KeyOf(walker)] || end == nil || !end.IsGoal() {
			badWalks = append(badWalks, walker.String())
		}
	}
	lengthList := make([]int, 0, len(lengths))
	for l := range lengths {
		lengthList = append(lengthList, l)
	}
	slices.Sort(lengthList)
	check(9, len(badWalks) == 0 && len(lengths) > 5, fmt.Sprintf("40 boards scrambled by random walks: A* finds a legal series of "+
		"exactly the shortest length (lengths seen: %v) | Bad: %v", lengthList, badWalks))

	// Pick the smallest key at the maximum distance so the board is deterministic (Go map order is random).
	hardestKey := -1
	for key, d := range distance {
		if d == 31 && (hardestKey == -1 || key < hardestKey) {
			hardestKey = key
		}
	}
	hardest := fromFlat(decode(hardestKey))
	hardSteps, hardOK := hardest.Solve()
	hardEnd, _ := hardest.Apply(hardSteps)
	check(10, hardOK && len(hardSteps) == 31 && hardEnd != nil && hardEnd.IsGoal(),
		fmt.Sprintf("a hardest-possible board is solved in its true minimum of 31 steps | Got: %d", len(hardSteps)))

	// Extra checks: value semantics and immutability (the input and Rows() slices are copies). Java's
	// equals/hashCode check becomes Equal plus use as a map key (the struct holds a comparable array); the
	// "not equal to a String" check cannot be expressed in Go's type system and becomes Equal(nil).
	input := [][]*int{{tile(1), tile(2), tile(3)}, {tile(4), tile(5), tile(6)}, {tile(7), nil, tile(8)}}
	a := mustBoard(input)
	input[0][0] = tile(99)
	out := a.Rows()
	out[0][0] = tile(77)
	b := mustBoard([][]*int{{tile(1), tile(2), tile(3)}, {tile(4), tile(5), tile(6)}, {tile(7), nil, tile(8)}})
	byBoard := map[EightPuzzle]bool{*a: true}
	slid, _ := a.Slide(8)
	check(11, a.Equal(b) && byBoard[*b] && !a.Equal(goal) && !a.Equal(nil) &&
		*a.Rows()[0][0] == 1 && slid != nil && slid.IsGoal() && strings.Contains(a.String(), "[7, null, 8]"),
		"boards have value equality and are immutable (the input and Rows() slices are copies)")

	if failures > 0 {
		os.Exit(1)
	}
}
