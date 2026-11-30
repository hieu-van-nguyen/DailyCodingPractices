/*
 * This problem was asked by Microsoft.
 *
 * Given a clock time in hh:mm format, determine, to the nearest degree, the
 * angle between the hour and the minute hands.
 *
 * Bonus: When, during the course of a day, will the angle be zero?
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <numeric>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * Exact rational number (int64_t numerator / positive denominator, in lowest terms), standing in for Python's
 * fractions.Fraction. The Java original uses BigInteger; every value here is tiny (numerators and denominators
 * stay far below 10^9: minutes in a day times 60 times 11), so int64_t is enough, and every operation is
 * overflow-checked (std::overflow_error) so that could never go unnoticed. The values are always at least 0,
 * except for the intermediate hour-minus-minute gap before abs(), which is signed.
 */
class Fraction {
public:
    static Fraction of(int64_t numerator, int64_t denominator) {
        if (denominator == 0) {
            throw std::domain_error("zero denominator");   // Java: ArithmeticException
        }
        return Fraction(numerator, denominator);
    }

    static Fraction of(int64_t value) {
        return of(value, 1);
    }

    Fraction plus(const Fraction& other) const {
        return Fraction(add(mul(num_, other.den_), mul(other.num_, den_)), mul(den_, other.den_));
    }

    Fraction minus(const Fraction& other) const {
        return Fraction(sub(mul(num_, other.den_), mul(other.num_, den_)), mul(den_, other.den_));
    }

    Fraction times(const Fraction& other) const {
        return Fraction(mul(num_, other.num_), mul(den_, other.den_));
    }

    Fraction times60() const {
        return times(of(60));
    }

    Fraction abs() const {
        return Fraction(num_ < 0 ? sub(0, num_) : num_, den_);
    }

    /** Largest integer not greater than this value. */
    int64_t floor() const {
        int64_t quotient = num_ / den_;
        if (num_ % den_ != 0 && num_ < 0) {
            quotient -= 1;
        }
        return quotient;
    }

    int compareTo(const Fraction& other) const {
        const int64_t left = mul(num_, other.den_);
        const int64_t right = mul(other.num_, den_);
        return left < right ? -1 : (left > right ? 1 : 0);
    }

    bool operator==(const Fraction& other) const {
        return num_ == other.num_ && den_ == other.den_;
    }

    bool operator<(const Fraction& other) const {
        return compareTo(other) < 0;
    }

    std::string toString() const {
        return den_ == 1 ? std::to_string(num_) : std::format("{}/{}", num_, den_);
    }

private:
    Fraction(int64_t numerator, int64_t denominator) : num_(numerator), den_(denominator) {
        if (den_ < 0) {
            num_ = sub(0, num_);
            den_ = sub(0, den_);
        }
        const int64_t g = std::gcd(num_, den_);
        if (g != 0 && g != 1) {
            num_ /= g;
            den_ /= g;
        }
    }

    static int64_t add(int64_t a, int64_t b) {
        int64_t r = 0;
        if (__builtin_add_overflow(a, b, &r)) {
            throw std::overflow_error("long overflow");
        }
        return r;
    }

    static int64_t sub(int64_t a, int64_t b) {
        int64_t r = 0;
        if (__builtin_sub_overflow(a, b, &r)) {
            throw std::overflow_error("long overflow");
        }
        return r;
    }

    static int64_t mul(int64_t a, int64_t b) {
        int64_t r = 0;
        if (__builtin_mul_overflow(a, b, &r)) {
            throw std::overflow_error("long overflow");
        }
        return r;
    }

    int64_t num_;
    int64_t den_;
};

/** A moment of the day when the hands overlap: exact minutes after midnight plus 'HH:MM:SS'. */
struct Overlap {
    Fraction minutes;
    std::string text;
};

/** Like Java's Integer.parseInt (ASCII digits, optional sign, int32 range); throws std::invalid_argument. */
static int32_t parseIntStrict(const std::string& text) {
    size_t pos = 0;
    bool negative = false;
    if (pos < text.size() && (text[pos] == '-' || text[pos] == '+')) {
        negative = text[pos] == '-';
        pos++;
    }
    if (pos >= text.size()) {
        throw std::invalid_argument("not a number");
    }
    int64_t value = 0;
    for (; pos < text.size(); pos++) {
        if (text[pos] < '0' || text[pos] > '9') {
            throw std::invalid_argument("not a number");
        }
        value = value * 10 + (text[pos] - '0');
        if (value > 2147483648LL) {
            throw std::invalid_argument("out of int range");
        }
    }
    value = negative ? -value : value;
    if (value > 2147483647LL || value < -2147483648LL) {
        throw std::invalid_argument("out of int range");
    }
    return static_cast<int32_t>(value);
}

/** Like Java's String.strip(): removes leading/trailing whitespace (ASCII whitespace here). */
static std::string strip(const std::string& text) {
    const auto isSpace = [](char ch) {
        return ch == ' ' || (ch >= '\t' && ch <= '\r') || (ch >= '\x1c' && ch <= '\x1f');
    };
    size_t begin = 0;
    size_t end = text.size();
    while (begin < end && isSpace(text[begin])) {
        begin++;
    }
    while (end > begin && isSpace(text[end - 1])) {
        end--;
    }
    return text.substr(begin, end - begin);
}

/** Like Integer.parseInt but, as Python's int() does, tolerates surrounding whitespace. */
static int32_t parseInt(const std::string& text) {
    return parseIntStrict(strip(text));
}

/** Parses 'hh:mm' into {hours, minutes}; malformed or out-of-range input throws std::invalid_argument. */
static std::array<int32_t, 2> parse(const std::optional<std::string>& time) {
    int32_t hours = 0;
    int32_t minutes = 0;
    try {
        if (!time.has_value()) {
            throw std::invalid_argument("null");   // Java: NumberFormatException("null")
        }
        // Java: time.split(":", -1), i.e. trailing empty parts are kept.
        std::vector<std::string> parts;
        size_t from = 0;
        while (true) {
            const size_t colon = time->find(':', from);
            if (colon == std::string::npos) {
                parts.push_back(time->substr(from));
                break;
            }
            parts.push_back(time->substr(from, colon - from));
            from = colon + 1;
        }
        if (parts.size() != 2) {
            throw std::invalid_argument("expected exactly one colon");
        }
        hours = parseInt(parts[0]);
        minutes = parseInt(parts[1]);
    } catch (const std::invalid_argument&) {
        throw std::invalid_argument("time must look like hh:mm, got " + time.value_or("null"));
    }
    if (!(0 <= hours && hours <= 23 && 0 <= minutes && minutes <= 59)) {
        throw std::invalid_argument("time out of range: " + time.value_or("null"));
    }
    return {hours, minutes};
}

/**
 * The angle between the hands as an exact fraction of degrees, always in [0, 180]. The minute hand turns 6
 * degrees per minute; the hour hand turns 30 degrees per hour plus 0.5 degree per minute (it creeps between
 * the numbers). The two hand positions differ by |hour - minute|, and the angle between them is the smaller
 * of that and 360 minus that.
 */
static Fraction exactAngle(const std::optional<std::string>& time) {
    const std::array<int32_t, 2> hm = parse(time);
    const Fraction hourHand = Fraction::of(30LL * (hm[0] % 12)).plus(Fraction::of(hm[1], 2));
    const Fraction minuteHand = Fraction::of(6LL * hm[1]);
    const Fraction gap = hourHand.minus(minuteHand).abs();
    const Fraction other = Fraction::of(360).minus(gap);
    return gap.compareTo(other) <= 0 ? gap : other;
}

/**
 * The angle to the NEAREST WHOLE degree, as an int. Half a degree is possible (every odd minute puts the
 * exact angle on x.5), and a round-half-even rule would send halves to the even neighbour, so the rule used here
 * is explicit: halves round UP (3:15 is 7.5 degrees, so 8; 12:01 is 5.5, so 6). Malformed or out-of-range
 * times throw std::invalid_argument.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
static int32_t clockAngle(const std::optional<std::string>& time) {
    return static_cast<int32_t>(exactAngle(time).plus(Fraction::of(1, 2)).floor());
}

/**
 * Bonus: the moments in a 24-hour day when the angle is zero.
 *
 * Measured in minutes after midnight, t, the minute hand is at 6t degrees and the hour hand at 0.5t (both
 * mod 360). They coincide when 5.5t is a multiple of 360, i.e. t = 720k / 11 minutes = k * 65.4545...
 * minutes: every 12/11 of an hour. Starting at k = 0 (midnight) and stopping before the day ends, k runs
 * over 0..21, so the hands overlap 22 times a day (11 times in each half-day), and not once an hour: the
 * second time is 01:05:27, the third 02:10:55, and so on.
 *
 * Returns a list of 22 (exact minutes after midnight, 'HH:MM:SS' rounded to the nearest second) pairs.
 */
static std::vector<Overlap> timesHandsOverlap() {
    std::vector<Overlap> moments;
    for (int32_t k = 0; k < 22; k++) {
        const Fraction minutes = Fraction::of(720LL * k, 11);
        const int64_t totalSeconds = minutes.times60().plus(Fraction::of(1, 2)).floor();
        const int64_t hours = totalSeconds / 3600;
        const int64_t remainder = totalSeconds % 3600;
        const int64_t mins = remainder / 60;
        const int64_t secs = remainder % 60;
        moments.push_back(Overlap{minutes, std::format("{:02}:{:02}:{:02}", hours, mins, secs)});
    }
    return moments;
}

/**
 * Independent oracle: all-integer arithmetic in half degrees (hour hand 60 per hour + 1 per minute, minute
 * hand 12 per minute).
 */
static int32_t clockAngleByHalfDegrees(const std::optional<std::string>& time) {
    const std::array<int32_t, 2> hm = parse(time);
    int32_t gap = (hm[0] % 12) * 60 + hm[1] - hm[1] * 12;
    gap = gap < 0 ? -gap : gap;
    gap = std::min(gap, 720 - gap);
    return (gap + 1) / 2;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List<String>.toString form: [a, b, c]. */
static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

static Fraction mod360(const Fraction& value) {
    const Fraction turns = Fraction::of(value.floor() / 360);
    return value.minus(turns.times(Fraction::of(360)));
}

/** Angle between the hands at an exact time (minutes after midnight), for any rational time. */
static Fraction angleAt(const Fraction& minutesAfterMidnight) {
    const Fraction hourHand = mod360(minutesAfterMidnight.times(Fraction::of(1, 2)));
    const Fraction minuteHand = mod360(minutesAfterMidnight.times(Fraction::of(6)));
    const Fraction gap = hourHand.minus(minuteHand).abs();
    const Fraction other = Fraction::of(360).minus(gap);
    return gap.compareTo(other) <= 0 ? gap : other;
}

static std::vector<std::string> firstN(const std::vector<std::string>& values, size_t count) {
    return std::vector<std::string>(values.begin(), values.begin() + static_cast<std::ptrdiff_t>(std::min(count, values.size())));
}

int main() {
    const std::vector<std::string> times = {"12:00", "03:00", "06:00", "09:00", "12:30", "03:15", "00:01", "11:59",
                                            "06:30", "15:00", "23:59", "00:00", "02:20", "07:45"};
    const std::vector<int32_t> expected = {0, 90, 180, 90, 165, 8, 6, 6, 15, 90, 6, 0, 50, 38};
    int number = 0;
    for (size_t i = 0; i < times.size(); i++) {
        number++;
        const int32_t result = clockAngle(times[i]);
        check(number, result == expected[i], std::format("{} | Expected: {}, Got: {}", times[i], expected[i], result));
    }

    number++;
    check(number, exactAngle("03:15") == Fraction::of(15, 2) && exactAngle("12:01") == Fraction::of(11, 2),
          "exact angles: 3:15 is 7.5 degrees and 12:01 is 5.5 degrees (halves round up)");

    number++;
    std::vector<std::string> bad;
    for (int32_t hours = 0; hours < 24; hours++) {
        for (int32_t minutes = 0; minutes < 60; minutes++) {
            const std::string time = std::format("{:02}:{:02}", hours, minutes);
            const int32_t angle = clockAngle(time);
            if (angle != clockAngleByHalfDegrees(time) || !(0 <= angle && angle <= 180)
                    || !(exactAngle(time) == exactAngle(std::format("{:02}:{:02}", (hours + 12) % 24, minutes)))) {
                bad.push_back(time);
            }
        }
    }
    check(number, bad.empty(), std::format("all 1440 times match the half-degree integer oracle, stay within 0-180, and are "
                                           "the same 12 hours later | Bad: {}", fmt(firstN(bad, 3))));

    number++;
    std::vector<std::string> errors;
    const std::vector<std::optional<std::string>> badTimes = {"24:00", "12:60", "-1:30", "1230", "12:3x", "", "1:2:3",
                                                              std::nullopt};
    for (const std::optional<std::string>& badTime : badTimes) {
        try {
            clockAngle(badTime);
            errors.push_back(badTime.value_or("null"));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(number, errors.empty(), std::format("malformed or out-of-range times raise IllegalArgumentException (null "
                                              "included) | Accepted: {}", fmt(errors)));

    number++;
    const std::vector<Overlap> moments = timesHandsOverlap();
    std::vector<std::string> texts;
    for (const Overlap& moment : moments) {
        texts.push_back(moment.text);
    }
    const bool ok = moments.size() == 22 && firstN(texts, 4) == std::vector<std::string>{"00:00:00", "01:05:27", "02:10:55", "03:16:22"}
            && texts[11] == "12:00:00" && texts[21] == "22:54:33";
    check(number, ok, std::format("bonus: 22 overlaps a day, the second at 01:05:27, and noon is one of them | Got: {} ... {}",
                                  fmt(firstN(texts, 4)), texts[21]));

    number++;
    std::set<Fraction> momentSet;
    bool zeroAtAll = true;
    for (const Overlap& moment : moments) {
        momentSet.insert(moment.minutes);
        zeroAtAll = zeroAtAll && angleAt(moment.minutes) == Fraction::of(0);
    }
    bool nonzeroElsewhere = true;
    for (int32_t t = 0; t < 1440 * 4; t++) {
        const Fraction quarter = Fraction::of(t, 4);
        if (!momentSet.contains(quarter) && angleAt(quarter) == Fraction::of(0)) {
            nonzeroElsewhere = false;
        }
    }
    check(number, zeroAtAll && nonzeroElsewhere,
          "the angle is exactly 0 at each of the 22 times, and not at any other quarter-minute of the day");

    number++;
    std::set<Fraction> spacing;
    for (size_t i = 0; i < 21; i++) {
        spacing.insert(moments[i + 1].minutes.minus(moments[i].minutes));
    }
    check(number, spacing == std::set<Fraction>{Fraction::of(720, 11)}
                  && Fraction::of(1440).minus(moments[21].minutes) == Fraction::of(720, 11),
          "consecutive overlaps are exactly 720/11 minutes (65 5/11) apart, wrapping to midnight");

    return failures > 0 ? 1 : 0;
}
