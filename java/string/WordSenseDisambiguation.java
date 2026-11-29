/*
 * This problem was asked by Quora.
 *
 * Word sense disambiguation is the problem of determining which sense a word
 * takes on in a particular setting, if that word has multiple meanings. For
 * example, in the sentence "I went to get money from the bank", bank probably
 * means the place where people deposit money, not the land beside a river or
 * lake.
 *
 * Suppose you are given a list of meanings for several words, formatted like
 * so:
 *
 * {
 *     "word_1": ["meaning one", "meaning two", ...],
 *     ...
 *     "word_n": ["meaning one", "meaning two", ...]
 * }
 *
 * Given a sentence, most of whose words are contained in the meaning list
 * above, create an algorithm that determines the likely sense of each possibly
 * ambiguous word.
 *
 * (In Java the meaning list is a Map<String, List<String>>.)
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class WordSenseDisambiguation {

    private WordSenseDisambiguation() {
    }

    private static final Set<String> STOP_WORDS = Set.of((
            "a an the of to in on at by for with from and or but is are was were be been am i you he she it we they "
                    + "my your his her its our their this that these those as if then so not no do does did have has had")
            .split(" "));

    private static final Pattern WORD = Pattern.compile("[a-z0-9']+");

    private static List<String> tokenize(String text) {
        List<String> words = new ArrayList<>();
        Matcher m = WORD.matcher(text.toLowerCase(Locale.ROOT));
        while (m.find()) {
            words.add(m.group());
        }
        return words;
    }

    private static Set<String> contentWords(List<String> words) {
        Set<String> result = new HashSet<>();
        for (String word : words) {
            if (!STOP_WORDS.contains(word)) {
                result.add(word);
            }
        }
        return result;
    }

    /**
     * A simplified Lesk algorithm. A word's sense is judged by the company it keeps: for every ambiguous word of
     * the sentence, score each of its meanings by how many content words (everything except common function
     * words like "the" and "of") the meaning's text shares with the REST of the sentence, and pick the meaning
     * with the highest overlap. The word being decided is excluded from its own context, but other ambiguous
     * words count, so "bank" is helped by "money" and "deposit".
     *
     * <p>Ties (including no overlap at all) go to the FIRST listed meaning, so list the most common sense first,
     * the usual dictionary convention.
     *
     * <p>{@code meanings} maps word to a list of meaning texts; matching is case-insensitive. Returns a map (in
     * order of first occurrence in the sentence) from word to chosen meaning for the words of the sentence that
     * appear in {@code meanings} (words with an empty list of meanings are skipped; a word appearing twice is
     * decided once).
     *
     * <p>Time Complexity: O(W * M * L) for W sentence words, M meanings each, L words per meaning
     * <p>Space Complexity: O(L)
     */
    public static Map<String, String> disambiguate(String sentence, Map<String, List<String>> meanings) {
        Map<String, List<String>> table = new LinkedHashMap<>();
        for (Map.Entry<String, List<String>> entry : meanings.entrySet()) {
            if (!entry.getValue().isEmpty()) {
                table.put(entry.getKey().toLowerCase(Locale.ROOT), entry.getValue());
            }
        }
        List<String> words = tokenize(sentence);
        Map<String, String> chosen = new LinkedHashMap<>();
        for (int position = 0; position < words.size(); position++) {
            String word = words.get(position);
            if (!table.containsKey(word) || chosen.containsKey(word)) {
                continue;
            }
            List<String> rest = new ArrayList<>(words.subList(0, position));
            rest.addAll(words.subList(position + 1, words.size()));
            Set<String> context = contentWords(rest);
            int bestScore = -1;
            String bestMeaning = null;
            for (String meaning : table.get(word)) {
                Set<String> overlap = contentWords(tokenize(meaning));
                overlap.retainAll(context);
                if (overlap.size() > bestScore) {
                    bestScore = overlap.size();
                    bestMeaning = meaning;
                }
            }
            chosen.put(word, bestMeaning);
        }
        return chosen;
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
        Map<String, List<String>> meanings = new LinkedHashMap<>();
        meanings.put("bank", List.of("a financial institution where people deposit and borrow money",
                "the land beside a river or lake"));
        meanings.put("bat", List.of("a flying nocturnal mammal that lives in caves",
                "a wooden club used to hit the ball in baseball"));
        meanings.put("spring", List.of("the season after winter with new flowers",
                "a coiled piece of metal that returns to its shape", "a source of water from the ground"));
        meanings.put("money", List.of("currency used to buy things"));

        Map<String, String> result = disambiguate("I went to get money from the bank", meanings);
        check(1, result.get("bank").startsWith("a financial institution"),
                "prompt example: bank next to money means the financial institution | Got: " + result.get("bank"));

        result = disambiguate("We sat on the bank of the river and watched the lake", meanings);
        check(2, "the land beside a river or lake".equals(result.get("bank")),
                "river and lake point to the land beside water | Got: " + result.get("bank"));

        check(3, disambiguate("He swung the bat and hit the ball", meanings).get("bat").startsWith("a wooden club"),
                "hit the ball selects the baseball bat");

        List<String> reversedBat = new ArrayList<>(meanings.get("bat"));
        Collections.reverse(reversedBat);
        Map<String, List<String>> reordered = new LinkedHashMap<>();
        reordered.put("bat", reversedBat);
        result = disambiguate("The bat is a nocturnal mammal that sleeps in caves", reordered);
        check(4, result.get("bat").startsWith("a flying"),
                "the animal sense is chosen even when it is listed second (nocturnal, mammal and caves overlap with it)"
                        + " | Got: " + result.get("bat"));

        check(5, disambiguate("The spring was cold, with winter flowers", meanings).get("spring").startsWith("the season")
                        && disambiguate("Water came from a spring in the ground", meanings).get("spring")
                        .startsWith("a source of water"),
                "three senses: season (winter, flowers), water source (water, ground)");

        result = disambiguate("Nothing here is ambiguous", meanings);
        check(6, result.isEmpty(), "sentences with no listed word give no decisions");

        result = disambiguate("bank", meanings);
        check(7, result.get("bank").startsWith("a financial"),
                "no context at all: ties go to the first listed (most common) sense");

        result = disambiguate("Bank money, BANK river", meanings);
        check(8, new ArrayList<>(result.keySet()).equals(List.of("bank", "money")),
                "case-insensitive, and a word that occurs twice is decided once | Got: " + new ArrayList<>(result.keySet()));

        Map<String, List<String>> withBat = new LinkedHashMap<>(meanings);
        withBat.put("bat", List.of("a flying mammal", "a club to hit the ball"));
        result = disambiguate("I saw the bat near the bank where people deposit money", withBat);
        check(9, result.get("bank").startsWith("a financial") && "a flying mammal".equals(result.get("bat")),
                "several ambiguous words in one sentence are each decided | Got: " + result);

        Map<String, List<String>> emptyMeanings = new LinkedHashMap<>();
        emptyMeanings.put("bank", List.of());
        check(10, disambiguate("the bank", emptyMeanings).isEmpty() && disambiguate("", meanings).isEmpty(),
                "words with no meanings, and an empty sentence, are skipped");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
