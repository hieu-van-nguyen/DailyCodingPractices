// This problem was asked by Google.
//
// Let A be an N by M matrix in which every row and every column is sorted.
//
// Given i1, j1, i2, and j2, compute the number of elements of M smaller
// than M[i1, j1] and larger than M[i2, j2].
//
// For example, given the following matrix:
//
// [[1, 3, 7, 10, 15, 20],
//  [2, 6, 9, 14, 22, 25],
//  [3, 8, 10, 15, 25, 30],
//  [10, 11, 12, 23, 30, 35],
//  [20, 25, 30, 35, 40, 45]]
//
// And i1 = 1, j1 = 1, i2 = 3, j2 = 3, return 15 as there are 15 numbers in
// the matrix smaller than 6 or greater than 23.
//
// Erratum: counted literally, the example has 14 such numbers -- 4 below 6
// (1, 3, 2, 3) and 10 above 23 (25, 25, 30, 30, 35, 25, 30, 35, 40, 45).
// The prompt's 15 appears if exactly one boundary value is also counted
// (6 itself -> 5 + 10, or 23 itself -> 4 + 11). The default here follows
// the wording ("smaller than", "larger than"); `include_low = true`
// reproduces the prompt's 15.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Strict boundaries: counts x < low or x > high. See `count_outside`.
pub fn count_outside_strict(matrix: &[Vec<i32>], i1: usize, j1: usize, i2: usize, j2: usize) -> i32 {
    count_outside(matrix, i1, j1, i2, j2, false, false)
}

/// Counts elements x with x < low or x > high, where low = M[i1][j1] and high = M[i2][j2]. (The prompt says
/// "and", but no element can be both below low and above high unless low > high, so "or" is the only reading
/// that makes the count meaningful.) `include_low` makes the first test x <= low and `include_high`
/// makes the second x >= high.
///
/// If the two conditions overlap they cover every element, and the answer is N * M: that happens when
/// low > high, or when low == high and at least one boundary is included.
///
/// Each count walks a staircase from the top-right corner: because the columns are sorted, the number of
/// elements below a threshold can only shrink as we go down the rows, so one pointer only moves left. That
/// makes each count O(N + M) instead of scanning all N * M elements. An empty matrix returns 0.
///
/// Time Complexity: O(N + M)
/// Space Complexity: O(1)
pub fn count_outside(
    matrix: &[Vec<i32>],
    i1: usize,
    j1: usize,
    i2: usize,
    j2: usize,
    include_low: bool,
    include_high: bool,
) -> i32 {
    if matrix.is_empty() || matrix[0].is_empty() {
        return 0;
    }
    let low: i32 = matrix[i1][j1];
    let high: i32 = matrix[i2][j2];
    let total: i32 = (matrix.len() * matrix[0].len()) as i32;
    if low > high || (low == high && (include_low || include_high)) {
        return total;
    }

    let below: i32 = if include_low { count_at_most(matrix, low) } else { count_below(matrix, low) };
    let above: i32 = total - (if include_high { count_below(matrix, high) } else { count_at_most(matrix, high) });
    below + above
}

/// Number of elements strictly less than value, by a staircase walk.
fn count_below(matrix: &[Vec<i32>], value: i32) -> i32 {
    let mut count: i32 = 0;
    let mut col: i64 = matrix[0].len() as i64 - 1;
    for row in matrix.iter() {
        while col >= 0 && row[col as usize] >= value {
            col -= 1;
        }
        count += (col + 1) as i32;
    }
    count
}

/// Number of elements <= value, by a staircase walk.
fn count_at_most(matrix: &[Vec<i32>], value: i32) -> i32 {
    let mut count: i32 = 0;
    let mut col: i64 = matrix[0].len() as i64 - 1;
    for row in matrix.iter() {
        while col >= 0 && row[col as usize] > value {
            col -= 1;
        }
        count += (col + 1) as i32;
    }
    count
}

/// The same count using a binary search in every row, O(N log M): each row is sorted, so a binary search
/// tells how many of its elements fall below `low` and above `high`. Preferable when N is small
/// compared with M.
pub fn count_outside_bisect(
    matrix: &[Vec<i32>],
    i1: usize,
    j1: usize,
    i2: usize,
    j2: usize,
    include_low: bool,
    include_high: bool,
) -> i32 {
    let low: i32 = matrix[i1][j1];
    let high: i32 = matrix[i2][j2];
    let mut count: i32 = 0;
    for row in matrix.iter() {
        let len: i32 = row.len() as i32;
        let below: i32 = if include_low { bisect_right(row, low) } else { bisect_left(row, low) };
        let above: i32 = len - (if include_high { bisect_left(row, high) } else { bisect_right(row, high) });
        let overlap: i32 = std::cmp::max(0, below + above - len); // counted by both conditions
        count += below + above - overlap;
    }
    count
}

/// Index of the first element >= value (number of elements < value).
fn bisect_left(row: &[i32], value: i32) -> i32 {
    let mut lo: usize = 0;
    let mut hi: usize = row.len();
    while lo < hi {
        let mid: usize = lo + (hi - lo) / 2;
        if row[mid] < value {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }
    lo as i32
}

/// Index of the first element > value (number of elements <= value).
fn bisect_right(row: &[i32], value: i32) -> i32 {
    let mut lo: usize = 0;
    let mut hi: usize = row.len();
    while lo < hi {
        let mid: usize = lo + (hi - lo) / 2;
        if row[mid] <= value {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }
    lo as i32
}

/// Independent oracle: look at every element.
pub fn count_outside_brute_force(
    matrix: &[Vec<i32>],
    i1: usize,
    j1: usize,
    i2: usize,
    j2: usize,
    include_low: bool,
    include_high: bool,
) -> i32 {
    let low: i32 = matrix[i1][j1];
    let high: i32 = matrix[i2][j2];
    let mut count: i32 = 0;
    for row in matrix.iter() {
        for &x in row.iter() {
            let below_ok: bool = if include_low { x <= low } else { x < low };
            let above_ok: bool = if include_high { x >= high } else { x > high };
            if below_ok || above_ok {
                count += 1;
            }
        }
    }
    count
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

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

    let matrix: Vec<Vec<i32>> = vec![
        vec![1, 3, 7, 10, 15, 20],
        vec![2, 6, 9, 14, 22, 25],
        vec![3, 8, 10, 15, 25, 30],
        vec![10, 11, 12, 23, 30, 35],
        vec![20, 25, 30, 35, 40, 45],
    ];

    let mut result: i32 = count_outside_strict(&matrix, 1, 1, 3, 3);
    t.check(
        1,
        result == 14,
        &format!("prompt matrix, literal 'smaller than 6 or larger than 23' | Expected: 14, Got: {}", result),
    );

    result = count_outside(&matrix, 1, 1, 3, 3, true, false);
    t.check(2, result == 15, &format!("counting 6 itself reproduces the prompt's 15 | Expected: 15, Got: {}", result));

    result = count_outside(&matrix, 1, 1, 3, 3, false, true);
    t.check(3, result == 15, &format!("counting 23 itself also gives 15 | Expected: 15, Got: {}", result));

    result = count_outside(&matrix, 1, 1, 3, 3, true, true);
    t.check(4, result == 16, &format!("counting both boundaries | Expected: 16, Got: {}", result));

    let below: i32 = count_below(&matrix, 6);
    t.check(5, below == 4, &format!("elements below 6 are 1, 3, 2, 3 | Expected: 4, Got: {}", below));

    result = count_outside_strict(&matrix, 3, 3, 1, 1); // low = 23 is above high = 6: conditions overlap
    t.check(6, result == 30, &format!("inverted range covers every element | Expected: 30, Got: {}", result));

    let single: Vec<Vec<i32>> = vec![vec![7]];
    let ok: bool = count_outside_strict(&single, 0, 0, 0, 0) == 0 && count_outside(&single, 0, 0, 0, 0, true, false) == 1;
    t.check(7, ok, "a single element: 0 strictly, 1 once a boundary is included");

    let one_row: Vec<Vec<i32>> = vec![vec![1, 2, 3, 4, 5]];
    result = count_outside_strict(&one_row, 0, 1, 0, 3); // below 2: {1}; above 4: {5}
    t.check(8, result == 2, &format!("single row | Expected: 2, Got: {}", result));

    let mut rng = Rng(17);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..400 {
        let n: usize = 1 + rng.next_int(5);
        let m: usize = 1 + rng.next_int(5);
        // Rows and columns both sorted: each cell is at least its upper and left neighbours.
        let mut grid: Vec<Vec<i32>> = vec![vec![0; m]; n];
        for r in 0..n {
            for c in 0..m {
                let up: i32 = if r > 0 { grid[r - 1][c] } else { 0 };
                let left: i32 = if c > 0 { grid[r][c - 1] } else { 0 };
                grid[r][c] = std::cmp::max(up, left) + rng.next_int(4) as i32;
            }
        }
        let i1: usize = rng.next_int(n);
        let i2: usize = rng.next_int(n);
        let j1: usize = rng.next_int(m);
        let j2: usize = rng.next_int(m);
        for include_low in [false, true] {
            for include_high in [false, true] {
                let expected: i32 = count_outside_brute_force(&grid, i1, j1, i2, j2, include_low, include_high);
                if count_outside(&grid, i1, j1, i2, j2, include_low, include_high) != expected
                    || count_outside_bisect(&grid, i1, j1, i2, j2, include_low, include_high) != expected
                {
                    bad.push(format!(
                        "{:?} {},{},{},{} includeLow={} includeHigh={}",
                        grid, i1, j1, i2, j2, include_low, include_high
                    ));
                }
            }
        }
    }
    t.check(
        9,
        bad.is_empty(),
        &format!(
            "1600 seeded random sorted matrices (all boundary modes, staircase and bisect) match the oracle | Bad: {}",
            if bad.is_empty() { "[]".to_string() } else { bad[0].clone() }
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
