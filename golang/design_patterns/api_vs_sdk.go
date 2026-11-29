//go:build ignore

// This problem was recently asked by Amazon.
//
// How would you explain the difference between an API and SDK to a non-technical person?
//
// This is a conceptual question, so the "solution" is the explanation below plus a
// tiny runnable demonstration whose behaviour the tests check.
//
// THE EXPLANATION
// Think of a restaurant.
//   - The API is the kitchen's order window and the menu. It defines what you may ask
//     for ("one margherita pizza"), how you must ask (a written ticket in a fixed
//     format) and what you get back (a plate, or "sorry, we are out of that"). Anyone
//     who follows the rules can use it, from any country, in any language.
//   - The SDK is a meal-kit or a personal waiter that already speaks the kitchen's
//     language: it fills in the ticket for you, remembers your table number
//     (authentication), brings the answer back in a form you can use and politely
//     retries if the window was busy. It is built by the restaurant on top of the
//     window, to save you work. You do not need it (you can always write the ticket
//     yourself), but it makes the common things easy.
//
// In one line: an API is the doorway and its rules; an SDK is a toolbox that makes
// walking through that doorway easy in one particular programming language.
//
// Technical version: an API (application programming interface) is a contract for
// how one piece of software requests things from another, usually over the network
// (URLs, parameters, response format). An SDK (software development kit) is a
// bundle - libraries, helpers, documentation, examples, sometimes tools - that
// wraps one or more APIs for a specific language or platform.
//
// THE DEMONSTRATION
// `WeatherApi` is the API: a function taking a raw request (method, path,
// query, headers) and returning (status code, body). `WeatherSdk` is a client
// library that wraps it: it adds the API key header, builds the query,
// checks the status code, converts failures to errors, and retries when the
// service says "try again later" (503).
package main

import (
	"errors"
	"fmt"
	"os"
	"reflect"
	"strconv"
	"strings"
)

var temperatures = map[string]int{"london": 14, "cairo": 31, "oslo": 3}

// Response is a raw API answer: status code plus a JSON body.
type Response struct {
	Status int
	Body   string
}

// WeatherApi is the API: raw requests in, raw (status, body) out. A nil query or headers map means "none".
type WeatherApi interface {
	Call(method, path string, query, headers map[string]string) Response
}

// WeatherApiFunc lets a plain function act as a WeatherApi (the Java interface was a functional interface).
type WeatherApiFunc func(method, path string, query, headers map[string]string) Response

// Call implements WeatherApi.
func (f WeatherApiFunc) Call(method, path string, query, headers map[string]string) Response {
	return f(method, path, query, headers)
}

// WeatherService is the demo API implementation; it also counts calls so tests can observe the SDK's retries.
type WeatherService struct {
	apiKey   string
	busyLeft int
	calls    int
}

// Calls returns how many requests the service has received.
func (s *WeatherService) Calls() int {
	return s.calls
}

// Call implements WeatherApi.
func (s *WeatherService) Call(method, path string, query, headers map[string]string) Response {
	s.calls++
	key, hasKey := headers["X-Api-Key"] // reading a nil map is fine: it means "no headers"
	if !hasKey || key != s.apiKey {
		return Response{401, jsonObject("error", "missing or wrong API key")}
	}
	if method != "GET" || path != "/v1/temperature" {
		return Response{404, jsonObject("error", "no such endpoint")}
	}
	if s.busyLeft > 0 {
		s.busyLeft--
		return Response{503, jsonObject("error", "busy, try again")}
	}
	city := strings.ToLower(query["city"])
	celsius, known := temperatures[city]
	if !known {
		return Response{400, jsonObject("error", "unknown city '"+city+"'")}
	}
	return Response{200, jsonObject("city", city, "celsius", celsius)}
}

// MakeWeatherApi builds the API. busyResponses makes the first N calls answer 503 to show why an SDK retries for
// you.
func MakeWeatherApi(apiKey string, busyResponses int) *WeatherService {
	return &WeatherService{apiKey: apiKey, busyLeft: busyResponses}
}

// MakeDefaultWeatherApi builds the API with key "secret" and no busy responses.
func MakeDefaultWeatherApi() *WeatherService {
	return MakeWeatherApi("secret", 0)
}

// WeatherError is returned by the SDK when the API answers with a failure status.
type WeatherError struct {
	Message string
}

// Error implements error.
func (e *WeatherError) Error() string {
	return e.Message
}

// WeatherSdk is a convenience layer: one friendly method per task, with the plumbing hidden.
type WeatherSdk struct {
	api     WeatherApi
	apiKey  string
	retries int
}

// NewWeatherSdk builds an SDK with the default of 3 retries.
func NewWeatherSdk(api WeatherApi, apiKey string) *WeatherSdk {
	return NewWeatherSdkWithRetries(api, apiKey, 3)
}

// NewWeatherSdkWithRetries builds an SDK that retries 503 answers up to retries times.
func NewWeatherSdkWithRetries(api WeatherApi, apiKey string, retries int) *WeatherSdk {
	return &WeatherSdk{api: api, apiKey: apiKey, retries: retries}
}

// Temperature returns the temperature of the city in Celsius.
func (s *WeatherSdk) Temperature(city string) (float64, error) {
	return s.TemperatureIn(city, "celsius")
}

// TemperatureIn returns the temperature of the city in "celsius" (default) or "fahrenheit"; failures become
// *WeatherError.
func (s *WeatherSdk) TemperatureIn(city, unit string) (float64, error) {
	var response Response
	for attempt := 0; attempt <= s.retries; attempt++ {
		response = s.api.Call("GET", "/v1/temperature", map[string]string{"city": city},
			map[string]string{"X-Api-Key": s.apiKey})
		if response.Status == 503 && attempt < s.retries {
			continue
		}
		break
	}
	data, err := jsonParse(response.Body)
	if err != nil {
		return 0, err
	}
	if response.Status != 200 {
		return 0, &WeatherError{fmt.Sprintf("%d: %v", response.Status, data["error"])}
	}
	celsius, ok := data["celsius"].(int)
	if !ok {
		return 0, fmt.Errorf("celsius is missing or not an integer in %q", response.Body)
	}
	if unit == "fahrenheit" {
		return float64(celsius*9)/5.0 + 32, nil
	}
	return float64(celsius), nil
}

// jsonObject is a tiny JSON helper (flat objects with string and integer values) so the demo needs no library.
func jsonObject(keyValues ...any) string {
	var sb strings.Builder
	sb.WriteString("{")
	for i := 0; i < len(keyValues); i += 2 {
		if i > 0 {
			sb.WriteString(", ")
		}
		sb.WriteString("\"" + jsonEscape(keyValues[i].(string)) + "\": ")
		if s, isString := keyValues[i+1].(string); isString {
			sb.WriteString("\"" + jsonEscape(s) + "\"")
		} else {
			sb.WriteString(fmt.Sprint(keyValues[i+1]))
		}
	}
	sb.WriteString("}")
	return sb.String()
}

func jsonEscape(s string) string {
	return strings.ReplaceAll(strings.ReplaceAll(s, "\\", "\\\\"), "\"", "\\\"")
}

// jsonParser reads the flat JSON objects produced by jsonObject; values are string or int.
type jsonParser struct {
	text string
	pos  int
}

func jsonParse(text string) (map[string]any, error) {
	p := &jsonParser{text: text}
	result := make(map[string]any)
	p.skipSpaces()
	if err := p.expect('{'); err != nil {
		return nil, err
	}
	p.skipSpaces()
	if p.pos < len(p.text) && p.text[p.pos] == '}' {
		return result, nil
	}
	for {
		p.skipSpaces()
		key, err := p.readString()
		if err != nil {
			return nil, err
		}
		p.skipSpaces()
		if err := p.expect(':'); err != nil {
			return nil, err
		}
		p.skipSpaces()
		if p.pos >= len(p.text) {
			return nil, errors.New("unexpected end of input")
		}
		if p.text[p.pos] == '"' {
			value, err := p.readString()
			if err != nil {
				return nil, err
			}
			result[key] = value
		} else {
			start := p.pos
			for p.pos < len(p.text) && strings.IndexByte("-0123456789", p.text[p.pos]) >= 0 {
				p.pos++
			}
			number, err := strconv.Atoi(p.text[start:p.pos])
			if err != nil {
				return nil, err
			}
			result[key] = number
		}
		p.skipSpaces()
		if p.pos < len(p.text) && p.text[p.pos] == ',' {
			p.pos++
		} else {
			if err := p.expect('}'); err != nil {
				return nil, err
			}
			return result, nil
		}
	}
}

func (p *jsonParser) skipSpaces() {
	for p.pos < len(p.text) && p.text[p.pos] == ' ' {
		p.pos++
	}
}

func (p *jsonParser) expect(c byte) error {
	if p.pos >= len(p.text) || p.text[p.pos] != c {
		return fmt.Errorf("expected '%c' at %d", c, p.pos)
	}
	p.pos++
	return nil
}

func (p *jsonParser) readString() (string, error) {
	if err := p.expect('"'); err != nil {
		return "", err
	}
	var sb strings.Builder
	for {
		if p.pos >= len(p.text) {
			return "", errors.New("unterminated string")
		}
		c := p.text[p.pos]
		p.pos++
		if c == '"' {
			return sb.String(), nil
		}
		if c == '\\' {
			if p.pos >= len(p.text) {
				return "", errors.New("unterminated string")
			}
			c = p.text[p.pos]
			p.pos++
		}
		sb.WriteByte(c)
	}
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
	api := MakeDefaultWeatherApi()
	raw := api.Call("GET", "/v1/temperature", map[string]string{"city": "Oslo"}, map[string]string{"X-Api-Key": "secret"})
	expectedBody := map[string]any{"city": "oslo", "celsius": 3}
	parsed, _ := jsonParse(raw.Body)
	check(1, raw.Status == 200 && reflect.DeepEqual(parsed, expectedBody),
		fmt.Sprintf("the API alone works if you write the raw request yourself | Got: %d, %s", raw.Status, raw.Body))

	sdk := NewWeatherSdk(MakeDefaultWeatherApi(), "secret")
	cairo, _ := sdk.Temperature("cairo")
	oslo, _ := sdk.TemperatureIn("Oslo", "fahrenheit")
	check(2, cairo == 31 && oslo == 37.4,
		"the SDK reduces the same call to one friendly line, with unit conversion as a bonus")

	status := api.Call("GET", "/v1/temperature", map[string]string{"city": "oslo"}, map[string]string{}).Status
	check(3, status == 401, fmt.Sprintf("the API enforces its rules (no key, no answer: 401) | Got: %d", status))

	var weatherErr *WeatherError
	ok := false
	if _, err := NewWeatherSdk(MakeDefaultWeatherApi(), "wrong").Temperature("oslo"); errors.As(err, &weatherErr) {
		ok = strings.Contains(weatherErr.Error(), "401")
	}
	check(4, ok, "the SDK turns status codes into errors the programmer can inspect")

	ok = false
	if _, err := NewWeatherSdk(MakeDefaultWeatherApi(), "secret").Temperature("atlantis"); errors.As(err, &weatherErr) {
		ok = strings.Contains(weatherErr.Error(), "unknown city")
	}
	check(5, ok, "a bad city produces a readable error from the SDK (the API sent 400)")

	busy := MakeWeatherApi("secret", 2)
	london, _ := NewWeatherSdk(busy, "secret").Temperature("london")
	check(6, london == 14 && busy.Calls() == 3,
		"the SDK retries 'busy' answers (2 x 503, then success) without the caller noticing")

	busy = MakeWeatherApi("secret", 10)
	ok = false
	if _, err := NewWeatherSdkWithRetries(busy, "secret", 2).Temperature("london"); errors.As(err, &weatherErr) {
		ok = busy.Calls() == 3
	}
	check(7, ok, "retries are limited (1 try + 2 retries), then the SDK reports the failure")

	status = api.Call("POST", "/v1/temperature", map[string]string{"city": "oslo"}, map[string]string{"X-Api-Key": "secret"}).Status
	check(8, status == 404, "anyone, in any language, could call the API directly; the SDK is only one "+
		"convenient way in")

	if failures > 0 {
		os.Exit(1)
	}
}
