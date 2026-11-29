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

import java.lang.reflect.Modifier;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.function.Supplier;

public final class CompositionVsInheritance {

    private CompositionVsInheritance() {
    }

    // --- 1. Inheritance: a genuine, stable "is-a" ---

    /** The parent declares the contract that every child must fulfil (area) and shares described(). */
    public abstract static class Shape {
        public abstract double area();

        public String described() {
            return String.format(Locale.ROOT, "%s with area %.2f", getClass().getSimpleName(), area());
        }
    }

    public static class Circle extends Shape {
        private final double radius;

        public Circle(double radius) {
            this.radius = radius;
        }

        @Override
        public double area() {
            return Math.PI * radius * radius;
        }
    }

    public static class Square extends Shape {
        private final double side;

        public Square(double side) {
            this.side = side;
        }

        @Override
        public double area() {
            return side * side;
        }
    }

    // --- 2. Inheritance used for reuse breaks the contract ---

    public static class FlyingBird {
        public String fly() {
            return "flap flap";
        }
    }

    public static class Penguin extends FlyingBird {
        @Override
        public String fly() {
            // violates what callers expect of a FlyingBird
            throw new UnsupportedOperationException("penguins cannot fly");
        }
    }

    // --- 3. Composition: behaviours are parts that can be chosen and swapped ---

    public interface FlyBehavior {
        String fly();
    }

    public interface SoundBehavior {
        String sound();
    }

    public static class FlyWithWings implements FlyBehavior {
        @Override
        public String fly() {
            return "flap flap";
        }
    }

    public static class CannotFly implements FlyBehavior {
        @Override
        public String fly() {
            return "stays on the ground";
        }
    }

    public static class Quack implements SoundBehavior {
        @Override
        public String sound() {
            return "quack";
        }
    }

    public static class Squeak implements SoundBehavior {
        @Override
        public String sound() {
            return "squeak";
        }
    }

    public static class Duck {
        private final String name;
        private FlyBehavior flying;
        private final SoundBehavior noise;

        public Duck(String name, FlyBehavior flying, SoundBehavior sound) {
            this.name = name;
            this.flying = flying;
            this.noise = sound;
        }

        public void setFlying(FlyBehavior flying) {
            this.flying = flying;
        }

        public FlyBehavior getFlying() {
            return flying;
        }

        public SoundBehavior getNoise() {
            return noise;
        }

        public String perform() {
            return name + ": " + flying.fly() + ", " + noise.sound();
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
        List<Shape> shapes = List.of(new Circle(1), new Square(2));
        List<String> described = new ArrayList<>();
        for (Shape shape : shapes) {
            described.add(shape.described());
        }
        check(1, described.equals(List.of("Circle with area 3.14", "Square with area 4.00")),
                "inheritance: Circle and Square are Shapes and reuse described() | Got: " + described);

        // Python instantiates Shape and sees NotImplementedError; in Java the abstract modifier makes the compiler
        // enforce the same contract, which is checked here through reflection.
        boolean ok;
        try {
            ok = Modifier.isAbstract(Shape.class.getModifiers())
                    && Modifier.isAbstract(Shape.class.getMethod("area").getModifiers());
            Shape.class.getDeclaredConstructor().newInstance();
            ok = false;
        } catch (InstantiationException expected) {
            // expected: abstract classes cannot be instantiated
            ok = true;
        } catch (ReflectiveOperationException unexpected) {
            ok = false;
        }
        check(2, ok, "the parent declares the contract that every child must fulfil (Shape is abstract, area() is abstract)");

        List<FlyingBird> birds = List.of(new FlyingBird(), new Penguin());
        try {
            List<String> results = new ArrayList<>();
            for (FlyingBird bird : birds) {
                results.add(bird.fly());
            }
            ok = false;
        } catch (UnsupportedOperationException expected) {
            ok = true;
        }
        check(3, ok, "a wrong 'is-a': code that works for every FlyingBird breaks on Penguin (Liskov substitution violated)");

        Duck mallard = new Duck("mallard", new FlyWithWings(), new Quack());
        Duck rubber = new Duck("rubber duck", new CannotFly(), new Squeak());
        check(4, mallard.perform().equals("mallard: flap flap, quack")
                        && rubber.perform().equals("rubber duck: stays on the ground, squeak"),
                "composition: two ducks built from different parts, no class per combination");

        mallard.setFlying(new CannotFly());
        check(5, mallard.perform().equals("mallard: stays on the ground, quack"),
                "composition: a behaviour is swapped at run time (an injured mallard), impossible with a fixed subclass");

        List<Supplier<FlyBehavior>> flyers = List.of(FlyWithWings::new, CannotFly::new);
        List<Supplier<SoundBehavior>> voices = List.of(Quack::new, Squeak::new);
        List<Duck> ducks = new ArrayList<>();
        for (int i = 0; i < flyers.size(); i++) {
            for (int j = 0; j < voices.size(); j++) {
                ducks.add(new Duck("d" + i + j, flyers.get(i).get(), voices.get(j).get()));
            }
        }
        Set<List<Class<?>>> combinations = new HashSet<>();
        for (Duck duck : ducks) {
            combinations.add(List.of(duck.getFlying().getClass(), duck.getNoise().getClass()));
        }
        int parts = flyers.size() + voices.size();
        check(6, parts == 4 && combinations.size() == 4,
                "2 flying parts x 2 sound parts: 4 classes cover all 4 combinations (with inheritance it would be 1 "
                        + "class per combination, and the gap grows multiplicatively)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
