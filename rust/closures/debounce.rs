// This problem was asked by Facebook.
//
// Given a function f, and N return a debounced f of N milliseconds.
//
// That is, as long as the debounced f continues to be invoked, f itself
// will not be called for N milliseconds.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;

/// A callback that a scheduler can run once.
pub type Job = Box<dyn FnOnce() + Send>;

/// Something that can run a callback after a delay and cancel it again. Injectable so tests control time.
/// The handle returned by `schedule` is an opaque id that is later passed to `cancel`.
pub trait Scheduler: Send + Sync {
    fn schedule(&self, delay_ms: u64, f: Job) -> u64;

    fn cancel(&self, handle: u64);
}

/// Real-time scheduler: runs each callback on its own detached timer thread after sleeping.
pub struct ThreadingScheduler {
    next_handle: Mutex<u64>,
    flags: Arc<Mutex<HashMap<u64, Arc<AtomicBool>>>>,
}

impl ThreadingScheduler {
    pub fn new() -> ThreadingScheduler {
        ThreadingScheduler {
            next_handle: Mutex::new(0),
            flags: Arc::new(Mutex::new(HashMap::new())),
        }
    }
}

impl Scheduler for ThreadingScheduler {
    fn schedule(&self, delay_ms: u64, f: Job) -> u64 {
        let id: u64 = {
            let mut next = self.next_handle.lock().unwrap();
            let id = *next;
            *next += 1;
            id
        };
        let cancelled: Arc<AtomicBool> = Arc::new(AtomicBool::new(false));
        self.flags.lock().unwrap().insert(id, Arc::clone(&cancelled));
        let flags = Arc::clone(&self.flags);
        thread::spawn(move || {
            thread::sleep(Duration::from_millis(delay_ms));
            flags.lock().unwrap().remove(&id);
            if !cancelled.load(Ordering::SeqCst) {
                f();
            }
        });
        id
    }

    fn cancel(&self, handle: u64) {
        let flags = self.flags.lock().unwrap();
        if let Some(flag) = flags.get(&handle) {
            flag.store(true, Ordering::SeqCst);
        }
    }
}

struct FakeState {
    now: u64,
    next_handle: u64,
    /// (handle id, due time, fn), in insertion (handle) order
    pending: Vec<(u64, u64, Job)>,
}

/// Manually advanced clock so tests never sleep.
pub struct FakeScheduler {
    state: Mutex<FakeState>,
}

impl FakeScheduler {
    pub fn new() -> FakeScheduler {
        FakeScheduler {
            state: Mutex::new(FakeState {
                now: 0,
                next_handle: 0,
                pending: Vec::new(),
            }),
        }
    }

    /// Moves the clock forward, firing every callback that comes due, earliest (then oldest handle) first.
    pub fn advance(&self, ms: u64) {
        let target: u64 = {
            let st = self.state.lock().unwrap();
            let current: u64 = st.now;
            current + ms
        };
        loop {
            let mut chosen: Option<Job> = None;
            {
                let mut st = self.state.lock().unwrap();
                let mut best: Option<usize> = None;
                for idx in 0..st.pending.len() {
                    let id = st.pending[idx].0;
                    let due = st.pending[idx].1;
                    if due > target {
                        continue;
                    }
                    match best {
                        None => {
                            best = Some(idx);
                        }
                        Some(b) => {
                            let best_id = st.pending[b].0;
                            let best_due = st.pending[b].1;
                            if due < best_due || (due == best_due && id < best_id) {
                                best = Some(idx);
                            }
                        }
                    }
                }
                match best {
                    None => {
                        st.now = target;
                    }
                    Some(b) => {
                        let (_id, due, f) = st.pending.remove(b);
                        st.now = due;
                        chosen = Some(f);
                    }
                }
            }
            match chosen {
                None => return,
                Some(f) => f(),
            }
        }
    }
}

impl Scheduler for FakeScheduler {
    fn schedule(&self, delay_ms: u64, f: Job) -> u64 {
        let mut st = self.state.lock().unwrap();
        let id = st.next_handle;
        st.next_handle += 1;
        let due = st.now + delay_ms;
        st.pending.push((id, due, f));
        id
    }

    fn cancel(&self, handle: u64) {
        let mut st = self.state.lock().unwrap();
        let mut found: Option<usize> = None;
        for idx in 0..st.pending.len() {
            if st.pending[idx].0 == handle {
                found = Some(idx);
                break;
            }
        }
        if let Some(idx) = found {
            st.pending.remove(idx);
        }
    }
}

/// Trailing-edge debounce. The returned function remembers one pending timer: every call cancels the
/// previous timer and schedules a new one n_ms in the future that will invoke f with that call's argument. So
/// f runs only once calls have been quiet for n_ms, and it receives the argument of the *last* call in the
/// burst.
///
/// The scheduler is injectable so tests can drive time manually instead of sleeping; `debounce_real` uses
/// real timer threads.
///
/// Time Complexity: O(1) per call
/// Space Complexity: O(1)
pub fn debounce<T: Send + 'static>(
    f: Arc<dyn Fn(T) + Send + Sync>,
    n_ms: u64,
    scheduler: Arc<dyn Scheduler>,
) -> Box<dyn Fn(T) + Send + Sync> {
    let pending: Arc<Mutex<Option<u64>>> = Arc::new(Mutex::new(None));
    Box::new(move |arg: T| {
        let mut guard = pending.lock().unwrap();
        if let Some(h) = *guard {
            scheduler.cancel(h);
        }
        let f2: Arc<dyn Fn(T) + Send + Sync> = Arc::clone(&f);
        let job: Job = Box::new(move || {
            (*f2)(arg);
        });
        let handle: u64 = scheduler.schedule(n_ms, job);
        *guard = Some(handle);
    })
}

/// Same as above for a two-argument function (the Python version forwarded any positional/keyword args).
pub fn debounce_bi<A: Send + 'static, B: Send + 'static>(
    f: Arc<dyn Fn(A, B) + Send + Sync>,
    n_ms: u64,
    scheduler: Arc<dyn Scheduler>,
) -> Box<dyn Fn(A, B) + Send + Sync> {
    let packed: Arc<dyn Fn((A, B)) + Send + Sync> = Arc::new(move |args: (A, B)| {
        (*f)(args.0, args.1);
    });
    let single: Box<dyn Fn((A, B)) + Send + Sync> = debounce(packed, n_ms, scheduler);
    Box::new(move |a: A, b: B| {
        single((a, b));
    })
}

/// Debounce using real time (detached timer threads).
pub fn debounce_real<T: Send + 'static>(
    f: Arc<dyn Fn(T) + Send + Sync>,
    n_ms: u64,
) -> Box<dyn Fn(T) + Send + Sync> {
    let scheduler: Arc<dyn Scheduler> = Arc::new(ThreadingScheduler::new());
    debounce(f, n_ms, scheduler)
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

fn snapshot<T: Clone>(shared: &Arc<Mutex<Vec<T>>>) -> Vec<T> {
    shared.lock().unwrap().clone()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let calls: Arc<Mutex<Vec<String>>> = Arc::new(Mutex::new(Vec::new()));
    let scheduler = Arc::new(FakeScheduler::new());
    let sched_dyn: Arc<dyn Scheduler> = scheduler.clone();
    let calls_writer = Arc::clone(&calls);
    let f: Arc<dyn Fn(String) + Send + Sync> = Arc::new(move |s: String| {
        calls_writer.lock().unwrap().push(s);
    });
    let d: Box<dyn Fn(String) + Send + Sync> = debounce(f, 100, sched_dyn);

    d("a".to_string()); // t=0   -> would fire at 100
    scheduler.advance(50);
    d("b".to_string()); // t=50  -> would fire at 150
    scheduler.advance(50);
    d("c".to_string()); // t=100 -> fires at 200

    scheduler.advance(99); // t=199: still inside the window
    t.check(
        1,
        snapshot(&calls).is_empty(),
        &format!("f not called during the quiet window | Expected: [], Got: {:?}", snapshot(&calls)),
    );

    scheduler.advance(1); // t=200
    t.check(
        2,
        snapshot(&calls) == vec!["c".to_string()],
        &format!("fires once, with the last call's args | Expected: [c], Got: {:?}", snapshot(&calls)),
    );

    d("d".to_string());
    scheduler.advance(100);
    t.check(
        3,
        snapshot(&calls) == vec!["c".to_string(), "d".to_string()],
        &format!("a later burst fires separately | Expected: [c, d], Got: {:?}", snapshot(&calls)),
    );

    let calls2: Arc<Mutex<Vec<i32>>> = Arc::new(Mutex::new(Vec::new()));
    let scheduler2 = Arc::new(FakeScheduler::new());
    let sched_dyn2: Arc<dyn Scheduler> = scheduler2.clone();
    let calls2_writer = Arc::clone(&calls2);
    let f2: Arc<dyn Fn(i32) + Send + Sync> = Arc::new(move |x: i32| {
        calls2_writer.lock().unwrap().push(x);
    });
    let d2: Box<dyn Fn(i32) + Send + Sync> = debounce(f2, 100, sched_dyn2);
    scheduler2.advance(1000);
    t.check(
        4,
        snapshot(&calls2).is_empty(),
        &format!("never invoked -> f never called | Expected: [], Got: {:?}", snapshot(&calls2)),
    );

    // Continuous invocation every 50ms keeps postponing f indefinitely.
    for i in 0..10 {
        d2(i);
        if i < 9 {
            scheduler2.advance(50);
        }
    }
    scheduler2.advance(99);
    let before: Vec<i32> = snapshot(&calls2);
    scheduler2.advance(1);
    let after: Vec<i32> = snapshot(&calls2);
    let ok = before.is_empty() && after == vec![9];
    t.check(
        5,
        ok,
        &format!(
            "steady invocations postpone f until quiet | Expected: [] then [9], Got: {:?} then {:?}",
            before, after
        ),
    );

    // Several arguments are forwarded (Python: positional and keyword arguments; here: debounce_bi, the two-argument variant).
    let calls3: Arc<Mutex<Vec<String>>> = Arc::new(Mutex::new(Vec::new()));
    let scheduler3 = Arc::new(FakeScheduler::new());
    let sched_dyn3: Arc<dyn Scheduler> = scheduler3.clone();
    let calls3_writer = Arc::clone(&calls3);
    let f3: Arc<dyn Fn(i32, i32) + Send + Sync> = Arc::new(move |x: i32, y: i32| {
        calls3_writer.lock().unwrap().push(format!("({}, {})", x, y));
    });
    let d3: Box<dyn Fn(i32, i32) + Send + Sync> = debounce_bi(f3, 10, sched_dyn3);
    d3(1, 2);
    scheduler3.advance(10);
    t.check(
        6,
        snapshot(&calls3) == vec!["(1, 2)".to_string()],
        &format!("multiple args forwarded | Expected: [(1, 2)], Got: {:?}", snapshot(&calls3)),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
