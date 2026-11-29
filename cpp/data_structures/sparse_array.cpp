/*
 * This problem was asked by Facebook.
 *
 * You have a large array with most of the elements as zero.
 *
 * Use a more space-efficient data structure, SparseArray, that implements
 * the same interface:
 *
 * - init(arr, size): initialize with the original large array and size.
 * - set(i, val): updates index at i with val.
 * - get(i): gets the value at index i
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

/**
 * Stores only the non-zero entries in a map {index: value}; every other index is implicitly 0. Setting a position
 * to 0 removes its entry, so memory stays proportional to the number of non-zeros. The constructor plays the role
 * of init(arr, size): it copies the first `size` elements of arr (fewer if arr is shorter).
 *
 * Indices outside [0, size) throw std::out_of_range, like a real array (Java IndexOutOfBoundsException).
 *
 * Time Complexity: O(1) average for get/set; O(size) for init (one scan)
 * Space Complexity: O(k), where k is the number of non-zero elements
 */
class SparseArray {
public:
    /** A negative size throws std::invalid_argument. */
    SparseArray(const std::vector<int64_t>& arr, int32_t size) : size_(size) {
        if (size < 0) {
            throw std::invalid_argument("size must be non-negative");
        }
        const auto limit = static_cast<int32_t>(std::min(arr.size(), static_cast<std::size_t>(size)));
        for (int32_t i = 0; i < limit; ++i) {
            if (arr[static_cast<std::size_t>(i)] != 0) {
                values_[i] = arr[static_cast<std::size_t>(i)];
            }
        }
    }

    int32_t size() const { return size_; }

    /** Number of entries actually stored (the non-zero elements). */
    int32_t storedCount() const { return static_cast<int32_t>(values_.size()); }

    void set(int32_t i, int64_t val) {
        checkIndex(i);
        if (val == 0) {
            values_.erase(i);
        } else {
            values_[i] = val;
        }
    }

    int64_t get(int32_t i) const {
        checkIndex(i);
        const auto it = values_.find(i);
        return it == values_.end() ? 0 : it->second;
    }

private:
    int32_t size_;
    std::unordered_map<int32_t, int64_t> values_;

    void checkIndex(int32_t i) const {
        if (i < 0 || i >= size_) {
            throw std::out_of_range(std::format("index {} out of range for size {}", i, size_));
        }
    }
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    std::vector<int64_t> arr(1000, 0);
    arr[3] = 7;
    arr[500] = -2;
    arr[999] = 9;
    SparseArray sparse(arr, 1000);

    check(1, sparse.get(3) == 7 && sparse.get(500) == -2 && sparse.get(999) == 9, "non-zero values read back");
    check(2, sparse.get(0) == 0 && sparse.get(998) == 0, "untouched indices are 0");
    check(3, sparse.storedCount() == 3,
          std::format("only 3 entries stored for 1000 slots | Got: {}", sparse.storedCount()));

    sparse.set(10, 5);
    check(4, sparse.get(10) == 5 && sparse.storedCount() == 4, "set a new non-zero value");

    sparse.set(3, 0);
    check(5, sparse.get(3) == 0 && sparse.storedCount() == 3, "setting 0 frees the entry");

    sparse.set(500, 11);
    check(6, sparse.get(500) == 11, "overwrite existing value");

    // The Python test numbers both out-of-range checks 7; here they are numbered consecutively.
    try {
        sparse.get(1000);
        check(7, false, "get(1000) | Expected: IndexOutOfBoundsException, Got: no exception");
    } catch (const std::out_of_range&) {
        check(7, true, "get(1000) throws IndexOutOfBoundsException");
    }
    try {
        sparse.set(-1, 1);
        check(8, false, "set(-1, 1) | Expected: IndexOutOfBoundsException, Got: no exception");
    } catch (const std::out_of_range&) {
        check(8, true, "set(-1, 1) throws IndexOutOfBoundsException");
    }

    SparseArray shorter({1, 0, 2, 3}, 2);
    check(9, shorter.size() == 2 && shorter.get(0) == 1 && shorter.get(1) == 0 && shorter.storedCount() == 1,
          "size smaller than arr truncates");

    SparseArray longer({4}, 3);
    bool ok = longer.size() == 3 && longer.get(0) == 4 && longer.get(2) == 0;
    try {
        SparseArray rejected({}, -1);
        ok = false;
    } catch (const std::invalid_argument&) {
        // expected
    }
    check(10, ok, "size larger than arr pads with zeros, and a negative size throws IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
