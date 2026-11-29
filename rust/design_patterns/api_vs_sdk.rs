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
// `WeatherApi` is the API: a trait with one function taking a raw request (method, path,
// query, headers) and returning (status code, body). `WeatherSdk` is a client
// library that wraps it: it adds the API key header, builds the query,
// checks the status code, converts failures to errors, and retries when the
// service says "try again later" (503).

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cell::Cell;
use std::collections::HashMap;
use std::rc::Rc;

/// City temperatures known to the demo service.
fn temperature_of(city: &str) -> Option<i64> {
    match city {
        "london" => Some(14),
        "cairo" => Some(31),
        "oslo" => Some(3),
        _ => None,
    }
}

/// A raw API answer: status code plus a JSON body.
#[derive(Debug, Clone, PartialEq)]
pub struct Response {
    pub status: i32,
    pub body: String,
}

/// The API: raw requests in, raw (status, body) out. A `None` query or headers map means "none".
pub trait WeatherApi {
    fn call(
        &self,
        method: &str,
        path: &str,
        query: Option<&HashMap<String, String>>,
        headers: Option<&HashMap<String, String>>,
    ) -> Response;
}

/// The demo API implementation; it also counts calls so tests can observe the SDK's retries.
pub struct WeatherService {
    api_key: String,
    busy_left: Cell<u32>,
    calls: Cell<u32>,
}

impl WeatherService {
    pub fn new(api_key: &str, busy_responses: u32) -> WeatherService {
        WeatherService {
            api_key: api_key.to_string(),
            busy_left: Cell::new(busy_responses),
            calls: Cell::new(0),
        }
    }

    pub fn calls(&self) -> u32 {
        self.calls.get()
    }
}

impl WeatherApi for WeatherService {
    fn call(
        &self,
        method: &str,
        path: &str,
        query: Option<&HashMap<String, String>>,
        headers: Option<&HashMap<String, String>>,
    ) -> Response {
        self.calls.set(self.calls.get() + 1);
        let sent_key: Option<&String> = match headers {
            Some(h) => h.get("X-Api-Key"),
            None => None,
        };
        let key_ok: bool = match sent_key {
            Some(k) => k.as_str() == self.api_key.as_str(),
            None => false,
        };
        if !key_ok {
            return Response {
                status: 401,
                body: json_object(&[("error", JsonValue::Str("missing or wrong API key".to_string()))]),
            };
        }
        if method != "GET" || path != "/v1/temperature" {
            return Response {
                status: 404,
                body: json_object(&[("error", JsonValue::Str("no such endpoint".to_string()))]),
            };
        }
        if self.busy_left.get() > 0 {
            self.busy_left.set(self.busy_left.get() - 1);
            return Response {
                status: 503,
                body: json_object(&[("error", JsonValue::Str("busy, try again".to_string()))]),
            };
        }
        let city: String = match query {
            Some(q) => match q.get("city") {
                Some(c) => c.to_lowercase(),
                None => String::new(),
            },
            None => String::new(),
        };
        let celsius: i64 = match temperature_of(&city) {
            Some(c) => c,
            None => {
                return Response {
                    status: 400,
                    body: json_object(&[("error", JsonValue::Str(format!("unknown city '{}'", city)))]),
                };
            }
        };
        Response {
            status: 200,
            body: json_object(&[
                ("city", JsonValue::Str(city.clone())),
                ("celsius", JsonValue::Int(celsius)),
            ]),
        }
    }
}

/// Builds the API. `busy_responses` makes the first N calls answer 503 to show why an SDK retries for you.
pub fn make_weather_api_with(api_key: &str, busy_responses: u32) -> Rc<WeatherService> {
    Rc::new(WeatherService::new(api_key, busy_responses))
}

pub fn make_weather_api() -> Rc<WeatherService> {
    make_weather_api_with("secret", 0)
}

/// Returned by the SDK when the API answers with a failure status.
#[derive(Debug, Clone, PartialEq)]
pub struct WeatherError {
    pub message: String,
}

/// A convenience layer: one friendly method per task, with the plumbing hidden.
pub struct WeatherSdk {
    api: Rc<dyn WeatherApi>,
    api_key: String,
    retries: u32,
}

impl WeatherSdk {
    pub fn new(api: Rc<dyn WeatherApi>, api_key: &str) -> WeatherSdk {
        WeatherSdk::with_retries(api, api_key, 3)
    }

    pub fn with_retries(api: Rc<dyn WeatherApi>, api_key: &str, retries: u32) -> WeatherSdk {
        WeatherSdk { api, api_key: api_key.to_string(), retries }
    }

    pub fn temperature(&self, city: &str) -> Result<f64, WeatherError> {
        self.temperature_in(city, "celsius")
    }

    /// Temperature of the city in "celsius" (default) or "fahrenheit"; failures become `WeatherError`.
    pub fn temperature_in(&self, city: &str, unit: &str) -> Result<f64, WeatherError> {
        let mut query: HashMap<String, String> = HashMap::new();
        query.insert("city".to_string(), city.to_string());
        let mut headers: HashMap<String, String> = HashMap::new();
        headers.insert("X-Api-Key".to_string(), self.api_key.clone());
        let mut attempt: u32 = 0;
        let response: Response = loop {
            let r: Response = self.api.call("GET", "/v1/temperature", Some(&query), Some(&headers));
            if r.status == 503 && attempt < self.retries {
                attempt += 1;
                continue;
            }
            break r;
        };
        let data: HashMap<String, JsonValue> = match json_parse(&response.body) {
            Ok(d) => d,
            Err(e) => return Err(WeatherError { message: format!("unreadable response: {}", e) }),
        };
        if response.status != 200 {
            let detail: String = match data.get("error") {
                Some(v) => v.render(),
                None => "null".to_string(),
            };
            return Err(WeatherError { message: format!("{}: {}", response.status, detail) });
        }
        let celsius: i64 = match data.get("celsius") {
            Some(JsonValue::Int(c)) => *c,
            _ => return Err(WeatherError { message: "response has no integer celsius".to_string() }),
        };
        if unit == "fahrenheit" {
            Ok((celsius * 9) as f64 / 5.0 + 32.0)
        } else {
            Ok(celsius as f64)
        }
    }
}

/// A JSON value: flat objects only have string and integer values, so that is all the demo needs.
#[derive(Debug, Clone, PartialEq)]
pub enum JsonValue {
    Str(String),
    Int(i64),
}

impl JsonValue {
    fn render(&self) -> String {
        match self {
            JsonValue::Str(s) => s.clone(),
            JsonValue::Int(n) => n.to_string(),
        }
    }
}

// --- A tiny JSON helper (flat objects with string and integer values) so the demo needs no library ---

fn json_escape(s: &str) -> String {
    s.replace("\\", "\\\\").replace("\"", "\\\"")
}

fn json_object(pairs: &[(&str, JsonValue)]) -> String {
    let mut sb = String::from("{");
    let mut first = true;
    for (key, value) in pairs.iter() {
        if !first {
            sb.push_str(", ");
        }
        first = false;
        sb.push('"');
        sb.push_str(&json_escape(key));
        sb.push_str("\": ");
        match value {
            JsonValue::Str(s) => {
                sb.push('"');
                sb.push_str(&json_escape(s));
                sb.push('"');
            }
            JsonValue::Int(n) => {
                sb.push_str(&n.to_string());
            }
        }
    }
    sb.push('}');
    sb
}

fn peek_char(chars: &[char], pos: usize) -> Option<char> {
    if pos < chars.len() {
        Some(chars[pos])
    } else {
        None
    }
}

fn skip_spaces(chars: &[char], pos: &mut usize) {
    while *pos < chars.len() && chars[*pos] == ' ' {
        *pos += 1;
    }
}

fn expect_char(chars: &[char], pos: &mut usize, c: char) -> Result<(), String> {
    if peek_char(chars, *pos) != Some(c) {
        return Err(format!("expected '{}' at {}", c, *pos));
    }
    *pos += 1;
    Ok(())
}

fn read_string(chars: &[char], pos: &mut usize) -> Result<String, String> {
    expect_char(chars, pos, '"')?;
    let mut sb = String::new();
    loop {
        let mut c: char = match peek_char(chars, *pos) {
            Some(c) => c,
            None => return Err("unterminated string".to_string()),
        };
        if c == '"' {
            break;
        }
        *pos += 1;
        if c == '\\' {
            c = match peek_char(chars, *pos) {
                Some(n) => n,
                None => return Err("unterminated escape".to_string()),
            };
            *pos += 1;
        }
        sb.push(c);
    }
    *pos += 1;
    Ok(sb)
}

fn json_parse(text: &str) -> Result<HashMap<String, JsonValue>, String> {
    let chars: Vec<char> = text.chars().collect();
    let mut pos: usize = 0;
    let mut result: HashMap<String, JsonValue> = HashMap::new();
    skip_spaces(&chars, &mut pos);
    expect_char(&chars, &mut pos, '{')?;
    skip_spaces(&chars, &mut pos);
    if peek_char(&chars, pos) == Some('}') {
        return Ok(result);
    }
    loop {
        skip_spaces(&chars, &mut pos);
        let key: String = read_string(&chars, &mut pos)?;
        skip_spaces(&chars, &mut pos);
        expect_char(&chars, &mut pos, ':')?;
        skip_spaces(&chars, &mut pos);
        if peek_char(&chars, pos) == Some('"') {
            let s: String = read_string(&chars, &mut pos)?;
            result.insert(key, JsonValue::Str(s));
        } else {
            let start: usize = pos;
            while pos < chars.len() && "-0123456789".contains(chars[pos]) {
                pos += 1;
            }
            let digits: String = chars[start..pos].iter().collect();
            let n: i64 = match digits.parse::<i64>() {
                Ok(n) => n,
                Err(_) => return Err(format!("bad number '{}'", digits)),
            };
            result.insert(key, JsonValue::Int(n));
        }
        skip_spaces(&chars, &mut pos);
        if peek_char(&chars, pos) == Some(',') {
            pos += 1;
        } else {
            expect_char(&chars, &mut pos, '}')?;
            return Ok(result);
        }
    }
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!("Test {}: {} | {}", number, if ok { "PASS" } else { "FAIL" }, description);
        if !ok {
            self.failures += 1;
        }
    }
}

fn map_of(pairs: &[(&str, &str)]) -> HashMap<String, String> {
    let mut m: HashMap<String, String> = HashMap::new();
    for (k, v) in pairs.iter() {
        m.insert(k.to_string(), v.to_string());
    }
    m
}

fn main() {
    let mut t = Tester { failures: 0 };

    let api: Rc<WeatherService> = make_weather_api();
    let q_oslo = map_of(&[("city", "Oslo")]);
    let key = map_of(&[("X-Api-Key", "secret")]);
    let raw: Response = api.call("GET", "/v1/temperature", Some(&q_oslo), Some(&key));
    let mut expected_body: HashMap<String, JsonValue> = HashMap::new();
    expected_body.insert("city".to_string(), JsonValue::Str("oslo".to_string()));
    expected_body.insert("celsius".to_string(), JsonValue::Int(3));
    let body_matches: bool = match json_parse(&raw.body) {
        Ok(m) => m == expected_body,
        Err(_) => false,
    };
    t.check(
        1,
        raw.status == 200 && body_matches,
        &format!(
            "the API alone works if you write the raw request yourself | Got: {}, {}",
            raw.status, raw.body
        ),
    );

    let shared: Rc<dyn WeatherApi> = make_weather_api();
    let sdk = WeatherSdk::new(shared, "secret");
    let cairo = sdk.temperature("cairo");
    let oslo_f = sdk.temperature_in("Oslo", "fahrenheit");
    t.check(
        2,
        cairo == Ok(31.0) && oslo_f == Ok(37.4),
        "the SDK reduces the same call to one friendly line, with unit conversion as a bonus",
    );

    let q_lower = map_of(&[("city", "oslo")]);
    let no_headers: HashMap<String, String> = HashMap::new();
    let mut status: i32 = api.call("GET", "/v1/temperature", Some(&q_lower), Some(&no_headers)).status;
    t.check(
        3,
        status == 401,
        &format!("the API enforces its rules (no key, no answer: 401) | Got: {}", status),
    );

    let wrong_api: Rc<dyn WeatherApi> = make_weather_api();
    let mut ok: bool = match WeatherSdk::new(wrong_api, "wrong").temperature("oslo") {
        Ok(_) => false,
        Err(error) => error.message.contains("401"),
    };
    t.check(4, ok, "the SDK turns status codes into errors the programmer can catch");

    let plain_api: Rc<dyn WeatherApi> = make_weather_api();
    ok = match WeatherSdk::new(plain_api, "secret").temperature("atlantis") {
        Ok(_) => false,
        Err(error) => error.message.contains("unknown city"),
    };
    t.check(5, ok, "a bad city produces a readable error from the SDK (the API sent 400)");

    let mut busy: Rc<WeatherService> = make_weather_api_with("secret", 2);
    let busy_dyn: Rc<dyn WeatherApi> = busy.clone();
    let london = WeatherSdk::new(busy_dyn, "secret").temperature("london");
    t.check(
        6,
        london == Ok(14.0) && busy.calls() == 3,
        "the SDK retries 'busy' answers (2 x 503, then success) without the caller noticing",
    );

    busy = make_weather_api_with("secret", 10);
    let busy_dyn2: Rc<dyn WeatherApi> = busy.clone();
    ok = match WeatherSdk::with_retries(busy_dyn2, "secret", 2).temperature("london") {
        Ok(_) => false,
        Err(error) => busy.calls() == 3,
    };
    t.check(7, ok, "retries are limited (1 try + 2 retries), then the SDK reports the failure");

    status = api.call("POST", "/v1/temperature", Some(&q_lower), Some(&key)).status;
    t.check(
        8,
        status == 404,
        "anyone, in any language, could call the API directly; the SDK is only one convenient way in",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
