// This problem was asked by Amazon.
//
// Implement a bit array.
//
// A bit array is a space efficient array that holds a value of 1 or 0 at
// each index.
//
// init(size): initialize the array with size
// set(i, val): updates index at i with val where val is either 1 or 0.
// get(i): gets the value at index i

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// The two kinds of failure (Java: IndexOutOfBoundsException and IllegalArgumentException).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum BitArrayError {
    IndexOutOfBounds(String),
    IllegalArgument(String),
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum ErrorKind {
    Index,
    Argument,
}

impl BitArrayError {
    fn kind(&self) -> ErrorKind {
        match self {
            BitArrayError::IndexOutOfBounds(_) => ErrorKind::Index,
            BitArrayError::IllegalArgument(_) => ErrorKind::Argument,
        }
    }
}

/// Packs 8 bits per byte into a `Vec<u8>`, so `size` bits take ceil(size / 8) bytes instead of one object (or
/// even one byte) per bit. Bit i lives in byte i / 8 at position i % 8. `new` is init(size).
///
/// All bits start at 0. Out-of-range indices return `IndexOutOfBounds` and values other than 0 or 1 return
/// `IllegalArgument`; a negative size returns `IllegalArgument`.
///
/// Time Complexity: O(1) per get/set
/// Space Complexity: O(size / 8)
pub struct BitArray {
    size: i32,
    bytes: Vec<u8>,
}

impl BitArray {
    pub fn new(size: i32) -> Result<BitArray, BitArrayError> {
        if size < 0 {
            return Err(BitArrayError::IllegalArgument("size must be non-negative".to_string()));
        }
        let byte_len: usize = ((size as i64 + 7) / 8) as usize; // i64 arithmetic: size + 7 can overflow an i32
        Ok(BitArray { size, bytes: vec![0u8; byte_len] })
    }

    /// Number of bits.
    pub fn size(&self) -> i32 {
        self.size
    }

    /// Number of bytes backing the array (for tests).
    pub fn byte_count(&self) -> usize {
        self.bytes.len()
    }

    fn check_index(&self, i: i32) -> Result<(), BitArrayError> {
        if i < 0 || i >= self.size {
            return Err(BitArrayError::IndexOutOfBounds(format!(
                "index {} out of range for size {}",
                i, self.size
            )));
        }
        Ok(())
    }

    /// Sets the bit at index i to val (0 or 1). The index is validated before the value, as in the Python.
    pub fn set(&mut self, i: i32, val: i32) -> Result<(), BitArrayError> {
        self.check_index(i)?;
        if val != 0 && val != 1 {
            return Err(BitArrayError::IllegalArgument("val must be 0 or 1".to_string()));
        }
        let byte_index: usize = (i / 8) as usize;
        let bit: u32 = (i % 8) as u32;
        if val == 1 {
            self.bytes[byte_index] |= 1u8 << bit;
        } else {
            self.bytes[byte_index] &= !(1u8 << bit);
        }
        Ok(())
    }

    /// Returns the bit (0 or 1) at index i.
    pub fn get(&self, i: i32) -> Result<i32, BitArrayError> {
        self.check_index(i)?;
        let byte_index: usize = (i / 8) as usize;
        let bit: u32 = (i % 8) as u32;
        Ok(((self.bytes[byte_index] >> bit) & 1) as i32)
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

struct Rng {
    state: u64,
}

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng { state: seed }
    }

    fn next_u64(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> i32 {
        ((self.next_u64() >> 33) % (bound as u64)) as i32
    }

    fn next_bool(&mut self) -> bool {
        (self.next_u64() >> 63) == 1
    }
}

/// Bit value at i, or -1 if the read failed (so a failed read never matches an expected 0/1).
fn bit_at(bits: &BitArray, i: i32) -> i32 {
    match bits.get(i) {
        Ok(v) => v,
        Err(_) => -1,
    }
}

fn render(bits: &BitArray) -> String {
    let mut s = String::from("[");
    for i in 0..bits.size() {
        if i != 0 {
            s.push_str(", ");
        }
        s.push_str(&bit_at(bits, i).to_string());
    }
    s.push(']');
    s
}

/// None when `result` failed with the expected kind; otherwise a description of what happened instead.
fn expect_throws<T>(result: Result<T, BitArrayError>, kind: ErrorKind) -> Option<String> {
    match result {
        Ok(_) => Some("no exception".to_string()),
        Err(e) => {
            if e.kind() == kind {
                None
            } else {
                Some(format!("{:?}", e.kind()))
            }
        }
    }
}

fn problem_suffix(problem: &Option<String>) -> String {
    match problem {
        None => String::new(),
        Some(p) => format!(" | Got: {}", p),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut bits: BitArray = BitArray::new(20).unwrap();
    let mut all_zero = true;
    for i in 0..20 {
        all_zero = all_zero && bit_at(&bits, i) == 0;
    }
    t.check(1, all_zero, "all bits start at 0");

    for i in [0, 7, 8, 19] {
        let _ = bits.set(i, 1);
    }
    let mut matches = true;
    for i in 0..20 {
        let expected = if i == 0 || i == 7 || i == 8 || i == 19 { 1 } else { 0 };
        matches = matches && bit_at(&bits, i) == expected;
    }
    t.check(
        2,
        matches,
        &format!("bits at byte boundaries (0, 7, 8, 19) | Got: {}", render(&bits)),
    );

    let _ = bits.set(7, 0);
    t.check(
        3,
        bit_at(&bits, 7) == 0 && bit_at(&bits, 0) == 1 && bit_at(&bits, 8) == 1,
        "clearing one bit leaves its neighbours alone",
    );

    let _ = bits.set(8, 1);
    let _ = bits.set(8, 1);
    t.check(4, bit_at(&bits, 8) == 1, "setting an already-set bit is idempotent");

    let _ = bits.set(3, 0);
    t.check(5, bit_at(&bits, 3) == 0, "clearing an already-clear bit is idempotent");

    t.check(
        6,
        bits.byte_count() == 3,
        &format!("20 bits use 3 bytes | Got: {}", bits.byte_count()),
    );

    let mut problem: Option<String> = expect_throws(bits.get(20), ErrorKind::Index);
    t.check(
        7,
        problem.is_none(),
        &format!("get(20) returns IndexOutOfBounds{}", problem_suffix(&problem)),
    );
    problem = expect_throws(bits.set(-1, 1), ErrorKind::Index);
    t.check(
        8,
        problem.is_none(),
        &format!("set(-1, 1) returns IndexOutOfBounds{}", problem_suffix(&problem)),
    );
    problem = expect_throws(bits.set(0, 2), ErrorKind::Argument);
    t.check(
        9,
        problem.is_none(),
        &format!("set(0, 2) returns IllegalArgument{}", problem_suffix(&problem)),
    );

    let empty: BitArray = BitArray::new(0).unwrap();
    t.check(10, empty.size() == 0 && empty.byte_count() == 0, "size 0");

    // Extra Java cases: the sign bit of a byte (bit 7), a negative size, and a randomized comparison.
    let mut sign_bits: BitArray = BitArray::new(16).unwrap();
    let _ = sign_bits.set(7, 1);
    let _ = sign_bits.set(15, 1);
    let mut sign_ok = bit_at(&sign_bits, 7) == 1
        && bit_at(&sign_bits, 15) == 1
        && bit_at(&sign_bits, 6) == 0
        && bit_at(&sign_bits, 14) == 0;
    let _ = sign_bits.set(7, 0);
    sign_ok = sign_ok && bit_at(&sign_bits, 7) == 0 && bit_at(&sign_bits, 15) == 1;
    t.check(
        11,
        sign_ok,
        "bit 7 of a byte (the sign bit of a Java byte) sets, reads and clears correctly",
    );

    problem = expect_throws(BitArray::new(-1), ErrorKind::Argument);
    t.check(
        12,
        problem.is_none(),
        &format!("a negative size returns IllegalArgument{}", problem_suffix(&problem)),
    );

    let mut rng = Rng::new(88);
    let size: i32 = 1003;
    let mut subject: BitArray = BitArray::new(size).unwrap();
    let mut oracle: Vec<bool> = vec![false; size as usize];
    let mut bad: u32 = 0;
    for _step in 0..20_000 {
        let i: i32 = rng.next_int(size as u32);
        if rng.next_bool() {
            let val: i32 = rng.next_int(2);
            let _ = subject.set(i, val);
            oracle[i as usize] = val == 1;
        } else {
            let expected: i32 = if oracle[i as usize] { 1 } else { 0 };
            if bit_at(&subject, i) != expected {
                bad += 1;
            }
        }
    }
    for i in 0..size {
        let expected: i32 = if oracle[i as usize] { 1 } else { 0 };
        if bit_at(&subject, i) != expected {
            bad += 1;
        }
    }
    t.check(
        13,
        bad == 0 && subject.byte_count() == 126,
        &format!("20000 seeded random set/get operations match a Vec<bool> | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
