/*
 * This problem was asked by Coinbase.
 *
 * Write a function that takes in a number, string, list, or dictionary and returns its JSON encoding. It should also handle nulls.
 *
 * For example, given the following input:
 *
 * [None, 123, ["a", "b"], {"c":"d"}]
 * You should return the following, as a string:
 *
 * '[null, 123, ["a", "b"], {"c": "d"}]'
 *
 * (In C++ the input is listOf({nullptr, 123, listOf({"a", "b"}), mapOf({{"c", "d"}})}), a Value built from null,
 * bool, number, string, list, array and map values, and the result is the string
 * [null, 123, ["a", "b"], {"c": "d"}].)
 */

#include <bit>
#include <charconv>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <format>
#include <iostream>
#include <limits>
#include <memory>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <utility>
#include <variant>
#include <vector>

// ---------------------------------------------------------------------------------------------------------------
// Dynamic value model standing in for Java's Object (null, Boolean, Byte/Short/Integer/Long, BigInteger, Double,
// Float, String, List, Object[], Map and unsupported objects). Lists and maps are reference objects (shared_ptr)
// so that container identity, and therefore circular references, work as in Java.
// ---------------------------------------------------------------------------------------------------------------

struct ClassCastException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/**
 * BigInteger stand-in: sign plus decimal digit string, just large enough for this file (parse, print, equals,
 * multiplication by a small number for pow).
 */
struct BigInt {
    bool negative = false;
    std::string digits = "0";

    static BigInt fromString(const std::string& text) {
        BigInt result;
        std::size_t start = 0;
        if (!text.empty() && text[0] == '-') {
            result.negative = true;
            start = 1;
        }
        const std::size_t firstNonZero = text.find_first_not_of('0', start);
        result.digits = firstNonZero == std::string::npos ? "0" : text.substr(firstNonZero);
        if (result.digits == "0") {
            result.negative = false;
        }
        return result;
    }

    static BigInt fromInt64(int64_t value) {
        // Negate through uint64_t so INT64_MIN does not overflow.
        const uint64_t magnitude = value < 0 ? 0 - static_cast<uint64_t>(value) : static_cast<uint64_t>(value);
        BigInt result = fromString(std::to_string(magnitude));
        result.negative = value < 0;
        return result;
    }

    /** base^exponent for a small non-negative base (schoolbook multiplication of the digit string). */
    static BigInt pow(uint32_t base, int32_t exponent) {
        std::string digits = "1";
        for (int32_t i = 0; i < exponent; ++i) {
            std::string product;
            uint64_t carry = 0;
            for (std::size_t k = digits.size(); k-- > 0;) {
                const uint64_t cell = static_cast<uint64_t>(digits[k] - '0') * base + carry;
                product.push_back(static_cast<char>('0' + cell % 10));
                carry = cell / 10;
            }
            while (carry > 0) {
                product.push_back(static_cast<char>('0' + carry % 10));
                carry /= 10;
            }
            digits.assign(product.rbegin(), product.rend());
        }
        return fromString(digits);
    }

    std::string toString() const { return negative ? "-" + digits : digits; }

    bool operator==(const BigInt& other) const { return negative == other.negative && digits == other.digits; }
};

/** An object the encoder does not know (Object, byte[], Set): a type name plus its toString text. */
struct Unsupported {
    std::string typeName;
    std::string text;
};

struct ListObj;
struct MapObj;

struct Value {
    using ListPtr = std::shared_ptr<ListObj>;
    using MapPtr = std::shared_ptr<MapObj>;

    // null, Boolean, Byte/Short/Integer/Long (int64_t), BigInteger, Double, Float, String, List/Object[], Map, other
    std::variant<std::monostate, bool, int64_t, BigInt, double, float, std::string, ListPtr, MapPtr, Unsupported> v;

    Value() = default;
    Value(std::nullptr_t) {}
    Value(bool b) : v(b) {}
    Value(int i) : v(static_cast<int64_t>(i)) {}
    Value(long long i) : v(static_cast<int64_t>(i)) {}
    Value(double d) : v(d) {}
    Value(float f) : v(f) {}
    Value(const char* s) : v(std::string(s)) {}
    Value(std::string s) : v(std::move(s)) {}
    Value(BigInt b) : v(std::move(b)) {}
    Value(ListPtr p) : v(std::move(p)) {}
    Value(MapPtr p) : v(std::move(p)) {}
    Value(Unsupported u) : v(std::move(u)) {}

    bool isNull() const { return std::holds_alternative<std::monostate>(v); }
};

struct ListObj {
    std::vector<Value> items;
    bool isArray = false;  // true for Object[] (a Python tuple), false for List
};

/** LinkedHashMap stand-in: insertion order, put() replaces the value of an existing key in place. */
struct MapObj {
    std::vector<std::pair<Value, Value>> entries;

    void put(const Value& key, Value value) {
        const auto* keyText = std::get_if<std::string>(&key.v);
        if (keyText != nullptr) {
            for (auto& entry : entries) {
                const auto* existing = std::get_if<std::string>(&entry.first.v);
                if (existing != nullptr && *existing == *keyText) {
                    entry.second = std::move(value);
                    return;
                }
            }
        }
        entries.emplace_back(key, std::move(value));
    }
};

// ---------------------------------------------------------------------------------------------------------------
// java.util.Random (48-bit LCG), so the seeded streams match Java exactly.
// ---------------------------------------------------------------------------------------------------------------

class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & MASK) {}

    int32_t nextInt(int32_t bound) {
        if ((bound & -bound) == bound) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(next(31))) >> 31);
        }
        int32_t bits;
        int32_t val;
        do {
            bits = next(31);
            val = bits % bound;
        } while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(val) +
                                      static_cast<uint32_t>(bound - 1)) < 0);
        return val;
    }

    bool nextBoolean() { return next(1) != 0; }

    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t MASK = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & MASK;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

// ---------------------------------------------------------------------------------------------------------------
// Solution
// ---------------------------------------------------------------------------------------------------------------

/** Decodes UTF-8 into UTF-16 code units (the chars of a Java string); malformed bytes become U+FFFD. */
static std::u16string utf8ToUtf16(const std::string& text) {
    std::u16string out;
    std::size_t i = 0;
    while (i < text.size()) {
        const auto lead = static_cast<unsigned char>(text[i]);
        uint32_t codePoint = 0xFFFD;
        std::size_t length = 1;
        if (lead < 0x80) {
            codePoint = lead;
        } else if ((lead & 0xE0) == 0xC0) {
            length = 2;
            codePoint = lead & 0x1Fu;
        } else if ((lead & 0xF0) == 0xE0) {
            length = 3;
            codePoint = lead & 0x0Fu;
        } else if ((lead & 0xF8) == 0xF0) {
            length = 4;
            codePoint = lead & 0x07u;
        }
        if (length > 1) {
            if (i + length > text.size()) {
                codePoint = 0xFFFD;
                length = text.size() - i;
            } else {
                for (std::size_t k = 1; k < length; ++k) {
                    codePoint = (codePoint << 6) | (static_cast<unsigned char>(text[i + k]) & 0x3Fu);
                }
            }
        }
        if (codePoint >= 0x10000) {
            const uint32_t offset = codePoint - 0x10000;
            out.push_back(static_cast<char16_t>(0xD800 + (offset >> 10)));
            out.push_back(static_cast<char16_t>(0xDC00 + (offset & 0x3FF)));
        } else {
            out.push_back(static_cast<char16_t>(codePoint));
        }
        i += length;
    }
    return out;
}

/** Encodes UTF-16 code units as UTF-8, combining surrogate pairs (a lone surrogate becomes U+FFFD). */
static std::string utf16ToUtf8(const std::u16string& text) {
    std::string out;
    for (std::size_t i = 0; i < text.size(); ++i) {
        uint32_t codePoint = text[i];
        if (codePoint >= 0xD800 && codePoint < 0xDC00 && i + 1 < text.size() && text[i + 1] >= 0xDC00 &&
            text[i + 1] < 0xE000) {
            codePoint = 0x10000 + ((codePoint - 0xD800) << 10) + (static_cast<uint32_t>(text[i + 1]) - 0xDC00);
            ++i;
        } else if (codePoint >= 0xD800 && codePoint < 0xE000) {
            codePoint = 0xFFFD;
        }
        if (codePoint < 0x80) {
            out.push_back(static_cast<char>(codePoint));
        } else if (codePoint < 0x800) {
            out.push_back(static_cast<char>(0xC0 | (codePoint >> 6)));
            out.push_back(static_cast<char>(0x80 | (codePoint & 0x3F)));
        } else if (codePoint < 0x10000) {
            out.push_back(static_cast<char>(0xE0 | (codePoint >> 12)));
            out.push_back(static_cast<char>(0x80 | ((codePoint >> 6) & 0x3F)));
            out.push_back(static_cast<char>(0x80 | (codePoint & 0x3F)));
        } else {
            out.push_back(static_cast<char>(0xF0 | (codePoint >> 18)));
            out.push_back(static_cast<char>(0x80 | ((codePoint >> 12) & 0x3F)));
            out.push_back(static_cast<char>(0x80 | ((codePoint >> 6) & 0x3F)));
            out.push_back(static_cast<char>(0x80 | (codePoint & 0x3F)));
        }
    }
    return out;
}

/**
 * Quote a string: escape quotes, backslashes and control characters; non-ASCII becomes a backslash-u escape
 * with four lowercase hex digits (a surrogate pair above U+FFFF, which is exactly what the UTF-16 code units of
 * a Java string already are; the UTF-8 text is decoded to UTF-16 units first).
 */
static void encodeString(const std::string& text, std::string& out) {
    out.push_back('"');
    for (const char16_t c : utf8ToUtf16(text)) {
        switch (c) {
            case u'"':
                out += "\\\"";
                break;
            case u'\\':
                out += "\\\\";
                break;
            case u'\n':
                out += "\\n";
                break;
            case u'\r':
                out += "\\r";
                break;
            case u'\t':
                out += "\\t";
                break;
            case u'\b':
                out += "\\b";
                break;
            case u'\f':
                out += "\\f";
                break;
            default:
                if (c >= 32 && c < 127) {
                    out.push_back(static_cast<char>(c));
                } else {
                    out += std::format("\\u{:04x}", static_cast<int>(c));
                }
        }
    }
    out.push_back('"');
}

/** Shortest round-trip scientific form of x split into its significant digits and decimal exponent. */
template <typename T>
static void shortestDigits(T x, std::string& digits, int& exponent) {
    char buffer[64];
    const auto result = std::to_chars(buffer, buffer + sizeof buffer, x, std::chars_format::scientific);
    const std::string text(buffer, result.ptr);
    const std::size_t e = text.find('e');
    digits.clear();
    for (std::size_t i = 0; i < e; ++i) {
        if (text[i] != '.') {
            digits.push_back(text[i]);
        }
    }
    exponent = std::atoi(text.c_str() + e + 1);
}

/** Java's Double.toString / Float.toString for the shortest digits (used for describing values and Float). */
template <typename T>
static std::string javaFloatingToString(T value) {
    if (std::isnan(value)) {
        return "NaN";
    }
    if (std::isinf(value)) {
        return value < 0 ? "-Infinity" : "Infinity";
    }
    if (value == 0) {
        return std::signbit(value) ? "-0.0" : "0.0";
    }
    const T abs = std::fabs(value);
    std::string digits;
    int exponent = 0;
    shortestDigits(abs, digits, exponent);
    std::string out = value < 0 ? "-" : "";
    if (abs >= static_cast<T>(1e-3) && abs < static_cast<T>(1e7)) {
        if (exponent >= 0) {
            const auto intLength = static_cast<std::size_t>(exponent) + 1;
            std::string integral = digits.substr(0, std::min(intLength, digits.size()));
            integral.append(intLength > integral.size() ? intLength - integral.size() : 0, '0');
            const std::string fraction = digits.size() > intLength ? digits.substr(intLength) : "0";
            out += integral + "." + fraction;
        } else {
            out += "0." + std::string(static_cast<std::size_t>(-exponent - 1), '0') + digits;
        }
    } else {
        out.push_back(digits[0]);
        out.push_back('.');
        out += digits.size() > 1 ? digits.substr(1) : "0";
        out += "E" + std::to_string(exponent);
    }
    return out;
}

/**
 * Formats a finite double exactly like Python's repr(float): the shortest digit string that reads
 * back to the same double, in fixed notation for decimal exponents -4..15 (always with a ".0" or fraction)
 * and otherwise as d[.ddd]e+XX / e-XX with at least two exponent digits.
 */
static std::string pythonFloatRepr(double value) {
    if (value == 0) {
        return std::signbit(value) ? "-0.0" : "0.0";
    }
    const double abs = std::fabs(value);
    std::string digits = "0";
    int exponent = 0;
    for (int precision = 1; precision <= 17; ++precision) {
        char buffer[64];
        std::snprintf(buffer, sizeof buffer, "%.*e", precision - 1, abs);
        if (std::strtod(buffer, nullptr) == abs) {
            const std::string candidate = buffer;
            const std::size_t e = candidate.find('e');
            digits.clear();
            for (std::size_t i = 0; i < e; ++i) {
                if (candidate[i] != '.') {
                    digits.push_back(candidate[i]);
                }
            }
            exponent = std::atoi(candidate.c_str() + e + 1);
            break;
        }
    }
    while (digits.size() > 1 && digits.back() == '0') {
        digits.pop_back();
    }
    std::string out;
    if (value < 0) {
        out.push_back('-');
    }
    if (exponent >= -4 && exponent < 16) {
        if (exponent >= 0) {
            const auto intLength = static_cast<std::size_t>(exponent) + 1;
            if (digits.size() <= intLength) {
                out += digits + std::string(intLength - digits.size(), '0') + ".0";
            } else {
                out += digits.substr(0, intLength) + "." + digits.substr(intLength);
            }
        } else {
            out += "0." + std::string(static_cast<std::size_t>(-exponent - 1), '0') + digits;
        }
    } else {
        out.push_back(digits[0]);
        if (digits.size() > 1) {
            out += "." + digits.substr(1);
        }
        out.push_back('e');
        out.push_back(exponent < 0 ? '-' : '+');
        const int magnitude = std::abs(exponent);
        out += magnitude < 10 ? "0" : "";
        out += std::to_string(magnitude);
    }
    return out;
}

/** Double.parseDouble(Float.toString(f)): the float's shortest decimal text read back as a double. */
static double floatAsDouble(float f) {
    return std::strtod(javaFloatingToString(f).c_str(), nullptr);
}

static void encode(const Value& item, std::unordered_set<const void*>& path, std::string& out) {
    if (item.isNull()) {
        out += "null";
    } else if (const auto* b = std::get_if<bool>(&item.v)) {
        out += *b ? "true" : "false";
    } else if (const auto* integer = std::get_if<int64_t>(&item.v)) {
        out += std::to_string(*integer);
    } else if (const auto* big = std::get_if<BigInt>(&item.v)) {
        out += big->toString();
    } else if (std::holds_alternative<double>(item.v) || std::holds_alternative<float>(item.v)) {
        const double d = std::holds_alternative<float>(item.v) ? floatAsDouble(std::get<float>(item.v))
                                                              : std::get<double>(item.v);
        if (std::isnan(d) || std::isinf(d)) {
            throw std::invalid_argument(javaFloatingToString(d) + " cannot be encoded in JSON");
        }
        out += pythonFloatRepr(d);
    } else if (const auto* s = std::get_if<std::string>(&item.v)) {
        encodeString(*s, out);
    } else if (const auto* list = std::get_if<Value::ListPtr>(&item.v)) {
        const void* identity = list->get();
        if (!path.insert(identity).second) {
            throw std::invalid_argument("circular reference");
        }
        out.push_back('[');
        bool first = true;
        for (const Value& member : (*list)->items) {
            if (!first) {
                out += ", ";
            }
            first = false;
            encode(member, path, out);
        }
        out.push_back(']');
        path.erase(identity);
    } else if (const auto* map = std::get_if<Value::MapPtr>(&item.v)) {
        const void* identity = map->get();
        if (!path.insert(identity).second) {
            throw std::invalid_argument("circular reference");
        }
        out.push_back('{');
        bool first = true;
        for (const auto& entry : (*map)->entries) {
            const auto* key = std::get_if<std::string>(&entry.first.v);
            if (key == nullptr) {
                throw ClassCastException("dictionary keys must be strings");
            }
            if (!first) {
                out += ", ";
            }
            first = false;
            encodeString(*key, out);
            out += ": ";
            encode(entry.second, path, out);
        }
        out.push_back('}');
        path.erase(identity);
    } else {
        throw ClassCastException(std::get<Unsupported>(item.v).typeName + " is not JSON serialisable");
    }
}

/**
 * Recursive encoder producing the same text as Python's json.dumps with default settings (", " between
 * items, ": " between key and value):
 * null -> null; bool -> true/false; Byte/Short/Integer/Long/BigInteger -> their decimal digits;
 * Double/Float -> Python's float repr; String -> a quoted, escaped string; List and Object[] (Python's list
 * and tuple) -> [..]; Map -> {..} with string keys, in iteration order (the map keeps insertion order).
 *
 * NaN and the infinities have no JSON form and throw std::invalid_argument (Python
 * ValueError), as do containers that contain themselves (checked with the identities of the containers on
 * the current path). Anything unsupported, or a map key that is not a String, throws
 * ClassCastException (Python TypeError).
 *
 * Time Complexity: O(n) in the size of the encoded text
 * Space Complexity: O(depth) for the recursion plus the output
 */
static std::string toJson(const Value& value) {
    std::string out;
    std::unordered_set<const void*> path;
    encode(value, path, out);
    return out;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::vector<std::string>& list) {
    std::string out = "[";
    for (std::size_t i = 0; i < list.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += list[i];
    }
    out += "]";
    return out;
}

/** Minimal JSON reader (the stand-in for Python's json.loads): ints become BigInt, other numbers double. */
class Parser {
public:
    static Value parse(const std::string& text) {
        Parser parser(text);
        Value result = parser.value();
        if (parser.pos_ != text.size()) {
            throw std::logic_error(std::format("trailing text at {}", parser.pos_));
        }
        return result;
    }

private:
    const std::string& text_;
    std::size_t pos_ = 0;

    explicit Parser(const std::string& text) : text_(text) {}

    char charAt(std::size_t index) const {
        if (index >= text_.size()) {
            throw std::out_of_range("index out of range");
        }
        return text_[index];
    }

    void expect(const std::string& literal) {
        if (pos_ > text_.size() || text_.compare(pos_, literal.size(), literal) != 0) {
            throw std::logic_error(std::format("expected {} at {}", literal, pos_));
        }
        pos_ += literal.size();
    }

    Value value() {
        const char c = charAt(pos_);
        if (c == 'n') {
            expect("null");
            return nullptr;
        }
        if (c == 't') {
            expect("true");
            return true;
        }
        if (c == 'f') {
            expect("false");
            return false;
        }
        if (c == '"') {
            return string();
        }
        if (c == '[') {
            ++pos_;
            auto list = std::make_shared<ListObj>();
            if (charAt(pos_) == ']') {
                ++pos_;
                return list;
            }
            while (true) {
                list->items.push_back(value());
                if (charAt(pos_) == ',') {
                    expect(", ");
                } else {
                    expect("]");
                    return list;
                }
            }
        }
        if (c == '{') {
            ++pos_;
            auto map = std::make_shared<MapObj>();
            if (charAt(pos_) == '}') {
                ++pos_;
                return map;
            }
            while (true) {
                std::string key = string();
                expect(": ");
                map->put(Value(std::move(key)), value());
                if (charAt(pos_) == ',') {
                    expect(", ");
                } else {
                    expect("}");
                    return map;
                }
            }
        }
        const std::size_t start = pos_;
        while (pos_ < text_.size() && std::string("+-.0123456789eE").find(text_[pos_]) != std::string::npos) {
            ++pos_;
        }
        const std::string number = text_.substr(start, pos_ - start);
        if (number.empty()) {
            throw std::logic_error(std::format("unexpected character at {}", start));
        }
        // number.matches("-?\\d+")
        const std::size_t digitsFrom = number[0] == '-' ? 1 : 0;
        bool integral = number.size() > digitsFrom;
        for (std::size_t i = digitsFrom; i < number.size(); ++i) {
            integral = integral && number[i] >= '0' && number[i] <= '9';
        }
        if (integral) {
            return BigInt::fromString(number);
        }
        return std::strtod(number.c_str(), nullptr);
    }

    std::string string() {
        expect("\"");
        std::u16string sb;
        while (charAt(pos_) != '"') {
            const char c = text_[pos_++];
            if (c != '\\') {
                sb.push_back(static_cast<char16_t>(static_cast<unsigned char>(c)));
                continue;
            }
            const char escape = charAt(pos_++);
            switch (escape) {
                case 'n':
                    sb.push_back(u'\n');
                    break;
                case 'r':
                    sb.push_back(u'\r');
                    break;
                case 't':
                    sb.push_back(u'\t');
                    break;
                case 'b':
                    sb.push_back(u'\b');
                    break;
                case 'f':
                    sb.push_back(u'\f');
                    break;
                case 'u': {
                    if (pos_ + 4 > text_.size()) {
                        throw std::out_of_range("index out of range");
                    }
                    sb.push_back(static_cast<char16_t>(std::stoi(text_.substr(pos_, 4), nullptr, 16)));
                    pos_ += 4;
                    break;
                }
                default:
                    sb.push_back(static_cast<char16_t>(static_cast<unsigned char>(escape)));
            }
        }
        ++pos_;
        return utf16ToUtf8(sb);
    }
};

/** Java's equals() on the shapes Parser produces (Map.equals ignores entry order, Double.equals compares bits). */
static bool valueEquals(const Value& a, const Value& b) {
    if (a.v.index() != b.v.index()) {
        return false;
    }
    if (a.isNull()) {
        return true;
    }
    if (const auto* x = std::get_if<bool>(&a.v)) {
        return *x == std::get<bool>(b.v);
    }
    if (const auto* x = std::get_if<int64_t>(&a.v)) {
        return *x == std::get<int64_t>(b.v);
    }
    if (const auto* x = std::get_if<BigInt>(&a.v)) {
        return *x == std::get<BigInt>(b.v);
    }
    if (const auto* x = std::get_if<double>(&a.v)) {
        return std::bit_cast<uint64_t>(*x) == std::bit_cast<uint64_t>(std::get<double>(b.v));
    }
    if (const auto* x = std::get_if<float>(&a.v)) {
        return std::bit_cast<uint32_t>(*x) == std::bit_cast<uint32_t>(std::get<float>(b.v));
    }
    if (const auto* x = std::get_if<std::string>(&a.v)) {
        return *x == std::get<std::string>(b.v);
    }
    if (const auto* x = std::get_if<Value::ListPtr>(&a.v)) {
        const auto& other = std::get<Value::ListPtr>(b.v);
        if ((*x)->items.size() != other->items.size()) {
            return false;
        }
        for (std::size_t i = 0; i < (*x)->items.size(); ++i) {
            if (!valueEquals((*x)->items[i], other->items[i])) {
                return false;
            }
        }
        return true;
    }
    if (const auto* x = std::get_if<Value::MapPtr>(&a.v)) {
        const auto& other = std::get<Value::MapPtr>(b.v);
        if ((*x)->entries.size() != other->entries.size()) {
            return false;
        }
        for (const auto& entry : (*x)->entries) {
            bool found = false;
            for (const auto& candidate : other->entries) {
                if (valueEquals(entry.first, candidate.first)) {
                    found = valueEquals(entry.second, candidate.second);
                    break;
                }
            }
            if (!found) {
                return false;
            }
        }
        return true;
    }
    return false;
}

/** Converts a value to the shape Parser produces, so the two can be compared with valueEquals. */
static Value normalize(const Value& item) {
    if (const auto* integer = std::get_if<int64_t>(&item.v)) {
        return BigInt::fromInt64(*integer);
    }
    if (const auto* f = std::get_if<float>(&item.v)) {
        return floatAsDouble(*f);
    }
    if (const auto* list = std::get_if<Value::ListPtr>(&item.v)) {
        auto result = std::make_shared<ListObj>();
        for (const Value& member : (*list)->items) {
            result->items.push_back(normalize(member));
        }
        return result;
    }
    if (const auto* map = std::get_if<Value::MapPtr>(&item.v)) {
        auto result = std::make_shared<MapObj>();
        for (const auto& entry : (*map)->entries) {
            result->put(entry.first, normalize(entry.second));
        }
        return result;
    }
    return item;
}

static bool isAscii(const std::string& text) {
    for (const char c : text) {
        if (static_cast<unsigned char>(c) >= 128) {
            return false;
        }
    }
    return true;
}

static Value mapOf(std::initializer_list<std::pair<std::string, Value>> keysAndValues) {
    auto map = std::make_shared<MapObj>();
    for (const auto& entry : keysAndValues) {
        map->put(Value(entry.first), entry.second);
    }
    return map;
}

static Value listOf(std::initializer_list<Value> members) {
    auto list = std::make_shared<ListObj>();
    list->items.assign(members.begin(), members.end());
    return list;
}

/** An Object[] (a Python tuple). */
static Value arrayOf(std::initializer_list<Value> members) {
    auto list = std::make_shared<ListObj>();
    list->items.assign(members.begin(), members.end());
    list->isArray = true;
    return list;
}

/** What toJson(value) threw: Java's exception classes mapped to an enum. */
enum class Thrown { None, IllegalArgument, ClassCast, Other };

static Thrown thrownBy(const Value& value) {
    try {
        toJson(value);
        return Thrown::None;
    } catch (const std::invalid_argument&) {
        return Thrown::IllegalArgument;
    } catch (const ClassCastException&) {
        return Thrown::ClassCast;
    } catch (const std::exception&) {
        return Thrown::Other;
    }
}

static const char* const ALPHABET[] = {"a",      "Z",
                                       " ",      "\"",
                                       "\\",     "\n",
                                       "\u00e9", "\u4e2d",
                                       "\U0001F600", std::string_view("\0", 1).data(),
                                       "/"};
static constexpr int32_t ALPHABET_SIZE = 11;

static std::string alphabetEntry(int32_t index) {
    // The \u0000 entry holds an embedded NUL, which a const char* cannot carry, so it is special-cased.
    if (index == 9) {
        return std::string(1, '\0');
    }
    return ALPHABET[index];
}

static std::string randomString(JavaRandom& rng, int32_t maxLength) {
    std::string sb;
    const int32_t length = rng.nextInt(maxLength + 1);
    for (int32_t i = 0; i < length; ++i) {
        sb += alphabetEntry(rng.nextInt(ALPHABET_SIZE));
    }
    return sb;
}

static Value randomValue(JavaRandom& rng, int32_t depth) {
    const int32_t kind = rng.nextInt(depth < 4 ? 8 : 5);
    switch (kind) {
        case 0:
            return nullptr;
        case 1:
            return rng.nextBoolean();
        case 2:
            return static_cast<long long>(static_cast<int64_t>(rng.nextDouble() * 2000000000001.0) -
                                          1000000000000LL);
        case 3: {
            const double choices[] = {(rng.nextDouble() * 2 - 1) * 1e6, 1e-7, 123456789.125, 1e300};
            return choices[rng.nextInt(4)];
        }
        case 4:
            return randomString(rng, 6);
        case 5:
        case 6: {
            const int32_t length = rng.nextInt(5);
            auto list = std::make_shared<ListObj>();
            for (int32_t i = 0; i < length; ++i) {
                list->items.push_back(randomValue(rng, depth + 1));
            }
            return list;
        }
        default: {
            const int32_t length = rng.nextInt(5);
            auto map = std::make_shared<MapObj>();
            for (int32_t i = 0; i < length; ++i) {
                std::string key = randomString(rng, 3);
                map->put(Value(std::move(key)), randomValue(rng, depth + 1));
            }
            return map;
        }
    }
}

/** Java's toString() of the value (List [a, b], Map {k=v}, Double.toString). */
static std::string javaToString(const Value& value) {
    if (value.isNull()) {
        return "null";
    }
    if (const auto* b = std::get_if<bool>(&value.v)) {
        return *b ? "true" : "false";
    }
    if (const auto* integer = std::get_if<int64_t>(&value.v)) {
        return std::to_string(*integer);
    }
    if (const auto* big = std::get_if<BigInt>(&value.v)) {
        return big->toString();
    }
    if (const auto* d = std::get_if<double>(&value.v)) {
        return javaFloatingToString(*d);
    }
    if (const auto* f = std::get_if<float>(&value.v)) {
        return javaFloatingToString(*f);
    }
    if (const auto* s = std::get_if<std::string>(&value.v)) {
        return *s;
    }
    if (const auto* list = std::get_if<Value::ListPtr>(&value.v)) {
        std::string out = "[";
        bool first = true;
        for (const Value& member : (*list)->items) {
            out += first ? "" : ", ";
            first = false;
            out += javaToString(member);
        }
        return out + "]";
    }
    if (const auto* map = std::get_if<Value::MapPtr>(&value.v)) {
        std::string out = "{";
        bool first = true;
        for (const auto& entry : (*map)->entries) {
            out += first ? "" : ", ";
            first = false;
            out += javaToString(entry.first) + "=" + javaToString(entry.second);
        }
        return out + "}";
    }
    return std::get<Unsupported>(value.v).text;
}

static std::string describe(const Value& value) {
    // Object[] -> Arrays.deepToString, byte[] -> Arrays.toString (both are javaToString's list form here).
    if (std::holds_alternative<std::string>(value.v)) {
        return toJson(value);
    }
    return javaToString(value);
}

int main() {
    const std::string result = toJson(listOf({nullptr, 123, listOf({"a", "b"}), mapOf({{"c", "d"}})}));
    const std::string expectedPrompt = "[null, 123, [\"a\", \"b\"], {\"c\": \"d\"}]";
    check(1, result == expectedPrompt, "prompt example | Got: " + result);

    const std::vector<std::pair<Value, std::string>> testCases = {
        {nullptr, "null"},
        {true, "true"},
        {false, "false"},
        {0, "0"},
        {-17, "-17"},
        {3.5, "3.5"},
        {1e22, "1e+22"},
        {-0.0, "-0.0"},
        {"", "\"\""},
        {"hi", "\"hi\""},
        {listOf({}), "[]"},
        {mapOf({}), "{}"},
        {arrayOf({1, 2}), "[1, 2]"},  // a Python tuple
        {listOf({listOf({}), mapOf({})}), "[[], {}]"},
        {"say \"hi\"\n\ttab\\", "\"say \\\"hi\\\"\\n\\ttab\\\\\""},
        {"caf\u00e9", "\"caf\\u00e9\""},
        {"\U0001F600", "\"\\ud83d\\ude00\""},
        {"\x01", "\"\\u0001\""},
        {mapOf({{"a", listOf({1, mapOf({{"b", nullptr}})})}, {"c", true}}),
         "{\"a\": [1, {\"b\": null}], \"c\": true}"},
        {BigInt::pow(10, 30), "1000000000000000000000000000000"},
    };
    int testNumber = 1;
    for (const auto& testCase : testCases) {
        ++testNumber;
        const Value& value = testCase.first;
        const std::string& expected = testCase.second;
        const std::string encoded = toJson(value);
        // json.dumps is not available: reading the text back and comparing with the value stands in for it.
        const bool readsBack = valueEquals(Parser::parse(encoded), normalize(value));
        check(testNumber, encoded == expected && readsBack && isAscii(encoded),
              describe(value) + " | Expected: " + expected + ", Got: " + encoded);
    }

    ++testNumber;
    std::vector<std::string> outcomes;
    auto nonStringKeyMap = std::make_shared<MapObj>();  // Map.of(1, "a")
    nonStringKeyMap->put(Value(1), Value("a"));
    const std::vector<std::pair<Value, Thrown>> rejected = {
        {std::numeric_limits<double>::quiet_NaN(), Thrown::IllegalArgument},
        {std::numeric_limits<double>::infinity(), Thrown::IllegalArgument},
        {-std::numeric_limits<double>::infinity(), Thrown::IllegalArgument},
        {Value(nonStringKeyMap), Thrown::ClassCast},
        {Unsupported{"LinkedHashSet", "[1, 2]"}, Thrown::ClassCast},  // a Set
        {Unsupported{"Object", "java.lang.Object"}, Thrown::ClassCast},
        {Unsupported{"byte[]", "[120]"}, Thrown::ClassCast},  // a byte array
    };
    for (const auto& entry : rejected) {
        if (thrownBy(entry.first) != entry.second) {
            outcomes.push_back(describe(entry.first));
        }
    }
    auto loop = std::make_shared<ListObj>();
    loop->items.push_back(Value(loop));
    if (thrownBy(Value(loop)) != Thrown::IllegalArgument) {
        outcomes.push_back("circular list");
    }
    auto selfMap = std::make_shared<MapObj>();
    selfMap->put(Value("me"), listOf({Value(selfMap)}));
    if (thrownBy(Value(selfMap)) != Thrown::IllegalArgument) {
        outcomes.push_back("circular map");
    }
    const Value shared = listOf({1});
    const bool okShared = toJson(listOf({shared, shared})) == "[[1], [1]]";
    check(testNumber, outcomes.empty() && okShared,
          "NaN/inf, non-string keys, sets, byte arrays, objects and circular references are rejected; the same "
          "list used twice (not circular) is fine | Accepted: " +
              fmt(outcomes));
    // Break the reference cycles (shared_ptr would otherwise keep them alive: a leak Java's GC does not have).
    loop->items.clear();
    selfMap->entries.clear();

    ++testNumber;
    JavaRandom rng(184);
    std::vector<std::string> bad;
    for (int i = 0; i < 1500; ++i) {
        const Value value = randomValue(rng, 0);
        const std::string encoded = toJson(value);
        bool ok;
        try {
            const Value parsed = Parser::parse(encoded);
            ok = valueEquals(parsed, normalize(value)) && isAscii(encoded);
        } catch (const std::exception&) {
            ok = false;
        }
        if (!ok) {
            bad.push_back(encoded);
        }
    }
    const std::vector<std::string> badHead(bad.begin(),
                                           bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(1, bad.size())));
    check(testNumber, bad.empty(),
          "1500 seeded random nested values: the text is pure ASCII and a JSON reader reads it back to the same "
          "value | Bad: " +
              fmt(badHead));

    // Extra: Python's float repr rules (fixed notation for exponents -4..15, shortest round-trip digits).
    ++testNumber;
    const std::vector<std::pair<double, std::string>> floats = {
        {0.1, "0.1"},
        {100.0, "100.0"},
        {1e15, "1000000000000000.0"},
        {1e16, "1e+16"},
        {1.5e16, "1.5e+16"},
        {0.0001, "0.0001"},
        {0.00001, "1e-05"},
        {1e-7, "1e-07"},
        {1e300, "1e+300"},
        {123456789.125, "123456789.125"},
        {5e-324, "5e-324"},
        {std::numeric_limits<double>::max(), "1.7976931348623157e+308"},
        {-2.5e-10, "-2.5e-10"},
        {1.0 / 3, "0.3333333333333333"},
        {0.1 + 0.2, "0.30000000000000004"},
        {2e-3, "0.002"},
    };
    std::vector<std::string> wrong;
    for (const auto& entry : floats) {
        const std::string got = toJson(Value(entry.first));
        if (got != entry.second) {
            wrong.push_back(javaFloatingToString(entry.first) + " -> " + got);
        }
    }
    check(testNumber, wrong.empty(), "floats are written exactly like Python's repr | Wrong: " + fmt(wrong));

    return failures > 0 ? 1 : 0;
}
