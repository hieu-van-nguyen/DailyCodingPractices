/*
 * This problem was asked by Triplebyte.
 *
 * Implement a data structure which carries out the following operations
 * without resizing the underlying array:
 *
 * add(value): Add a value to the set of values.
 * check(value): Check whether a value is in the set.
 * The check method may return occasional false positives (in other words,
 * incorrectly identifying an element as part of the set), but should always
 * correctly identify a true element.
 */

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

/**
 * A Bloom filter: a fixed array of {@code numBits} bits and {@code numHashes} hash functions. {@link #add} sets
 * the bit at each of the value's hash positions; {@link #check} answers true only if ALL of those bits are set. A
 * value that was added always finds its own bits set, so there are never false negatives; a value that was not
 * added may happen to find every one of its bits set by other values, which is the allowed occasional false
 * positive. The array never grows, and the memory is the same however many values are added (the false-positive
 * rate simply rises as it fills).
 *
 * <p>The k positions come from ONE strong hash split into two numbers (double hashing:
 * position_i = h1 + i * h2 mod m). SHA-256 (truncated to 16 bytes) is used because {@code Object.hashCode()} of
 * arbitrary objects need not be stable between runs, which would make behaviour differ between runs. (The Python
 * original uses blake2b, which the Java standard library does not offer, so the exact bit positions differ.)
 *
 * <p>Values are keyed by their class and string form, so {@code 1}, {@code 1.0}, {@code "1"} and
 * {@code List.of(1)} are four different values. Anything with a stable {@code toString()} (numbers, strings,
 * lists of them, ...) works.
 *
 * <p>add / check: O(numHashes) time, O(1) extra space.
 */
public class BloomFilter {

    private final int numBits;
    private final int numHashes;
    private final byte[] bits;
    private int count;                              // number of add() calls

    public BloomFilter(int numBits, int numHashes) {
        if (numBits < 1 || numHashes < 1) {
            throw new IllegalArgumentException("numBits and numHashes must be at least 1");
        }
        this.numBits = numBits;
        this.numHashes = numHashes;
        this.bits = new byte[(int) (((long) numBits + 7) / 8)];
    }

    /** Sizes the filter with the standard formulas: m = -n ln p / (ln 2)^2 bits, k = (m / n) ln 2 hashes. */
    public static BloomFilter forCapacity(int expectedItems, double falsePositiveRate) {
        if (expectedItems < 1 || !(0 < falsePositiveRate && falsePositiveRate < 1)) {
            throw new IllegalArgumentException("need expectedItems >= 1 and 0 < falsePositiveRate < 1");
        }
        double ln2 = Math.log(2);
        long bitCount = (long) Math.ceil(-expectedItems * Math.log(falsePositiveRate) / (ln2 * ln2));
        if (bitCount > Integer.MAX_VALUE - 8) {
            throw new IllegalArgumentException("filter would be too large");
        }
        // Math.rint rounds halves to even, like Python's round().
        long hashes = Math.max(1, (long) Math.rint((double) bitCount / expectedItems * ln2));
        return new BloomFilter((int) bitCount, (int) Math.min(hashes, Integer.MAX_VALUE));
    }

    public int numBits() {
        return numBits;
    }

    public int numHashes() {
        return numHashes;
    }

    /** Number of add() calls so far. */
    public int count() {
        return count;
    }

    private int[] positions(Object value) {
        String key = value.getClass().getName() + ":" + value;
        MessageDigest sha;
        try {
            sha = MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
        byte[] digest = sha.digest(key.getBytes(StandardCharsets.UTF_8));
        long first = 0;
        long step = 0;
        for (int i = 0; i < 8; i++) {
            first = (first << 8) | (digest[i] & 0xFF);
            step = (step << 8) | (digest[8 + i] & 0xFF);
        }
        step |= 1;                                      // odd, so it never gets stuck on a short cycle
        long m = numBits;
        long firstMod = Long.remainderUnsigned(first, m);
        long stepMod = Long.remainderUnsigned(step, m);
        int[] result = new int[numHashes];
        for (int i = 0; i < numHashes; i++) {
            result[i] = (int) ((firstMod + (i % m) * stepMod) % m);   // both factors < 2^31, so no overflow
        }
        return result;
    }

    public void add(Object value) {
        for (int position : positions(value)) {
            bits[position >> 3] |= (byte) (1 << (position & 7));
        }
        count++;
    }

    /** True if the value may be in the set (never a false negative); false if it is definitely not. */
    public boolean check(Object value) {
        for (int position : positions(value)) {
            if ((bits[position >> 3] >> (position & 7) & 1) == 0) {
                return false;
            }
        }
        return true;
    }

    /** Same as {@link #check}, the counterpart of Python's {@code in} operator. */
    public boolean contains(Object value) {
        return check(value);
    }

    /** The theoretical chance that a value NOT in the set is reported present, given what was added so far. */
    public double expectedFalsePositiveRate() {
        return Math.pow(1 - Math.exp(-(double) numHashes * count / numBits), numHashes);
    }

    public int bitsSet() {
        int total = 0;
        for (byte b : bits) {
            total += Integer.bitCount(b & 0xFF);
        }
        return total;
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
        BloomFilter empty = new BloomFilter(1024, 4);
        boolean anyPresent = false;
        for (int v = 0; v < 1000; v++) {
            anyPresent |= empty.check(v);
        }
        check(1, !anyPresent && empty.bitsSet() == 0, "a new filter reports nothing as present");

        BloomFilter bloom = new BloomFilter(256, 3);
        for (String word : new String[]{"apple", "banana", "cherry"}) {
            bloom.add(word);
        }
        check(2, bloom.contains("apple") && bloom.contains("banana") && bloom.contains("cherry"),
                "values that were added are found");

        check(3, !bloom.check("durian"), "a value that was not added is (here) correctly absent");

        bloom = new BloomFilter(2048, 3);
        bloom.add(1);
        check(4, bloom.check(1) && !bloom.check("1") && !bloom.check(1.0) && !bloom.check(List.of(1)),
                "1, \"1\", 1.0 and [1] are different values");

        Random rng = new Random(118);
        bloom = new BloomFilter(4096, 4);
        List<String> items = new ArrayList<>();
        for (int i = 0; i < 5000; i++) {
            items.add("user-" + (rng.nextLong() & ((1L << 40) - 1)));
        }
        for (String item : items) {
            bloom.add(item);
        }
        List<String> missed = new ArrayList<>();
        for (String item : items) {
            if (!bloom.check(item)) {
                missed.add(item);
            }
        }
        check(5, missed.isEmpty(),
                "no false negatives, even when the filter is badly overfilled (5000 values in 4096 bits) | Missed: "
                        + missed.subList(0, Math.min(2, missed.size())));

        bloom = new BloomFilter(64, 3);
        byte[] storage = bloom.bits;
        int size = bloom.bits.length;
        for (int i = 0; i < 10_000; i++) {
            bloom.add(i);
        }
        check(6, bloom.bits == storage && bloom.bits.length == size && size == 8,
                "the underlying array is never resized or replaced (" + size + " bytes before and after 10000 adds)");

        boolean allYes = true;
        for (int i = 2000; i < 3000; i++) {
            allYes &= bloom.check(i);
        }
        check(7, allYes && bloom.check("never added"),
                "a saturated filter says yes to everything: false positives are the price of the fixed size");

        bloom = forCapacity(1000, 0.01);
        List<String> members = new ArrayList<>();
        for (int i = 0; i < 1000; i++) {
            members.add("member-" + i);
        }
        for (String member : members) {
            bloom.add(member);
        }
        int strangers = 20_000;
        int falsePositives = 0;
        for (int i = 0; i < strangers; i++) {
            if (bloom.check("stranger-" + i)) {
                falsePositives++;
            }
        }
        double measured = (double) falsePositives / strangers;
        double predicted = bloom.expectedFalsePositiveRate();
        boolean allMembers = true;
        for (String member : members) {
            allMembers &= bloom.check(member);
        }
        boolean ok = allMembers && measured < 0.02 && Math.abs(measured - predicted) < 0.01;
        check(8, ok, "sized for 1000 values at 1%: " + bloom.numBits() + " bits, " + bloom.numHashes()
                + " hashes; measured false-positive rate " + String.format("%.4f", measured) + " vs predicted "
                + String.format("%.4f", predicted));

        BloomFilter first = new BloomFilter(500, 3);
        BloomFilter second = new BloomFilter(500, 3);
        for (int v = 0; v < 50; v++) {
            first.add(v);
            second.add(v);
        }
        check(9, Arrays.equals(first.bits, second.bits),
                "the same adds give the same bits in every run (hashing is not randomised)");

        List<String> errors = new ArrayList<>();
        int[][] badSizes = {{0, 3}, {10, 0}};
        for (int[] sizes : badSizes) {
            try {
                new BloomFilter(sizes[0], sizes[1]);
                errors.add(Arrays.toString(sizes));
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        int[] badItems = {0, 10, 10};
        double[] badRates = {0.01, 0, 1};
        for (int i = 0; i < badItems.length; i++) {
            try {
                forCapacity(badItems[i], badRates[i]);
                errors.add("(" + badItems[i] + ", " + badRates[i] + ")");
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        try {
            forCapacity(10, Double.NaN);
            errors.add("NaN rate");
        } catch (IllegalArgumentException expected) {
            // expected
        }
        check(10, errors.isEmpty(), "invalid sizes raise IllegalArgumentException | Accepted: " + errors);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
