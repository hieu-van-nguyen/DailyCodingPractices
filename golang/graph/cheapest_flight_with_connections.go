//go:build ignore

// This problem was asked by Airbnb.
//
// You are given a huge list of airline ticket prices between different cities
// around the world on a given day. These are all direct flights. Each element
// in the list has the format (source_city, destination, price).
//
// Consider a user who is willing to take up to k connections from their origin
// city A to their destination B. Find the cheapest fare possible for this
// journey and print the itinerary for that journey.
//
// For example, our traveler wants to go from JFK to LAX with up to 3
// connections, and our input flights are as follows:
//
// [
//     ('JFK', 'ATL', 150),
//     ('ATL', 'SFO', 400),
//     ('ORD', 'LAX', 200),
//     ('LAX', 'DFW', 80),
//     ('JFK', 'HKG', 800),
//     ('ATL', 'ORD', 90),
//     ('JFK', 'LAX', 500),
// ]
//
// Due to some improbably low flight prices, the cheapest itinerary would be
// JFK -> ATL -> ORD -> LAX, costing $440.
//
// (In Go a flight is Flight{source, destination, price}.)

package main

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"math"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// Flight is a direct flight (source_city, destination, price).
type Flight struct {
	Source      string
	Destination string
	Price       int64
}

// Itinerary is the cheapest fare and the cities visited, origin first.
type Itinerary struct {
	Price int64
	Route []string
}

func (it *Itinerary) String() string {
	if it == nil {
		return "null"
	}
	return fmt.Sprintf("Itinerary[price=%d, route=[%s]]", it.Price, strings.Join(it.Route, ", "))
}

func (it *Itinerary) equals(price int64, route ...string) bool {
	return it != nil && it.Price == price && slices.Equal(it.Route, route)
}

// CheapestItinerary: a journey with at most k connections uses at most k + 1 flights (connections are the stops
// in between). That makes it a shortest path with a limit on the number of edges, solved by Bellman-Ford run for
// exactly k + 1 rounds: after round r, best[city] is the cheapest fare to reach that city using at most r
// flights, and each round extends every route by one more flight, reading from the PREVIOUS round's table so a
// route never gets an extra flight within a single round. Plain Dijkstra would be wrong here: the cheapest route
// may exceed the limit, and a pricier one with fewer flights is the correct answer. Each city remembers the
// flight (and previous city) that produced its best fare so the itinerary can be rebuilt.
//
// Prices must not be negative (an error, as for a negative k). Origin = destination is a free trip of zero
// flights. Returns nil (and no error) if the destination cannot be reached within the limit. If several
// itineraries tie, one of them is returned. Fares are summed with an explicit overflow check (an error).
//
// Time Complexity: O(k * F) for F flights, much better than enumerating routes
// Space Complexity: O(k * C) to keep each round's predecessors, C cities
func CheapestItinerary(flights []Flight, origin, destination string, k int) (*Itinerary, error) {
	if k < 0 {
		return nil, errors.New("k must not be negative")
	}
	for _, flight := range flights {
		if flight.Price < 0 {
			return nil, errors.New("prices must not be negative")
		}
	}
	if origin == destination {
		return &Itinerary{Price: 0, Route: []string{origin}}, nil
	}

	best := map[string]int64{origin: 0}
	// history[r][city] = previous city on the best route using r + 1 flights
	var history []map[string]string
	for round := 0; round <= k; round++ {
		updated := make(map[string]int64, len(best))
		for city, fare := range best {
			updated[city] = fare
		}
		cameFrom := map[string]string{}
		for _, flight := range flights {
			sourceFare, ok := best[flight.Source]
			if !ok {
				continue
			}
			if sourceFare > math.MaxInt64-flight.Price {
				return nil, errors.New("long overflow")
			}
			candidate := sourceFare + flight.Price
			current, known := updated[flight.Destination]
			if !known || candidate < current {
				updated[flight.Destination] = candidate
				cameFrom[flight.Destination] = flight.Source
			}
		}
		best = updated
		history = append(history, cameFrom)
	}

	fare, reached := best[destination]
	if !reached {
		return nil, nil
	}
	// Rebuild: walk backwards through the rounds, taking the round in which the city's fare last improved.
	route := []string{destination}
	city := destination
	roundIndex := len(history) - 1
	for city != origin {
		for {
			if _, ok := history[roundIndex][city]; ok {
				break
			}
			roundIndex--
		}
		city = history[roundIndex][city]
		roundIndex--
		route = append(route, city)
	}
	slices.Reverse(route)
	return &Itinerary{Price: fare, Route: route}, nil
}

// PrintItinerary prints the cheapest itinerary and fare, as the prompt asks (to standard output).
func PrintItinerary(flights []Flight, origin, destination string, k int) error {
	return PrintItineraryTo(os.Stdout, flights, origin, destination, k)
}

// PrintItineraryTo prints the cheapest itinerary and fare to the given writer, one line terminated by "\n".
func PrintItineraryTo(out io.Writer, flights []Flight, origin, destination string, k int) error {
	result, err := CheapestItinerary(flights, origin, destination, k)
	if err != nil {
		return err
	}
	if result == nil {
		_, err = fmt.Fprintf(out, "No journey from %s to %s with at most %d connections\n", origin, destination, k)
	} else {
		_, err = fmt.Fprintf(out, "%s, costing $%d\n", strings.Join(result.Route, " -> "), result.Price)
	}
	return err
}

// CheapestFareByEnumeration is an independent oracle: depth-first search over every walk of at most k + 1
// flights. Returns the cheapest fare, or ok=false when the destination cannot be reached.
func CheapestFareByEnumeration(flights []Flight, origin, destination string, k int) (fare int64, ok bool) {
	if origin == destination {
		return 0, true
	}
	outgoing := map[string][]Flight{}
	for _, flight := range flights {
		outgoing[flight.Source] = append(outgoing[flight.Source], flight)
	}
	var walk func(city string, spent int64, flightsUsed int)
	walk = func(city string, spent int64, flightsUsed int) {
		if city == destination {
			if !ok || spent < fare {
				fare, ok = spent, true
			}
			return
		}
		if flightsUsed == k+1 {
			return
		}
		for _, flight := range outgoing[city] {
			walk(flight.Destination, spent+flight.Price, flightsUsed+1)
		}
	}
	walk(origin, 0, 0)
	return fare, ok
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

func f(source, destination string, price int64) Flight {
	return Flight{Source: source, Destination: destination, Price: price}
}

// cheapest wraps CheapestItinerary for inputs that are known to be valid.
func cheapest(flights []Flight, origin, destination string, k int) *Itinerary {
	result, err := CheapestItinerary(flights, origin, destination, k)
	if err != nil {
		panic(err)
	}
	return result
}

func main() {
	flights := []Flight{f("JFK", "ATL", 150), f("ATL", "SFO", 400), f("ORD", "LAX", 200), f("LAX", "DFW", 80),
		f("JFK", "HKG", 800), f("ATL", "ORD", 90), f("JFK", "LAX", 500)}
	result := cheapest(flights, "JFK", "LAX", 3)
	check(1, result.equals(440, "JFK", "ATL", "ORD", "LAX"),
		fmt.Sprintf("prompt example | Expected: 440 [JFK, ATL, ORD, LAX], Got: %v", result))

	result = cheapest(flights, "JFK", "LAX", 1)
	check(2, result.equals(500, "JFK", "LAX"),
		fmt.Sprintf("with only one connection allowed the 2-connection route is out, leaving the direct flight | Got: %v", result))

	result = cheapest(flights, "JFK", "LAX", 0)
	check(3, result.equals(500, "JFK", "LAX"), fmt.Sprintf("no connections: the direct flight | Got: %v", result))

	check(4, cheapest(flights, "JFK", "DFW", 1).equals(580, "JFK", "LAX", "DFW") &&
		cheapest(flights, "JFK", "DFW", 3).equals(520, "JFK", "ATL", "ORD", "LAX", "DFW"),
		"the limit changes the answer: 580 via one connection, 520 with three")
	check(5, cheapest(flights, "DFW", "JFK", 5) == nil && cheapest(flights, "JFK", "XXX", 5) == nil,
		"no route (wrong direction, unknown city)")
	check(6, cheapest(flights, "JFK", "JFK", 0).equals(0, "JFK"), "already there")

	var buffer bytes.Buffer
	if err := PrintItineraryTo(&buffer, flights, "JFK", "LAX", 3); err != nil {
		panic(err)
	}
	if err := PrintItineraryTo(&buffer, flights, "LAX", "JFK", 3); err != nil {
		panic(err)
	}
	printed := buffer.String()
	check(7, printed == "JFK -> ATL -> ORD -> LAX, costing $440\nNo journey from LAX to JFK with at most 3 connections\n",
		fmt.Sprintf("the itinerary is printed in the prompt's style | Got: \"%s\"", strings.ReplaceAll(printed, "\n", "\\n")))

	errorsMissed := 0
	if _, err := CheapestItinerary(flights, "JFK", "LAX", -1); err == nil {
		errorsMissed++
	}
	if _, err := CheapestItinerary([]Flight{f("A", "B", -5)}, "A", "B", 1); err == nil {
		errorsMissed++
	}
	check(8, errorsMissed == 0, "negative k or negative prices return an error")

	rng := rand.New(rand.NewSource(153))
	bad := 0
	reachable := 0
	unreachable := 0
	for round := 0; round < 1500; round++ {
		cityCount := rng.Intn(5) + 2
		var cities []string
		for i := 0; i < cityCount; i++ {
			cities = append(cities, string(rune(65+i)))
		}
		var data []Flight
		flightCount := rng.Intn(13)
		for i := 0; i < flightCount; i++ {
			data = append(data, f(cities[rng.Intn(cityCount)], cities[rng.Intn(cityCount)], int64(rng.Intn(21))))
		}
		origin := cities[rng.Intn(cityCount)]
		destination := cities[rng.Intn(cityCount)]
		k := rng.Intn(5)
		found := cheapest(data, origin, destination, k)
		expected, expectedOk := CheapestFareByEnumeration(data, origin, destination, k)
		if expectedOk {
			reachable++
		} else {
			unreachable++
		}
		valid := true
		if found != nil {
			route := found.Route
			var total int64
			realLegs := true
			for i := 0; i+1 < len(route); i++ {
				cheapestLeg := int64(math.MaxInt64)
				for _, fl := range data {
					if fl.Source == route[i] && fl.Destination == route[i+1] {
						cheapestLeg = min(cheapestLeg, fl.Price)
					}
				}
				if cheapestLeg == math.MaxInt64 {
					realLegs = false
				} else {
					total += cheapestLeg
				}
			}
			valid = route[0] == origin && route[len(route)-1] == destination &&
				len(route)-1 <= k+1 && realLegs && total == found.Price
		}
		sameFare := (found != nil) == expectedOk && (found == nil || found.Price == expected)
		if !sameFare || !valid {
			bad++
		}
	}
	ok := bad == 0 && reachable > 200 && unreachable > 100
	check(9, ok, fmt.Sprintf("1500 seeded random networks: the fare equals the exhaustive search, and the itinerary is made of real "+
		"flights within the limit that add up to it (%d reachable, %d not) | Bad: %d", reachable, unreachable, bad))

	if failures > 0 {
		os.Exit(1)
	}
}
