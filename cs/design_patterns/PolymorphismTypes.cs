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

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_design_patterns_PolymorphismTypes;

public static class PolymorphismTypes
{
    // ---------------------------------------------------------------------------
    // 1. Ad-hoc polymorphism (overloading)
    //
    // One name, several *unrelated* implementations, chosen by the argument's
    // type. Nothing connects the implementations except the name; each type
    // gets behaviour written specifically for it, and unsupported types can
    // simply have none (or a default). (Python picks the implementation at run
    // time with functools.singledispatch; C# overloads are resolved by the
    // compiler from the static type, with Describe(object) as the default.)
    // ---------------------------------------------------------------------------

    public static string Describe(object? value)
    {
        return "something else: " + value;
    }

    public static string Describe(int value)
    {
        return "the integer " + value.ToString(CultureInfo.InvariantCulture);
    }

    public static string Describe(string value)
    {
        return "the string '" + value + "' of length " + value.Length.ToString(CultureInfo.InvariantCulture);
    }

    public static string Describe<T>(List<T> value)
    {
        return "a list of " + value.Count.ToString(CultureInfo.InvariantCulture) + " items";
    }

    // ---------------------------------------------------------------------------
    // 2. Parametric polymorphism (generics)
    //
    // ONE implementation that works identically for every type, because it
    // never inspects the element type -- the type is a parameter (T). First()
    // and Box below contain no type-specific code at all.
    // ---------------------------------------------------------------------------

    /// <summary>First element of the list (ArgumentOutOfRangeException when empty, like Python's IndexError).</summary>
    public static T First<T>(List<T> items)
    {
        return items[0];
    }

    public sealed class Box<T>
    {
        public readonly T Content;

        public Box(T content)
        {
            this.Content = content;
        }

        public Box<R> Map<R>(Func<T, R> fn)
        {
            return new Box<R>(fn(Content));
        }
    }

    // ---------------------------------------------------------------------------
    // 3. Subtype polymorphism (inheritance / interface polymorphism)
    //
    // Code written against a base type works with any subtype, and each
    // subtype supplies its own behaviour for the shared method; which one
    // runs is decided at run time by the object's actual class.
    // ---------------------------------------------------------------------------

    /// <summary>The base type only declares the interface: Speak() throws, like Python's NotImplementedError.</summary>
    public class Animal
    {
        public virtual string Speak()
        {
            throw new NotSupportedException("not implemented");
        }
    }

    public class Dog : Animal
    {
        public override string Speak()
        {
            return "Woof";
        }
    }

    public class Cat : Animal
    {
        public override string Speak()
        {
            return "Meow";
        }
    }

    public static List<string> Chorus(IEnumerable<Animal> animals)
    {
        List<string> sounds = new List<string>();
        foreach (Animal animal in animals)
        {
            sounds.Add(animal.Speak());
        }
        return sounds;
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

    private static string Fmt(IEnumerable<string> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        // Ad-hoc: different type -> different, independently written behaviour.
        List<string> results = new List<string>
        {
            PolymorphismTypes.Describe(7),
            PolymorphismTypes.Describe("hey"),
            PolymorphismTypes.Describe(new List<int> { 1, 2, 3 }),
            PolymorphismTypes.Describe(2.5)
        };
        List<string> expected = new List<string>
        {
            "the integer 7", "the string 'hey' of length 3", "a list of 3 items", "something else: 2.5"
        };
        Check(1, results.SequenceEqual(expected),
            "ad-hoc: overloading picks an implementation per type | Got: " + Fmt(results));

        // Parametric: the same method, unchanged, works for any element type and hands back exactly what it was given.
        object sentinel = new object();
        bool ok = PolymorphismTypes.First(new List<int> { 1, 2 }) == 1
            && PolymorphismTypes.First(new List<char> { 'x', 'y', 'z' }) == 'x'
            && PolymorphismTypes.First(new List<object?> { null, 1 }) == null
            && ReferenceEquals(PolymorphismTypes.First(new List<object> { sentinel }), sentinel);
        Check(2, ok, "parametric: First() is one implementation for ints, chars, null, arbitrary objects");

        PolymorphismTypes.Box<string> boxed = new PolymorphismTypes.Box<int>(3)
            .Map<int>(n => n * 2)
            .Map<string>(m => m.ToString(CultureInfo.InvariantCulture));
        ok = boxed.Content == "6"
            && new PolymorphismTypes.Box<List<int>>(new List<int> { 1 }).Map<int>(l => l.Count).Content == 1;
        Check(3, ok, "parametric: Box<T> holds and maps any type | Got: '" + boxed.Content + "'");

        // Subtype: one call site, behaviour decided by the runtime class.
        List<PolymorphismTypes.Animal> animals = new List<PolymorphismTypes.Animal>
        {
            new PolymorphismTypes.Dog(), new PolymorphismTypes.Cat(), new PolymorphismTypes.Dog()
        };
        List<string> sounds = PolymorphismTypes.Chorus(animals);
        Check(4, sounds.SequenceEqual(new List<string> { "Woof", "Meow", "Woof" }),
            "subtype: Chorus() works on any Animal | Got: " + Fmt(sounds));

        // Reflection substitute for Class.getMethod(..).getDeclaringClass().
        ok = animals.All(a => a is PolymorphismTypes.Animal)
            && typeof(PolymorphismTypes.Dog).GetMethod("Speak")!.DeclaringType
                != typeof(PolymorphismTypes.Cat).GetMethod("Speak")!.DeclaringType;
        Check(5, ok, "subtype: Dog and Cat are Animals with their own Speak()");

        try
        {
            new PolymorphismTypes.Animal().Speak();
            Check(6, false, "base class Speak() | Expected: NotSupportedException, Got: no exception");
        }
        catch (NotSupportedException)
        {
            Check(6, true, "the base type only declares the interface (Speak throws NotSupportedException)");
        }

        // Contrast: ad-hoc dispatch has no common supertype requirement, while subtype dispatch does. C# rejects a
        // non-Animal at compile time; a deliberately wrong cast shows the runtime failure.
        try
        {
            List<object> plain = new List<object> { new object() };
            PolymorphismTypes.Chorus((List<PolymorphismTypes.Animal>)(object)plain);
            Check(7, false, "non-Animal passed to Chorus | Expected: InvalidCastException, Got: no exception");
        }
        catch (InvalidCastException)
        {
            Check(7, true, "subtype polymorphism needs the shared interface; ad-hoc (Describe) accepted any type");
        }

        return failures > 0 ? 1 : 0;
    }
}
