// This problem was asked by Apple.
//
// Implement a job scheduler which takes in a function f and an integer n, and
// calls f after n milliseconds.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::sync::atomic::{AtomicBool, AtomicI32, Ordering};
use std::sync::{Arc, Condvar, Mutex};
use std::thread;
use std::time::{Duration, Instant};

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
enum JobState {
    Pending,
    Done,
    Cancelled,
}

/// The handle returned by `schedule` (Java ScheduledFuture): lets callers `cancel()` the job or `wait()` for it
/// to finish.
pub struct JobHandle {
    shared: Arc<(Mutex<JobState>, Condvar)>,
}

impl JobHandle {
    /// Cancels the job if it has not run yet. Returns true if this call cancelled it.
    pub fn cancel(&self) -> bool {
        let (lock, cvar) = &*self.shared;
        let mut state = lock.lock().unwrap();
        if *state == JobState::Pending {
            *state = JobState::Cancelled;
            cvar.notify_all();
            true
        } else {
            false
        }
    }

    pub fn is_cancelled(&self) -> bool {
        let (lock, _cvar) = &*self.shared;
        let state = lock.lock().unwrap();
        *state == JobState::Cancelled
    }

    pub fn is_done(&self) -> bool {
        let (lock, _cvar) = &*self.shared;
        let state = lock.lock().unwrap();
        *state == JobState::Done
    }

    /// Waits until the job finishes, is cancelled, or the timeout passes. Returns true only if the job ran
    /// to completion.
    pub fn wait(&self, timeout: Duration) -> bool {
        let (lock, cvar) = &*self.shared;
        let deadline = Instant::now() + timeout;
        let mut state = lock.lock().unwrap();
        while *state == JobState::Pending {
            let now = Instant::now();
            if now >= deadline {
                return false;
            }
            let (guard, _timed_out) = cvar.wait_timeout(state, deadline - now).unwrap();
            state = guard;
        }
        *state == JobState::Done
    }
}

/// Schedules f to run after n_ms milliseconds on a background (detached) timer thread, and returns a
/// `JobHandle` so callers can cancel() it if needed (or wait() for the job to finish).
/// Arguments are passed to f by capturing them in the closure, e.g. `schedule(move || add(3, 4), 20)`.
/// A non-positive n runs the job as soon as its thread starts. Detached threads (like the Java daemon timer
/// threads) never keep the process alive.
///
/// Time Complexity: O(1) to schedule (one thread per job); the callback itself runs after a delay of n
/// milliseconds, off the calling thread.
/// Space Complexity: O(1) per scheduled job
pub fn schedule<F: FnOnce() + Send + 'static>(f: F, n_ms: i64) -> JobHandle {
    let shared: Arc<(Mutex<JobState>, Condvar)> =
        Arc::new((Mutex::new(JobState::Pending), Condvar::new()));
    let worker_shared = Arc::clone(&shared);
    thread::spawn(move || {
        if n_ms > 0 {
            thread::sleep(Duration::from_millis(n_ms as u64));
        }
        let (lock, cvar) = &*worker_shared;
        {
            let state = lock.lock().unwrap();
            if *state != JobState::Pending {
                return; // cancelled before it came due
            }
        }
        f();
        let mut state = lock.lock().unwrap();
        if *state == JobState::Pending {
            *state = JobState::Done;
        }
        cvar.notify_all();
    });
    JobHandle { shared }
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

fn await_quietly(handle: &JobHandle) {
    // a cancelled or timed-out job is reported by the checks below
    let _ = handle.wait(Duration::from_secs(1));
}

fn add(x: i32, y: i32) -> i32 {
    x + y
}

fn main() {
    let mut t = Tester { failures: 0 };

    // Test 1: callback fires after the requested delay, not before.
    let fired: Arc<AtomicBool> = Arc::new(AtomicBool::new(false));
    let fired_writer = Arc::clone(&fired);
    let start = Instant::now();
    let timer1 = schedule(move || fired_writer.store(true, Ordering::SeqCst), 50);
    let fired_before_delay = fired.load(Ordering::SeqCst); // should be false, we just started it
    await_quietly(&timer1);
    let elapsed_millis: i64 = start.elapsed().as_millis() as i64;
    t.check(
        1,
        !fired_before_delay && fired.load(Ordering::SeqCst) && elapsed_millis >= 49,
        &format!("callback fires after the requested delay, not before | Elapsed ms: {}", elapsed_millis),
    );

    // Test 2: arguments are passed through correctly.
    let captured: Arc<AtomicI32> = Arc::new(AtomicI32::new(-1));
    let captured_writer = Arc::clone(&captured);
    let x: i32 = 3;
    let y: i32 = 4;
    let timer2 = schedule(move || captured_writer.store(add(x, y), Ordering::SeqCst), 20);
    await_quietly(&timer2);
    t.check(
        2,
        captured.load(Ordering::SeqCst) == 7,
        &format!("arguments are passed through correctly | Got: {}", captured.load(Ordering::SeqCst)),
    );

    // Test 3: cancel() prevents the callback from firing.
    let cancel_fired: Arc<AtomicBool> = Arc::new(AtomicBool::new(false));
    let cancel_writer = Arc::clone(&cancel_fired);
    let timer3 = schedule(move || cancel_writer.store(true, Ordering::SeqCst), 100);
    let cancelled = timer3.cancel();
    thread::sleep(Duration::from_millis(150)); // well past the 100 ms delay
    t.check(
        3,
        cancelled && timer3.is_cancelled() && !cancel_fired.load(Ordering::SeqCst),
        "cancel() prevents the callback from firing",
    );

    // Test 4 (extra): jobs run in order of their delay, regardless of the order they were scheduled in.
    let order: Arc<Mutex<String>> = Arc::new(Mutex::new(String::new()));
    let order_c = Arc::clone(&order);
    let order_b = Arc::clone(&order);
    let order_a = Arc::clone(&order);
    let late = schedule(move || order_c.lock().unwrap().push('c'), 90);
    let middle = schedule(move || order_b.lock().unwrap().push('b'), 60);
    let early = schedule(move || order_a.lock().unwrap().push('a'), 30);
    await_quietly(&late);
    await_quietly(&middle);
    await_quietly(&early);
    let order_text: String = order.lock().unwrap().clone();
    t.check(
        4,
        order_text == "abc",
        &format!("jobs fire in order of their delay | Got: {}", order_text),
    );

    // Test 5 (extra): scheduling returns immediately (the caller is not blocked for n milliseconds).
    let before = Instant::now();
    let slow = schedule(|| {}, 200);
    let schedule_millis: i64 = before.elapsed().as_millis() as i64;
    slow.cancel();
    t.check(
        5,
        schedule_millis < 100,
        &format!("schedule() does not block the caller | Took ms: {}", schedule_millis),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
