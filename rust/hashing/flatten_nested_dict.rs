// This problem was asked by Stripe.
//
// Write a function to flatten a nested dictionary. Namespace the keys with
// a period.
//
// For example, given the following dictionary:
//
// {
//     "key": 3,
//     "foo": {
//         "a": 5,
//         "bar": {
//             "baz": 8
//         }
//     }
// }
//
// it should become:
//
// {
//     "key": 3,
//     "foo.a": 5,
//     "foo.bar.baz": 8
// }
//
// You can assume keys do not contain dots in them, i.e. no clobbering will
// occur.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// A dictionary key: text or an integer (converted to text when flattened, like Java's String.valueOf).
#[derive(Debug, Clone, PartialEq)]
pub enum Key {
    Str(String),
    Int(i64),
}

/// A dictionary value. `Map` is an insertion-ordered dictionary (a Vec of key/value pairs); everything else
/// (including lists and Null) is a leaf.
#[derive(Debug, Clone, PartialEq)]
pub enum Value {
    Int(i64),
    Str(String),
    List(Vec<Value>),
    Null,
    Map(Vec<(Key, Value)>),
}

fn key_text(key: &Key) -> String {
    match key {
        Key::Str(s) => s.clone(),
        Key::Int(i) => i.to_string(),
    }
}

pub fn flatten(nested: &[(Key, Value)]) -> Vec<(String, Value)> {
    flatten_with(nested, ".")
}

/// Depth-first walk using an explicit stack of (entries, position, dotted prefix) frames (so very deep nesting
/// can't overflow the call stack), building each key from the path of keys leading to a non-map value.
/// Insertion order of the original maps is preserved in the result.
///
/// An empty nested map is kept as a leaf value (an empty map) under its dotted key rather than silently
/// disappearing. Non-map values, including lists and Null, are leaves. Keys are turned into text (integers via
/// to_string). The input is not modified.
///
/// Time Complexity: O(total number of keys)
/// Space Complexity: O(depth) for the stack, plus the output
pub fn flatten_with(nested: &[(Key, Value)], separator: &str) -> Vec<(String, Value)> {
    let mut flat: Vec<(String, Value)> = Vec::new();
    let mut stack: Vec<(&[(Key, Value)], usize, String)> = Vec::new();
    stack.push((nested, 0, String::new()));
    while !stack.is_empty() {
        let last: usize = stack.len() - 1;
        let items: &[(Key, Value)] = stack[last].0;
        let pos: usize = stack[last].1;
        if pos >= items.len() {
            stack.pop();
            continue;
        }
        stack[last].1 = pos + 1;
        let key: &Key = &items[pos].0;
        let value: &Value = &items[pos].1;
        let full_key: String = {
            let prefix: &String = &stack[last].2;
            if prefix.is_empty() {
                key_text(key)
            } else {
                format!("{}{}{}", prefix, separator, key_text(key))
            }
        };
        let mut descended = false;
        if let Value::Map(inner) = value {
            if !inner.is_empty() {
                stack.push((inner.as_slice(), 0, full_key.clone()));
                descended = true;
            }
        }
        if !descended {
            flat.push((full_key, value.clone()));
        }
    }
    flat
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

fn ks(s: &str) -> Key {
    Key::Str(s.to_string())
}

fn vi(i: i64) -> Value {
    Value::Int(i)
}

fn vs(s: &str) -> Value {
    Value::Str(s.to_string())
}

/// Builds the expected flat result (insertion-ordered) from text keys.
fn fl(pairs: Vec<(&str, Value)>) -> Vec<(String, Value)> {
    let mut out: Vec<(String, Value)> = Vec::new();
    for (k, v) in pairs {
        out.push((k.to_string(), v));
    }
    out
}

fn prompt_input() -> Vec<(Key, Value)> {
    vec![
        (ks("key"), vi(3)),
        (
            ks("foo"),
            Value::Map(vec![
                (ks("a"), vi(5)),
                (ks("bar"), Value::Map(vec![(ks("baz"), vi(8))])),
            ]),
        ),
    ]
}

fn key_names(flat: &Vec<(String, Value)>) -> Vec<String> {
    let mut names: Vec<String> = Vec::new();
    for pair in flat.iter() {
        names.push(pair.0.clone());
    }
    names
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt: Vec<(Key, Value)> = prompt_input();
    let mut result: Vec<(String, Value)> = flatten(&prompt);
    let expected: Vec<(String, Value)> = fl(vec![("key", vi(3)), ("foo.a", vi(5)), ("foo.bar.baz", vi(8))]);
    t.check(
        1,
        result == expected,
        &format!("prompt example | Expected: {:?}, Got: {:?}", expected, result),
    );
    let names: Vec<String> = key_names(&result);
    t.check(
        2,
        names == vec!["key".to_string(), "foo.a".to_string(), "foo.bar.baz".to_string()],
        &format!("key order follows the original | Got: {:?}", names),
    );

    let empty: Vec<(Key, Value)> = Vec::new();
    t.check(3, flatten(&empty).is_empty(), "empty dict");
    t.check(4, flatten(&vec![(ks("a"), vi(1))]) == fl(vec![("a", vi(1))]), "already flat");

    result = flatten(&vec![
        (ks("a"), Value::Map(vec![])),
        (ks("b"), Value::Map(vec![(ks("c"), Value::Map(vec![]))])),
    ]);
    t.check(
        5,
        result == fl(vec![("a", Value::Map(vec![])), ("b.c", Value::Map(vec![]))]),
        &format!("empty nested dicts are kept as leaves | Got: {:?}", result),
    );

    result = flatten(&vec![
        (ks("a"), Value::List(vec![vi(1), vi(2)])),
        (ks("b"), Value::Map(vec![(ks("c"), Value::Null), (ks("d"), vi(0))])),
    ]);
    t.check(
        6,
        result
            == fl(vec![
                ("a", Value::List(vec![vi(1), vi(2)])),
                ("b.c", Value::Null),
                ("b.d", vi(0)),
            ]),
        &format!("lists and falsy values are leaves | Got: {:?}", result),
    );

    result = flatten_with(&vec![(ks("a"), Value::Map(vec![(ks("b"), vi(1))]))], "/");
    t.check(
        7,
        result == fl(vec![("a/b", vi(1))]),
        &format!("custom separator | Got: {:?}", result),
    );

    let snapshot: Vec<(Key, Value)> = prompt_input();
    let again: Vec<(String, Value)> = flatten(&prompt);
    t.check(8, prompt == snapshot, "input is not modified");

    let mut deep: Vec<(Key, Value)> = vec![(ks("end"), vi(1))];
    for _i in 0..5000 {
        deep = vec![(ks("k"), Value::Map(deep))];
    }
    result = flatten(&deep);
    let only_key: String = result[0].0.clone();
    let dots: usize = only_key.chars().filter(|c| *c == '.').count();
    t.check(
        9,
        result.len() == 1 && result[0].1 == vi(1) && dots == 5000,
        "5000 levels deep without recursion",
    );

    // Extra check: keys that are not strings are converted to text.
    result = flatten(&vec![
        (Key::Int(1), Value::Map(vec![(Key::Int(2), vs("x"))])),
        (Key::Int(3), vs("y")),
    ]);
    t.check(
        10,
        result == fl(vec![("1.2", vs("x")), ("3", vs("y"))]),
        &format!("non-string keys are converted to text | Got: {:?}", result),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
