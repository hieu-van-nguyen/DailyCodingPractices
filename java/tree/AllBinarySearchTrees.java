/*
 * This problem was asked by Amazon.
 *
 * Given an integer N, construct all possible binary search trees with N
 * nodes.
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Set;

public final class AllBinarySearchTrees {

    private AllBinarySearchTrees() {
    }

    public static final class TreeNode {
        public int val;
        public TreeNode left;
        public TreeNode right;

        public TreeNode(int val) {
            this(val, null, null);
        }

        public TreeNode(int val, TreeNode left, TreeNode right) {
            this.val = val;
            this.left = left;
            this.right = right;
        }
    }

    private static TreeNode clone(TreeNode node) {
        if (node == null) {
            return null;
        }
        return new TreeNode(node.val, clone(node.left), clone(node.right));
    }

    private static List<TreeNode> build(int low, int high) {
        List<TreeNode> trees = new ArrayList<>();
        if (low > high) {
            trees.add(null);
            return trees;
        }
        for (int root = low; root <= high; root++) {
            List<TreeNode> lefts = build(low, root - 1);
            List<TreeNode> rights = build(root + 1, high);        // each side is built once per root
            for (TreeNode left : lefts) {
                for (TreeNode right : rights) {
                    trees.add(new TreeNode(root, clone(left), clone(right)));
                }
            }
        }
        return trees;
    }

    /**
     * Uses the keys 1..N. Each key in turn is the root; every key below it must go in the left subtree and every
     * key above it in the right one, and those two ranges are independent. So the trees over a range
     * [low, high] are every (left tree over [low, root-1], right tree over [root+1, high]) pairing, for every
     * root. The empty range has exactly one tree: null.
     *
     * <p>Each returned tree is a separate, fully independent structure: no node object is shared with another
     * tree (the subtree lists are cloned when they are paired up), so changing one tree never changes another.
     *
     * <p>N = 0 returns a list holding a single null: there is exactly one tree with no nodes, the empty tree.
     * The count is the Catalan number C(N) = 1, 1, 2, 5, 14, 42, ...; the output itself is that many trees of N
     * nodes each. Throws {@link IllegalArgumentException} for negative N.
     *
     * <p>Time Complexity: O(N * C(N)) to build and copy the output (the intermediate subtree lists are smaller
     * than the final list, and cloning costs O(N) per tree)
     * <p>Space Complexity: O(N * C(N)) for the output
     */
    public static List<TreeNode> allBinarySearchTrees(int n) {
        if (n < 0) {
            throw new IllegalArgumentException("N must not be negative");
        }
        return build(1, n);
    }

    /** Independent count: C(n) = C(0) C(n-1) + C(1) C(n-2) + ... + C(n-1) C(0). Exact in a long up to n = 35. */
    public static long catalan(int n) {
        long[] counts = new long[n + 1];
        counts[0] = 1;
        for (int size = 1; size <= n; size++) {
            long total = 0;
            for (int i = 0; i < size; i++) {
                total = Math.addExact(total, Math.multiplyExact(counts[i], counts[size - 1 - i]));
            }
            counts[size] = total;
        }
        return counts[n];
    }

    /** A string that identifies the tree's exact shape and keys. */
    public static String serialize(TreeNode node) {
        if (node == null) {
            return "#";
        }
        return "(" + node.val + " " + serialize(node.left) + " " + serialize(node.right) + ")";
    }

    private static TreeNode insert(TreeNode root, int key) {
        if (root == null) {
            return new TreeNode(key);
        }
        if (key < root.val) {
            root.left = insert(root.left, key);
        } else {
            root.right = insert(root.right, key);
        }
        return root;
    }

    private static void permute(int[] keys, int index, Set<String> shapes) {
        if (index == keys.length) {
            TreeNode root = null;
            for (int key : keys) {
                root = insert(root, key);
            }
            shapes.add(serialize(root));
            return;
        }
        for (int i = index; i < keys.length; i++) {
            int tmp = keys[index];
            keys[index] = keys[i];
            keys[i] = tmp;
            permute(keys, index + 1, shapes);
            tmp = keys[index];
            keys[index] = keys[i];
            keys[i] = tmp;
        }
    }

    /** Independent oracle: insert each permutation of 1..N into a plain BST and collect the distinct results. */
    public static Set<String> shapesByInsertion(int n) {
        int[] keys = new int[n];
        for (int i = 0; i < n; i++) {
            keys[i] = i + 1;
        }
        Set<String> shapes = new HashSet<>();
        permute(keys, 0, shapes);
        return shapes;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static void inOrder(TreeNode node, List<Integer> out) {
        if (node != null) {
            inOrder(node.left, out);
            out.add(node.val);
            inOrder(node.right, out);
        }
    }

    private static boolean isBst(TreeNode node, long low, long high) {
        return node == null || (low < node.val && node.val < high && isBst(node.left, low, node.val)
                && isBst(node.right, node.val, high));
    }

    private static void nodeIds(TreeNode node, List<TreeNode> out) {
        if (node != null) {
            out.add(node);
            nodeIds(node.left, out);
            nodeIds(node.right, out);
        }
    }

    private static List<String> sortedSerials(List<TreeNode> trees) {
        List<String> serials = new ArrayList<>();
        for (TreeNode t : trees) {
            serials.add(serialize(t));
        }
        Collections.sort(serials);
        return serials;
    }

    public static void main(String[] args) {
        List<TreeNode> result = allBinarySearchTrees(0);
        check(1, result.size() == 1 && result.get(0) == null, "N = 0: the single empty tree | Got: " + result);

        result = allBinarySearchTrees(1);
        check(2, sortedSerials(result).equals(List.of("(1 # #)")), "N = 1");

        List<String> serials = sortedSerials(allBinarySearchTrees(2));
        check(3, serials.equals(List.of("(1 # (2 # #))", "(2 (1 # #) #)")), "N = 2: two trees | Got: " + serials);

        serials = sortedSerials(allBinarySearchTrees(3));
        List<String> expected = new ArrayList<>(List.of("(1 # (2 # (3 # #)))", "(1 # (3 (2 # #) #))",
                "(2 (1 # #) (3 # #))", "(3 (1 # (2 # #)) #)", "(3 (2 (1 # #) #) #)"));
        Collections.sort(expected);
        check(4, serials.equals(expected), "N = 3: the five trees | Got: " + serials);

        List<Long> counts = new ArrayList<>();
        boolean catalanOk = true;
        for (int n = 0; n < 10; n++) {
            counts.add((long) allBinarySearchTrees(n).size());
            catalanOk &= catalan(n) == counts.get(n);
        }
        check(5, counts.equals(List.of(1L, 1L, 2L, 5L, 14L, 42L, 132L, 429L, 1430L, 4862L)) && catalanOk,
                "counts are the Catalan numbers 1..4862 for N = 0..9 | Got: " + counts);

        List<Integer> bad = new ArrayList<>();
        for (int n = 1; n < 8; n++) {
            List<TreeNode> trees = allBinarySearchTrees(n);
            Set<String> distinct = new HashSet<>();
            boolean valid = true;
            List<Integer> wanted = new ArrayList<>();
            for (int i = 1; i <= n; i++) {
                wanted.add(i);
            }
            for (TreeNode t : trees) {
                distinct.add(serialize(t));
                List<Integer> keys = new ArrayList<>();
                inOrder(t, keys);
                valid &= isBst(t, Long.MIN_VALUE, Long.MAX_VALUE) && keys.equals(wanted);
            }
            if (distinct.size() != trees.size() || !valid) {
                bad.add(n);
            }
        }
        check(6, bad.isEmpty(),
                "N = 1..7: every tree is a valid BST holding exactly 1..N, and all trees are distinct | Bad N: " + bad);

        bad = new ArrayList<>();
        for (int n = 1; n < 7; n++) {
            Set<String> generated = new HashSet<>(sortedSerials(allBinarySearchTrees(n)));
            if (!generated.equals(shapesByInsertion(n))) {
                bad.add(n);
            }
        }
        check(7, bad.isEmpty(),
                "N = 1..6: the same set of trees as inserting every permutation into a BST | Bad N: " + bad);

        List<TreeNode> trees = allBinarySearchTrees(5);
        List<TreeNode> nodes = new ArrayList<>();
        for (TreeNode t : trees) {
            nodeIds(t, nodes);
        }
        Set<TreeNode> unique = java.util.Collections.newSetFromMap(new IdentityHashMap<>());
        unique.addAll(nodes);
        check(8, nodes.size() == unique.size() && nodes.size() == 5 * trees.size(),
                "no node object is shared between (or within) trees");

        trees = allBinarySearchTrees(4);
        List<String> before = new ArrayList<>();
        for (TreeNode t : trees) {
            before.add(serialize(t));
        }
        trees.get(0).val = 999;
        TreeNode walker = trees.get(0);
        while (walker.left != null || walker.right != null) {
            walker = walker.left != null ? walker.left : walker.right;
        }
        walker.val = -1;
        boolean othersSame = true;
        for (int i = 1; i < trees.size(); i++) {
            othersSame &= serialize(trees.get(i)).equals(before.get(i));
        }
        check(9, othersSame && !serialize(trees.get(0)).equals(before.get(0)),
                "editing one tree leaves all the others unchanged");

        boolean threw = false;
        try {
            allBinarySearchTrees(-1);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(10, threw, "negative N raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
