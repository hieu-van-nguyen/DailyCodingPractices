/*
 * This problem was asked by Microsoft.
 *
 * Describe and give an example of each of the following types of
 * polymorphism:
 *
 * - Ad-hoc polymorphism
 * - Parametric polymorphism
 * - Subtype polymorphism
 *
 * This is a conceptual question, so the "solution" is three short, runnable
 * demonstrations whose behaviour the tests check -- the descriptions live
 * in each section's comment.
 */

#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <memory>
#include <optional>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <typeinfo>
#include <vector>

// Java's Object is the root of every class; a tiny polymorphic root lets the tests mimic Object-typed values.
struct Object {
    virtual ~Object() = default;
};

struct UnsupportedOperationException : std::logic_error {
    using std::logic_error::logic_error;
};

struct ClassCastException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

namespace {

/** Java's String.valueOf for a double: always shows a fractional part (2.0, 2.5). */
std::string javaString(double value) {
    std::string text = std::format("{}", value);
    if (text.find_first_of(".eEn") == std::string::npos) {
        text += ".0";
    }
    return text;
}

template <typename T>
std::string javaString(const T& value) {
    if constexpr (std::is_floating_point_v<T>) {
        return javaString(static_cast<double>(value));
    } else {
        return std::format("{}", value);
    }
}

}  // namespace

// ---------------------------------------------------------------------------
// 1. Ad-hoc polymorphism (overloading)
//
// One name, several *unrelated* implementations, chosen by the argument's
// type. Nothing connects the implementations except the name; each type
// gets behaviour written specifically for it, and unsupported types can
// simply have none (or a default). (Python picks the implementation at run
// time with functools.singledispatch; C++ overloads are resolved by the
// compiler from the static type, with the describe(const T&) template as
// the default, playing the role of Java's describe(Object).)
// ---------------------------------------------------------------------------

template <typename T>
std::string describe(const T& value) {
    return "something else: " + javaString(value);
}

std::string describe(int32_t value) {
    return "the integer " + std::to_string(value);
}

std::string describe(const std::string& value) {
    return "the string '" + value + "' of length " + std::to_string(value.size());
}

template <typename T>
std::string describe(const std::vector<T>& value) {
    return "a list of " + std::to_string(value.size()) + " items";
}

// ---------------------------------------------------------------------------
// 2. Parametric polymorphism (generics)
//
// ONE implementation that works identically for every type, because it
// never inspects the element type -- the type is a parameter (T). first()
// and Box below contain no type-specific code at all.
// ---------------------------------------------------------------------------

/** First element of the list (std::out_of_range when empty, like Python's IndexError). */
template <typename T>
const T& first(const std::vector<T>& items) {
    if (items.empty()) {
        throw std::out_of_range("Index 0 out of bounds for length 0");
    }
    return items[0];
}

template <typename T>
class Box {
public:
    T content;

    explicit Box(T value) : content(std::move(value)) {}

    template <typename Fn>
    auto map(Fn&& fn) const -> Box<std::decay_t<std::invoke_result_t<Fn, const T&>>> {
        return Box<std::decay_t<std::invoke_result_t<Fn, const T&>>>(std::invoke(std::forward<Fn>(fn), content));
    }
};

// ---------------------------------------------------------------------------
// 3. Subtype polymorphism (inheritance / interface polymorphism)
//
// Code written against a base type works with any subtype, and each
// subtype supplies its own behaviour for the shared method; which one
// runs is decided at run time by the object's actual class.
// ---------------------------------------------------------------------------

/** The base type only declares the interface: speak() throws, like Python's NotImplementedError. */
class Animal : public Object {
public:
    virtual std::string speak() const {
        throw UnsupportedOperationException("not implemented");
    }
};

class Dog : public Animal {
public:
    std::string speak() const override {
        return "Woof";
    }
};

class Cat : public Animal {
public:
    std::string speak() const override {
        return "Meow";
    }
};

/** Works on any range of (smart or raw) pointers to Animal subtypes. */
template <typename Range>
std::vector<std::string> chorus(const Range& animals) {
    std::vector<std::string> sounds;
    for (const auto& animal : animals) {
        const Animal& a = *animal;
        sounds.push_back(a.speak());
    }
    return sounds;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

/**
 * Java's erased generics let a List<Object> be passed as List<? extends Animal>, and the compiler-inserted cast
 * fails at run time. C++ has no erasure, so the same situation is an Object-typed list that is downcast to Animal
 * before chorus() uses it: dynamic_cast failure becomes ClassCastException.
 */
static std::vector<const Animal*> castToAnimals(const std::vector<const Object*>& plain) {
    std::vector<const Animal*> animals;
    for (const Object* item : plain) {
        const Animal* animal = dynamic_cast<const Animal*>(item);
        if (animal == nullptr) {
            throw ClassCastException("object cannot be cast to Animal");
        }
        animals.push_back(animal);
    }
    return animals;
}

// Reflection check of test 5 (Dog.class.getMethod("speak").getDeclaringClass() differs from Cat's): at compile
// time, each subclass declares its own speak(), so the member-function pointer types are distinct.
static_assert(!std::is_same_v<decltype(&Dog::speak), decltype(&Cat::speak)>,
              "Dog and Cat each declare their own speak()");

int main() {
    // Ad-hoc: different type -> different, independently written behaviour.
    std::vector<std::string> results = {describe(7), describe(std::string("hey")),
                                        describe(std::vector<int32_t>{1, 2, 3}), describe(2.5)};
    std::vector<std::string> expected = {"the integer 7", "the string 'hey' of length 3", "a list of 3 items",
                                         "something else: 2.5"};
    check(1, results == expected, "ad-hoc: overloading picks an implementation per type | Got: " + fmt(results));

    // Parametric: the same method, unchanged, works for any element type and hands back exactly what it was given.
    Object sentinel;
    const Object* sentinelPtr = &sentinel;
    std::vector<int32_t> ints = {1, 2};
    std::vector<char> chars = {'x', 'y', 'z'};
    std::vector<std::optional<int32_t>> withNull = {std::nullopt, 1};
    std::vector<const Object*> objects = {sentinelPtr};
    bool ok = first(ints) == 1 && first(chars) == 'x' && first(withNull) == std::nullopt
              && first(objects) == sentinelPtr;
    check(2, ok, "parametric: first() is one implementation for ints, chars, null, arbitrary objects");

    Box<std::string> boxed = Box<int32_t>(3)
                                 .map([](int32_t n) { return n * 2; })
                                 .map([](int32_t n) { return std::to_string(n); });
    ok = boxed.content == "6" && Box<std::vector<int32_t>>(std::vector<int32_t>{1})
                                         .map([](const std::vector<int32_t>& v) { return v.size(); })
                                         .content == 1;
    check(3, ok, "parametric: Box<T> holds and maps any type | Got: '" + boxed.content + "'");

    // Subtype: one call site, behaviour decided by the runtime class.
    std::vector<std::unique_ptr<Animal>> animals;
    animals.push_back(std::make_unique<Dog>());
    animals.push_back(std::make_unique<Cat>());
    animals.push_back(std::make_unique<Dog>());
    std::vector<std::string> sounds = chorus(animals);
    check(4, sounds == std::vector<std::string>{"Woof", "Meow", "Woof"},
          "subtype: chorus() works on any Animal | Got: " + fmt(sounds));

    ok = true;
    for (const auto& a : animals) {
        ok = ok && dynamic_cast<const Animal*>(a.get()) != nullptr;
    }
    ok = ok && typeid(Dog) != typeid(Cat) && Dog().speak() != Cat().speak();
    check(5, ok, "subtype: Dog and Cat are Animals with their own speak()");

    try {
        Animal().speak();
        check(6, false, "base class speak() | Expected: UnsupportedOperationException, Got: no exception");
    } catch (const UnsupportedOperationException&) {
        check(6, true, "the base type only declares the interface (speak throws UnsupportedOperationException)");
    }

    // Contrast: ad-hoc dispatch has no common supertype requirement, while subtype dispatch does. C++ rejects a
    // non-Animal at compile time; a deliberately Object-typed list shows the runtime failure.
    try {
        std::vector<const Object*> plain = {sentinelPtr};
        chorus(castToAnimals(plain));
        check(7, false, "non-Animal passed to chorus | Expected: ClassCastException, Got: no exception");
    } catch (const ClassCastException&) {
        check(7, true, "subtype polymorphism needs the shared interface; ad-hoc (describe) accepted any type");
    }

    return failures > 0 ? 1 : 0;
}
