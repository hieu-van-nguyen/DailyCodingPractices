// This problem was asked by Facebook.
//
// You have a large array with most of the elements as zero.
//
// Use a more space-efficient data structure, SparseArray, that implements
// the same interface:
//
// - init(arr, size): initialize with the original large array and size.
// - set(i, val): updates index at i with val.
// - get(i): gets the value at index i

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Stores only the non-zero entries in a map {index: value}; every other index is implicitly 0. Setting a position
/// to 0 removes its entry, so memory stays proportional to the number of non-zeros. The constructor plays the role
/// of init(arr, size): it copies the first `size` elements of arr (fewer if arr is shorter).
///
/// Indices outside [0, size) return `Err` (the Java IndexOutOfBoundsException), like a bounds-checked array.
///
/// Time Complexity: O(1) average for get/set; O(size) for init (one scan)
/// Space Complexity: O(k), where k is the number of non-zero elements
pub struct SparseArray {
    size: usize,
    values: HashMap<usize, i64>,
}

impl SparseArray {
    /// A negative size returns Err (the Java IllegalArgumentException).
    pub fn new(arr: &[i64], size: i64) -> Result<SparseArray, String> {
        if size < 0 {
            return Err("size must be non-negative".to_string());
        }
        let size_u = size as usize;
        let mut values: HashMap<usize, i64> = HashMap::new();
        let limit = if arr.len() < size_u { arr.len() } else { size_u };
        for i in 0..limit {
            if arr[i] != 0 {
                values.insert(i, arr[i]);
            }
        }
        Ok(SparseArray { size: size_u, values: values })
    }

    pub fn size(&self) -> usize {
        self.size
    }

    /// Number of entries actually stored (the non-zero elements).
    pub fn stored_count(&self) -> usize {
        self.values.len()
    }

    fn check_index(&self, i: i64) -> Result<usize, String> {
        if i < 0 || i >= self.size as i64 {
            return Err(format!("index {} out of range for size {}", i, self.size));
        }
        Ok(i as usize)
    }

    pub fn set(&mut self, i: i64, val: i64) -> Result<(), String> {
        let idx = self.check_index(i)?;
        if val == 0 {
            self.values.remove(&idx);
        } else {
            self.values.insert(idx, val);
        }
        Ok(())
    }

    pub fn get(&self, i: i64) -> Result<i64, String> {
        let idx = self.check_index(i)?;
        match self.values.get(&idx) {
            Some(v) => Ok(*v),
            None => Ok(0),
        }
    }
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!("Test {}: {} | {}", number, if ok { "PASS" } else { "FAIL" }, description);
        if !ok {
            self.failures += 1;
        }
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut arr: Vec<i64> = vec![0i64; 1000];
    arr[3] = 7;
    arr[500] = -2;
    arr[999] = 9;
    let mut sparse = SparseArray::new(&arr, 1000).unwrap();

    t.check(
        1,
        sparse.get(3) == Ok(7) && sparse.get(500) == Ok(-2) && sparse.get(999) == Ok(9),
        "non-zero values read back",
    );
    t.check(2, sparse.get(0) == Ok(0) && sparse.get(998) == Ok(0), "untouched indices are 0");
    t.check(
        3,
        sparse.stored_count() == 3,
        &format!("only 3 entries stored for 1000 slots | Got: {}", sparse.stored_count()),
    );

    sparse.set(10, 5).unwrap();
    t.check(4, sparse.get(10) == Ok(5) && sparse.stored_count() == 4, "set a new non-zero value");

    sparse.set(3, 0).unwrap();
    t.check(5, sparse.get(3) == Ok(0) && sparse.stored_count() == 3, "setting 0 frees the entry");

    sparse.set(500, 11).unwrap();
    t.check(6, sparse.get(500) == Ok(11), "overwrite existing value");

    // The Python test numbers both out-of-range checks 7; here they are numbered consecutively.
    if sparse.get(1000).is_ok() {
        t.check(7, false, "get(1000) | Expected: Err (out of range), Got: Ok");
    } else {
        t.check(7, true, "get(1000) returns Err (out of range)");
    }
    if sparse.set(-1, 1).is_ok() {
        t.check(8, false, "set(-1, 1) | Expected: Err (out of range), Got: Ok");
    } else {
        t.check(8, true, "set(-1, 1) returns Err (out of range)");
    }

    let shorter = SparseArray::new(&[1, 0, 2, 3], 2).unwrap();
    t.check(
        9,
        shorter.size() == 2 && shorter.get(0) == Ok(1) && shorter.get(1) == Ok(0) && shorter.stored_count() == 1,
        "size smaller than arr truncates",
    );

    let longer = SparseArray::new(&[4], 3).unwrap();
    let mut ok = longer.size() == 3 && longer.get(0) == Ok(4) && longer.get(2) == Ok(0);
    if SparseArray::new(&[], -1).is_ok() {
        ok = false;
    }
    t.check(10, ok, "size larger than arr pads with zeros, and a negative size returns Err");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
