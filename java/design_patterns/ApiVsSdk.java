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

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

public final class ApiVsSdk {

    private ApiVsSdk() {
    }

    private static final Map<String, Integer> TEMPERATURES = Map.of("london", 14, "cairo", 31, "oslo", 3);

    /** A raw API answer: status code plus a JSON body. */
    public record Response(int status, String body) {
    }

    /** The API: raw requests in, raw (status, body) out. A null query or headers map means "none". */
    @FunctionalInterface
    public interface WeatherApi {
        Response call(String method, String path, Map<String, String> query, Map<String, String> headers);
    }

    /** The demo API implementation; it also counts calls so tests can observe the SDK's retries. */
    public static final class WeatherService implements WeatherApi {
        private final String apiKey;
        private int busyLeft;
        private int calls;

        WeatherService(String apiKey, int busyResponses) {
            this.apiKey = apiKey;
            this.busyLeft = busyResponses;
        }

        public int calls() {
            return calls;
        }

        @Override
        public Response call(String method, String path, Map<String, String> query, Map<String, String> headers) {
            calls++;
            Map<String, String> sent = headers == null ? Map.of() : headers;
            if (!apiKey.equals(sent.get("X-Api-Key"))) {
                return new Response(401, Json.object("error", "missing or wrong API key"));
            }
            if (!"GET".equals(method) || !"/v1/temperature".equals(path)) {
                return new Response(404, Json.object("error", "no such endpoint"));
            }
            if (busyLeft > 0) {
                busyLeft--;
                return new Response(503, Json.object("error", "busy, try again"));
            }
            String city = (query == null ? "" : query.getOrDefault("city", "")).toLowerCase();
            if (!TEMPERATURES.containsKey(city)) {
                return new Response(400, Json.object("error", "unknown city '" + city + "'"));
            }
            return new Response(200, Json.object("city", city, "celsius", TEMPERATURES.get(city)));
        }
    }

    /**
     * Builds the API. {@code busyResponses} makes the first N calls answer 503 to show why an SDK retries for you.
     */
    public static WeatherService makeWeatherApi(String apiKey, int busyResponses) {
        return new WeatherService(apiKey, busyResponses);
    }

    public static WeatherService makeWeatherApi() {
        return makeWeatherApi("secret", 0);
    }

    /** Thrown by the SDK when the API answers with a failure status. */
    public static class WeatherError extends RuntimeException {
        private static final long serialVersionUID = 1L;

        public WeatherError(String message) {
            super(message);
        }
    }

    /** A convenience layer: one friendly method per task, with the plumbing hidden. */
    public static final class WeatherSdk {
        private final WeatherApi api;
        private final String apiKey;
        private final int retries;

        public WeatherSdk(WeatherApi api, String apiKey) {
            this(api, apiKey, 3);
        }

        public WeatherSdk(WeatherApi api, String apiKey, int retries) {
            this.api = api;
            this.apiKey = apiKey;
            this.retries = retries;
        }

        public double temperature(String city) {
            return temperature(city, "celsius");
        }

        /** Temperature of the city in "celsius" (default) or "fahrenheit"; failures become {@link WeatherError}. */
        public double temperature(String city, String unit) {
            Response response = null;
            for (int attempt = 0; attempt <= retries; attempt++) {
                response = api.call("GET", "/v1/temperature", Map.of("city", city), Map.of("X-Api-Key", apiKey));
                if (response.status() == 503 && attempt < retries) {
                    continue;
                }
                break;
            }
            Map<String, Object> data = Json.parse(response.body());
            if (response.status() != 200) {
                throw new WeatherError(response.status() + ": " + data.get("error"));
            }
            int celsius = (Integer) data.get("celsius");
            return "fahrenheit".equals(unit) ? celsius * 9 / 5.0 + 32 : celsius;
        }
    }

    /** A tiny JSON helper (flat objects with string and integer values) so the demo needs no library. */
    static final class Json {
        private Json() {
        }

        static String object(Object... keyValues) {
            StringBuilder sb = new StringBuilder("{");
            for (int i = 0; i < keyValues.length; i += 2) {
                if (i > 0) {
                    sb.append(", ");
                }
                sb.append('"').append(escape((String) keyValues[i])).append("\": ");
                Object value = keyValues[i + 1];
                if (value instanceof String) {
                    sb.append('"').append(escape((String) value)).append('"');
                } else {
                    sb.append(value);
                }
            }
            return sb.append('}').toString();
        }

        private static String escape(String s) {
            return s.replace("\\", "\\\\").replace("\"", "\\\"");
        }

        static Map<String, Object> parse(String text) {
            Map<String, Object> result = new LinkedHashMap<>();
            int[] pos = {0};
            skipSpaces(text, pos);
            expect(text, pos, '{');
            skipSpaces(text, pos);
            if (text.charAt(pos[0]) == '}') {
                return result;
            }
            while (true) {
                skipSpaces(text, pos);
                String key = readString(text, pos);
                skipSpaces(text, pos);
                expect(text, pos, ':');
                skipSpaces(text, pos);
                if (text.charAt(pos[0]) == '"') {
                    result.put(key, readString(text, pos));
                } else {
                    int start = pos[0];
                    while (pos[0] < text.length() && "-0123456789".indexOf(text.charAt(pos[0])) >= 0) {
                        pos[0]++;
                    }
                    result.put(key, Integer.valueOf(text.substring(start, pos[0])));
                }
                skipSpaces(text, pos);
                if (text.charAt(pos[0]) == ',') {
                    pos[0]++;
                } else {
                    expect(text, pos, '}');
                    return result;
                }
            }
        }

        private static void skipSpaces(String text, int[] pos) {
            while (pos[0] < text.length() && text.charAt(pos[0]) == ' ') {
                pos[0]++;
            }
        }

        private static void expect(String text, int[] pos, char c) {
            if (text.charAt(pos[0]) != c) {
                throw new IllegalArgumentException("expected '" + c + "' at " + pos[0]);
            }
            pos[0]++;
        }

        private static String readString(String text, int[] pos) {
            expect(text, pos, '"');
            StringBuilder sb = new StringBuilder();
            while (text.charAt(pos[0]) != '"') {
                char c = text.charAt(pos[0]++);
                if (c == '\\') {
                    c = text.charAt(pos[0]++);
                }
                sb.append(c);
            }
            pos[0]++;
            return sb.toString();
        }
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) {
        WeatherService api = makeWeatherApi();
        Response raw = api.call("GET", "/v1/temperature", Map.of("city", "Oslo"), Map.of("X-Api-Key", "secret"));
        Map<String, Object> expectedBody = new HashMap<>();
        expectedBody.put("city", "oslo");
        expectedBody.put("celsius", 3);
        check(1, raw.status() == 200 && Json.parse(raw.body()).equals(expectedBody),
                "the API alone works if you write the raw request yourself | Got: " + raw.status() + ", " + raw.body());

        WeatherSdk sdk = new WeatherSdk(makeWeatherApi(), "secret");
        check(2, sdk.temperature("cairo") == 31 && sdk.temperature("Oslo", "fahrenheit") == 37.4,
                "the SDK reduces the same call to one friendly line, with unit conversion as a bonus");

        int status = api.call("GET", "/v1/temperature", Map.of("city", "oslo"), Map.of()).status();
        check(3, status == 401, "the API enforces its rules (no key, no answer: 401) | Got: " + status);

        boolean ok;
        try {
            new WeatherSdk(makeWeatherApi(), "wrong").temperature("oslo");
            ok = false;
        } catch (WeatherError error) {
            ok = error.getMessage().contains("401");
        }
        check(4, ok, "the SDK turns status codes into exceptions the programmer can catch");

        try {
            new WeatherSdk(makeWeatherApi(), "secret").temperature("atlantis");
            ok = false;
        } catch (WeatherError error) {
            ok = error.getMessage().contains("unknown city");
        }
        check(5, ok, "a bad city produces a readable error from the SDK (the API sent 400)");

        WeatherService busy = makeWeatherApi("secret", 2);
        check(6, new WeatherSdk(busy, "secret").temperature("london") == 14 && busy.calls() == 3,
                "the SDK retries 'busy' answers (2 x 503, then success) without the caller noticing");

        busy = makeWeatherApi("secret", 10);
        try {
            new WeatherSdk(busy, "secret", 2).temperature("london");
            ok = false;
        } catch (WeatherError error) {
            ok = busy.calls() == 3;
        }
        check(7, ok, "retries are limited (1 try + 2 retries), then the SDK reports the failure");

        status = api.call("POST", "/v1/temperature", Map.of("city", "oslo"), Map.of("X-Api-Key", "secret")).status();
        check(8, status == 404, "anyone, in any language, could call the API directly; the SDK is only one "
                + "convenient way in");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
