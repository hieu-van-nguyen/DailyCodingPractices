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

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_design_patterns_CompositionVsInheritance;

public static class CompositionVsInheritance
{
    // --- 1. Inheritance: a genuine, stable "is-a" ---

    /// <summary>The parent declares the contract that every child must fulfil (Area) and shares Described().</summary>
    public abstract class Shape
    {
        public abstract double Area();

        public string Described()
        {
            return string.Format(CultureInfo.InvariantCulture, "{0} with area {1}", GetType().Name,
                    Area().ToString("F2", CultureInfo.InvariantCulture));
        }
    }

    public class Circle : Shape
    {
        private readonly double radius;

        public Circle(double radius)
        {
            this.radius = radius;
        }

        public override double Area()
        {
            return Math.PI * radius * radius;
        }
    }

    public class Square : Shape
    {
        private readonly double side;

        public Square(double side)
        {
            this.side = side;
        }

        public override double Area()
        {
            return side * side;
        }
    }

    // --- 2. Inheritance used for reuse breaks the contract ---

    public class FlyingBird
    {
        public virtual string Fly()
        {
            return "flap flap";
        }
    }

    public class Penguin : FlyingBird
    {
        public override string Fly()
        {
            // violates what callers expect of a FlyingBird
            throw new NotSupportedException("penguins cannot fly");
        }
    }

    // --- 3. Composition: behaviours are parts that can be chosen and swapped ---

    public interface FlyBehavior
    {
        string Fly();
    }

    public interface SoundBehavior
    {
        string Sound();
    }

    public class FlyWithWings : FlyBehavior
    {
        public string Fly()
        {
            return "flap flap";
        }
    }

    public class CannotFly : FlyBehavior
    {
        public string Fly()
        {
            return "stays on the ground";
        }
    }

    public class Quack : SoundBehavior
    {
        public string Sound()
        {
            return "quack";
        }
    }

    public class Squeak : SoundBehavior
    {
        public string Sound()
        {
            return "squeak";
        }
    }

    public class Duck
    {
        private readonly string name;
        private FlyBehavior flying;
        private readonly SoundBehavior noise;

        public Duck(string name, FlyBehavior flying, SoundBehavior sound)
        {
            this.name = name;
            this.flying = flying;
            this.noise = sound;
        }

        public void SetFlying(FlyBehavior flying)
        {
            this.flying = flying;
        }

        public FlyBehavior GetFlying()
        {
            return flying;
        }

        public SoundBehavior GetNoise()
        {
            return noise;
        }

        public string Perform()
        {
            return name + ": " + flying.Fly() + ", " + noise.Sound();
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<CompositionVsInheritance.Shape> shapes = new List<CompositionVsInheritance.Shape>
        {
            new CompositionVsInheritance.Circle(1),
            new CompositionVsInheritance.Square(2),
        };
        List<string> described = new List<string>();
        foreach (CompositionVsInheritance.Shape shape in shapes)
        {
            described.Add(shape.Described());
        }
        string describedText = "[" + string.Join(", ", described) + "]";
        Check(1, described.SequenceEqual(new List<string> { "Circle with area 3.14", "Square with area 4.00" }),
                "inheritance: Circle and Square are Shapes and reuse described() | Got: " + describedText);

        // Python instantiates Shape and sees NotImplementedError; in C# the abstract modifier makes the compiler
        // enforce the same contract, which is checked here through reflection (typeof(...).IsAbstract).
        bool ok;
        try
        {
            ok = typeof(CompositionVsInheritance.Shape).IsAbstract
                    && typeof(CompositionVsInheritance.Shape).GetMethod("Area")!.IsAbstract;
            Activator.CreateInstance(typeof(CompositionVsInheritance.Shape));
            ok = false;
        }
        catch (MemberAccessException)
        {
            // expected: abstract classes cannot be instantiated
        }
        Check(2, ok, "the parent declares the contract that every child must fulfil (Shape is abstract, area() is abstract)");

        List<CompositionVsInheritance.FlyingBird> birds = new List<CompositionVsInheritance.FlyingBird>
        {
            new CompositionVsInheritance.FlyingBird(),
            new CompositionVsInheritance.Penguin(),
        };
        try
        {
            List<string> results = new List<string>();
            foreach (CompositionVsInheritance.FlyingBird bird in birds)
            {
                results.Add(bird.Fly());
            }
            ok = false;
        }
        catch (NotSupportedException)
        {
            ok = true;
        }
        Check(3, ok, "a wrong 'is-a': code that works for every FlyingBird breaks on Penguin (Liskov substitution violated)");

        CompositionVsInheritance.Duck mallard = new CompositionVsInheritance.Duck(
                "mallard", new CompositionVsInheritance.FlyWithWings(), new CompositionVsInheritance.Quack());
        CompositionVsInheritance.Duck rubber = new CompositionVsInheritance.Duck(
                "rubber duck", new CompositionVsInheritance.CannotFly(), new CompositionVsInheritance.Squeak());
        Check(4, mallard.Perform() == "mallard: flap flap, quack"
                        && rubber.Perform() == "rubber duck: stays on the ground, squeak",
                "composition: two ducks built from different parts, no class per combination");

        mallard.SetFlying(new CompositionVsInheritance.CannotFly());
        Check(5, mallard.Perform() == "mallard: stays on the ground, quack",
                "composition: a behaviour is swapped at run time (an injured mallard), impossible with a fixed subclass");

        List<Func<CompositionVsInheritance.FlyBehavior>> flyers = new List<Func<CompositionVsInheritance.FlyBehavior>>
        {
            () => new CompositionVsInheritance.FlyWithWings(),
            () => new CompositionVsInheritance.CannotFly(),
        };
        List<Func<CompositionVsInheritance.SoundBehavior>> voices = new List<Func<CompositionVsInheritance.SoundBehavior>>
        {
            () => new CompositionVsInheritance.Quack(),
            () => new CompositionVsInheritance.Squeak(),
        };
        List<CompositionVsInheritance.Duck> ducks = new List<CompositionVsInheritance.Duck>();
        for (int i = 0; i < flyers.Count; i++)
        {
            for (int j = 0; j < voices.Count; j++)
            {
                ducks.Add(new CompositionVsInheritance.Duck("d" + i + j, flyers[i](), voices[j]()));
            }
        }
        HashSet<(Type, Type)> combinations = new HashSet<(Type, Type)>();
        foreach (CompositionVsInheritance.Duck duck in ducks)
        {
            combinations.Add((duck.GetFlying().GetType(), duck.GetNoise().GetType()));
        }
        int parts = flyers.Count + voices.Count;
        Check(6, parts == 4 && combinations.Count == 4,
                "2 flying parts x 2 sound parts: 4 classes cover all 4 combinations (with inheritance it would be 1 "
                        + "class per combination, and the gap grows multiplicatively)");

        return failures > 0 ? 1 : 0;
    }
}
