/*
 * This problem was asked by Google.
 *
 * Implement a file syncing algorithm for two computers over a low-bandwidth
 * network. What if we know the files in the two computers are mostly the
 * same?
 */

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class FileSyncDelta {

    public static final int BLOCK_SIZE = 4;

    private FileSyncDelta() {
    }

    /**
     * One instruction of a sync plan: either {@code copy(index)} (take block {@code index} of the data the receiver
     * already has) or {@code literal(bytes)} (the raw bytes, which must be transmitted).
     */
    public static final class Instruction {
        public enum Action { COPY, LITERAL }

        private final Action action;
        private final int index;
        private final byte[] literal;

        private Instruction(Action action, int index, byte[] literal) {
            this.action = action;
            this.index = index;
            this.literal = literal;
        }

        public static Instruction copy(int index) {
            return new Instruction(Action.COPY, index, null);
        }

        public static Instruction literal(byte[] bytes) {
            return new Instruction(Action.LITERAL, -1, bytes.clone());
        }

        public Action action() {
            return action;
        }

        /** Index of the old block to copy (COPY only). */
        public int index() {
            return index;
        }

        /** The transmitted bytes (LITERAL only). */
        public byte[] literal() {
            return literal.clone();
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Instruction other && action == other.action && index == other.index
                    && Arrays.equals(literal, other.literal);
        }

        @Override
        public int hashCode() {
            return 31 * (31 * action.hashCode() + index) + Arrays.hashCode(literal);
        }

        @Override
        public String toString() {
            return action == Action.COPY ? "copy(" + index + ")"
                    : "literal(" + new String(literal, StandardCharsets.ISO_8859_1) + ")";
        }
    }

    private static String hashBlock(byte[] block) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(block));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static List<byte[]> split(byte[] data, int blockSize) {
        List<byte[]> blocks = new ArrayList<>();
        for (int i = 0; i < data.length; i += blockSize) {
            blocks.add(Arrays.copyOfRange(data, i, Math.min(data.length, i + blockSize)));
        }
        return blocks;
    }

    /**
     * A simplified version of the rsync idea: instead of resending the whole file, split the data the
     * <em>receiver</em> already has (oldData) into fixed-size blocks and hash each one. Then walk the
     * <em>sender's</em> newData in the same fixed-size blocks: if a chunk's hash matches an old block, transmit
     * just a tiny {@code copy(index)} reference instead of the raw bytes; otherwise transmit the literal bytes.
     * Only the delta (hashes plus literal/copy instructions) needs to cross the low-bandwidth link, not the whole
     * file.
     *
     * <p>Simplification: matches are block-aligned only (no rolling window), so an insertion/deletion that shifts
     * later content out of alignment with the old block boundaries will fall back to literal blocks for
     * everything after the shift. A production implementation (true rsync) uses a rolling checksum to find
     * matches at any byte offset.
     *
     * <p>Time Complexity: O(n + m), where n/m are the lengths of old/new data
     * <p>Space Complexity: O(n) for the old-block hash index
     */
    public static List<Instruction> computeSyncPlan(byte[] oldData, byte[] newData) {
        return computeSyncPlan(oldData, newData, BLOCK_SIZE);
    }

    public static List<Instruction> computeSyncPlan(byte[] oldData, byte[] newData, int blockSize) {
        if (blockSize < 1) {
            throw new IllegalArgumentException("blockSize must be at least 1");
        }
        List<byte[]> oldBlocks = split(oldData, blockSize);
        Map<String, Integer> hashToIndex = new HashMap<>();
        for (int index = 0; index < oldBlocks.size(); index++) {
            hashToIndex.putIfAbsent(hashBlock(oldBlocks.get(index)), index);
        }

        List<Instruction> plan = new ArrayList<>();
        for (byte[] chunk : split(newData, blockSize)) {
            Integer oldIndex = hashToIndex.get(hashBlock(chunk));
            if (oldIndex != null && Arrays.equals(oldBlocks.get(oldIndex), chunk)) {
                plan.add(Instruction.copy(oldIndex));
            } else {
                plan.add(Instruction.literal(chunk));
            }
        }
        return plan;
    }

    /**
     * Reconstructs the new file on the receiving side: for each {@code copy(index)} instruction, pull the
     * corresponding block straight out of the data already on disk; for each {@code literal(bytes)} instruction,
     * use the bytes that were actually transmitted. Deliberately independent of {@link #computeSyncPlan}: it must
     * work from the plan alone, the way a real receiver (which never sees newData) would.
     */
    public static byte[] applySyncPlan(byte[] oldData, List<Instruction> plan) {
        return applySyncPlan(oldData, plan, BLOCK_SIZE);
    }

    public static byte[] applySyncPlan(byte[] oldData, List<Instruction> plan, int blockSize) {
        if (blockSize < 1) {
            throw new IllegalArgumentException("blockSize must be at least 1");
        }
        List<byte[]> oldBlocks = split(oldData, blockSize);
        ByteArrayOutputStream result = new ByteArrayOutputStream();
        for (Instruction instruction : plan) {
            byte[] bytes = instruction.action() == Instruction.Action.COPY
                    ? oldBlocks.get(instruction.index()) : instruction.literal();
            result.write(bytes, 0, bytes.length);
        }
        return result.toByteArray();
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static byte[] bytes(String text) {
        return text.getBytes(StandardCharsets.ISO_8859_1);
    }

    private static boolean all(List<Instruction> plan, Instruction.Action action) {
        for (Instruction instruction : plan) {
            if (instruction.action() != action) {
                return false;
            }
        }
        return true;
    }

    private static boolean any(List<Instruction> plan, Instruction.Action action) {
        for (Instruction instruction : plan) {
            if (instruction.action() == action) {
                return true;
            }
        }
        return false;
    }

    public static void main(String[] args) {
        byte[] oldData = bytes("the quick brown fox jumps over the lazy dog");

        // Identical files: every block should be a copy reference.
        List<Instruction> plan1 = computeSyncPlan(oldData, oldData);
        byte[] reconstructed1 = applySyncPlan(oldData, plan1);
        check(1, all(plan1, Instruction.Action.COPY) && Arrays.equals(reconstructed1, oldData),
                "Identical files -> all copy instructions, round-trips");

        // Completely different file: every block should be literal.
        byte[] newData2 = bytes("zzzz!!!!####^^^^@@@@&&&&****~~~~");
        List<Instruction> plan2 = computeSyncPlan(oldData, newData2);
        byte[] reconstructed2 = applySyncPlan(oldData, plan2);
        check(2, all(plan2, Instruction.Action.LITERAL) && Arrays.equals(reconstructed2, newData2),
                "Completely different file -> all literal, round-trips");

        // Mostly-same file with a block-aligned change in the middle: the unaffected blocks before/after should
        // still be copies.
        byte[] newData3 = bytes("the quick GREEN fox jumps over the lazy dog");
        List<Instruction> plan3 = computeSyncPlan(oldData, newData3);
        byte[] reconstructed3 = applySyncPlan(oldData, plan3);
        boolean hasMix = any(plan3, Instruction.Action.COPY) && any(plan3, Instruction.Action.LITERAL);
        check(3, hasMix && Arrays.equals(reconstructed3, newData3),
                "Partial change -> mix of copy/literal, round-trips");

        // Empty old file: nothing to copy from, everything must be literal.
        List<Instruction> plan4 = computeSyncPlan(new byte[0], newData2);
        byte[] reconstructed4 = applySyncPlan(new byte[0], plan4);
        check(4, all(plan4, Instruction.Action.LITERAL) && Arrays.equals(reconstructed4, newData2),
                "Empty old file -> all literal, round-trips");

        // Empty new file: empty plan, empty reconstruction.
        List<Instruction> plan5 = computeSyncPlan(oldData, new byte[0]);
        byte[] reconstructed5 = applySyncPlan(oldData, plan5);
        check(5, plan5.isEmpty() && reconstructed5.length == 0, "Empty new file -> empty plan, empty round-trip");

        // Extra (Java-only) checks: a shifted insertion still round-trips, and bad block sizes are rejected.
        byte[] shifted = bytes("XX" + new String(oldData, StandardCharsets.ISO_8859_1));
        List<Instruction> plan6 = computeSyncPlan(oldData, shifted);
        check(6, Arrays.equals(applySyncPlan(oldData, plan6), shifted),
                "an insertion that shifts block alignment still round-trips (via literals)");

        Random rng = new Random(77);
        int bad = 0;
        for (int round = 0; round < 300; round++) {
            byte[] before = new byte[rng.nextInt(40)];
            for (int i = 0; i < before.length; i++) {
                before[i] = (byte) ('a' + rng.nextInt(3));
            }
            byte[] after = before.clone();
            for (int i = 0; i < after.length; i++) {
                if (rng.nextInt(10) == 0) {
                    after[i] = (byte) ('a' + rng.nextInt(3));
                }
            }
            int blockSize = 1 + rng.nextInt(6);
            if (!Arrays.equals(applySyncPlan(before, computeSyncPlan(before, after, blockSize), blockSize), after)) {
                bad++;
            }
        }
        check(7, bad == 0, "300 seeded random edits with random block sizes all round-trip | Bad: " + bad);

        boolean rejected = false;
        try {
            computeSyncPlan(oldData, oldData, 0);
        } catch (IllegalArgumentException expected) {
            rejected = true;
        }
        check(8, rejected, "block size < 1 raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
