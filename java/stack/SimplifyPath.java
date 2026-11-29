/*
 * This problem was asked by Quora.
 *
 * Given an absolute pathname that may have . or .. as part of it, return
 * the shortest standardized path.
 *
 * For example, given "/usr/bin/../bin/./scripts/../", return "/usr/bin/"
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Random;

public final class SimplifyPath {

    private SimplifyPath() {
    }

    /**
     * Process the components left to right with a stack: "" and "." change nothing (they come from doubled
     * slashes and the current directory), ".." pops the last directory if there is one (at the root it stays at
     * the root, as in a real file system), and anything else is pushed. Joining the stack gives the result.
     *
     * <p>The prompt's expected output keeps a trailing slash ("/usr/bin/"). By default (trailingSlash is null)
     * the slash is kept only when the input shows it was written as a directory, i.e. it ends in "/", "/." or
     * "/..", so a result is never longer than it needs to be: "/a/b/c" stays "/a/b/c". Pass TRUE or FALSE to
     * force either form. The root is always "/".
     *
     * <p>Throws {@link IllegalArgumentException} when the path is not absolute.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static String simplifyPath(String path, Boolean trailingSlash) {
        if (!path.startsWith("/")) {
            throw new IllegalArgumentException("path must be absolute");
        }

        boolean keepSlash = trailingSlash != null
                ? trailingSlash
                : path.endsWith("/") || path.endsWith("/.") || path.endsWith("/..");

        Deque<String> stack = new ArrayDeque<>();
        for (String part : path.split("/", -1)) {
            if (part.isEmpty() || part.equals(".")) {
                continue;
            }
            if (part.equals("..")) {
                if (!stack.isEmpty()) {
                    stack.removeLast();
                }
            } else {
                stack.addLast(part);
            }
        }

        if (stack.isEmpty()) {
            return "/";
        }
        return "/" + String.join("/", stack) + (keepSlash ? "/" : "");
    }

    /** Same as {@link #simplifyPath(String, Boolean)} with the trailing slash kept only if the input shows a directory. */
    public static String simplifyPath(String path) {
        return simplifyPath(path, null);
    }

    /**
     * Independent oracle: a port of Python's {@code posixpath.normpath} for absolute paths (never produces a
     * trailing slash).
     */
    static String posixNormpath(String path) {
        int initialSlashes = path.startsWith("/") ? 1 : 0;
        // POSIX gives exactly two leading slashes a special meaning; three or more collapse to one.
        if (initialSlashes == 1 && path.startsWith("//") && !path.startsWith("///")) {
            initialSlashes = 2;
        }
        List<String> newComps = new ArrayList<>();
        for (String comp : path.split("/", -1)) {
            if (comp.isEmpty() || comp.equals(".")) {
                continue;
            }
            boolean lastIsDots = !newComps.isEmpty() && newComps.get(newComps.size() - 1).equals("..");
            if (!comp.equals("..") || (initialSlashes == 0 && newComps.isEmpty()) || lastIsDots) {
                newComps.add(comp);
            } else if (!newComps.isEmpty()) {
                newComps.remove(newComps.size() - 1);
            }
        }
        String joined = String.join("/", newComps);
        if (initialSlashes > 0) {
            joined = "/".repeat(initialSlashes) + joined;
        }
        return joined.isEmpty() ? "." : joined;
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
        String[][] cases = {
            {"/usr/bin/../bin/./scripts/../", "/usr/bin/"},
            {"/", "/"},
            {"/a/b/c", "/a/b/c"},               // no trailing slash in, none out
            {"/a/./b/./c/", "/a/b/c/"},
            {"/a//b///c", "/a/b/c"},
            {"/..", "/"},                       // cannot go above the root
            {"/../../a", "/a"},
            {"/a/b/../../..", "/"},
            {"/a/b/..", "/a/"},                 // ends in "..": written as a directory
            {"/a/b/.", "/a/b/"},
            {"/a/../b/../c", "/c"},
            {"/home/./user/../docs/./notes.txt", "/home/docs/notes.txt"},
            {"/a/.../b", "/a/.../b"},           // "..." is an ordinary name
        };

        int testNumber = 0;
        for (String[] c : cases) {
            testNumber++;
            String result = simplifyPath(c[0]);
            check(testNumber, result.equals(c[1]), "\"" + c[0] + "\" | Expected: \"" + c[1] + "\", Got: \"" + result + "\"");
        }

        testNumber++;
        String forcedOff = simplifyPath("/usr/bin/../bin/./scripts/../", false);
        String forcedOn = simplifyPath("/a/b", true);
        check(testNumber, forcedOff.equals("/usr/bin") && forcedOn.equals("/a/b/"),
                "trailingSlash can be forced either way | Expected: (/usr/bin, /a/b/), Got: (" + forcedOff + ", " + forcedOn + ")");

        testNumber++;
        try {
            simplifyPath("usr/bin");
            check(testNumber, false, "relative path | Expected: IllegalArgumentException");
        } catch (IllegalArgumentException e) {
            check(testNumber, true, "relative path raises IllegalArgumentException");
        }

        testNumber++;
        Random rng = new Random(42);
        String[] choices = {"a", "b", "c", ".", "..", ""};
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 500; round++) {
            int count = rng.nextInt(10);
            // Same as Python's "/" + "/".join(parts): each part is preceded by a slash, and no parts gives "/".
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < count; i++) {
                sb.append('/').append(choices[rng.nextInt(choices.length)]);
            }
            String path = count == 0 ? "/" : sb.toString();
            if (path.startsWith("//") && !path.startsWith("///")) {
                continue;                          // POSIX gives exactly two leading slashes a special meaning
            }
            String expected = posixNormpath(path);
            if (!simplifyPath(path, false).equals(expected)) {
                bad.add(path + " -> " + expected);
            }
        }
        check(testNumber, bad.isEmpty(), "500 seeded random paths match posixpath.normpath | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
