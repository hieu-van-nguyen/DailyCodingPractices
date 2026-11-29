/*
 * This problem was asked by Robinhood.
 *
 * Given an array of strings, group anagrams together.
 *
 * For example, given the following array:
 *
 * ["eat", "ate", "apt", "pat", "tea", "now"]
 *
 * Return:
 *
 * [["eat", "ate", "tea"],
 *  ["apt", "pat"],
 *  ["now"]]
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeMap;

public final class GroupAnagrams {

    private GroupAnagrams() {
    }

    /**
     * Two words are anagrams exactly when they have the same letters in some order, i.e. the same sorted
     * letters. Use the sorted letters as a map key and collect words under it. A LinkedHashMap keeps insertion
     * order, so groups appear in the order their first word appeared and words inside a group keep input order:
     * for the prompt's list this reproduces its answer exactly. Repeated words are kept (each occurrence is
     * listed). Matching is case sensitive. Letters are Unicode code points.
     *
     * <p>Time Complexity: O(n * k log k) for n words of length up to k
     * <p>Space Complexity: O(n * k)
     */
    public static List<List<String>> groupAnagrams(List<String> words) {
        Map<String, List<String>> groups = new LinkedHashMap<>();
        for (String word : words) {
            StringBuilder key = new StringBuilder();
            word.codePoints().sorted().forEach(key::appendCodePoint);
            groups.computeIfAbsent(key.toString(), k -> new ArrayList<>()).add(word);
        }
        return new ArrayList<>(groups.values());
    }

    /**
     * Same grouping with an O(k) key per word instead of sorting: a map of letter counts (for any characters, a
     * sorted map of code point to count). Used as the independent check.
     */
    public static List<List<String>> groupAnagramsByCounts(List<String> words) {
        Map<Map<Integer, Integer>, List<String>> groups = new LinkedHashMap<>();
        for (String word : words) {
            Map<Integer, Integer> counts = new TreeMap<>();
            word.codePoints().forEach(cp -> counts.merge(cp, 1, Integer::sum));
            groups.computeIfAbsent(counts, k -> new ArrayList<>()).add(word);
        }
        return new ArrayList<>(groups.values());
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String sortedLetters(String word) {
        char[] letters = word.toCharArray();
        Arrays.sort(letters);
        return new String(letters);
    }

    public static void main(String[] args) {
        List<String> words = List.of("eat", "ate", "apt", "pat", "tea", "now");
        List<List<String>> result = groupAnagrams(words);
        check(1, result.equals(List.of(List.of("eat", "ate", "tea"), List.of("apt", "pat"), List.of("now"))),
                "prompt example | Got: " + result);

        List<List<String>> itemsList = List.of(
                List.of(), List.of("a"), List.of("", ""), List.of("ab", "ba", "ab"), List.of("abc", "abd"),
                List.of("Ab", "bA", "ab"), List.of("aab", "aba", "abb"));
        List<List<List<String>>> expecteds = List.of(
                List.of(), List.of(List.of("a")), List.of(List.of("", "")), List.of(List.of("ab", "ba", "ab")),
                List.of(List.of("abc"), List.of("abd")), List.of(List.of("Ab", "bA"), List.of("ab")),
                List.of(List.of("aab", "aba"), List.of("abb")));
        int testNumber = 1;
        for (int i = 0; i < itemsList.size(); i++) {
            testNumber++;
            List<String> items = itemsList.get(i);
            List<List<String>> expected = expecteds.get(i);
            result = groupAnagrams(items);
            check(testNumber, result.equals(expected) && expected.equals(groupAnagramsByCounts(items)),
                    items + " | Expected: " + expected + ", Got: " + result);
        }

        testNumber++;
        Random rng = new Random(195);
        List<List<String>> bad = new ArrayList<>();
        for (int round = 0; round < 1500; round++) {
            List<String> items = new ArrayList<>();
            int count = rng.nextInt(13);
            for (int w = 0; w < count; w++) {
                StringBuilder word = new StringBuilder();
                int length = rng.nextInt(5);
                for (int c = 0; c < length; c++) {
                    word.append("abc".charAt(rng.nextInt(3)));
                }
                items.add(word.toString());
            }
            result = groupAnagrams(items);
            List<String> flat = new ArrayList<>();
            boolean sameGroupOk = true;
            Set<String> keys = new HashSet<>();
            for (List<String> group : result) {
                flat.addAll(group);
                for (String w : group) {
                    sameGroupOk &= sortedLetters(w).equals(sortedLetters(group.get(0)));
                }
                keys.add(sortedLetters(group.get(0)));
            }
            List<String> sortedItems = new ArrayList<>(items);
            flat.sort(null);
            sortedItems.sort(null);
            boolean distinctGroupsOk = keys.size() == result.size();
            if (!result.equals(groupAnagramsByCounts(items)) || !flat.equals(sortedItems) || !sameGroupOk
                    || !distinctGroupsOk) {
                bad.add(items);
            }
        }
        check(testNumber, bad.isEmpty(), "1500 seeded random word lists: every word appears once, each group holds "
                + "true anagrams, no two groups are anagrams of each other, and the count-key method agrees | Bad: "
                + bad.subList(0, Math.min(1, bad.size())));

        testNumber++;
        List<String> many = new ArrayList<>();
        for (int i = 0; i < 50_000; i++) {
            List<Character> letters = new ArrayList<>();
            for (char c : "abcdefghij".toCharArray()) {
                letters.add(c);
            }
            java.util.Collections.shuffle(letters, new Random(i % 500));
            StringBuilder word = new StringBuilder();
            for (int j = 0; j < 6; j++) {
                word.append(letters.get(j));
            }
            many.add(word.toString());
        }
        int placed = 0;
        for (List<String> group : groupAnagrams(many)) {
            placed += group.size();
        }
        check(testNumber, placed == 50_000, "50000 words are all placed");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
