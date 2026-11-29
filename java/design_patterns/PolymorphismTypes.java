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

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.function.Function;

public final class PolymorphismTypes {

    private PolymorphismTypes() {
    }

    // ---------------------------------------------------------------------------
    // 1. Ad-hoc polymorphism (overloading)
    //
    // One name, several *unrelated* implementations, chosen by the argument's
    // type. Nothing connects the implementations except the name; each type
    // gets behaviour written specifically for it, and unsupported types can
    // simply have none (or a default). (Python picks the implementation at run
    // time with functools.singledispatch; Java overloads are resolved by the
    // compiler from the static type, with describe(Object) as the default.)
    // ---------------------------------------------------------------------------

    public static String describe(Object value) {
        return "something else: " + value;
    }

    public static String describe(int value) {
        return "the integer " + value;
    }

    public static String describe(String value) {
        return "the string '" + value + "' of length " + value.length();
    }

    public static String describe(List<?> value) {
        return "a list of " + value.size() + " items";
    }

    // ---------------------------------------------------------------------------
    // 2. Parametric polymorphism (generics)
    //
    // ONE implementation that works identically for every type, because it
    // never inspects the element type -- the type is a parameter (T). first()
    // and Box below contain no type-specific code at all.
    // ---------------------------------------------------------------------------

    /** First element of the list (IndexOutOfBoundsException when empty, like Python's IndexError). */
    public static <T> T first(List<T> items) {
        return items.get(0);
    }

    public static final class Box<T> {
        public final T content;

        public Box(T content) {
            this.content = content;
        }

        public <R> Box<R> map(Function<? super T, ? extends R> fn) {
            return new Box<>(fn.apply(content));
        }
    }

    // ---------------------------------------------------------------------------
    // 3. Subtype polymorphism (inheritance / interface polymorphism)
    //
    // Code written against a base type works with any subtype, and each
    // subtype supplies its own behaviour for the shared method; which one
    // runs is decided at run time by the object's actual class.
    // ---------------------------------------------------------------------------

    /** The base type only declares the interface: speak() throws, like Python's NotImplementedError. */
    public static class Animal {
        public String speak() {
            throw new UnsupportedOperationException("not implemented");
        }
    }

    public static class Dog extends Animal {
        @Override
        public String speak() {
            return "Woof";
        }
    }

    public static class Cat extends Animal {
        @Override
        public String speak() {
            return "Meow";
        }
    }

    public static List<String> chorus(List<? extends Animal> animals) {
        List<String> sounds = new ArrayList<>();
        for (Animal animal : animals) {
            sounds.add(animal.speak());
        }
        return sounds;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    @SuppressWarnings("unchecked")
    public static void main(String[] args) throws NoSuchMethodException {
        // Ad-hoc: different type -> different, independently written behaviour.
        List<String> results = List.of(describe(7), describe("hey"), describe(List.of(1, 2, 3)), describe(2.5));
        List<String> expected = List.of("the integer 7", "the string 'hey' of length 3", "a list of 3 items",
                "something else: 2.5");
        check(1, results.equals(expected), "ad-hoc: overloading picks an implementation per type | Got: " + results);

        // Parametric: the same method, unchanged, works for any element type and hands back exactly what it was given.
        Object sentinel = new Object();
        boolean ok = first(List.of(1, 2)) == 1 && first(List.of('x', 'y', 'z')) == 'x'
                && first(Arrays.asList(null, 1)) == null && first(List.of(sentinel)) == sentinel;
        check(2, ok, "parametric: first() is one implementation for ints, chars, null, arbitrary objects");

        Box<String> boxed = new Box<>(3).map(n -> n * 2).map(String::valueOf);
        ok = boxed.content.equals("6") && new Box<>(List.of(1)).map(List::size).content == 1;
        check(3, ok, "parametric: Box<T> holds and maps any type | Got: '" + boxed.content + "'");

        // Subtype: one call site, behaviour decided by the runtime class.
        List<Animal> animals = List.of(new Dog(), new Cat(), new Dog());
        List<String> sounds = chorus(animals);
        check(4, sounds.equals(List.of("Woof", "Meow", "Woof")), "subtype: chorus() works on any Animal | Got: " + sounds);

        ok = animals.stream().allMatch(a -> a instanceof Animal)
                && Dog.class.getMethod("speak").getDeclaringClass() != Cat.class.getMethod("speak").getDeclaringClass();
        check(5, ok, "subtype: Dog and Cat are Animals with their own speak()");

        try {
            new Animal().speak();
            check(6, false, "base class speak() | Expected: UnsupportedOperationException, Got: no exception");
        } catch (UnsupportedOperationException e) {
            check(6, true, "the base type only declares the interface (speak throws UnsupportedOperationException)");
        }

        // Contrast: ad-hoc dispatch has no common supertype requirement, while subtype dispatch does. Java rejects a
        // non-Animal at compile time; a deliberately polluted generic list shows the runtime failure.
        try {
            List<Object> plain = List.of(new Object());
            chorus((List<Animal>) (List<?>) plain);
            check(7, false, "non-Animal passed to chorus | Expected: ClassCastException, Got: no exception");
        } catch (ClassCastException e) {
            check(7, true, "subtype polymorphism needs the shared interface; ad-hoc (describe) accepted any type");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
