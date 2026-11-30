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

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace Dcp_design_patterns_ApiVsSdk;

public static class ApiVsSdk
{
    private static readonly Dictionary<string, int> TEMPERATURES = new Dictionary<string, int>
    {
        { "london", 14 },
        { "cairo", 31 },
        { "oslo", 3 },
    };

    /// <summary>A raw API answer: status code plus a JSON body.</summary>
    public record Response(int Status, string Body);

    /// <summary>The API: raw requests in, raw (status, body) out. A null query or headers map means "none".</summary>
    public interface WeatherApi
    {
        Response Call(string method, string path, Dictionary<string, string>? query, Dictionary<string, string>? headers);
    }

    /// <summary>The demo API implementation; it also counts calls so tests can observe the SDK's retries.</summary>
    public sealed class WeatherService : WeatherApi
    {
        private readonly string apiKey;
        private int busyLeft;
        private int callCount;

        internal WeatherService(string apiKey, int busyResponses)
        {
            this.apiKey = apiKey;
            this.busyLeft = busyResponses;
        }

        public int Calls()
        {
            return callCount;
        }

        public Response Call(string method, string path, Dictionary<string, string>? query, Dictionary<string, string>? headers)
        {
            callCount++;
            Dictionary<string, string> sent = headers ?? new Dictionary<string, string>();
            string? sentKey;
            if (!sent.TryGetValue("X-Api-Key", out sentKey) || sentKey != apiKey)
            {
                return new Response(401, Json.Object("error", "missing or wrong API key"));
            }
            if (method != "GET" || path != "/v1/temperature")
            {
                return new Response(404, Json.Object("error", "no such endpoint"));
            }
            if (busyLeft > 0)
            {
                busyLeft--;
                return new Response(503, Json.Object("error", "busy, try again"));
            }
            string rawCity = "";
            if (query != null && query.TryGetValue("city", out string? foundCity))
            {
                rawCity = foundCity;
            }
            string city = rawCity.ToLowerInvariant();
            int celsius;
            if (!TEMPERATURES.TryGetValue(city, out celsius))
            {
                return new Response(400, Json.Object("error", "unknown city '" + city + "'"));
            }
            return new Response(200, Json.Object("city", city, "celsius", celsius));
        }
    }

    /// <summary>
    /// Builds the API. busyResponses makes the first N calls answer 503 to show why an SDK retries for you.
    /// </summary>
    public static WeatherService MakeWeatherApi(string apiKey, int busyResponses)
    {
        return new WeatherService(apiKey, busyResponses);
    }

    public static WeatherService MakeWeatherApi()
    {
        return MakeWeatherApi("secret", 0);
    }

    /// <summary>Thrown by the SDK when the API answers with a failure status.</summary>
    public class WeatherError : Exception
    {
        public WeatherError(string message) : base(message)
        {
        }
    }

    /// <summary>A convenience layer: one friendly method per task, with the plumbing hidden.</summary>
    public sealed class WeatherSdk
    {
        private readonly WeatherApi api;
        private readonly string apiKey;
        private readonly int retries;

        public WeatherSdk(WeatherApi api, string apiKey) : this(api, apiKey, 3)
        {
        }

        public WeatherSdk(WeatherApi api, string apiKey, int retries)
        {
            this.api = api;
            this.apiKey = apiKey;
            this.retries = retries;
        }

        public double Temperature(string city)
        {
            return Temperature(city, "celsius");
        }

        /// <summary>Temperature of the city in "celsius" (default) or "fahrenheit"; failures become WeatherError.</summary>
        public double Temperature(string city, string unit)
        {
            Response response = null!;
            for (int attempt = 0; attempt <= retries; attempt++)
            {
                response = api.Call(
                        "GET",
                        "/v1/temperature",
                        new Dictionary<string, string> { { "city", city } },
                        new Dictionary<string, string> { { "X-Api-Key", apiKey } });
                if (response.Status == 503 && attempt < retries)
                {
                    continue;
                }
                break;
            }
            Dictionary<string, object> data = Json.Parse(response.Body);
            if (response.Status != 200)
            {
                object? errorValue;
                string errorText = data.TryGetValue("error", out errorValue) && errorValue != null
                        ? Convert.ToString(errorValue, CultureInfo.InvariantCulture)!
                        : "null";
                throw new WeatherError(response.Status + ": " + errorText);
            }
            int celsius = (int)data["celsius"];
            return unit == "fahrenheit" ? celsius * 9 / 5.0 + 32 : celsius;
        }
    }

    /// <summary>A tiny JSON helper (flat objects with string and integer values) so the demo needs no library.</summary>
    internal static class Json
    {
        internal static string Object(params object[] keyValues)
        {
            StringBuilder sb = new StringBuilder("{");
            for (int i = 0; i < keyValues.Length; i += 2)
            {
                if (i > 0)
                {
                    sb.Append(", ");
                }
                sb.Append('"').Append(Escape((string)keyValues[i])).Append("\": ");
                object item = keyValues[i + 1];
                if (item is string text)
                {
                    sb.Append('"').Append(Escape(text)).Append('"');
                }
                else
                {
                    sb.Append(Convert.ToString(item, CultureInfo.InvariantCulture));
                }
            }
            sb.Append('}');
            return sb.ToString();
        }

        private static string Escape(string s)
        {
            return s.Replace("\\", "\\\\").Replace("\"", "\\\"");
        }

        internal static Dictionary<string, object> Parse(string text)
        {
            Dictionary<string, object> result = new Dictionary<string, object>();
            int[] pos = { 0 };
            SkipSpaces(text, pos);
            Expect(text, pos, '{');
            SkipSpaces(text, pos);
            if (text[pos[0]] == '}')
            {
                return result;
            }
            while (true)
            {
                SkipSpaces(text, pos);
                string key = ReadString(text, pos);
                SkipSpaces(text, pos);
                Expect(text, pos, ':');
                SkipSpaces(text, pos);
                if (text[pos[0]] == '"')
                {
                    result[key] = ReadString(text, pos);
                }
                else
                {
                    int start = pos[0];
                    while (pos[0] < text.Length && "-0123456789".IndexOf(text[pos[0]]) >= 0)
                    {
                        pos[0]++;
                    }
                    result[key] = int.Parse(text.Substring(start, pos[0] - start), CultureInfo.InvariantCulture);
                }
                SkipSpaces(text, pos);
                if (text[pos[0]] == ',')
                {
                    pos[0]++;
                }
                else
                {
                    Expect(text, pos, '}');
                    return result;
                }
            }
        }

        private static void SkipSpaces(string text, int[] pos)
        {
            while (pos[0] < text.Length && text[pos[0]] == ' ')
            {
                pos[0]++;
            }
        }

        private static void Expect(string text, int[] pos, char c)
        {
            if (text[pos[0]] != c)
            {
                throw new ArgumentException("expected '" + c + "' at " + pos[0]);
            }
            pos[0]++;
        }

        private static string ReadString(string text, int[] pos)
        {
            Expect(text, pos, '"');
            StringBuilder sb = new StringBuilder();
            while (text[pos[0]] != '"')
            {
                char c = text[pos[0]++];
                if (c == '\\')
                {
                    c = text[pos[0]++];
                }
                sb.Append(c);
            }
            pos[0]++;
            return sb.ToString();
        }
    }
}

// --- Test Suite ---

public static class Program
{
    private static int failures = 0;

    private static void Check(int number, bool ok, string description)
    {
        Console.WriteLine($"Test {number}: {(ok ? "PASS" : "FAIL")} | {description}");
        if (!ok)
        {
            failures++;
        }
    }

    // Java's Map.equals: same size and every entry equal.
    private static bool MapEquals(Dictionary<string, object> a, Dictionary<string, object> b)
    {
        if (a.Count != b.Count)
        {
            return false;
        }
        foreach (KeyValuePair<string, object> entry in a)
        {
            object? other;
            if (!b.TryGetValue(entry.Key, out other) || !Equals(entry.Value, other))
            {
                return false;
            }
        }
        return true;
    }

    private static Dictionary<string, string> Map(string key, string value)
    {
        return new Dictionary<string, string> { { key, value } };
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        ApiVsSdk.WeatherService api = ApiVsSdk.MakeWeatherApi();
        ApiVsSdk.Response raw = api.Call("GET", "/v1/temperature", Map("city", "Oslo"), Map("X-Api-Key", "secret"));
        Dictionary<string, object> expectedBody = new Dictionary<string, object>();
        expectedBody["city"] = "oslo";
        expectedBody["celsius"] = 3;
        Check(1, raw.Status == 200 && MapEquals(ApiVsSdk.Json.Parse(raw.Body), expectedBody),
                $"the API alone works if you write the raw request yourself | Got: {raw.Status}, {raw.Body}");

        ApiVsSdk.WeatherSdk sdk = new ApiVsSdk.WeatherSdk(ApiVsSdk.MakeWeatherApi(), "secret");
        Check(2, sdk.Temperature("cairo") == 31 && sdk.Temperature("Oslo", "fahrenheit") == 37.4,
                "the SDK reduces the same call to one friendly line, with unit conversion as a bonus");

        int status = api.Call("GET", "/v1/temperature", Map("city", "oslo"), new Dictionary<string, string>()).Status;
        Check(3, status == 401, $"the API enforces its rules (no key, no answer: 401) | Got: {status}");

        bool ok;
        try
        {
            new ApiVsSdk.WeatherSdk(ApiVsSdk.MakeWeatherApi(), "wrong").Temperature("oslo");
            ok = false;
        }
        catch (ApiVsSdk.WeatherError error)
        {
            ok = error.Message.Contains("401", StringComparison.Ordinal);
        }
        Check(4, ok, "the SDK turns status codes into exceptions the programmer can catch");

        try
        {
            new ApiVsSdk.WeatherSdk(ApiVsSdk.MakeWeatherApi(), "secret").Temperature("atlantis");
            ok = false;
        }
        catch (ApiVsSdk.WeatherError error)
        {
            ok = error.Message.Contains("unknown city", StringComparison.Ordinal);
        }
        Check(5, ok, "a bad city produces a readable error from the SDK (the API sent 400)");

        ApiVsSdk.WeatherService busy = ApiVsSdk.MakeWeatherApi("secret", 2);
        Check(6, new ApiVsSdk.WeatherSdk(busy, "secret").Temperature("london") == 14 && busy.Calls() == 3,
                "the SDK retries 'busy' answers (2 x 503, then success) without the caller noticing");

        busy = ApiVsSdk.MakeWeatherApi("secret", 10);
        try
        {
            new ApiVsSdk.WeatherSdk(busy, "secret", 2).Temperature("london");
            ok = false;
        }
        catch (ApiVsSdk.WeatherError)
        {
            ok = busy.Calls() == 3;
        }
        Check(7, ok, "retries are limited (1 try + 2 retries), then the SDK reports the failure");

        status = api.Call("POST", "/v1/temperature", Map("city", "oslo"), Map("X-Api-Key", "secret")).Status;
        Check(8, status == 404, "anyone, in any language, could call the API directly; the SDK is only one "
                + "convenient way in");

        return failures > 0 ? 1 : 0;
    }
}
