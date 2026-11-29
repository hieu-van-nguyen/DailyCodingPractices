// This problem was asked by Microsoft.
//
// Implement the singleton pattern with a twist. First, instead of storing
// one instance, store two instances. And in every even call of
// getInstance(), return the first instance and in every odd call of
// getInstance(), return the second instance

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::sync::{Arc, Mutex};
use std::thread;

/// Holds at most two instances for the whole program and alternates between them on every `get_instance()` call.
///
/// Parity convention: calls are numbered from 0, so the 1st call is call 0 (even) and returns the first instance,
/// the 2nd call returns the second, and so on. (Numbering from 1 would simply swap which instance comes first.)
///
/// Instances are created lazily, only when their slot is first needed. A global mutex makes the call counter and
/// creation thread-safe, so exactly two instances ever exist even under concurrent callers. Instances are shared
/// as `Arc<TwoInstanceSingleton>` so callers can check identity with `Arc::ptr_eq`.
///
/// Time Complexity: O(1) per call
/// Space Complexity: O(1)
pub struct TwoInstanceSingleton {
    slot: usize,
}

struct State {
    instances: [Option<Arc<TwoInstanceSingleton>>; 2],
    calls: u64,
}

static STATE: Mutex<State> = Mutex::new(State {
    instances: [None, None],
    calls: 0,
});

impl TwoInstanceSingleton {
    // Use get_instance(); the private field keeps callers from building their own instances outside this file's API.
    fn new(slot: usize) -> TwoInstanceSingleton {
        TwoInstanceSingleton { slot }
    }

    /// Which of the two slots (0 = first, 1 = second) this instance occupies.
    pub fn slot(&self) -> usize {
        self.slot
    }
}

pub fn get_instance() -> Arc<TwoInstanceSingleton> {
    let mut state = STATE.lock().unwrap();
    let slot: usize = (state.calls % 2) as usize;
    state.calls += 1;
    if state.instances[slot].is_none() {
        state.instances[slot] = Some(Arc::new(TwoInstanceSingleton::new(slot)));
    }
    match &state.instances[slot] {
        Some(instance) => Arc::clone(instance),
        None => Arc::new(TwoInstanceSingleton::new(slot)), // unreachable: the slot was just filled
    }
}

/// Test helper: forget all instances and the call counter.
fn reset() {
    let mut state = STATE.lock().unwrap();
    state.instances[0] = None;
    state.instances[1] = None;
    state.calls = 0;
}

/// Test helper: has this slot been created yet?
fn slot_created(slot: usize) -> bool {
    let state = STATE.lock().unwrap();
    state.instances[slot].is_some()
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

/// Distinct objects by identity.
fn unique_by_identity(items: &[Arc<TwoInstanceSingleton>]) -> Vec<Arc<TwoInstanceSingleton>> {
    let mut unique: Vec<Arc<TwoInstanceSingleton>> = Vec::new();
    for item in items.iter() {
        let mut found = false;
        for u in unique.iter() {
            if Arc::ptr_eq(u, item) {
                found = true;
                break;
            }
        }
        if !found {
            unique.push(Arc::clone(item));
        }
    }
    unique
}

fn main() {
    let mut t = Tester { failures: 0 };

    // One global state, five consecutive calls (the alternation is global state, so a fresh object per case would
    // hide a broken implementation).
    reset();
    let mut got: Vec<Arc<TwoInstanceSingleton>> = Vec::new();
    for _i in 0..5 {
        got.push(get_instance());
    }

    let mut slots: Vec<usize> = Vec::new();
    for instance in got.iter() {
        slots.push(instance.slot());
    }
    let expected_slots: Vec<usize> = vec![0, 1, 0, 1, 0];
    t.check(
        1,
        slots == expected_slots,
        &format!("five calls alternate first/second | Expected: [0, 1, 0, 1, 0], Got: {:?}", slots),
    );

    let same_pattern = Arc::ptr_eq(&got[0], &got[2])
        && Arc::ptr_eq(&got[2], &got[4])
        && Arc::ptr_eq(&got[1], &got[3]);
    t.check(2, same_pattern, "even calls share one object, odd calls the other");

    t.check(3, !Arc::ptr_eq(&got[0], &got[1]), "the two instances are distinct objects");

    reset();
    let mut twenty: Vec<Arc<TwoInstanceSingleton>> = Vec::new();
    for _i in 0..20 {
        twenty.push(get_instance());
    }
    let unique = unique_by_identity(&twenty);
    t.check(
        4,
        unique.len() == 2,
        &format!("only two instances ever exist over 20 calls | Expected: 2, Got: {}", unique.len()),
    );

    reset();
    get_instance();
    let lazy = slot_created(0) && !slot_created(1);
    t.check(5, lazy, "second instance not created until needed");

    // 10 threads x 10 calls = 100 calls. Whatever the interleaving, the lock makes the counter alternate
    // globally: each slot is returned exactly 50 times and only two objects are ever created.
    reset();
    let results: Arc<Mutex<Vec<Arc<TwoInstanceSingleton>>>> = Arc::new(Mutex::new(Vec::new()));
    let mut handles: Vec<thread::JoinHandle<()>> = Vec::new();
    for _t in 0..10 {
        let results_for_thread = Arc::clone(&results);
        let handle = thread::spawn(move || {
            for _i in 0..10 {
                let instance = get_instance();
                results_for_thread.lock().unwrap().push(instance);
            }
        });
        handles.push(handle);
    }
    for handle in handles {
        handle.join().unwrap();
    }
    let collected: Vec<Arc<TwoInstanceSingleton>> = results.lock().unwrap().clone();
    let mut per_slot: [usize; 2] = [0, 0];
    for instance in collected.iter() {
        per_slot[instance.slot()] += 1;
    }
    let distinct = unique_by_identity(&collected);
    let ok = per_slot[0] == 50 && per_slot[1] == 50 && distinct.len() == 2;
    t.check(
        6,
        ok,
        &format!(
            "thread-safe: 100 concurrent calls | Expected: {{0: 50, 1: 50}}, Got: {{0: {}, 1: {}}}",
            per_slot[0], per_slot[1]
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
