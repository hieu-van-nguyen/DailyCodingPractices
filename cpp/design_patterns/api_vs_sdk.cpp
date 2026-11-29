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

#include <cstdint>
#include <format>
#include <iostream>
#include <map>
#include <optional>
#include <stdexcept>
#include <string>
#include <utility>
#include <variant>
#include <vector>

/** A string-to-string map used for the query and the headers. */
using StringMap = std::map<std::string, std::string>;

/** A raw API answer: status code plus a JSON body. */
struct Response {
    int32_t status;
    std::string body;
};

/** A JSON value in the demo: a string or an integer. */
using JsonValue = std::variant<std::string, int32_t>;

/** A parsed flat JSON object. Java used a LinkedHashMap; only get/equals are used, so key order is not observable. */
using JsonObject = std::map<std::string, JsonValue>;

/** A tiny JSON helper (flat objects with string and integer values) so the demo needs no library. */
class Json {
public:
    Json() = delete;

    /** Builds {"k": v, ...} from key/value pairs (Java took alternating varargs). */
    static std::string object(std::initializer_list<std::pair<std::string, JsonValue>> keyValues) {
        std::string sb = "{";
        bool first = true;
        for (const auto& [key, value] : keyValues) {
            if (!first) {
                sb += ", ";
            }
            first = false;
            sb += '"' + escape(key) + "\": ";
            if (const auto* text = std::get_if<std::string>(&value)) {
                sb += '"' + escape(*text) + '"';
            } else {
                sb += std::to_string(std::get<int32_t>(value));
            }
        }
        sb += '}';
        return sb;
    }

    static JsonObject parse(const std::string& text) {
        JsonObject result;
        std::size_t pos = 0;
        skipSpaces(text, pos);
        expect(text, pos, '{');
        skipSpaces(text, pos);
        if (text.at(pos) == '}') {
            return result;
        }
        while (true) {
            skipSpaces(text, pos);
            std::string key = readString(text, pos);
            skipSpaces(text, pos);
            expect(text, pos, ':');
            skipSpaces(text, pos);
            if (text.at(pos) == '"') {
                result.insert_or_assign(key, JsonValue(readString(text, pos)));
            } else {
                const std::size_t start = pos;
                while (pos < text.size() && std::string("-0123456789").find(text[pos]) != std::string::npos) {
                    ++pos;
                }
                result.insert_or_assign(key, JsonValue(static_cast<int32_t>(std::stoi(text.substr(start, pos - start)))));
            }
            skipSpaces(text, pos);
            if (text.at(pos) == ',') {
                ++pos;
            } else {
                expect(text, pos, '}');
                return result;
            }
        }
    }

private:
    static std::string escape(const std::string& s) {
        std::string out;
        for (char c : s) {
            if (c == '\\' || c == '"') {
                out += '\\';
            }
            out += c;
        }
        return out;
    }

    static void skipSpaces(const std::string& text, std::size_t& pos) {
        while (pos < text.size() && text[pos] == ' ') {
            ++pos;
        }
    }

    static void expect(const std::string& text, std::size_t& pos, char c) {
        if (text.at(pos) != c) {
            throw std::invalid_argument(std::format("expected '{}' at {}", c, pos));
        }
        ++pos;
    }

    static std::string readString(const std::string& text, std::size_t& pos) {
        expect(text, pos, '"');
        std::string sb;
        while (text.at(pos) != '"') {
            char c = text.at(pos++);
            if (c == '\\') {
                c = text.at(pos++);
            }
            sb += c;
        }
        ++pos;
        return sb;
    }
};

/**
 * The API: raw requests in, raw (status, body) out. A null query or headers map (std::nullopt) means "none".
 */
class WeatherApi {
public:
    virtual ~WeatherApi() = default;
    virtual Response call(const std::string& method, const std::string& path,
                          const std::optional<StringMap>& query, const std::optional<StringMap>& headers) = 0;
};

static const std::map<std::string, int32_t>& temperatures() {
    static const std::map<std::string, int32_t> table = {{"london", 14}, {"cairo", 31}, {"oslo", 3}};
    return table;
}

/** ASCII lower-casing (Java's String.toLowerCase for the demo's city names). */
static std::string toLowerAscii(std::string s) {
    for (char& c : s) {
        if (c >= 'A' && c <= 'Z') {
            c = static_cast<char>(c - 'A' + 'a');
        }
    }
    return s;
}

/** The demo API implementation; it also counts calls so tests can observe the SDK's retries. */
class WeatherService : public WeatherApi {
public:
    WeatherService(std::string apiKey, int32_t busyResponses) : apiKey_(std::move(apiKey)), busyLeft_(busyResponses) {}

    int32_t calls() const { return calls_; }

    Response call(const std::string& method, const std::string& path, const std::optional<StringMap>& query,
                  const std::optional<StringMap>& headers) override {
        ++calls_;
        static const StringMap none;
        const StringMap& sent = headers ? *headers : none;
        const auto key = sent.find("X-Api-Key");
        if (key == sent.end() || key->second != apiKey_) {
            return Response{401, Json::object({{"error", "missing or wrong API key"}})};
        }
        if (method != "GET" || path != "/v1/temperature") {
            return Response{404, Json::object({{"error", "no such endpoint"}})};
        }
        if (busyLeft_ > 0) {
            --busyLeft_;
            return Response{503, Json::object({{"error", "busy, try again"}})};
        }
        std::string city;
        if (query) {
            const auto found = query->find("city");
            if (found != query->end()) {
                city = found->second;
            }
        }
        city = toLowerAscii(city);
        const auto temperature = temperatures().find(city);
        if (temperature == temperatures().end()) {
            return Response{400, Json::object({{"error", "unknown city '" + city + "'"}})};
        }
        return Response{200, Json::object({{"city", city}, {"celsius", temperature->second}})};
    }

private:
    std::string apiKey_;
    int32_t busyLeft_;
    int32_t calls_ = 0;
};

/**
 * Builds the API. busyResponses makes the first N calls answer 503 to show why an SDK retries for you.
 */
static WeatherService makeWeatherApi(const std::string& apiKey = "secret", int32_t busyResponses = 0) {
    return WeatherService(apiKey, busyResponses);
}

/** Thrown by the SDK when the API answers with a failure status. */
class WeatherError : public std::runtime_error {
public:
    using std::runtime_error::runtime_error;
};

/** Text of a parsed value (Java string concatenation of data.get("error"), "null" when absent). */
static std::string describe(const JsonObject& data, const std::string& key) {
    const auto found = data.find(key);
    if (found == data.end()) {
        return "null";
    }
    if (const auto* text = std::get_if<std::string>(&found->second)) {
        return *text;
    }
    return std::to_string(std::get<int32_t>(found->second));
}

/** A convenience layer: one friendly method per task, with the plumbing hidden. The API must outlive the SDK. */
class WeatherSdk {
public:
    WeatherSdk(WeatherApi& api, std::string apiKey, int32_t retries = 3)
        : api_(api), apiKey_(std::move(apiKey)), retries_(retries) {}

    /** Temperature of the city in "celsius" (default) or "fahrenheit"; failures become WeatherError. */
    double temperature(const std::string& city, const std::string& unit = "celsius") {
        Response response{0, ""};
        for (int32_t attempt = 0; attempt <= retries_; ++attempt) {
            response = api_.call("GET", "/v1/temperature", StringMap{{"city", city}}, StringMap{{"X-Api-Key", apiKey_}});
            if (response.status == 503 && attempt < retries_) {
                continue;
            }
            break;
        }
        const JsonObject data = Json::parse(response.body);
        if (response.status != 200) {
            throw WeatherError(std::to_string(response.status) + ": " + describe(data, "error"));
        }
        const int32_t celsius = std::get<int32_t>(data.at("celsius"));
        return unit == "fahrenheit" ? celsius * 9 / 5.0 + 32 : celsius;
    }

private:
    WeatherApi& api_;
    std::string apiKey_;
    int32_t retries_;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    WeatherService api = makeWeatherApi();
    const Response raw = api.call("GET", "/v1/temperature", StringMap{{"city", "Oslo"}}, StringMap{{"X-Api-Key", "secret"}});
    const JsonObject expectedBody = {{"city", JsonValue(std::string("oslo"))}, {"celsius", JsonValue(int32_t{3})}};
    check(1, raw.status == 200 && Json::parse(raw.body) == expectedBody,
          std::format("the API alone works if you write the raw request yourself | Got: {}, {}", raw.status, raw.body));

    WeatherService api2 = makeWeatherApi();
    WeatherSdk sdk(api2, "secret");
    check(2, sdk.temperature("cairo") == 31 && sdk.temperature("Oslo", "fahrenheit") == 37.4,
          "the SDK reduces the same call to one friendly line, with unit conversion as a bonus");

    int32_t status = api.call("GET", "/v1/temperature", StringMap{{"city", "oslo"}}, StringMap{}).status;
    check(3, status == 401, std::format("the API enforces its rules (no key, no answer: 401) | Got: {}", status));

    bool ok = false;
    try {
        WeatherService wrongKeyApi = makeWeatherApi();
        WeatherSdk(wrongKeyApi, "wrong").temperature("oslo");
        ok = false;
    } catch (const WeatherError& error) {
        ok = std::string(error.what()).find("401") != std::string::npos;
    }
    check(4, ok, "the SDK turns status codes into exceptions the programmer can catch");

    try {
        WeatherService cityApi = makeWeatherApi();
        WeatherSdk(cityApi, "secret").temperature("atlantis");
        ok = false;
    } catch (const WeatherError& error) {
        ok = std::string(error.what()).find("unknown city") != std::string::npos;
    }
    check(5, ok, "a bad city produces a readable error from the SDK (the API sent 400)");

    WeatherService busy = makeWeatherApi("secret", 2);
    check(6, WeatherSdk(busy, "secret").temperature("london") == 14 && busy.calls() == 3,
          "the SDK retries 'busy' answers (2 x 503, then success) without the caller noticing");

    WeatherService veryBusy = makeWeatherApi("secret", 10);
    try {
        WeatherSdk(veryBusy, "secret", 2).temperature("london");
        ok = false;
    } catch (const WeatherError&) {
        ok = veryBusy.calls() == 3;
    }
    check(7, ok, "retries are limited (1 try + 2 retries), then the SDK reports the failure");

    status = api.call("POST", "/v1/temperature", StringMap{{"city", "oslo"}}, StringMap{{"X-Api-Key", "secret"}}).status;
    check(8, status == 404, "anyone, in any language, could call the API directly; the SDK is only one "
                            "convenient way in");

    return failures > 0 ? 1 : 0;
}
