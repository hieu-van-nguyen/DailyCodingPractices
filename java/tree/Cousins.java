/*
 * This problem was asked by Yext.
 *
 * Two nodes in a binary tree can be called cousins if they are on the same
 * level of the tree but have different parents. For example, in the
 * following diagram 4 and 6 are cousins.
 *
 *     1
 *    / \
 *   2   3
 *  / \   \
 * 4   5   6
 *
 * Given a binary tree and a particular node, find all cousins of that node.
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.stream.Collectors;

public final class Cousins {

    private Cousins() {
    }

    public static final class TreeNode {
        public final int val;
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

    /**
     * Level-order (breadth-first) search that remembers each node's parent. Process the tree one level at a time;
     * when the level containing {@code target} is reached, its cousins are all the other nodes of that level whose
     * parent is not target's parent. The search stops as soon as that level is complete, so deeper levels are
     * never visited.
     *
     * <p>{@code target} is a node of the tree, matched by identity (so equal values elsewhere in the tree are not
     * confused with it). Siblings are not cousins, and the root, which has no level-mates, has none. Cousins are
     * returned left to right. Throws {@link IllegalArgumentException} if the node is not in the tree.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(w), w = the widest level
     */
    public static List<TreeNode> findCousins(TreeNode root, TreeNode target) {
        List<TreeNode> level = new ArrayList<>();
        List<TreeNode> parents = new ArrayList<>();
        if (root != null) {
            level.add(root);
            parents.add(null);
        }
        while (!level.isEmpty()) {
            TreeNode targetParent = null;
            boolean found = false;
            for (int i = 0; i < level.size(); i++) {
                if (level.get(i) == target) {
                    found = true;
                    targetParent = parents.get(i);
                    break;
                }
            }
            if (found) {
                List<TreeNode> cousins = new ArrayList<>();
                for (int i = 0; i < level.size(); i++) {
                    if (level.get(i) != target && parents.get(i) != targetParent) {
                        cousins.add(level.get(i));
                    }
                }
                return cousins;
            }
            List<TreeNode> nextLevel = new ArrayList<>();
            List<TreeNode> nextParents = new ArrayList<>();
            for (TreeNode node : level) {
                for (TreeNode child : new TreeNode[]{node.left, node.right}) {
                    if (child != null) {
                        nextLevel.add(child);
                        nextParents.add(node);
                    }
                }
            }
            level = nextLevel;
            parents = nextParents;
        }
        throw new IllegalArgumentException("target is not in the tree");
    }

    private static final class Info {
        final TreeNode parent;
        final int depth;

        Info(TreeNode parent, int depth) {
            this.parent = parent;
            this.depth = depth;
        }
    }

    /** Independent oracle: record every node's depth and parent with a recursive walk, then filter. */
    public static List<TreeNode> findCousinsByDepthMap(TreeNode root, TreeNode target) {
        Map<TreeNode, Info> info = new IdentityHashMap<>();
        walk(root, null, 0, info);
        Info targetInfo = info.get(target);
        if (targetInfo == null) {
            throw new IllegalArgumentException("target is not in the tree");
        }
        List<TreeNode> result = new ArrayList<>();
        for (Map.Entry<TreeNode, Info> entry : info.entrySet()) {
            Info other = entry.getValue();
            if (other.depth == targetInfo.depth && other.parent != targetInfo.parent && entry.getKey() != target) {
                result.add(entry.getKey());
            }
        }
        return result;
    }

    private static void walk(TreeNode node, TreeNode parent, int depth, Map<TreeNode, Info> info) {
        if (node == null) {
            return;
        }
        info.put(node, new Info(parent, depth));
        walk(node.left, node, depth + 1, info);
        walk(node.right, node, depth + 1, info);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static List<Integer> values(List<TreeNode> nodes) {
        return nodes.stream().map(node -> node.val).sorted().collect(Collectors.toList());
    }

    private static List<Integer> listOf(Integer... items) {
        List<Integer> list = new ArrayList<>();
        Collections.addAll(list, items);
        return list;
    }

    private static Set<TreeNode> identitySet(List<TreeNode> nodes) {
        Set<TreeNode> set = Collections.newSetFromMap(new IdentityHashMap<>());
        set.addAll(nodes);
        return set;
    }

    public static void main(String[] args) {
        TreeNode n4 = new TreeNode(4);
        TreeNode n5 = new TreeNode(5);
        TreeNode n6 = new TreeNode(6);
        TreeNode n2 = new TreeNode(2, n4, n5);
        TreeNode n3 = new TreeNode(3, null, n6);
        TreeNode root = new TreeNode(1, n2, n3);

        check(1, values(findCousins(root, n4)).equals(listOf(6)),
                "prompt example: 4 and 6 are cousins | Got: " + values(findCousins(root, n4)));
        check(2, values(findCousins(root, n6)).equals(listOf(4, 5)), "6's cousins are 4 and 5");
        check(3, values(findCousins(root, n5)).equals(listOf(6)), "5's cousin is 6; its sibling 4 is not");
        check(4, findCousins(root, n2).isEmpty() && findCousins(root, n3).isEmpty(),
                "2 and 3 are siblings, not cousins");
        check(5, findCousins(root, root).isEmpty(), "the root has no cousins");
        check(6, findCousins(root, n6).stream().map(node -> node.val).collect(Collectors.toList())
                .equals(listOf(4, 5)), "cousins come out left to right");

        TreeNode leaf = new TreeNode(1);
        check(7, findCousins(leaf, leaf).isEmpty(), "single-node tree");

        TreeNode stranger = new TreeNode(4);
        List<String> errors = new ArrayList<>();
        TreeNode[] trees = {root, null};
        for (TreeNode tree : trees) {
            try {
                findCousins(tree, stranger);
                errors.add("accepted");
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(8, errors.isEmpty(),
                "a node that is not in the tree (even one with an equal value) raises IllegalArgumentException");

        TreeNode a = new TreeNode(7);
        TreeNode b = new TreeNode(7);
        TreeNode twinRoot = new TreeNode(0, new TreeNode(1, a, null), new TreeNode(2, b, null));
        List<TreeNode> forA = findCousins(twinRoot, a);
        List<TreeNode> forB = findCousins(twinRoot, b);
        boolean ok = forA.size() == 1 && forA.get(0) == b && forB.size() == 1 && forB.get(0) == a;
        check(9, ok, "nodes with equal values are told apart by identity");

        Random rng = new Random(106);
        List<String> bad = new ArrayList<>();
        int nonempty = 0;
        for (int round = 0; round < 400; round++) {
            int size = 1 + rng.nextInt(14);
            List<TreeNode> nodes = new ArrayList<>();
            TreeNode treeRoot = null;
            for (int value = 0; value < size; value++) {
                TreeNode node = new TreeNode(value);
                nodes.add(node);
                if (treeRoot == null) {
                    treeRoot = node;
                    continue;
                }
                while (true) {
                    TreeNode parent = nodes.get(rng.nextInt(nodes.size() - 1));
                    boolean left = rng.nextBoolean();
                    if ((left ? parent.left : parent.right) == null) {
                        if (left) {
                            parent.left = node;
                        } else {
                            parent.right = node;
                        }
                        break;
                    }
                }
            }
            for (TreeNode node : nodes) {
                List<TreeNode> found = findCousins(treeRoot, node);
                if (!found.isEmpty()) {
                    nonempty++;
                }
                List<TreeNode> oracle = findCousinsByDepthMap(treeRoot, node);
                if (found.size() != oracle.size() || !identitySet(found).equals(identitySet(oracle))) {
                    bad.add(node.val + "->" + values(found));
                }
            }
        }
        ok = bad.isEmpty() && nonempty > 200;
        check(10, ok, "every node of 400 seeded random trees matches the depth-map oracle (" + nonempty
                + " non-empty answers) | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
