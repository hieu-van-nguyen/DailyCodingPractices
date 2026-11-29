"""
This problem was asked by Jane Street.

The United States uses the imperial system of weights and measures, which
means that there are many different, seemingly arbitrary units to measure
distance. There are 12 inches in a foot, 3 feet in a yard, 22 yards in a
chain, and so on.

Create a data structure that can efficiently convert a certain quantity of
one unit to the correct amount of any other unit. You should also allow for
additional units to be added to the system.
"""

from fractions import Fraction


class UnitConverter:
    """
    Converts between units that are related by fixed ratios, with units
    added one relationship at a time: add_relation("foot", 12, "inch")
    records that 1 foot = 12 inch.

    Structure: a weighted union-find forest. Every unit points to a parent
    and stores `ratio`, the number of PARENT units in one of itself. Units
    in the same family share a root, and the product of ratios along a unit's
    path to the root says how many roots equal one of it. A conversion is
    then just two such products divided: quantity * (from -> root) /
    (to -> root). Path compression flattens the paths as they are
    traversed, so repeated conversions are close to O(1) (amortised
    O(alpha(n)), without having to search a graph for a route each time).

    Everything is kept as exact Fractions, so converting 1 mile to inches
    and back returns exactly 1, with no floating point drift. Adding a
    relationship that joins two existing families merges them; one that
    contradicts what is already known (for example 1 foot = 13 inch) raises
    ValueError, as does a non-positive ratio.
    """

    def __init__(self):
        self._parent = {}
        self._ratio = {}                       # how many of the parent unit equal ONE of this unit

    def __contains__(self, unit):
        return unit in self._parent

    def units(self):
        return sorted(self._parent)

    def add_unit(self, unit):
        """Adds a unit with no relationships yet (it can only convert to itself until related to another)."""
        if unit not in self._parent:
            self._parent[unit] = unit
            self._ratio[unit] = Fraction(1)

    def _find(self, unit):
        """Returns (root, how many roots equal one `unit`) and flattens the path."""
        if unit not in self._parent:
            raise KeyError(f"unknown unit {unit!r}")
        path = []
        while self._parent[unit] != unit:
            path.append(unit)
            unit = self._parent[unit]
        root = unit
        running = Fraction(1)
        for node in reversed(path):                       # from the node nearest the root outward
            running *= self._ratio[node]
            self._ratio[node] = running
            self._parent[node] = root
        return root

    def _to_root(self, unit):
        root = self._find(unit)
        return root, (Fraction(1) if unit == root else self._ratio[unit])

    def add_relation(self, unit, amount, other):
        """Records that 1 `unit` = `amount` `other`. Either unit may be new."""
        amount = Fraction(amount)
        if amount <= 0:
            raise ValueError("the ratio must be positive")
        self.add_unit(unit)
        self.add_unit(other)
        unit_root, unit_in_roots = self._to_root(unit)
        other_root, other_in_roots = self._to_root(other)
        if unit_root == other_root:
            if unit_in_roots != amount * other_in_roots:
                raise ValueError(f"1 {unit} = {amount} {other} contradicts the ratios already known")
            return
        # Attach unit_root under other_root. One unit_root equals
        # (amount * other_in_roots / unit_in_roots) other_roots.
        self._parent[unit_root] = other_root
        self._ratio[unit_root] = amount * other_in_roots / unit_in_roots

    def convert(self, quantity, from_unit, to_unit):
        """
        `quantity` of `from_unit` expressed in `to_unit`, as an exact
        Fraction (a plain number in, an exact Fraction out). KeyError if
        a unit is unknown; ValueError if the two units are not related
        (for example a length and a weight).
        """
        from_root, from_in_roots = self._to_root(from_unit)
        to_root, to_in_roots = self._to_root(to_unit)
        if from_root != to_root:
            raise ValueError(f"{from_unit!r} and {to_unit!r} are not related")
        return Fraction(quantity) * from_in_roots / to_in_roots


def imperial_lengths():
    """The chain of units from the prompt, extended with furlongs and miles."""
    converter = UnitConverter()
    converter.add_relation("foot", 12, "inch")
    converter.add_relation("yard", 3, "foot")
    converter.add_relation("chain", 22, "yard")
    converter.add_relation("furlong", 10, "chain")
    converter.add_relation("mile", 8, "furlong")
    return converter


def convert_by_search(relations, quantity, from_unit, to_unit):
    """
    Independent oracle: keep the raw relations as a graph (1 a = r b gives
    the edge a -> b with factor r and b -> a with 1/r) and multiply the
    factors along a path found by depth-first search.
    """
    graph = {}
    for unit, amount, other in relations:
        graph.setdefault(unit, []).append((other, Fraction(amount)))
        graph.setdefault(other, []).append((unit, 1 / Fraction(amount)))
    stack, seen = [(from_unit, Fraction(quantity))], {from_unit}
    while stack:
        unit, value = stack.pop()
        if unit == to_unit:
            return value
        for neighbour, factor in graph.get(unit, []):
            if neighbour not in seen:
                seen.add(neighbour)
                stack.append((neighbour, value * factor))
    raise ValueError("not related")


# --- Test Suite ---

def run_tests():
    imperial = imperial_lengths()
    print(f"Test 1: {'PASS' if imperial.convert(1, 'foot', 'inch') == 12 and imperial.convert(1, 'yard', 'foot') == 3 and imperial.convert(1, 'chain', 'yard') == 22 else 'FAIL'} | the prompt's relationships: 12 in/ft, 3 ft/yd, 22 yd/chain")
    print(f"Test 2: {'PASS' if imperial.convert(1, 'mile', 'inch') == 63360 and imperial.convert(1, 'mile', 'foot') == 5280 else 'FAIL'} | chaining: a mile is 5280 feet and 63360 inches")
    print(f"Test 3: {'PASS' if imperial.convert(63360, 'inch', 'mile') == 1 and imperial.convert(5280, 'foot', 'mile') == 1 else 'FAIL'} | the reverse direction is exact (no floating point drift)")
    print(f"Test 4: {'PASS' if imperial.convert(1, 'inch', 'chain') == Fraction(1, 792) and imperial.convert(3, 'yard', 'yard') == 3 else 'FAIL'} | one inch is exactly 1/792 chain, and a unit converts to itself")

    imperial.add_relation("rod", Fraction(11, 2), "yard")
    imperial.add_relation("league", 3, "mile")
    print(f"Test 5: {'PASS' if imperial.convert(4, 'rod', 'foot') == 66 and imperial.convert(1, 'league', 'foot') == 15840 and imperial.convert(1, 'chain', 'rod') == 4 else 'FAIL'} | units can be added later, by relating them to any unit already known (rod = 5.5 yd, league = 3 mi)")

    weights = UnitConverter()
    weights.add_relation("pound", 16, "ounce")
    weights.add_relation("stone", 14, "pound")
    weights.add_relation("ton", 160, "stone")
    ok = weights.convert(1, "ton", "ounce") == 35840
    try:
        weights.convert(1, "pound", "inch")
        unrelated = False
    except KeyError:
        unrelated = True
    print(f"Test 6: {'PASS' if ok and unrelated else 'FAIL'} | weights work too, and an unknown unit raises KeyError")

    separate = UnitConverter()
    separate.add_relation("foot", 12, "inch")
    separate.add_relation("pound", 16, "ounce")
    try:
        separate.convert(1, "foot", "ounce")
        unrelated = False
    except ValueError:
        unrelated = True
    separate.add_relation("hand", 4, "inch")
    ok = separate.convert(3, "foot", "hand") == 9 and unrelated
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | unrelated families raise ValueError until a relationship links them (here the families stay apart, then a new unit joins one)")

    merge = UnitConverter()
    merge.add_relation("b", 2, "a")
    merge.add_relation("d", 3, "c")
    merge.add_relation("c", 5, "a")           # joins the two families: 1 c = 5 a, so 1 d = 15 a and 1 b = 2 a
    ok = merge.convert(1, "d", "b") == Fraction(15, 2) and merge.convert(1, "b", "d") == Fraction(2, 15)
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | a relationship between two existing families merges them (1 d = 7.5 b)")

    errors = []
    for action in (lambda: imperial.add_relation("foot", 13, "inch"),
                   lambda: imperial.add_relation("inch", 2, "foot"),
                   lambda: imperial.add_relation("yard", 0, "foot"),
                   lambda: imperial.add_relation("yard", -3, "foot"),
                   lambda: imperial.add_relation("mile", 5000, "foot")):
        try:
            action()
            errors.append("accepted")
        except ValueError:
            pass
    ok = not errors and imperial.convert(1, "foot", "inch") == 12 and imperial.convert(1, "mile", "foot") == 5280
    print(f"Test 9: {'PASS' if ok else 'FAIL'} | contradictory or non-positive relationships raise ValueError and leave the existing ratios intact")

    import random
    rng = random.Random(136)
    bad = []
    for _ in range(300):
        names = [f"u{i}" for i in range(rng.randint(2, 9))]
        converter, relations = UnitConverter(), []
        value = {name: Fraction(rng.randint(1, 12), rng.randint(1, 12)) for name in names}      # each unit's hidden size
        order = names[:]
        rng.shuffle(order)
        for index in range(1, len(order)):
            unit, other = order[index], order[rng.randrange(index)]
            ratio = value[unit] / value[other]
            relations.append((unit, ratio, other))
            converter.add_relation(unit, ratio, other)
        for _ in range(5):                                         # extra, consistent relationships between known units
            unit, other = rng.sample(names, 2)
            converter.add_relation(unit, value[unit] / value[other], other)
        for _ in range(20):
            a, b = rng.sample(names, 2)
            quantity = Fraction(rng.randint(1, 50), rng.randint(1, 7))
            if (converter.convert(quantity, a, b) != convert_by_search(relations, quantity, a, b)
                    or converter.convert(quantity, a, b) != quantity * value[a] / value[b]):
                bad.append((a, b))
    print(f"Test 10: {'PASS' if not bad else 'FAIL'} | 300 seeded random unit systems (added in random order, with consistent extras): every conversion equals both a graph search and the hidden true ratio | Bad: {bad[:2]}")

    chain = UnitConverter()
    for i in range(1, 20_000):
        chain.add_relation(f"u{i}", 2, f"u{i - 1}")
    ok = chain.convert(1, "u19999", "u0") == 2 ** 19999 and chain.convert(2 ** 19999, "u0", "u19999") == 1
    print(f"Test 11: {'PASS' if ok else 'FAIL'} | a chain of 20000 units converts end to end (and the paths get compressed on the way)")


if __name__ == "__main__":
    run_tests()
