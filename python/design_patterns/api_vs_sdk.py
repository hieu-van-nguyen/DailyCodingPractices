"""
This problem was recently asked by Amazon.

How would you explain the difference between an API and SDK to a non-technical person?

This is a conceptual question, so the "solution" is the explanation below plus a
tiny runnable demonstration whose behaviour the tests check.

THE EXPLANATION
Think of a restaurant.
  - The API is the kitchen's order window and the menu. It defines what you may ask
    for ("one margherita pizza"), how you must ask (a written ticket in a fixed
    format) and what you get back (a plate, or "sorry, we are out of that"). Anyone
    who follows the rules can use it, from any country, in any language.
  - The SDK is a meal-kit or a personal waiter that already speaks the kitchen's
    language: it fills in the ticket for you, remembers your table number
    (authentication), brings the answer back in a form you can use and politely
    retries if the window was busy. It is built by the restaurant on top of the
    window, to save you work. You do not need it (you can always write the ticket
    yourself), but it makes the common things easy.
In one line: an API is the doorway and its rules; an SDK is a toolbox that makes
walking through that doorway easy in one particular programming language.

Technical version: an API (application programming interface) is a contract for
how one piece of software requests things from another, usually over the network
(URLs, parameters, response format). An SDK (software development kit) is a
bundle - libraries, helpers, documentation, examples, sometimes tools - that
wraps one or more APIs for a specific language or platform.

THE DEMONSTRATION
`weather_api` is the API: a function taking a raw request (method, path,
query, headers) and returning (status code, body). `WeatherSDK` is a client
library that wraps it: it adds the API key header, builds the query,
checks the status code, converts failures to exceptions, and retries when the
service says "try again later" (503).
"""

import json

TEMPERATURES = {"london": 14, "cairo": 31, "oslo": 3}


def make_weather_api(api_key="secret", busy_responses=0):
    """
    Build the API: raw requests in, raw (status, body) out. `busy_responses`
    makes the first N calls answer 503 to show why an SDK retries for you.
    """
    state = {"busy_left": busy_responses, "calls": 0}

    def weather_api(method, path, query=None, headers=None):
        state["calls"] += 1
        headers = headers or {}
        if headers.get("X-Api-Key") != api_key:
            return 401, json.dumps({"error": "missing or wrong API key"})
        if method != "GET" or path != "/v1/temperature":
            return 404, json.dumps({"error": "no such endpoint"})
        if state["busy_left"] > 0:
            state["busy_left"] -= 1
            return 503, json.dumps({"error": "busy, try again"})
        city = (query or {}).get("city", "").lower()
        if city not in TEMPERATURES:
            return 400, json.dumps({"error": f"unknown city {city!r}"})
        return 200, json.dumps({"city": city, "celsius": TEMPERATURES[city]})

    weather_api.state = state
    return weather_api


class WeatherError(Exception):
    pass


class WeatherSDK:
    """A convenience layer: one friendly method per task, with the plumbing hidden."""

    def __init__(self, api, api_key, retries=3):
        self._api = api
        self._api_key = api_key
        self._retries = retries

    def temperature(self, city, unit="celsius"):
        for attempt in range(self._retries + 1):
            status, body = self._api("GET", "/v1/temperature", {"city": city}, {"X-Api-Key": self._api_key})
            if status == 503 and attempt < self._retries:
                continue
            break
        data = json.loads(body)
        if status != 200:
            raise WeatherError(f"{status}: {data['error']}")
        return data["celsius"] * 9 / 5 + 32 if unit == "fahrenheit" else data["celsius"]


# --- Test Suite ---

def run_tests():
    api = make_weather_api()
    status, body = api("GET", "/v1/temperature", {"city": "Oslo"}, {"X-Api-Key": "secret"})
    print(f"Test 1: {'PASS' if status == 200 and json.loads(body) == {'city': 'oslo', 'celsius': 3} else 'FAIL'} | the API alone works if you write the raw request yourself | Got: {status}, {body}")

    sdk = WeatherSDK(make_weather_api(), "secret")
    print(f"Test 2: {'PASS' if sdk.temperature('cairo') == 31 and sdk.temperature('Oslo', 'fahrenheit') == 37.4 else 'FAIL'} | the SDK reduces the same call to one friendly line, with unit conversion as a bonus")

    status, _ = api("GET", "/v1/temperature", {"city": "oslo"}, {})
    print(f"Test 3: {'PASS' if status == 401 else 'FAIL'} | the API enforces its rules (no key, no answer: 401) | Got: {status}")

    try:
        WeatherSDK(make_weather_api(), "wrong").temperature("oslo")
        ok = False
    except WeatherError as error:
        ok = "401" in str(error)
    print(f"Test 4: {'PASS' if ok else 'FAIL'} | the SDK turns status codes into exceptions the programmer can catch")

    try:
        WeatherSDK(make_weather_api(), "secret").temperature("atlantis")
        ok = False
    except WeatherError as error:
        ok = "unknown city" in str(error)
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | a bad city produces a readable error from the SDK (the API sent 400)")

    busy = make_weather_api(busy_responses=2)
    print(f"Test 6: {'PASS' if WeatherSDK(busy, 'secret').temperature('london') == 14 and busy.state['calls'] == 3 else 'FAIL'} | the SDK retries 'busy' answers (2 x 503, then success) without the caller noticing")

    busy = make_weather_api(busy_responses=10)
    try:
        WeatherSDK(busy, "secret", retries=2).temperature("london")
        ok = False
    except WeatherError:
        ok = busy.state["calls"] == 3
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | retries are limited (1 try + 2 retries), then the SDK reports the failure")

    status, _ = api("POST", "/v1/temperature", {"city": "oslo"}, {"X-Api-Key": "secret"})
    print(f"Test 8: {'PASS' if status == 404 else 'FAIL'} | anyone, in any language, could call the API directly; the SDK is only one convenient way in")


if __name__ == "__main__":
    run_tests()
