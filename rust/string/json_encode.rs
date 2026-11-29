// This problem was asked by Coinbase.
//
// Write a function that takes in a number, string, list, or dictionary and returns its JSON encoding. It should also handle nulls.
//
// For example, given the following input:
//
// [None, 123, ["a", "b"], {"c":"d"}]
// You should return the following, as a string:
//
// '[null, 123, ["a", "b"], {"c": "d"}]'
//
// (In Rust the input is a `Value` enum: [Value::Null, Value::Int(123), list of "a", "b", map of "c" -> "d"],
// built from Null, Bool, Int, Float, Str, List, Tuple and Map values, and the result is the string
// [null, 123, ["a", "b"], {"c": "d"}].)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cell::RefCell;
use std::rc::Rc;

/// A dynamically typed value (the Java `Object`). Lists and maps are shared, mutable containers
/// (`Rc<RefCell<..>>`) so that, like in Java, one container can appear twice (fine) or contain itself
/// (a circular reference, which the encoder must reject). Map entries keep insertion order and the key is a
/// `Value` so that a non-string key can be represented (and rejected).
#[derive(Clone)]
pub enum Value {
    Null,
    Bool(bool),
    /// Byte/Short/Integer/Long/BigInteger of the Java version.
    Int(i128),
    /// Java Double.
    Float(f64),
    /// Java Float.
    Float32(f32),
    Str(String),
    /// Java List.
    List(Rc<RefCell<Vec<Value>>>),
    /// Java Object[] (a Python tuple).
    Tuple(Vec<Value>),
    /// Java Map (insertion ordered).
    Map(Rc<RefCell<Vec<(Value, Value)>>>),
    /// Java Set: not JSON serialisable.
    Set(Vec<Value>),
    /// Java `new Object()`: not JSON serialisable.
    Opaque,
    /// Java byte[]: not JSON serialisable.
    Bytes(Vec<u8>),
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ErrKind {
    /// Java IllegalArgumentException (Python ValueError).
    IllegalArgument,
    /// Java ClassCastException (Python TypeError).
    ClassCast,
}

#[derive(Debug, Clone, PartialEq)]
pub struct JsonError {
    pub kind: ErrKind,
    pub message: String,
}

fn illegal_argument(message: &str) -> JsonError {
    JsonError { kind: ErrKind::IllegalArgument, message: message.to_string() }
}

fn class_cast(message: &str) -> JsonError {
    JsonError { kind: ErrKind::ClassCast, message: message.to_string() }
}

/// Quote a string: escape quotes, backslashes and control characters; non-ASCII becomes a backslash-u escape
/// with four lowercase hex digits (a surrogate pair above U+FFFF, which is exactly what the UTF-16 units of a
/// string are).
fn encode_string(text: &str, out: &mut String) {
    out.push('"');
    for unit in text.encode_utf16() {
        match unit {
            34 => out.push_str("\\\""),
            92 => out.push_str("\\\\"),
            10 => out.push_str("\\n"),
            13 => out.push_str("\\r"),
            9 => out.push_str("\\t"),
            8 => out.push_str("\\b"),
            12 => out.push_str("\\f"),
            _ => {
                if unit >= 32 && unit < 127 {
                    out.push((unit as u8) as char);
                } else {
                    out.push_str("\\u");
                    out.push_str(&format!("{:04x}", unit));
                }
            }
        }
    }
    out.push('"');
}

/// Formats a finite double exactly like Python's `repr(float)`: the shortest digit string that reads
/// back to the same double, in fixed notation for decimal exponents -4..15 (always with a ".0" or fraction)
/// and otherwise as d[.ddd]e+XX / e-XX with at least two exponent digits.
pub fn python_float_repr(value: f64) -> String {
    if value == 0.0 {
        return if value.is_sign_negative() { "-0.0".to_string() } else { "0.0".to_string() };
    }
    let abs: f64 = value.abs();
    // Rust's `{:e}` prints the shortest digits that round-trip, e.g. "1.5e16", "1e-7", "5e-324".
    let sci: String = format!("{:e}", abs);
    let e_pos: usize = match sci.find('e') {
        Some(p) => p,
        None => sci.len(),
    };
    let mantissa: String = sci[..e_pos].replace(".", "");
    let exponent: i32 = if e_pos < sci.len() { sci[e_pos + 1..].parse::<i32>().unwrap_or(0) } else { 0 };
    let mut digits: String = mantissa;
    while digits.len() > 1 && digits.ends_with('0') {
        digits.pop();
    }
    let mut out = String::new();
    if value < 0.0 {
        out.push('-');
    }
    if exponent >= -4 && exponent < 16 {
        if exponent >= 0 {
            let int_len: usize = (exponent + 1) as usize;
            if digits.len() <= int_len {
                out.push_str(&digits);
                out.push_str(&"0".repeat(int_len - digits.len()));
                out.push_str(".0");
            } else {
                out.push_str(&digits[..int_len]);
                out.push('.');
                out.push_str(&digits[int_len..]);
            }
        } else {
            out.push_str("0.");
            out.push_str(&"0".repeat((-exponent - 1) as usize));
            out.push_str(&digits);
        }
    } else {
        out.push_str(&digits[..1]);
        if digits.len() > 1 {
            out.push('.');
            out.push_str(&digits[1..]);
        }
        out.push('e');
        out.push(if exponent < 0 { '-' } else { '+' });
        let magnitude: i32 = exponent.abs();
        if magnitude < 10 {
            out.push('0');
        }
        out.push_str(&magnitude.to_string());
    }
    out
}

/// Recursive encoder producing the same text as Python's json.dumps with default settings (", " between
/// items, ": " between key and value):
/// Null -> null; Bool -> true/false; Int -> its decimal digits;
/// Float/Float32 -> Python's float repr; Str -> a quoted, escaped string; List and Tuple (Python's list
/// and tuple) -> [..]; Map -> {..} with string keys, in insertion order.
///
/// NaN and the infinities have no JSON form and return `Err` with kind `IllegalArgument` (Python
/// ValueError), as do containers that contain themselves (checked with the identities of the containers on
/// the current path). Anything unsupported, or a map key that is not a string, returns `Err` with kind
/// `ClassCast` (Python TypeError).
///
/// Time Complexity: O(n) in the size of the encoded text
/// Space Complexity: O(depth) for the recursion plus the output
pub fn to_json(value: &Value) -> Result<String, JsonError> {
    let mut out = String::new();
    let mut path: Vec<usize> = Vec::new();
    encode(value, &mut path, &mut out)?;
    Ok(out)
}

fn encode_float(d: f64, out: &mut String) -> Result<(), JsonError> {
    if d.is_nan() || d.is_infinite() {
        return Err(illegal_argument(&format!("{} cannot be encoded in JSON", d)));
    }
    out.push_str(&python_float_repr(d));
    Ok(())
}

fn encode(item: &Value, path: &mut Vec<usize>, out: &mut String) -> Result<(), JsonError> {
    match item {
        Value::Null => {
            out.push_str("null");
        }
        Value::Bool(b) => {
            out.push_str(if *b { "true" } else { "false" });
        }
        Value::Int(n) => {
            out.push_str(&n.to_string());
        }
        Value::Float(d) => {
            encode_float(*d, out)?;
        }
        Value::Float32(f) => {
            let text: String = format!("{}", f);
            let d: f64 = text.parse::<f64>().unwrap_or(f64::NAN);
            encode_float(d, out)?;
        }
        Value::Str(s) => {
            encode_string(s, out);
        }
        Value::List(rc) => {
            let id: usize = Rc::as_ptr(rc) as usize;
            if path.contains(&id) {
                return Err(illegal_argument("circular reference"));
            }
            path.push(id);
            out.push('[');
            let members = rc.borrow();
            let mut first = true;
            for member in members.iter() {
                if !first {
                    out.push_str(", ");
                }
                first = false;
                encode(member, path, out)?;
            }
            out.push(']');
            path.pop();
        }
        Value::Tuple(members) => {
            out.push('[');
            let mut first = true;
            for member in members.iter() {
                if !first {
                    out.push_str(", ");
                }
                first = false;
                encode(member, path, out)?;
            }
            out.push(']');
        }
        Value::Map(rc) => {
            let id: usize = Rc::as_ptr(rc) as usize;
            if path.contains(&id) {
                return Err(illegal_argument("circular reference"));
            }
            path.push(id);
            out.push('{');
            let entries = rc.borrow();
            let mut first = true;
            for entry in entries.iter() {
                let key: &String = match &entry.0 {
                    Value::Str(k) => k,
                    _ => {
                        return Err(class_cast("dictionary keys must be strings"));
                    }
                };
                if !first {
                    out.push_str(", ");
                }
                first = false;
                encode_string(key, out);
                out.push_str(": ");
                encode(&entry.1, path, out)?;
            }
            out.push('}');
            path.pop();
        }
        Value::Set(_) => {
            return Err(class_cast("Set is not JSON serialisable"));
        }
        Value::Opaque => {
            return Err(class_cast("Object is not JSON serialisable"));
        }
        Value::Bytes(_) => {
            return Err(class_cast("byte[] is not JSON serialisable"));
        }
    }
    Ok(())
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

/// What the minimal JSON reader produces (the stand-in for Python's json.loads): ints become Int, other
/// numbers Float.
#[derive(Debug, Clone, PartialEq)]
enum Parsed {
    Null,
    Bool(bool),
    Int(i128),
    Float(f64),
    Str(String),
    List(Vec<Parsed>),
    Map(Vec<(String, Parsed)>),
}

/// Minimal JSON reader (the stand-in for Python's json.loads).
struct Parser {
    chars: Vec<char>,
    pos: usize,
}

impl Parser {
    fn new(text: &str) -> Parser {
        Parser { chars: text.chars().collect(), pos: 0 }
    }

    fn parse(text: &str) -> Result<Parsed, String> {
        let mut parser = Parser::new(text);
        let result: Parsed = parser.value()?;
        if parser.pos != parser.chars.len() {
            return Err(format!("trailing text at {}", parser.pos));
        }
        Ok(result)
    }

    fn peek(&self) -> Result<char, String> {
        if self.pos < self.chars.len() {
            Ok(self.chars[self.pos])
        } else {
            Err(format!("unexpected end of text at {}", self.pos))
        }
    }

    fn starts_with(&self, literal: &str) -> bool {
        let lit: Vec<char> = literal.chars().collect();
        if self.pos + lit.len() > self.chars.len() {
            return false;
        }
        for (i, c) in lit.iter().enumerate() {
            if self.chars[self.pos + i] != *c {
                return false;
            }
        }
        true
    }

    fn expect(&mut self, literal: &str) -> Result<(), String> {
        if !self.starts_with(literal) {
            return Err(format!("expected {} at {}", literal, self.pos));
        }
        self.pos += literal.chars().count();
        Ok(())
    }

    fn value(&mut self) -> Result<Parsed, String> {
        let c: char = self.peek()?;
        if c == 'n' {
            self.expect("null")?;
            return Ok(Parsed::Null);
        }
        if c == 't' {
            self.expect("true")?;
            return Ok(Parsed::Bool(true));
        }
        if c == 'f' {
            self.expect("false")?;
            return Ok(Parsed::Bool(false));
        }
        if c == '"' {
            let s: String = self.string()?;
            return Ok(Parsed::Str(s));
        }
        if c == '[' {
            self.pos += 1;
            let mut list: Vec<Parsed> = Vec::new();
            if self.peek()? == ']' {
                self.pos += 1;
                return Ok(Parsed::List(list));
            }
            loop {
                let member: Parsed = self.value()?;
                list.push(member);
                if self.peek()? == ',' {
                    self.expect(", ")?;
                } else {
                    self.expect("]")?;
                    return Ok(Parsed::List(list));
                }
            }
        }
        if c == '{' {
            self.pos += 1;
            let mut map: Vec<(String, Parsed)> = Vec::new();
            if self.peek()? == '}' {
                self.pos += 1;
                return Ok(Parsed::Map(map));
            }
            loop {
                let key: String = self.string()?;
                self.expect(": ")?;
                let member: Parsed = self.value()?;
                // Like LinkedHashMap.put: a repeated key keeps its place and takes the new value.
                let mut replaced = false;
                for entry in map.iter_mut() {
                    if entry.0 == key {
                        entry.1 = member.clone();
                        replaced = true;
                        break;
                    }
                }
                if !replaced {
                    map.push((key, member));
                }
                if self.peek()? == ',' {
                    self.expect(", ")?;
                } else {
                    self.expect("}")?;
                    return Ok(Parsed::Map(map));
                }
            }
        }
        let start: usize = self.pos;
        while self.pos < self.chars.len() && "+-.0123456789eE".contains(self.chars[self.pos]) {
            self.pos += 1;
        }
        let number: String = self.chars[start..self.pos].iter().collect();
        if number.is_empty() {
            return Err(format!("unexpected character at {}", start));
        }
        let body: &str = if number.starts_with('-') { &number[1..] } else { &number[..] };
        let is_int: bool = !body.is_empty() && body.chars().all(|ch| ch.is_ascii_digit());
        if is_int {
            match number.parse::<i128>() {
                Ok(v) => Ok(Parsed::Int(v)),
                Err(e) => Err(e.to_string()),
            }
        } else {
            match number.parse::<f64>() {
                Ok(v) => Ok(Parsed::Float(v)),
                Err(e) => Err(e.to_string()),
            }
        }
    }

    fn string(&mut self) -> Result<String, String> {
        self.expect("\"")?;
        let mut units: Vec<u16> = Vec::new();
        while self.peek()? != '"' {
            let c: char = self.chars[self.pos];
            self.pos += 1;
            if c != '\\' {
                let mut buf: [u16; 2] = [0, 0];
                let encoded: &[u16] = c.encode_utf16(&mut buf);
                units.extend_from_slice(encoded);
                continue;
            }
            let escape: char = self.peek()?;
            self.pos += 1;
            match escape {
                'n' => units.push(10),
                'r' => units.push(13),
                't' => units.push(9),
                'b' => units.push(8),
                'f' => units.push(12),
                'u' => {
                    if self.pos + 4 > self.chars.len() {
                        return Err("truncated unicode escape".to_string());
                    }
                    let hex: String = self.chars[self.pos..self.pos + 4].iter().collect();
                    let code: u16 = match u16::from_str_radix(&hex, 16) {
                        Ok(v) => v,
                        Err(e) => {
                            return Err(e.to_string());
                        }
                    };
                    units.push(code);
                    self.pos += 4;
                }
                other => {
                    let mut buf: [u16; 2] = [0, 0];
                    let encoded: &[u16] = other.encode_utf16(&mut buf);
                    units.extend_from_slice(encoded);
                }
            }
        }
        self.pos += 1;
        match String::from_utf16(&units) {
            Ok(s) => Ok(s),
            Err(e) => Err(e.to_string()),
        }
    }
}

/// Converts a Value to the shape Parser produces, so the two can be compared with ==.
fn normalize(item: &Value) -> Parsed {
    match item {
        Value::Null => Parsed::Null,
        Value::Bool(b) => Parsed::Bool(*b),
        Value::Int(n) => Parsed::Int(*n),
        Value::Float(d) => Parsed::Float(*d),
        Value::Float32(f) => {
            let text: String = format!("{}", f);
            Parsed::Float(text.parse::<f64>().unwrap_or(f64::NAN))
        }
        Value::Str(s) => Parsed::Str(s.clone()),
        Value::List(rc) => {
            let members = rc.borrow();
            let mut result: Vec<Parsed> = Vec::new();
            for member in members.iter() {
                result.push(normalize(member));
            }
            Parsed::List(result)
        }
        Value::Tuple(members) => {
            let mut result: Vec<Parsed> = Vec::new();
            for member in members.iter() {
                result.push(normalize(member));
            }
            Parsed::List(result)
        }
        Value::Map(rc) => {
            let entries = rc.borrow();
            let mut result: Vec<(String, Parsed)> = Vec::new();
            for entry in entries.iter() {
                let key: String = match &entry.0 {
                    Value::Str(k) => k.clone(),
                    _ => String::new(),
                };
                result.push((key, normalize(&entry.1)));
            }
            Parsed::Map(result)
        }
        Value::Set(_) => Parsed::Null,
        Value::Opaque => Parsed::Null,
        Value::Bytes(_) => Parsed::Null,
    }
}

fn s(text: &str) -> Value {
    Value::Str(text.to_string())
}

fn list_of(members: Vec<Value>) -> Value {
    Value::List(Rc::new(RefCell::new(members)))
}

fn map_of(entries: Vec<(&str, Value)>) -> Value {
    let mut pairs: Vec<(Value, Value)> = Vec::new();
    for (key, value) in entries {
        map_put(&mut pairs, key.to_string(), value);
    }
    Value::Map(Rc::new(RefCell::new(pairs)))
}

/// LinkedHashMap.put: a repeated key keeps its position and takes the new value.
fn map_put(entries: &mut Vec<(Value, Value)>, key: String, value: Value) {
    for entry in entries.iter_mut() {
        let same: bool = match &entry.0 {
            Value::Str(k) => *k == key,
            _ => false,
        };
        if same {
            entry.1 = value;
            return;
        }
    }
    entries.push((Value::Str(key), value));
}

/// Returns the kind of the error returned by to_json(value), or None if it encoded without error.
fn thrown_by(value: &Value) -> Option<ErrKind> {
    match to_json(value) {
        Ok(_) => None,
        Err(e) => Some(e.kind),
    }
}

fn json_or_err(value: &Value) -> String {
    match to_json(value) {
        Ok(text) => text,
        Err(e) => format!("<error: {}>", e.message),
    }
}

fn describe(value: &Value) -> String {
    match to_json(value) {
        Ok(text) => text,
        Err(_) => "<unencodable>".to_string(),
    }
}

struct Rng {
    state: u64,
}

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng { state: seed }
    }

    fn next_u64(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }

    fn next_f64(&mut self) -> f64 {
        ((self.next_u64() >> 11) as f64) / ((1u64 << 53) as f64)
    }

    fn next_bool(&mut self) -> bool {
        (self.next_u64() & 1) == 1
    }
}

const ALPHABET: [&str; 11] = ["a", "Z", " ", "\"", "\\", "\n", "\u{e9}", "\u{4e2d}", "\u{1F600}", "\u{0}", "/"];

fn random_string(rng: &mut Rng, max_length: usize) -> String {
    let mut sb = String::new();
    let length: usize = rng.next_int(max_length + 1);
    for _ in 0..length {
        let idx: usize = rng.next_int(ALPHABET.len());
        sb.push_str(ALPHABET[idx]);
    }
    sb
}

fn random_value(rng: &mut Rng, depth: u32) -> Value {
    let kind: usize = rng.next_int(if depth < 4 { 8 } else { 5 });
    match kind {
        0 => Value::Null,
        1 => Value::Bool(rng.next_bool()),
        2 => {
            let scaled: i64 = (rng.next_f64() * 2_000_000_000_001.0) as i64;
            let n: i64 = scaled - 1_000_000_000_000i64;
            Value::Int(n as i128)
        }
        3 => {
            let first: f64 = (rng.next_f64() * 2.0 - 1.0) * 1e6;
            let choices: [f64; 4] = [first, 1e-7, 123456789.125, 1e300];
            let idx: usize = rng.next_int(choices.len());
            Value::Float(choices[idx])
        }
        4 => Value::Str(random_string(rng, 6)),
        5 | 6 => {
            let length: usize = rng.next_int(5);
            let mut members: Vec<Value> = Vec::new();
            for _ in 0..length {
                let member: Value = random_value(rng, depth + 1);
                members.push(member);
            }
            list_of(members)
        }
        _ => {
            let length: usize = rng.next_int(5);
            let mut entries: Vec<(Value, Value)> = Vec::new();
            for _ in 0..length {
                let key: String = random_string(rng, 3);
                let member: Value = random_value(rng, depth + 1);
                map_put(&mut entries, key, member);
            }
            Value::Map(Rc::new(RefCell::new(entries)))
        }
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt_value: Value = list_of(vec![
        Value::Null,
        Value::Int(123),
        list_of(vec![s("a"), s("b")]),
        map_of(vec![("c", s("d"))]),
    ]);
    let result: String = json_or_err(&prompt_value);
    let expected_prompt: &str = "[null, 123, [\"a\", \"b\"], {\"c\": \"d\"}]";
    t.check(1, result == expected_prompt, &format!("prompt example | Got: {}", result));

    let test_cases: Vec<(Value, &str)> = vec![
        (Value::Null, "null"),
        (Value::Bool(true), "true"),
        (Value::Bool(false), "false"),
        (Value::Int(0), "0"),
        (Value::Int(-17), "-17"),
        (Value::Float(3.5), "3.5"),
        (Value::Float(1e22), "1e+22"),
        (Value::Float(-0.0), "-0.0"),
        (s(""), "\"\""),
        (s("hi"), "\"hi\""),
        (list_of(vec![]), "[]"),
        (map_of(vec![]), "{}"),
        (Value::Tuple(vec![Value::Int(1), Value::Int(2)]), "[1, 2]"), // a Python tuple
        (list_of(vec![list_of(vec![]), map_of(vec![])]), "[[], {}]"),
        (s("say \"hi\"\n\ttab\\"), "\"say \\\"hi\\\"\\n\\ttab\\\\\""),
        (s("caf\u{e9}"), "\"caf\\u00e9\""),
        (s("\u{1F600}"), "\"\\ud83d\\ude00\""),
        (s("\u{1}"), "\"\\u0001\""),
        (
            map_of(vec![
                ("a", list_of(vec![Value::Int(1), map_of(vec![("b", Value::Null)])])),
                ("c", Value::Bool(true)),
            ]),
            "{\"a\": [1, {\"b\": null}], \"c\": true}",
        ),
        (Value::Int(10i128.pow(30)), "1000000000000000000000000000000"),
    ];
    let mut test_number: u32 = 1;
    for case in test_cases.iter() {
        test_number += 1;
        let value: &Value = &case.0;
        let expected: &str = case.1;
        let encoded: String = json_or_err(value);
        // json.dumps is not available: reading the text back and comparing with the value stands in for it.
        let reads_back: bool = match Parser::parse(&encoded) {
            Ok(parsed) => parsed == normalize(value),
            Err(_) => false,
        };
        t.check(
            test_number,
            encoded == expected && reads_back && encoded.is_ascii(),
            &format!("{} | Expected: {}, Got: {}", describe(value), expected, encoded),
        );
    }

    test_number += 1;
    let mut outcomes: Vec<String> = Vec::new();
    let rejected: Vec<(&str, Value, ErrKind)> = vec![
        ("NaN", Value::Float(f64::NAN), ErrKind::IllegalArgument),
        ("Infinity", Value::Float(f64::INFINITY), ErrKind::IllegalArgument),
        ("-Infinity", Value::Float(f64::NEG_INFINITY), ErrKind::IllegalArgument),
        (
            "map with integer key",
            Value::Map(Rc::new(RefCell::new(vec![(Value::Int(1), s("a"))]))),
            ErrKind::ClassCast,
        ),
        ("set", Value::Set(vec![Value::Int(1), Value::Int(2)]), ErrKind::ClassCast),
        ("plain object", Value::Opaque, ErrKind::ClassCast),
        ("byte array", Value::Bytes(vec![b'x']), ErrKind::ClassCast),
    ];
    for entry in rejected.iter() {
        if thrown_by(&entry.1) != Some(entry.2) {
            outcomes.push(entry.0.to_string());
        }
    }
    let looped: Rc<RefCell<Vec<Value>>> = Rc::new(RefCell::new(Vec::new()));
    let self_ref: Value = Value::List(looped.clone());
    looped.borrow_mut().push(self_ref);
    if thrown_by(&Value::List(looped.clone())) != Some(ErrKind::IllegalArgument) {
        outcomes.push("circular list".to_string());
    }
    let self_map: Rc<RefCell<Vec<(Value, Value)>>> = Rc::new(RefCell::new(Vec::new()));
    let inner: Value = list_of(vec![Value::Map(self_map.clone())]);
    self_map.borrow_mut().push((s("me"), inner));
    if thrown_by(&Value::Map(self_map.clone())) != Some(ErrKind::IllegalArgument) {
        outcomes.push("circular map".to_string());
    }
    let shared: Value = list_of(vec![Value::Int(1)]);
    let shared_text: String = json_or_err(&list_of(vec![shared.clone(), shared.clone()]));
    let ok_shared: bool = shared_text == "[[1], [1]]";
    t.check(
        test_number,
        outcomes.is_empty() && ok_shared,
        &format!(
            "NaN/inf, non-string keys, sets, byte arrays, objects and circular references are rejected; the same list used twice (not circular) is fine | Accepted: {:?}",
            outcomes
        ),
    );

    test_number += 1;
    let mut rng = Rng::new(184);
    let mut bad: Vec<String> = Vec::new();
    for _ in 0..1500 {
        let value: Value = random_value(&mut rng, 0);
        let encoded: String = json_or_err(&value);
        let ok: bool = match Parser::parse(&encoded) {
            Ok(parsed) => parsed == normalize(&value) && encoded.is_ascii(),
            Err(_) => false,
        };
        if !ok {
            bad.push(encoded);
        }
    }
    let bad_shown: Vec<&String> = bad.iter().take(1).collect();
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "1500 seeded random nested values: the text is pure ASCII and a JSON reader reads it back to the same value | Bad: {:?}",
            bad_shown
        ),
    );

    // Extra: Python's float repr rules (fixed notation for exponents -4..15, shortest round-trip digits).
    test_number += 1;
    let floats: Vec<(f64, &str)> = vec![
        (0.1, "0.1"),
        (100.0, "100.0"),
        (1e15, "1000000000000000.0"),
        (1e16, "1e+16"),
        (1.5e16, "1.5e+16"),
        (0.0001, "0.0001"),
        (0.00001, "1e-05"),
        (1e-7, "1e-07"),
        (1e300, "1e+300"),
        (123456789.125, "123456789.125"),
        (5e-324, "5e-324"),
        (f64::MAX, "1.7976931348623157e+308"),
        (-2.5e-10, "-2.5e-10"),
        (1.0 / 3.0, "0.3333333333333333"),
        (0.1 + 0.2, "0.30000000000000004"),
        (2e-3, "0.002"),
    ];
    let mut wrong: Vec<String> = Vec::new();
    for entry in floats.iter() {
        let got: String = json_or_err(&Value::Float(entry.0));
        if got != entry.1 {
            wrong.push(format!("{:?} -> {}", entry.0, got));
        }
    }
    t.check(test_number, wrong.is_empty(), &format!("floats are written exactly like Python's repr | Wrong: {:?}", wrong));

    if t.failures > 0 {
        std::process::exit(1);
    }
}
