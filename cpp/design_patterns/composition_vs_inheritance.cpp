/*
 * This problem was asked by Google.
 *
 * Explain the difference between composition and inheritance. In which cases would you use each?
 *
 * This is a conceptual question, so the "solution" is the explanation below plus runnable
 * examples whose behaviour the tests check.
 *
 * THE EXPLANATION
 * Inheritance models "is-a": a subclass IS a more specific kind of its parent, gets
 * all of the parent's behaviour for free and can override parts of it. A Dog is an
 * Animal.
 * Composition models "has-a" (or "uses-a"): an object is built from other objects
 * and delegates work to them. A Car has an Engine; a Duck has a way of flying.
 *
 * Trade-offs
 *   - Inheritance is fixed at class-definition time, couples the subclass tightly to
 *     its parent's internals (change the parent and every child may break: the
 *     "fragile base class" problem), and a single hierarchy cannot express several
 *     independent variations without an explosion of classes.
 *   - Composition is chosen at run time (parts can be swapped), couples objects only
 *     through small interfaces, and combines freely: N behaviours x M behaviours
 *     need N + M classes, not N x M.
 *
 * When to use which
 *   - Use inheritance when the relationship is a true, stable "is-a" that honours
 *     the parent's contract everywhere (Liskov substitution), you want polymorphism
 *     through a shared type, and the parent was designed to be extended.
 *   - Use composition when you just want to reuse behaviour, when behaviour must
 *     vary or change at run time, when there are several independent axes of
 *     variation, or when the "is-a" is doubtful. The common advice is "favour
 *     composition over inheritance", keeping inheritance for shallow, genuine
 *     taxonomies and interfaces.
 *
 * THE EXAMPLES
 * 1. Inheritance done right: Shape -> Circle / Square sharing a described() method.
 * 2. Inheritance going wrong: a Penguin that "is a" FlyingBird must refuse to fly.
 * 3. Composition: a Duck that HAS a flying behaviour and a quacking behaviour, which
 *    can be swapped while the program runs.
 */

#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <memory>
#include <numbers>
#include <set>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <typeindex>
#include <typeinfo>
#include <utility>
#include <vector>

/** Java's UnsupportedOperationException. */
struct UnsupportedOperationException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

// --- 1. Inheritance: a genuine, stable "is-a" ---

/**
 * The parent declares the contract that every child must fulfil (area) and shares described().
 * Java's getClass().getSimpleName() is replaced by the virtual simpleName(), which each child overrides.
 */
class Shape {
public:
    virtual ~Shape() = default;

    virtual double area() const = 0;
    virtual std::string simpleName() const = 0;

    std::string described() const {
        return std::format("{} with area {:.2f}", simpleName(), area());
    }
};

class Circle : public Shape {
public:
    explicit Circle(double radius) : radius_(radius) {}

    double area() const override {
        return std::numbers::pi * radius_ * radius_;
    }

    std::string simpleName() const override { return "Circle"; }

private:
    double radius_;
};

class Square : public Shape {
public:
    explicit Square(double side) : side_(side) {}

    double area() const override {
        return side_ * side_;
    }

    std::string simpleName() const override { return "Square"; }

private:
    double side_;
};

// --- 2. Inheritance used for reuse breaks the contract ---

class FlyingBird {
public:
    virtual ~FlyingBird() = default;

    virtual std::string fly() const {
        return "flap flap";
    }
};

class Penguin : public FlyingBird {
public:
    std::string fly() const override {
        // violates what callers expect of a FlyingBird
        throw UnsupportedOperationException("penguins cannot fly");
    }
};

// --- 3. Composition: behaviours are parts that can be chosen and swapped ---

class FlyBehavior {
public:
    virtual ~FlyBehavior() = default;
    virtual std::string fly() const = 0;
};

class SoundBehavior {
public:
    virtual ~SoundBehavior() = default;
    virtual std::string sound() const = 0;
};

class FlyWithWings : public FlyBehavior {
public:
    std::string fly() const override { return "flap flap"; }
};

class CannotFly : public FlyBehavior {
public:
    std::string fly() const override { return "stays on the ground"; }
};

class Quack : public SoundBehavior {
public:
    std::string sound() const override { return "quack"; }
};

class Squeak : public SoundBehavior {
public:
    std::string sound() const override { return "squeak"; }
};

class Duck {
public:
    Duck(std::string name, std::unique_ptr<FlyBehavior> flying, std::unique_ptr<SoundBehavior> sound)
        : name_(std::move(name)), flying_(std::move(flying)), noise_(std::move(sound)) {}

    void setFlying(std::unique_ptr<FlyBehavior> flying) {
        flying_ = std::move(flying);
    }

    const FlyBehavior& getFlying() const { return *flying_; }

    const SoundBehavior& getNoise() const { return *noise_; }

    std::string perform() const {
        return name_ + ": " + flying_->fly() + ", " + noise_->sound();
    }

private:
    std::string name_;
    std::unique_ptr<FlyBehavior> flying_;
    std::unique_ptr<SoundBehavior> noise_;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString for strings: [a, b, c]. */
static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

int main() {
    std::vector<std::unique_ptr<Shape>> shapes;
    shapes.push_back(std::make_unique<Circle>(1));
    shapes.push_back(std::make_unique<Square>(2));
    std::vector<std::string> described;
    for (const auto& shape : shapes) {
        described.push_back(shape->described());
    }
    check(1, described == std::vector<std::string>{"Circle with area 3.14", "Square with area 4.00"},
          "inheritance: Circle and Square are Shapes and reuse described() | Got: " + fmt(described));

    // Python instantiates Shape and sees NotImplementedError; in C++ the pure virtual area() makes the compiler
    // enforce the same contract. Java's reflection check becomes compile-time/type-trait checks: Shape is abstract
    // (so it cannot be default-constructed), and its concrete children are not abstract.
    static_assert(std::is_abstract_v<Shape>, "Shape must be abstract");
    static_assert(!std::is_default_constructible_v<Shape>, "an abstract class cannot be instantiated");
    static_assert(!std::is_abstract_v<Circle> && !std::is_abstract_v<Square>, "children fulfil the contract");
    bool ok = std::is_abstract_v<Shape> && !std::is_default_constructible_v<Shape>
              && !std::is_abstract_v<Circle> && !std::is_abstract_v<Square>;
    check(2, ok, "the parent declares the contract that every child must fulfil (Shape is abstract, area() is abstract)");

    std::vector<std::unique_ptr<FlyingBird>> birds;
    birds.push_back(std::make_unique<FlyingBird>());
    birds.push_back(std::make_unique<Penguin>());
    try {
        std::vector<std::string> results;
        for (const auto& bird : birds) {
            results.push_back(bird->fly());
        }
        ok = false;
    } catch (const UnsupportedOperationException&) {
        ok = true;
    }
    check(3, ok, "a wrong 'is-a': code that works for every FlyingBird breaks on Penguin (Liskov substitution violated)");

    Duck mallard("mallard", std::make_unique<FlyWithWings>(), std::make_unique<Quack>());
    Duck rubber("rubber duck", std::make_unique<CannotFly>(), std::make_unique<Squeak>());
    check(4, mallard.perform() == "mallard: flap flap, quack"
                 && rubber.perform() == "rubber duck: stays on the ground, squeak",
          "composition: two ducks built from different parts, no class per combination");

    mallard.setFlying(std::make_unique<CannotFly>());
    check(5, mallard.perform() == "mallard: stays on the ground, quack",
          "composition: a behaviour is swapped at run time (an injured mallard), impossible with a fixed subclass");

    const std::vector<std::function<std::unique_ptr<FlyBehavior>()>> flyers = {
        [] { return std::make_unique<FlyWithWings>(); },
        [] { return std::make_unique<CannotFly>(); },
    };
    const std::vector<std::function<std::unique_ptr<SoundBehavior>()>> voices = {
        [] { return std::make_unique<Quack>(); },
        [] { return std::make_unique<Squeak>(); },
    };
    std::vector<Duck> ducks;
    for (std::size_t i = 0; i < flyers.size(); ++i) {
        for (std::size_t j = 0; j < voices.size(); ++j) {
            ducks.emplace_back("d" + std::to_string(i) + std::to_string(j), flyers[i](), voices[j]());
        }
    }
    std::set<std::pair<std::type_index, std::type_index>> combinations;
    for (const Duck& duck : ducks) {
        const FlyBehavior& flying = duck.getFlying();
        const SoundBehavior& noise = duck.getNoise();
        combinations.emplace(std::type_index(typeid(flying)), std::type_index(typeid(noise)));
    }
    const std::size_t parts = flyers.size() + voices.size();
    check(6, parts == 4 && combinations.size() == 4,
          "2 flying parts x 2 sound parts: 4 classes cover all 4 combinations (with inheritance it would be 1 "
          "class per combination, and the gap grows multiplicatively)");

    return failures > 0 ? 1 : 0;
}
