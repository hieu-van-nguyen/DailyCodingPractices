"""
This problem was asked by Dropbox.

A Boolean formula can be said to be satisfiable if there is a way to assign
truth values to each variable such that the entire formula evaluates to
true.

For example, suppose we have the following formula, where the symbol ¬ is
used to denote negation:

(¬c OR b) AND (b OR c) AND (¬b OR c) AND (¬c OR ¬a)

One way to satisfy this formula would be to let a = False, b = True, and c
= True.

This type of formula, with AND statements joining tuples containing exactly
one OR, is known as 2-CNF.

Given a 2-CNF formula, find a way to assign truth values to satisfy it, or
return False if this is impossible.
"""

import re


def negate(literal):
    """'a' <-> '~a'."""
    return literal[1:] if literal.startswith("~") else "~" + literal


def parse_formula(text):
    """
    Reads a formula written like the prompt's: clauses joined by AND, each
    clause a parenthesised pair joined by OR, negation written ¬, ~ or !
    in front of a variable (also the word NOT). Returns a list of clause
    tuples of literals, where a literal is a variable name or '~name'.
    """
    clauses = []
    for chunk in re.split(r"\bAND\b", text, flags=re.IGNORECASE):
        chunk = chunk.strip().strip("()").strip()
        if not chunk:
            raise ValueError(f"empty clause in {text!r}")
        literals = []
        for part in re.split(r"\bOR\b", chunk, flags=re.IGNORECASE):
            part = part.strip()
            negated = False
            while True:
                if part[:1] in ("¬", "~", "!"):
                    negated, part = not negated, part[1:].strip()
                elif part.upper().startswith("NOT "):
                    negated, part = not negated, part[4:].strip()
                else:
                    break
            if not re.fullmatch(r"[A-Za-z_]\w*", part):
                raise ValueError(f"bad variable {part!r} in clause {chunk!r}")
            literals.append(("~" + part) if negated else part)
        if len(literals) not in (1, 2):
            raise ValueError(f"a 2-CNF clause has one or two literals: {chunk!r}")
        clauses.append(tuple(literals))
    return clauses


def _strongly_connected_components(graph, nodes):
    """
    Iterative Tarjan. Returns {node: component number}; components are
    numbered in the order they are completed, which is a REVERSE
    topological order of the condensation (a component with no way out
    is numbered first).
    """
    index, low = {}, {}
    on_stack, stack, component = set(), [], {}
    counter = components = 0
    for root in nodes:
        if root in index:
            continue
        index[root] = low[root] = counter
        counter += 1
        stack.append(root)
        on_stack.add(root)
        work = [(root, iter(graph.get(root, ())))]
        while work:
            node, neighbours = work[-1]
            descended = False
            for nxt in neighbours:
                if nxt not in index:
                    index[nxt] = low[nxt] = counter
                    counter += 1
                    stack.append(nxt)
                    on_stack.add(nxt)
                    work.append((nxt, iter(graph.get(nxt, ()))))
                    descended = True
                    break
                if nxt in on_stack:
                    low[node] = min(low[node], index[nxt])
            if descended:
                continue
            work.pop()
            if work:
                parent = work[-1][0]
                low[parent] = min(low[parent], low[node])
            if low[node] == index[node]:
                while True:
                    member = stack.pop()
                    on_stack.discard(member)
                    component[member] = components
                    if member == node:
                        break
                components += 1
    return component


def solve_2sat(clauses):
    """
    Solves a 2-CNF formula in linear time with the implication graph.
    A clause (x OR y) says "if x is false then y must be true" and "if y is
    false then x must be true": add the edges ~x -> y and ~y -> x. (A
    one-literal clause (x) is (x OR x): the single edge ~x -> x.) Following
    edges, truth is forced forward.
      - If some variable x and its negation ~x lie in the SAME strongly
        connected component, then x implies ~x and ~x implies x: no
        assignment works, so the formula is unsatisfiable (return False).
      - Otherwise an assignment exists, and one is read off the components:
        set x true when its component is completed before ~x's in Tarjan's
        order, i.e. when x lies later in topological order (nearer the
        sinks). Truth then only ever flows from true to true literals, so
        no clause can be left with both literals false.

    `clauses` is a list of tuples of one or two literals, where a literal is
    a variable name or '~name' for its negation (see parse_formula to read
    the prompt's text form). Returns {variable: bool} covering every
    variable in the formula, or False if it cannot be satisfied.

    Time Complexity: O(V + C) for V variables and C clauses
    Space Complexity: O(V + C)
    """
    graph = {}
    variables = []
    seen = set()
    for clause in clauses:
        if len(clause) not in (1, 2):
            raise ValueError("a 2-CNF clause has one or two literals")
        first, second = clause[0], clause[-1]
        for literal in clause:
            name = literal.lstrip("~")
            if name not in seen:
                seen.add(name)
                variables.append(name)
        graph.setdefault(negate(first), []).append(second)
        graph.setdefault(negate(second), []).append(first)

    nodes = [literal for name in variables for literal in (name, "~" + name)]
    component = _strongly_connected_components(graph, nodes)
    assignment = {}
    for name in variables:
        if component[name] == component["~" + name]:
            return False
        assignment[name] = component[name] < component["~" + name]
    return assignment


def satisfies(clauses, assignment):
    """True if every clause has at least one true literal under `assignment`."""
    def value(literal):
        return not assignment[literal[1:]] if literal.startswith("~") else assignment[literal]

    return all(any(value(literal) for literal in clause) for clause in clauses)


def is_satisfiable_by_brute_force(clauses):
    """Independent oracle: try every assignment of the variables."""
    from itertools import product
    names = sorted({literal.lstrip("~") for clause in clauses for literal in clause})
    return any(satisfies(clauses, dict(zip(names, values))) for values in product((False, True), repeat=len(names)))


# --- Test Suite ---

def run_tests():
    formula = "(¬c OR b) AND (b OR c) AND (¬b OR c) AND (¬c OR ¬a)"
    clauses = parse_formula(formula)
    print(f"Test 1: {'PASS' if clauses == [('~c', 'b'), ('b', 'c'), ('~b', 'c'), ('~c', '~a')] else 'FAIL'} | the prompt's formula parses into its four clauses | Got: {clauses}")

    result = solve_2sat(clauses)
    print(f"Test 2: {'PASS' if result == {'c': True, 'b': True, 'a': False} else 'FAIL'} | prompt example: the only solution is a = False, b = True, c = True | Got: {result}")

    cases = [
        ("(a OR a) AND (¬a OR ¬a)", False),                         # x and not x
        ("(a OR b) AND (¬a OR b) AND (a OR ¬b) AND (¬a OR ¬b)", False),
        ("(a OR b)", True),
        ("(¬a OR b) AND (¬b OR c) AND (¬c OR ¬a)", True),
        ("(a OR b) AND (¬a OR c) AND (¬b OR c) AND (¬c OR ¬a)", True),
        ("(¬x OR y) AND (¬y OR z) AND (¬z OR ¬x) AND (x OR x)", False),
        ("(a) AND (¬a OR b) AND (¬b OR c)", True),
    ]
    test_number = 2
    for text, satisfiable in cases:
        test_number += 1
        parsed = parse_formula(text)
        result = solve_2sat(parsed)
        ok = (result is False) == (not satisfiable) and (result is False or satisfies(parsed, result)) and satisfiable == is_satisfiable_by_brute_force(parsed)
        print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | {text} | Satisfiable: {satisfiable}, Got: {result}")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if solve_2sat([]) == {} else 'FAIL'} | an empty formula is trivially satisfied by the empty assignment")

    test_number += 1
    ok = parse_formula("(NOT a OR !b) AND (~c or d)") == [("~a", "~b"), ("~c", "d")] and parse_formula("(¬¬a OR b)") == [("a", "b")]
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | the parser accepts NOT, !, ~, ¬ (case-insensitive OR/AND, double negation)")

    test_number += 1
    errors = []
    for bad in ("", "(a OR b OR c)", "(a OR )", "(a AND)", "(a OR 3b)", "(a b)"):
        try:
            parse_formula(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | malformed formulas (3-literal clause, empty parts, bad names) raise ValueError | Accepted: {errors}")

    import random
    test_number += 1
    rng = random.Random(141)
    bad, sat_count, unsat_count = [], 0, 0
    for _ in range(3000):
        n = rng.randint(1, 6)
        names = [f"v{i}" for i in range(n)]
        clause_list = []
        for _ in range(rng.randint(0, 12)):
            literals = tuple(rng.choice(("", "~")) + rng.choice(names) for _ in range(rng.choice((1, 2, 2, 2))))
            clause_list.append(literals)
        result = solve_2sat(clause_list)
        expected = is_satisfiable_by_brute_force(clause_list)
        sat_count += expected
        unsat_count += not expected
        if (result is not False) != expected or (result is not False and not satisfies(clause_list, result)):
            bad.append(clause_list)
    ok = not bad and sat_count > 300 and unsat_count > 300
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 3000 seeded random 2-CNF formulas: satisfiable exactly when brute force says so, and every assignment returned really satisfies the formula ({sat_count} satisfiable, {unsat_count} not) | Bad: {bad[:1]}")

    test_number += 1
    n = 50_000
    chain = [(f"~x{i}", f"x{i + 1}") for i in range(n)]                  # x0 -> x1 -> ... -> x50000
    forced = chain + [("x0",)]
    result = solve_2sat(forced)
    contradiction = solve_2sat(forced + [(f"~x{n}",)])
    ok = result is not False and all(result[f"x{i}"] for i in range(n + 1)) and contradiction is False
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | a 50000-step chain of implications (no recursion): x0 forces everything true, and adding 'not x50000' makes it unsatisfiable")


if __name__ == "__main__":
    run_tests()
