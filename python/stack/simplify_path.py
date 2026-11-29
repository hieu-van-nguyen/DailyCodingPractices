"""
This problem was asked by Quora.

Given an absolute pathname that may have . or .. as part of it, return
the shortest standardized path.

For example, given "/usr/bin/../bin/./scripts/../", return "/usr/bin/"
"""


def simplify_path(path, trailing_slash=None):
    """
    Process the components left to right with a stack: "" and "." change
    nothing (they come from doubled slashes and the current directory),
    ".." pops the last directory if there is one (at the root it stays at
    the root, as in a real file system), and anything else is pushed.
    Joining the stack gives the result.

    The prompt's expected output keeps a trailing slash ("/usr/bin/").
    By default (trailing_slash=None) the slash is kept only when the
    input shows it was written as a directory, i.e. it ends in "/", "/."
    or "/..", so a result is never longer than it needs to be: "/a/b/c"
    stays "/a/b/c". Pass True or False to force either form. The root is
    always "/".

    Raises ValueError when the path is not absolute.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    if not path.startswith("/"):
        raise ValueError("path must be absolute")

    if trailing_slash is None:
        trailing_slash = path.endswith(("/", "/.", "/.."))

    stack = []
    for part in path.split("/"):
        if part in ("", "."):
            continue
        if part == "..":
            if stack:
                stack.pop()
        else:
            stack.append(part)

    if not stack:
        return "/"
    return "/" + "/".join(stack) + ("/" if trailing_slash else "")


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("/usr/bin/../bin/./scripts/../", "/usr/bin/"),
        ("/", "/"),
        ("/a/b/c", "/a/b/c"),               # no trailing slash in, none out
        ("/a/./b/./c/", "/a/b/c/"),
        ("/a//b///c", "/a/b/c"),
        ("/..", "/"),                       # cannot go above the root
        ("/../../a", "/a"),
        ("/a/b/../../..", "/"),
        ("/a/b/..", "/a/"),                 # ends in "..": written as a directory
        ("/a/b/.", "/a/b/"),
        ("/a/../b/../c", "/c"),
        ("/home/./user/../docs/./notes.txt", "/home/docs/notes.txt"),
        ("/a/.../b", "/a/.../b"),           # "..." is an ordinary name
    ]

    test_number = 0
    for path, expected in test_cases:
        test_number += 1
        result = simplify_path(path)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {path!r} | Expected: {expected!r}, Got: {result!r}")

    test_number += 1
    forced = (simplify_path("/usr/bin/../bin/./scripts/../", trailing_slash=False),
              simplify_path("/a/b", trailing_slash=True))
    print(f"Test {test_number}: {'PASS' if forced == ('/usr/bin', '/a/b/') else 'FAIL'} | trailing_slash can be forced either way | Expected: ('/usr/bin', '/a/b/'), Got: {forced}")

    test_number += 1
    try:
        simplify_path("usr/bin")
        print(f"Test {test_number}: FAIL | relative path | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | relative path raises ValueError")

    import posixpath
    import random
    test_number += 1
    rng = random.Random(42)
    bad = []
    for _ in range(500):
        parts = [rng.choice(["a", "b", "c", ".", "..", ""]) for _ in range(rng.randint(0, 9))]
        path = "/" + "/".join(parts)
        if path.startswith("//") and not path.startswith("///"):
            continue                          # POSIX gives exactly two leading slashes a special meaning
        expected = posixpath.normpath(path)
        if simplify_path(path, trailing_slash=False) != expected:
            bad.append((path, expected))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 500 seeded random paths match posixpath.normpath | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
