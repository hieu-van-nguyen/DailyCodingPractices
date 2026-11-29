/*
 * This problem was asked by Jane Street.
 *
 * The United States uses the imperial system of weights and measures, which
 * means that there are many different, seemingly arbitrary units to measure
 * distance. There are 12 inches in a foot, 3 feet in a yard, 22 yards in a
 * chain, and so on.
 *
 * Create a data structure that can efficiently convert a certain quantity of
 * one unit to the correct amount of any other unit. You should also allow for
 * additional units to be added to the system.
 */

import java.math.BigInteger;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Random;
import java.util.Set;
import java.util.TreeSet;

/**
 * Converts between units that are related by fixed ratios, with units added one relationship at a time:
 * addRelation("foot", 12, "inch") records that 1 foot = 12 inch.
 *
 * <p>Structure: a weighted union-find forest. Every unit points to a parent and stores {@code ratio}, the number
 * of PARENT units in one of itself. Units in the same family share a root, and the product of ratios along a
 * unit's path to the root says how many roots equal one of it. A conversion is then just two such products
 * divided: quantity * (from -> root) / (to -> root). Path compression flattens the paths as they are traversed, so
 * repeated conversions are close to O(1) (amortised O(alpha(n)), without having to search a graph for a route
 * each time).
 *
 * <p>Everything is kept as exact {@link Fraction}s, so converting 1 mile to inches and back returns exactly 1,
 * with no floating point drift. Adding a relationship that joins two existing families merges them; one that
 * contradicts what is already known (for example 1 foot = 13 inch) throws {@link IllegalArgumentException}, as
 * does a non-positive ratio. An unknown unit throws {@link NoSuchElementException}.
 */
public class UnitConverter {

    /**
     * Exact rational number (BigInteger numerator / positive denominator, always in lowest terms); it plays the
     * role of Python's {@code fractions.Fraction}.
     */
    public static final class Fraction implements Comparable<Fraction> {
        public static final Fraction ZERO = new Fraction(BigInteger.ZERO, BigInteger.ONE);
        public static final Fraction ONE = new Fraction(BigInteger.ONE, BigInteger.ONE);

        private final BigInteger num;
        private final BigInteger den;

        private Fraction(BigInteger numerator, BigInteger denominator) {
            BigInteger n = numerator;
            BigInteger d = denominator;
            if (d.signum() < 0) {
                n = n.negate();
                d = d.negate();
            }
            BigInteger g = n.gcd(d);
            if (g.signum() != 0 && !g.equals(BigInteger.ONE)) {
                n = n.divide(g);
                d = d.divide(g);
            }
            this.num = n;
            this.den = d;
        }

        /** Builds numerator / denominator; a zero denominator throws {@link ArithmeticException}. */
        public static Fraction of(long numerator, long denominator) {
            if (denominator == 0) {
                throw new ArithmeticException("zero denominator");
            }
            return new Fraction(BigInteger.valueOf(numerator), BigInteger.valueOf(denominator));
        }

        public static Fraction of(long value) {
            return new Fraction(BigInteger.valueOf(value), BigInteger.ONE);
        }

        public static Fraction of(BigInteger value) {
            return new Fraction(value, BigInteger.ONE);
        }

        public Fraction multiply(Fraction other) {
            return new Fraction(num.multiply(other.num), den.multiply(other.den));
        }

        /** A zero divisor throws {@link ArithmeticException}. */
        public Fraction divide(Fraction other) {
            if (other.num.signum() == 0) {
                throw new ArithmeticException("division by zero");
            }
            return new Fraction(num.multiply(other.den), den.multiply(other.num));
        }

        public int signum() {
            return num.signum();
        }

        @Override
        public int compareTo(Fraction other) {
            return num.multiply(other.den).compareTo(other.num.multiply(den));
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Fraction && num.equals(((Fraction) o).num) && den.equals(((Fraction) o).den);
        }

        @Override
        public int hashCode() {
            return 31 * num.hashCode() + den.hashCode();
        }

        @Override
        public String toString() {
            return den.equals(BigInteger.ONE) ? num.toString() : num + "/" + den;
        }
    }

    private final Map<String, String> parent = new HashMap<>();
    private final Map<String, Fraction> ratio = new HashMap<>();    // how many of the parent unit equal ONE of this unit

    public boolean contains(String unit) {
        return parent.containsKey(unit);
    }

    /** All known units in sorted order. */
    public List<String> units() {
        return new ArrayList<>(new TreeSet<>(parent.keySet()));
    }

    /** Adds a unit with no relationships yet (it can only convert to itself until related to another). */
    public void addUnit(String unit) {
        if (!parent.containsKey(unit)) {
            parent.put(unit, unit);
            ratio.put(unit, Fraction.ONE);
        }
    }

    /** Returns the root of the unit's family and flattens the path (iteratively, so very long chains are fine). */
    private String find(String unit) {
        if (!parent.containsKey(unit)) {
            throw new NoSuchElementException("unknown unit '" + unit + "'");
        }
        List<String> path = new ArrayList<>();
        String current = unit;
        while (!parent.get(current).equals(current)) {
            path.add(current);
            current = parent.get(current);
        }
        String root = current;
        Fraction running = Fraction.ONE;
        for (int i = path.size() - 1; i >= 0; i--) {                // from the node nearest the root outward
            String node = path.get(i);
            running = running.multiply(ratio.get(node));
            ratio.put(node, running);
            parent.put(node, root);
        }
        return root;
    }

    /** The unit's root and how many roots equal one of that unit. */
    private record RootRatio(String root, Fraction inRoots) {
    }

    private RootRatio toRoot(String unit) {
        String root = find(unit);
        return new RootRatio(root, unit.equals(root) ? Fraction.ONE : ratio.get(unit));
    }

    public void addRelation(String unit, long amount, String other) {
        addRelation(unit, Fraction.of(amount), other);
    }

    /** Records that 1 {@code unit} = {@code amount} {@code other}. Either unit may be new. */
    public void addRelation(String unit, Fraction amount, String other) {
        if (amount.signum() <= 0) {
            throw new IllegalArgumentException("the ratio must be positive");
        }
        addUnit(unit);
        addUnit(other);
        RootRatio u = toRoot(unit);
        RootRatio o = toRoot(other);
        if (u.root().equals(o.root())) {
            if (!u.inRoots().equals(amount.multiply(o.inRoots()))) {
                throw new IllegalArgumentException("1 " + unit + " = " + amount + " " + other
                        + " contradicts the ratios already known");
            }
            return;
        }
        // Attach unit's root under other's root. One unit root equals (amount * otherInRoots / unitInRoots) other roots.
        parent.put(u.root(), o.root());
        ratio.put(u.root(), amount.multiply(o.inRoots()).divide(u.inRoots()));
    }

    public Fraction convert(long quantity, String fromUnit, String toUnit) {
        return convert(Fraction.of(quantity), fromUnit, toUnit);
    }

    /**
     * {@code quantity} of {@code fromUnit} expressed in {@code toUnit}, as an exact Fraction.
     * {@link NoSuchElementException} if a unit is unknown; {@link IllegalArgumentException} if the two units are
     * not related (for example a length and a weight).
     */
    public Fraction convert(Fraction quantity, String fromUnit, String toUnit) {
        RootRatio from = toRoot(fromUnit);
        RootRatio to = toRoot(toUnit);
        if (!from.root().equals(to.root())) {
            throw new IllegalArgumentException("'" + fromUnit + "' and '" + toUnit + "' are not related");
        }
        return quantity.multiply(from.inRoots()).divide(to.inRoots());
    }

    /** The chain of units from the prompt, extended with furlongs and miles. */
    public static UnitConverter imperialLengths() {
        UnitConverter converter = new UnitConverter();
        converter.addRelation("foot", 12, "inch");
        converter.addRelation("yard", 3, "foot");
        converter.addRelation("chain", 22, "yard");
        converter.addRelation("furlong", 10, "chain");
        converter.addRelation("mile", 8, "furlong");
        return converter;
    }

    /** One raw relationship: 1 unit = amount other. */
    public record Relation(String unit, Fraction amount, String other) {
    }

    private record Edge(String to, Fraction factor) {
    }

    private record Step(String unit, Fraction value) {
    }

    /**
     * Independent oracle: keep the raw relations as a graph (1 a = r b gives the edge a -> b with factor r and
     * b -> a with 1/r) and multiply the factors along a path found by depth-first search.
     */
    public static Fraction convertBySearch(List<Relation> relations, Fraction quantity, String fromUnit, String toUnit) {
        Map<String, List<Edge>> graph = new HashMap<>();
        for (Relation r : relations) {
            graph.computeIfAbsent(r.unit(), k -> new ArrayList<>()).add(new Edge(r.other(), r.amount()));
            graph.computeIfAbsent(r.other(), k -> new ArrayList<>()).add(new Edge(r.unit(), Fraction.ONE.divide(r.amount())));
        }
        Deque<Step> stack = new ArrayDeque<>();
        stack.push(new Step(fromUnit, quantity));
        Set<String> seen = new HashSet<>();
        seen.add(fromUnit);
        while (!stack.isEmpty()) {
            Step step = stack.pop();
            if (step.unit().equals(toUnit)) {
                return step.value();
            }
            for (Edge edge : graph.getOrDefault(step.unit(), Collections.emptyList())) {
                if (seen.add(edge.to())) {
                    stack.push(new Step(edge.to(), step.value().multiply(edge.factor())));
                }
            }
        }
        throw new IllegalArgumentException("not related");
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static Fraction f(long n) {
        return Fraction.of(n);
    }

    private static Fraction f(long n, long d) {
        return Fraction.of(n, d);
    }

    public static void main(String[] args) {
        UnitConverter imperial = imperialLengths();
        check(1, imperial.convert(1, "foot", "inch").equals(f(12)) && imperial.convert(1, "yard", "foot").equals(f(3))
                && imperial.convert(1, "chain", "yard").equals(f(22)),
                "the prompt's relationships: 12 in/ft, 3 ft/yd, 22 yd/chain");
        check(2, imperial.convert(1, "mile", "inch").equals(f(63360)) && imperial.convert(1, "mile", "foot").equals(f(5280)),
                "chaining: a mile is 5280 feet and 63360 inches");
        check(3, imperial.convert(63360, "inch", "mile").equals(f(1)) && imperial.convert(5280, "foot", "mile").equals(f(1)),
                "the reverse direction is exact (no floating point drift)");
        check(4, imperial.convert(1, "inch", "chain").equals(f(1, 792)) && imperial.convert(3, "yard", "yard").equals(f(3)),
                "one inch is exactly 1/792 chain, and a unit converts to itself");

        imperial.addRelation("rod", f(11, 2), "yard");
        imperial.addRelation("league", 3, "mile");
        check(5, imperial.convert(4, "rod", "foot").equals(f(66)) && imperial.convert(1, "league", "foot").equals(f(15840))
                && imperial.convert(1, "chain", "rod").equals(f(4)),
                "units can be added later, by relating them to any unit already known (rod = 5.5 yd, league = 3 mi)");

        UnitConverter weights = new UnitConverter();
        weights.addRelation("pound", 16, "ounce");
        weights.addRelation("stone", 14, "pound");
        weights.addRelation("ton", 160, "stone");
        boolean ok = weights.convert(1, "ton", "ounce").equals(f(35840));
        boolean unrelated;
        try {
            weights.convert(1, "pound", "inch");
            unrelated = false;
        } catch (NoSuchElementException expected) {
            unrelated = true;
        }
        check(6, ok && unrelated, "weights work too, and an unknown unit throws NoSuchElementException");

        UnitConverter separate = new UnitConverter();
        separate.addRelation("foot", 12, "inch");
        separate.addRelation("pound", 16, "ounce");
        try {
            separate.convert(1, "foot", "ounce");
            unrelated = false;
        } catch (IllegalArgumentException expected) {
            unrelated = true;
        }
        separate.addRelation("hand", 4, "inch");
        ok = separate.convert(3, "foot", "hand").equals(f(9)) && unrelated;
        check(7, ok, "unrelated families throw IllegalArgumentException until a relationship links them (here the "
                + "families stay apart, then a new unit joins one)");

        UnitConverter merge = new UnitConverter();
        merge.addRelation("b", 2, "a");
        merge.addRelation("d", 3, "c");
        merge.addRelation("c", 5, "a");           // joins the two families: 1 c = 5 a, so 1 d = 15 a and 1 b = 2 a
        ok = merge.convert(1, "d", "b").equals(f(15, 2)) && merge.convert(1, "b", "d").equals(f(2, 15));
        check(8, ok, "a relationship between two existing families merges them (1 d = 7.5 b)");

        List<Runnable> badActions = new ArrayList<>();
        badActions.add(() -> imperial.addRelation("foot", 13, "inch"));
        badActions.add(() -> imperial.addRelation("inch", 2, "foot"));
        badActions.add(() -> imperial.addRelation("yard", 0, "foot"));
        badActions.add(() -> imperial.addRelation("yard", -3, "foot"));
        badActions.add(() -> imperial.addRelation("mile", 5000, "foot"));
        List<String> errors = new ArrayList<>();
        for (Runnable action : badActions) {
            try {
                action.run();
                errors.add("accepted");
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        ok = errors.isEmpty() && imperial.convert(1, "foot", "inch").equals(f(12))
                && imperial.convert(1, "mile", "foot").equals(f(5280));
        check(9, ok, "contradictory or non-positive relationships throw IllegalArgumentException and leave the "
                + "existing ratios intact");

        Random rng = new Random(136);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            int count = 2 + rng.nextInt(8);
            List<String> names = new ArrayList<>();
            Map<String, Fraction> value = new HashMap<>();          // each unit's hidden size
            for (int i = 0; i < count; i++) {
                names.add("u" + i);
                value.put("u" + i, f(1 + rng.nextInt(12), 1 + rng.nextInt(12)));
            }
            UnitConverter converter = new UnitConverter();
            List<Relation> relations = new ArrayList<>();
            List<String> order = new ArrayList<>(names);
            Collections.shuffle(order, rng);
            for (int index = 1; index < order.size(); index++) {
                String unit = order.get(index);
                String other = order.get(rng.nextInt(index));
                Fraction r = value.get(unit).divide(value.get(other));
                relations.add(new Relation(unit, r, other));
                converter.addRelation(unit, r, other);
            }
            for (int extra = 0; extra < 5; extra++) {               // extra, consistent relationships between known units
                int i = rng.nextInt(count);
                int j = (i + 1 + rng.nextInt(count - 1)) % count;
                String unit = names.get(i);
                String other = names.get(j);
                converter.addRelation(unit, value.get(unit).divide(value.get(other)), other);
            }
            for (int q = 0; q < 20; q++) {
                int i = rng.nextInt(count);
                int j = (i + 1 + rng.nextInt(count - 1)) % count;
                String a = names.get(i);
                String b = names.get(j);
                Fraction quantity = f(1 + rng.nextInt(50), 1 + rng.nextInt(7));
                Fraction got = converter.convert(quantity, a, b);
                if (!got.equals(convertBySearch(relations, quantity, a, b))
                        || !got.equals(quantity.multiply(value.get(a)).divide(value.get(b)))) {
                    bad.add(a + "->" + b);
                }
            }
        }
        check(10, bad.isEmpty(), "300 seeded random unit systems (added in random order, with consistent extras): "
                + "every conversion equals both a graph search and the hidden true ratio | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        UnitConverter chain = new UnitConverter();
        for (int i = 1; i < 20_000; i++) {
            chain.addRelation("u" + i, 2, "u" + (i - 1));
        }
        BigInteger power = BigInteger.TWO.pow(19999);
        ok = chain.convert(1, "u19999", "u0").equals(Fraction.of(power))
                && chain.convert(Fraction.of(power), "u0", "u19999").equals(f(1));
        check(11, ok, "a chain of 20000 units converts end to end (and the paths get compressed on the way)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
