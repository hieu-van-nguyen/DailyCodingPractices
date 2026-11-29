/*
 * This problem was asked by Stripe.
 *
 * Write a function to flatten a nested dictionary. Namespace the keys with
 * a period.
 *
 * For example, given the following dictionary:
 *
 * {
 *     "key": 3,
 *     "foo": {
 *         "a": 5,
 *         "bar": {
 *             "baz": 8
 *         }
 *     }
 * }
 *
 * it should become:
 *
 * {
 *     "key": 3,
 *     "foo.a": 5,
 *     "foo.bar.baz": 8
 * }
 *
 * You can assume keys do not contain dots in them, i.e. no clobbering will
 * occur.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <initializer_list>
#include <iostream>
#include <string>
#include <utility>
#include <variant>
#include <vector>

// The Java test data is a Map<Object, Object> holding Integer / String / null / List / nested Map values with
// String or Integer keys. Dict is an insertion-ordered map (LinkedHashMap) and Value a small variant of those
// shapes; Dict equality is order-insensitive like Map.equals.
using Key = std::variant<int32_t, std::string>;

struct Value;
struct Entry;

class Dict {
public:
    Dict() = default;
    Dict(std::initializer_list<Entry> init);

    /** LinkedHashMap.put: replaces the value of an existing key (keeping its position) or appends. */
    Value& put(const Key& key, Value value);
    const Value* find(const Key& key) const;
    bool empty() const;
    size_t size() const;
    const std::vector<Entry>& entries() const;
    bool operator==(const Dict& other) const;

private:
    std::vector<Entry> entries_;
};

struct Value {
    using List = std::vector<Value>;

    std::variant<std::monostate, int32_t, std::string, List, Dict> data;  // monostate = null

    // Defined after Entry: these constructors instantiate Dict's special members, which need Entry complete.
    Value() = default;
    Value(int32_t v);
    Value(const char* v);
    Value(std::string v);
    Value(List v);
    Value(Dict v);
};

struct Entry {
    Key key;
    Value value;
};

inline Value::Value(int32_t v) : data(v) {}
inline Value::Value(const char* v) : data(std::string(v)) {}
inline Value::Value(std::string v) : data(std::move(v)) {}
inline Value::Value(List v) : data(std::move(v)) {}
inline Value::Value(Dict v) : data(std::move(v)) {}

inline bool operator==(const Value& a, const Value& b) {
    return a.data == b.data;
}

inline Dict::Dict(std::initializer_list<Entry> init) {
    for (const Entry& entry : init) {
        put(entry.key, entry.value);
    }
}

inline Value& Dict::put(const Key& key, Value value) {
    for (Entry& entry : entries_) {
        if (entry.key == key) {
            entry.value = std::move(value);
            return entry.value;
        }
    }
    entries_.push_back(Entry{key, std::move(value)});
    return entries_.back().value;
}

inline const Value* Dict::find(const Key& key) const {
    for (const Entry& entry : entries_) {
        if (entry.key == key) {
            return &entry.value;
        }
    }
    return nullptr;
}

inline bool Dict::empty() const {
    return entries_.empty();
}

inline size_t Dict::size() const {
    return entries_.size();
}

inline const std::vector<Entry>& Dict::entries() const {
    return entries_;
}

inline bool Dict::operator==(const Dict& other) const {
    if (entries_.size() != other.entries_.size()) {
        return false;
    }
    for (const Entry& entry : entries_) {
        const Value* found = other.find(entry.key);
        if (found == nullptr || !(*found == entry.value)) {
            return false;
        }
    }
    return true;
}

// String.valueOf(key)
static std::string keyToString(const Key& key) {
    return std::holds_alternative<int32_t>(key) ? std::to_string(std::get<int32_t>(key)) : std::get<std::string>(key);
}

/**
 * Depth-first walk using an explicit stack of iterators (so very deep nesting can't overflow the call stack),
 * building each key from the path of keys leading to a non-map value. Insertion order of the original maps is
 * preserved in the result (Dict is insertion ordered, like a LinkedHashMap).
 *
 * <p>An empty nested map is kept as a leaf value (an empty map) under its dotted key rather than silently
 * disappearing. Non-map values, including lists and null, are leaves. Keys are turned into text with
 * String.valueOf (std::to_string for integers). The input is not modified.
 *
 * <p>Time Complexity: O(total number of keys)
 * <p>Space Complexity: O(depth) for the stack, plus the output
 */
static Dict flatten(const Dict& nested, const std::string& separator = ".") {
    /** One level of the explicit stack: the position within a map's entries and the dotted key leading to it. */
    struct Frame {
        const Dict* items;
        size_t next;
        std::string prefix;
    };

    Dict flat;
    std::vector<Frame> stack;
    stack.push_back(Frame{&nested, 0, ""});
    while (!stack.empty()) {
        Frame& top = stack.back();
        if (top.next >= top.items->size()) {
            stack.pop_back();
            continue;
        }
        const Entry& entry = top.items->entries()[top.next++];
        const std::string keyText = keyToString(entry.key);
        const std::string fullKey = top.prefix.empty() ? keyText : top.prefix + separator + keyText;
        const Dict* map = std::get_if<Dict>(&entry.value.data);
        if (map != nullptr && !map->empty()) {
            stack.push_back(Frame{map, 0, fullKey});  // invalidates `top`, which is not used afterwards
        } else {
            flat.put(fullKey, entry.value);
        }
    }
    return flat;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's toString for the shapes above: {a=1, b=2}, [1, 2], null, plain strings.
static std::string fmt(const Dict& dict);

static std::string fmt(const Value& value) {
    struct Visitor {
        std::string operator()(std::monostate) const { return "null"; }
        std::string operator()(int32_t v) const { return std::to_string(v); }
        std::string operator()(const std::string& v) const { return v; }
        std::string operator()(const Value::List& v) const {
            std::string out = "[";
            for (size_t i = 0; i < v.size(); ++i) {
                out += (i > 0 ? ", " : "") + fmt(v[i]);
            }
            return out + "]";
        }
        std::string operator()(const Dict& v) const { return fmt(v); }
    };
    return std::visit(Visitor{}, value.data);
}

static std::string fmt(const Dict& dict) {
    std::string out = "{";
    bool first = true;
    for (const Entry& entry : dict.entries()) {
        out += (first ? "" : ", ") + keyToString(entry.key) + "=" + fmt(entry.value);
        first = false;
    }
    return out + "}";
}

static std::string fmt(const std::vector<std::string>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        out += (i > 0 ? ", " : "") + v[i];
    }
    return out + "]";
}

static std::vector<std::string> keysOf(const Dict& dict) {
    std::vector<std::string> keys;
    for (const Entry& entry : dict.entries()) {
        keys.push_back(keyToString(entry.key));
    }
    return keys;
}

static std::vector<Value> valuesOf(const Dict& dict) {
    std::vector<Value> values;
    for (const Entry& entry : dict.entries()) {
        values.push_back(entry.value);
    }
    return values;
}

/** Builds an insertion-ordered map from key/value pairs (null values allowed). */
static Dict map(std::initializer_list<Entry> keysAndValues = {}) {
    return Dict(keysAndValues);
}

static Dict promptInput() {
    return map({{"key", 3}, {"foo", map({{"a", 5}, {"bar", map({{"baz", 8}})}})}});
}

int main() {
    const Dict promptInputMap = promptInput();
    Dict result = flatten(promptInputMap);
    Dict expected = map({{"key", 3}, {"foo.a", 5}, {"foo.bar.baz", 8}});
    check(1, result == expected, "prompt example | Expected: " + fmt(expected) + ", Got: " + fmt(result));
    check(2, keysOf(result) == std::vector<std::string>{"key", "foo.a", "foo.bar.baz"},
          "key order follows the original | Got: " + fmt(keysOf(result)));

    check(3, flatten(map()) == map(), "empty dict");
    check(4, flatten(map({{"a", 1}})) == map({{"a", 1}}), "already flat");

    result = flatten(map({{"a", map()}, {"b", map({{"c", map()}})}}));
    check(5, result == map({{"a", map()}, {"b.c", map()}}), "empty nested dicts are kept as leaves | Got: " + fmt(result));

    result = flatten(map({{"a", Value::List{1, 2}}, {"b", map({{"c", Value()}, {"d", 0}})}}));
    check(6, result == map({{"a", Value::List{1, 2}}, {"b.c", Value()}, {"b.d", 0}}),
          "lists and falsy values are leaves | Got: " + fmt(result));

    result = flatten(map({{"a", map({{"b", 1}})}}), "/");
    check(7, result == map({{"a/b", 1}}), "custom separator | Got: " + fmt(result));

    const Dict snapshot = promptInput();
    flatten(promptInputMap);
    check(8, promptInputMap == snapshot, "input is not modified");

    Dict deep;
    Dict* leaf = &deep;
    for (int i = 0; i < 5000; ++i) {
        // put() returns the stored child, so no recursion is needed to build (or to walk) the chain.
        leaf = &std::get<Dict>(leaf->put("k", Dict()).data);
    }
    leaf->put("end", 1);
    result = flatten(deep);
    const std::string onlyKey = keysOf(result).front();
    const auto dots = std::count(onlyKey.begin(), onlyKey.end(), '.');
    check(9, valuesOf(result) == std::vector<Value>{Value(1)} && dots == 5000, "5000 levels deep without recursion");

    // Extra (Java-only) check: keys that are not strings are converted with String.valueOf.
    result = flatten(map({{1, map({{2, "x"}})}, {3, "y"}}));
    check(10, result == map({{"1.2", "x"}, {"3", "y"}}), "non-string keys are converted to text | Got: " + fmt(result));

    return failures > 0 ? 1 : 0;
}
