/*
 * This problem was asked by Google.
 *
 * Implement a file syncing algorithm for two computers over a low-bandwidth
 * network. What if we know the files in the two computers are mostly the
 * same?
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace {

// Java's java.util.Random (48-bit LCG), so the seeded streams match Java exactly.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        } else {
            int32_t u = r;
            for (;;) {
                r = u % bound;
                const uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(t) >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

using Bytes = std::vector<uint8_t>;

// Small in-file SHA-256 (the standard library has none); returns the lowercase hex digest.
std::string sha256Hex(const Bytes& data) {
    static constexpr std::array<uint32_t, 64> K = {
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2};
    const auto rotr = [](uint32_t x, int n) { return static_cast<uint32_t>((x >> n) | (x << (32 - n))); };

    std::array<uint32_t, 8> h = {0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
                                 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19};
    Bytes message = data;
    message.push_back(0x80);
    while (message.size() % 64 != 56) {
        message.push_back(0);
    }
    const uint64_t bitLength = static_cast<uint64_t>(data.size()) * 8;
    for (int shift = 56; shift >= 0; shift -= 8) {
        message.push_back(static_cast<uint8_t>(bitLength >> shift));
    }

    for (size_t chunk = 0; chunk < message.size(); chunk += 64) {
        std::array<uint32_t, 64> w{};
        for (size_t i = 0; i < 16; ++i) {
            const size_t at = chunk + i * 4;
            w[i] = (static_cast<uint32_t>(message[at]) << 24) | (static_cast<uint32_t>(message[at + 1]) << 16)
                   | (static_cast<uint32_t>(message[at + 2]) << 8) | static_cast<uint32_t>(message[at + 3]);
        }
        for (size_t i = 16; i < 64; ++i) {
            const uint32_t s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >> 3);
            const uint32_t s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16] + s0 + w[i - 7] + s1;
        }
        std::array<uint32_t, 8> v = h;
        for (size_t i = 0; i < 64; ++i) {
            const uint32_t s1 = rotr(v[4], 6) ^ rotr(v[4], 11) ^ rotr(v[4], 25);
            const uint32_t ch = (v[4] & v[5]) ^ (~v[4] & v[6]);
            const uint32_t t1 = v[7] + s1 + ch + K[i] + w[i];
            const uint32_t s0 = rotr(v[0], 2) ^ rotr(v[0], 13) ^ rotr(v[0], 22);
            const uint32_t maj = (v[0] & v[1]) ^ (v[0] & v[2]) ^ (v[1] & v[2]);
            const uint32_t t2 = s0 + maj;
            v[7] = v[6];
            v[6] = v[5];
            v[5] = v[4];
            v[4] = v[3] + t1;
            v[3] = v[2];
            v[2] = v[1];
            v[1] = v[0];
            v[0] = t1 + t2;
        }
        for (size_t i = 0; i < 8; ++i) {
            h[i] += v[i];
        }
    }

    std::string hex;
    for (uint32_t word : h) {
        hex += std::format("{:08x}", word);
    }
    return hex;
}

}  // namespace

static constexpr int32_t BLOCK_SIZE = 4;

/**
 * One instruction of a sync plan: either copy(index) (take block index of the data the receiver
 * already has) or literal(bytes) (the raw bytes, which must be transmitted).
 */
class Instruction {
public:
    enum class Action { COPY, LITERAL };

    static Instruction copy(int32_t index) {
        return Instruction(Action::COPY, index, Bytes{});
    }

    static Instruction literal(const Bytes& bytes) {
        return Instruction(Action::LITERAL, -1, bytes);
    }

    Action action() const {
        return action_;
    }

    /** Index of the old block to copy (COPY only). */
    int32_t index() const {
        return index_;
    }

    /** The transmitted bytes (LITERAL only). */
    Bytes literal() const {
        return literal_;
    }

    bool operator==(const Instruction& other) const {
        return action_ == other.action_ && index_ == other.index_ && literal_ == other.literal_;
    }

    // Java mixes in an identity hash of the enum constant; the ordinal stands in for it here.
    int32_t hashCode() const {
        uint32_t literalHash = 1;
        for (uint8_t b : literal_) {
            literalHash = 31U * literalHash + static_cast<uint32_t>(static_cast<int32_t>(static_cast<int8_t>(b)));
        }
        const auto ordinal = static_cast<uint32_t>(action_);
        return static_cast<int32_t>(31U * (31U * ordinal + static_cast<uint32_t>(index_)) + literalHash);
    }

    std::string toString() const {
        return action_ == Action::COPY ? "copy(" + std::to_string(index_) + ")"
                                       : "literal(" + std::string(literal_.begin(), literal_.end()) + ")";
    }

private:
    Action action_;
    int32_t index_;
    Bytes literal_;

    Instruction(Action action, int32_t index, Bytes literal)
        : action_(action), index_(index), literal_(std::move(literal)) {}
};

static std::string hashBlock(const Bytes& block) {
    return sha256Hex(block);
}

static std::vector<Bytes> split(const Bytes& data, int32_t blockSize) {
    std::vector<Bytes> blocks;
    const auto step = static_cast<size_t>(blockSize);
    for (size_t i = 0; i < data.size(); i += step) {
        const size_t end = std::min(data.size(), i + step);
        blocks.emplace_back(data.begin() + static_cast<std::ptrdiff_t>(i), data.begin() + static_cast<std::ptrdiff_t>(end));
    }
    return blocks;
}

/**
 * A simplified version of the rsync idea: instead of resending the whole file, split the data the
 * <em>receiver</em> already has (oldData) into fixed-size blocks and hash each one. Then walk the
 * <em>sender's</em> newData in the same fixed-size blocks: if a chunk's hash matches an old block, transmit
 * just a tiny copy(index) reference instead of the raw bytes; otherwise transmit the literal bytes.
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
static std::vector<Instruction> computeSyncPlan(const Bytes& oldData, const Bytes& newData,
                                                int32_t blockSize = BLOCK_SIZE) {
    if (blockSize < 1) {
        throw std::invalid_argument("blockSize must be at least 1");
    }
    const std::vector<Bytes> oldBlocks = split(oldData, blockSize);
    std::unordered_map<std::string, int32_t> hashToIndex;
    for (size_t index = 0; index < oldBlocks.size(); ++index) {
        hashToIndex.emplace(hashBlock(oldBlocks[index]), static_cast<int32_t>(index));  // putIfAbsent
    }

    std::vector<Instruction> plan;
    for (const Bytes& chunk : split(newData, blockSize)) {
        const auto found = hashToIndex.find(hashBlock(chunk));
        if (found != hashToIndex.end() && oldBlocks[static_cast<size_t>(found->second)] == chunk) {
            plan.push_back(Instruction::copy(found->second));
        } else {
            plan.push_back(Instruction::literal(chunk));
        }
    }
    return plan;
}

/**
 * Reconstructs the new file on the receiving side: for each copy(index) instruction, pull the
 * corresponding block straight out of the data already on disk; for each literal(bytes) instruction,
 * use the bytes that were actually transmitted. Deliberately independent of computeSyncPlan: it must
 * work from the plan alone, the way a real receiver (which never sees newData) would.
 */
static Bytes applySyncPlan(const Bytes& oldData, const std::vector<Instruction>& plan, int32_t blockSize = BLOCK_SIZE) {
    if (blockSize < 1) {
        throw std::invalid_argument("blockSize must be at least 1");
    }
    const std::vector<Bytes> oldBlocks = split(oldData, blockSize);
    Bytes result;
    for (const Instruction& instruction : plan) {
        const Bytes bytes = instruction.action() == Instruction::Action::COPY
                                ? oldBlocks.at(static_cast<size_t>(instruction.index()))
                                : instruction.literal();
        result.insert(result.end(), bytes.begin(), bytes.end());
    }
    return result;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static Bytes bytes(const std::string& text) {
    return Bytes(text.begin(), text.end());  // ISO_8859_1: one byte per char
}

static bool all(const std::vector<Instruction>& plan, Instruction::Action action) {
    for (const Instruction& instruction : plan) {
        if (instruction.action() != action) {
            return false;
        }
    }
    return true;
}

static bool any(const std::vector<Instruction>& plan, Instruction::Action action) {
    for (const Instruction& instruction : plan) {
        if (instruction.action() == action) {
            return true;
        }
    }
    return false;
}

int main() {
    const Bytes oldData = bytes("the quick brown fox jumps over the lazy dog");

    // Identical files: every block should be a copy reference.
    const auto plan1 = computeSyncPlan(oldData, oldData);
    const Bytes reconstructed1 = applySyncPlan(oldData, plan1);
    check(1, all(plan1, Instruction::Action::COPY) && reconstructed1 == oldData,
          "Identical files -> all copy instructions, round-trips");

    // Completely different file: every block should be literal.
    const Bytes newData2 = bytes("zzzz!!!!####^^^^@@@@&&&&****~~~~");
    const auto plan2 = computeSyncPlan(oldData, newData2);
    const Bytes reconstructed2 = applySyncPlan(oldData, plan2);
    check(2, all(plan2, Instruction::Action::LITERAL) && reconstructed2 == newData2,
          "Completely different file -> all literal, round-trips");

    // Mostly-same file with a block-aligned change in the middle: the unaffected blocks before/after should
    // still be copies.
    const Bytes newData3 = bytes("the quick GREEN fox jumps over the lazy dog");
    const auto plan3 = computeSyncPlan(oldData, newData3);
    const Bytes reconstructed3 = applySyncPlan(oldData, plan3);
    const bool hasMix = any(plan3, Instruction::Action::COPY) && any(plan3, Instruction::Action::LITERAL);
    check(3, hasMix && reconstructed3 == newData3, "Partial change -> mix of copy/literal, round-trips");

    // Empty old file: nothing to copy from, everything must be literal.
    const auto plan4 = computeSyncPlan(Bytes{}, newData2);
    const Bytes reconstructed4 = applySyncPlan(Bytes{}, plan4);
    check(4, all(plan4, Instruction::Action::LITERAL) && reconstructed4 == newData2,
          "Empty old file -> all literal, round-trips");

    // Empty new file: empty plan, empty reconstruction.
    const auto plan5 = computeSyncPlan(oldData, Bytes{});
    const Bytes reconstructed5 = applySyncPlan(oldData, plan5);
    check(5, plan5.empty() && reconstructed5.empty(), "Empty new file -> empty plan, empty round-trip");

    // Extra (Java-only) checks: a shifted insertion still round-trips, and bad block sizes are rejected.
    const Bytes shifted = bytes("XX" + std::string(oldData.begin(), oldData.end()));
    const auto plan6 = computeSyncPlan(oldData, shifted);
    check(6, applySyncPlan(oldData, plan6) == shifted,
          "an insertion that shifts block alignment still round-trips (via literals)");

    JavaRandom rng(77);
    int32_t bad = 0;
    for (int round = 0; round < 300; ++round) {
        Bytes before(static_cast<size_t>(rng.nextInt(40)));
        for (uint8_t& b : before) {
            b = static_cast<uint8_t>('a' + rng.nextInt(3));
        }
        Bytes after = before;
        for (uint8_t& b : after) {
            if (rng.nextInt(10) == 0) {
                b = static_cast<uint8_t>('a' + rng.nextInt(3));
            }
        }
        const int32_t blockSize = 1 + rng.nextInt(6);
        if (applySyncPlan(before, computeSyncPlan(before, after, blockSize), blockSize) != after) {
            ++bad;
        }
    }
    check(7, bad == 0, std::format("300 seeded random edits with random block sizes all round-trip | Bad: {}", bad));

    bool rejected = false;
    try {
        computeSyncPlan(oldData, oldData, 0);
    } catch (const std::invalid_argument&) {
        rejected = true;
    }
    check(8, rejected, "block size < 1 raises IllegalArgumentException");

    // Extra (C++-only) check: the in-file SHA-256 matches the published test vectors (empty, "abc", 2-block).
    check(9,
          sha256Hex(bytes("")) == "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
              && sha256Hex(bytes("abc")) == "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
              && sha256Hex(bytes("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq"))
                     == "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1",
          "in-file SHA-256 matches the standard test vectors");

    return failures > 0 ? 1 : 0;
}
