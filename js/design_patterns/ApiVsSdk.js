/*
 * This problem was recently asked by Amazon.
 *
 * How would you explain the difference between an API and SDK to a non-technical person?
 *
 * This is a conceptual question, so the "solution" is the explanation below plus a
 * tiny runnable demonstration whose behaviour the tests check.
 *
 * THE EXPLANATION
 * Think of a restaurant.
 *   - The API is the kitchen's order window and the menu. It defines what you may ask
 *     for ("one margherita pizza"), how you must ask (a written ticket in a fixed
 *     format) and what you get back (a plate, or "sorry, we are out of that"). Anyone
 *     who follows the rules can use it, from any country, in any language.
 *   - The SDK is a meal-kit or a personal waiter that already speaks the kitchen's
 *     language: it fills in the ticket for you, remembers your table number
 *     (authentication), brings the answer back in a form you can use and politely
 *     retries if the window was busy. It is built by the restaurant on top of the
 *     window, to save you work. You do not need it (you can always write the ticket
 *     yourself), but it makes the common things easy.
 * In one line: an API is the doorway and its rules; an SDK is a toolbox that makes
 * walking through that doorway easy in one particular programming language.
 *
 * Technical version: an API (application programming interface) is a contract for
 * how one piece of software requests things from another, usually over the network
 * (URLs, parameters, response format). An SDK (software development kit) is a
 * bundle - libraries, helpers, documentation, examples, sometimes tools - that
 * wraps one or more APIs for a specific language or platform.
 *
 * THE DEMONSTRATION
 * `WeatherApi` is the API: a function taking a raw request (method, path,
 * query, headers) and returning (status code, body). `WeatherSdk` is a client
 * library that wraps it: it adds the API key header, builds the query,
 * checks the status code, converts failures to exceptions, and retries when the
 * service says "try again later" (503).
 */

"use strict";

const TEMPERATURES = new Map([
  ["london", 14],
  ["cairo", 31],
  ["oslo", 3],
]);

/** A raw API answer: status code plus a JSON body. */
class Response {
  constructor(status, body) {
    this.status = status;
    this.body = body;
  }
}

/**
 * The API: raw requests in, raw (status, body) out. A null query or headers map means "none".
 * In JS any object with a call(method, path, query, headers) method returning a Response is a WeatherApi.
 * query and headers are Maps (string -> string).
 */

/** The demo API implementation; it also counts calls so tests can observe the SDK's retries. */
class WeatherService {
  constructor(apiKey, busyResponses) {
    this.apiKey = apiKey;
    this.busyLeft = busyResponses;
    this.callCount = 0;
  }

  calls() {
    return this.callCount;
  }

  call(method, path, query, headers) {
    this.callCount++;
    const sent = headers == null ? new Map() : headers;
    if (this.apiKey !== sent.get("X-Api-Key")) {
      return new Response(401, Json.object("error", "missing or wrong API key"));
    }
    if (method !== "GET" || path !== "/v1/temperature") {
      return new Response(404, Json.object("error", "no such endpoint"));
    }
    if (this.busyLeft > 0) {
      this.busyLeft--;
      return new Response(503, Json.object("error", "busy, try again"));
    }
    const rawCity = query == null || !query.has("city") ? "" : query.get("city");
    const city = rawCity.toLowerCase();
    if (!TEMPERATURES.has(city)) {
      return new Response(400, Json.object("error", `unknown city '${city}'`));
    }
    return new Response(200, Json.object("city", city, "celsius", TEMPERATURES.get(city)));
  }
}

/**
 * Builds the API. busyResponses makes the first N calls answer 503 to show why an SDK retries for you.
 */
function makeWeatherApi(apiKey = "secret", busyResponses = 0) {
  return new WeatherService(apiKey, busyResponses);
}

/** Thrown by the SDK when the API answers with a failure status. */
class WeatherError extends Error {
  constructor(message) {
    super(message);
    this.name = "WeatherError";
  }
}

/** A convenience layer: one friendly method per task, with the plumbing hidden. */
class WeatherSdk {
  constructor(api, apiKey, retries = 3) {
    this.api = api;
    this.apiKey = apiKey;
    this.retries = retries;
  }

  /** Temperature of the city in "celsius" (default) or "fahrenheit"; failures become WeatherError. */
  temperature(city, unit = "celsius") {
    let response = null;
    for (let attempt = 0; attempt <= this.retries; attempt++) {
      response = this.api.call(
        "GET",
        "/v1/temperature",
        new Map([["city", city]]),
        new Map([["X-Api-Key", this.apiKey]]),
      );
      if (response.status === 503 && attempt < this.retries) {
        continue;
      }
      break;
    }
    const data = Json.parse(response.body);
    if (response.status !== 200) {
      throw new WeatherError(`${response.status}: ${data.get("error")}`);
    }
    const celsius = data.get("celsius");
    return unit === "fahrenheit" ? (celsius * 9) / 5.0 + 32 : celsius;
  }
}

/** A tiny JSON helper (flat objects with string and integer values) so the demo needs no library. */
const Json = {
  object(...keyValues) {
    let sb = "{";
    for (let i = 0; i < keyValues.length; i += 2) {
      if (i > 0) {
        sb += ", ";
      }
      sb += `"${Json.escape(keyValues[i])}": `;
      const value = keyValues[i + 1];
      if (typeof value === "string") {
        sb += `"${Json.escape(value)}"`;
      } else {
        sb += String(value);
      }
    }
    return sb + "}";
  },

  escape(s) {
    return s.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
  },

  /** Parses a flat object into an insertion-ordered Map (string keys, string or integer values). */
  parse(text) {
    const result = new Map();
    const pos = [0];
    Json.skipSpaces(text, pos);
    Json.expect(text, pos, "{");
    Json.skipSpaces(text, pos);
    if (text[pos[0]] === "}") {
      return result;
    }
    while (true) {
      Json.skipSpaces(text, pos);
      const key = Json.readString(text, pos);
      Json.skipSpaces(text, pos);
      Json.expect(text, pos, ":");
      Json.skipSpaces(text, pos);
      if (text[pos[0]] === '"') {
        result.set(key, Json.readString(text, pos));
      } else {
        const start = pos[0];
        while (pos[0] < text.length && "-0123456789".includes(text[pos[0]])) {
          pos[0]++;
        }
        result.set(key, parseInt(text.substring(start, pos[0]), 10));
      }
      Json.skipSpaces(text, pos);
      if (text[pos[0]] === ",") {
        pos[0]++;
      } else {
        Json.expect(text, pos, "}");
        return result;
      }
    }
  },

  skipSpaces(text, pos) {
    while (pos[0] < text.length && text[pos[0]] === " ") {
      pos[0]++;
    }
  },

  expect(text, pos, c) {
    if (text[pos[0]] !== c) {
      throw new RangeError(`expected '${c}' at ${pos[0]}`);
    }
    pos[0]++;
  },

  readString(text, pos) {
    Json.expect(text, pos, '"');
    let sb = "";
    while (text[pos[0]] !== '"') {
      let c = text[pos[0]++];
      if (c === "\\") {
        c = text[pos[0]++];
      }
      sb += c;
    }
    pos[0]++;
    return sb;
  },
};

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** True when the two Maps hold the same entries. */
function mapsEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) {
    if (!b.has(k) || b.get(k) !== v) return false;
  }
  return true;
}

/** Runs fn and returns the WeatherError it throws, or null if nothing (or something else) was thrown. */
function weatherErrorOf(fn) {
  try {
    fn();
    return null;
  } catch (e) {
    return e instanceof WeatherError ? e : null;
  }
}

function runTests() {
  const api = makeWeatherApi();
  const raw = api.call("GET", "/v1/temperature", new Map([["city", "Oslo"]]), new Map([["X-Api-Key", "secret"]]));
  const expectedBody = new Map([
    ["city", "oslo"],
    ["celsius", 3],
  ]);
  check(
    1,
    raw.status === 200 && mapsEqual(Json.parse(raw.body), expectedBody),
    `the API alone works if you write the raw request yourself | Got: ${raw.status}, ${raw.body}`,
  );

  const sdk = new WeatherSdk(makeWeatherApi(), "secret");
  check(
    2,
    sdk.temperature("cairo") === 31 && sdk.temperature("Oslo", "fahrenheit") === 37.4,
    "the SDK reduces the same call to one friendly line, with unit conversion as a bonus",
  );

  let status = api.call("GET", "/v1/temperature", new Map([["city", "oslo"]]), new Map()).status;
  check(3, status === 401, `the API enforces its rules (no key, no answer: 401) | Got: ${status}`);

  let error = weatherErrorOf(() => new WeatherSdk(makeWeatherApi(), "wrong").temperature("oslo"));
  let ok = error !== null && error.message.includes("401");
  check(4, ok, "the SDK turns status codes into exceptions the programmer can catch");

  error = weatherErrorOf(() => new WeatherSdk(makeWeatherApi(), "secret").temperature("atlantis"));
  ok = error !== null && error.message.includes("unknown city");
  check(5, ok, "a bad city produces a readable error from the SDK (the API sent 400)");

  let busy = makeWeatherApi("secret", 2);
  check(
    6,
    new WeatherSdk(busy, "secret").temperature("london") === 14 && busy.calls() === 3,
    "the SDK retries 'busy' answers (2 x 503, then success) without the caller noticing",
  );

  busy = makeWeatherApi("secret", 10);
  error = weatherErrorOf(() => new WeatherSdk(busy, "secret", 2).temperature("london"));
  ok = error !== null && busy.calls() === 3;
  check(7, ok, "retries are limited (1 try + 2 retries), then the SDK reports the failure");

  status = api.call("POST", "/v1/temperature", new Map([["city", "oslo"]]), new Map([["X-Api-Key", "secret"]])).status;
  check(
    8,
    status === 404,
    "anyone, in any language, could call the API directly; the SDK is only one convenient way in",
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
