// This problem was asked by Amazon.
//
// Given a pivot x, and a list lst, partition the list into three parts.
//
// The first part contains all elements in lst that are less than x
// The second part contains all elements in lst that are equal to x
// The third part contains all elements in lst that are larger than x
// Ordering within a part can be arbitrary.
//
// For example, given x = 10 and lst = [9, 12, 3, 5, 14, 10, 10], one
// partition may be [9, 3, 5, 10, 10, 12, 14]
//
// (This is the same three-way partition as `sort_colors`, generalized
// from the fixed values 0/1/2 to an arbitrary pivot.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;

/// Java's java.util.Random linear congruential generator (same stream for the same seed).
struct Rng {
    seed: u64,
}

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng { seed: (seed ^ 0x5DEECE66D) & ((1u64 << 48) - 1) }
    }

    fn next_bits31(&mut self) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66D).wrapping_add(0xB) & ((1u64 << 48) - 1);
        (self.seed >> 17) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if bound & (bound - 1) == 0 {
            return (((bound as i64) * (self.next_bits31() as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next_bits31();
            let val = bits % bound;
            if bits.wrapping_sub(val).wrapping_add(bound - 1) >= 0 {
                return val;
            }
        }
    }
}

/// Dutch national flag with three pointers: `lo` is the end of the "less than x" region, `hi` is the
/// start of the "greater than x" region, and `i` scans the unclassified middle. A smaller element is
/// swapped into the low region, a larger one into the high region (and NOT advanced past, since the
/// swapped-in element is still unclassified), and an equal one is left in place.
///
/// Mutates `lst` in place.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn partition_around(lst: &mut [i32], x: i32) {
    let mut lo: usize = 0;
    let mut i: usize = 0;
    let mut hi: isize = lst.len() as isize - 1;
    while (i as isize) <= hi {
        if lst[i] < x {
            lst.swap(lo, i);
            lo += 1;
            i += 1;
        } else if lst[i] > x {
            lst.swap(i, hi as usize);
            hi -= 1;
        } else {
            i += 1;
        }
    }
}

/// Independent check: same multiset, and the three regions are in order.
pub fn is_valid_partition(result: &[i32], original: &[i32], x: i32) -> bool {
    let mut sorted_result: Vec<i32> = result.to_vec();
    let mut sorted_original: Vec<i32> = original.to_vec();
    sorted_result.sort();
    sorted_original.sort();
    if sorted_result != sorted_original {
        return false;
    }
    let mut stage: i32 = 0; // 0: expecting < x, 1: expecting == x, 2: expecting > x
    for &value in result.iter() {
        let kind: i32 = if value < x {
            0
        } else if value == x {
            1
        } else {
            2
        };
        if kind < stage {
            return false;
        }
        stage = kind;
    }
    true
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

    let pivots: Vec<i32> = vec![10, 5, 5, 5, 5, 0, 4, 7];
    let lists: Vec<Vec<i32>> = vec![
        vec![9, 12, 3, 5, 14, 10, 10],
        vec![],
        vec![5, 5, 5],
        vec![1, 2, 3],                // nothing equal or larger
        vec![9, 8, 7],                // nothing smaller or equal
        vec![3, -1, 0, 2, -5, 0, 1],  // negatives and zero pivot
        vec![4, 9, 1, 4, 9, 1, 4],
        vec![7],
    ];

    let mut number: u32 = 0;
    for i in 0..lists.len() {
        number += 1;
        let original: Vec<i32> = lists[i].clone();
        let mut lst: Vec<i32> = lists[i].clone();
        partition_around(&mut lst, pivots[i]);
        // The Java also asserted result == lst (same array object); here the partition is in place by construction.
        let ok = is_valid_partition(&lst, &original, pivots[i]);
        t.check(
            number,
            ok,
            &format!("x={}, lst={:?} | Got: {:?}", pivots[i], original, lst),
        );
    }

    // Extra (Java): random arrays, including extreme values.
    number += 1;
    let mut rng = Rng::new(19);
    let mut bad: i32 = 0;
    for _round in 0..1000 {
        let len = rng.next_int(20) as usize;
        let mut lst: Vec<i32> = Vec::new();
        for _ in 0..len {
            lst.push(rng.next_int(9) - 4);
        }
        let x: i32 = rng.next_int(9) - 4;
        let original: Vec<i32> = lst.clone();
        partition_around(&mut lst, x);
        if !is_valid_partition(&lst, &original, x) {
            bad += 1;
        }
    }
    let mut extremes: Vec<i32> = vec![i32::MAX, i32::MIN, 0, i32::MAX, i32::MIN];
    let extremes_original: Vec<i32> = extremes.clone();
    partition_around(&mut extremes, 0);
    let extremes_ok = is_valid_partition(&extremes, &extremes_original, 0);
    t.check(
        number,
        bad == 0 && extremes_ok,
        &format!(
            "1000 seeded random arrays and extreme int values partition correctly | Bad: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
