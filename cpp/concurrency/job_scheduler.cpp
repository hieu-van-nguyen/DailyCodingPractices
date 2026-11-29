/*
 * This problem was asked by Apple.
 *
 * Implement a job scheduler which takes in a function f and an integer n, and
 * calls f after n milliseconds.
 */

#include <atomic>
#include <chrono>
#include <condition_variable>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <map>
#include <memory>
#include <mutex>
#include <stdexcept>
#include <string>
#include <thread>
#include <utility>
#include <vector>

struct CancellationException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

struct TimeoutException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

class TimerPool;

/**
 * Handle to a scheduled job (the analogue of Java's ScheduledFuture): cancel() it, ask isCancelled(), or get()
 * it to wait for the job to finish.
 */
class ScheduledFuture {
public:
    /** Cancels the job if it has not started; returns false if it already ran (or started) or was cancelled. */
    bool cancel(bool mayInterruptIfRunning);

    bool isCancelled() {
        std::lock_guard<std::mutex> guard(mutex_);
        return state_ == State::Cancelled;
    }

    /** Waits up to the timeout for the job to finish; throws CancellationException / TimeoutException. */
    void get(std::chrono::milliseconds timeout) {
        std::unique_lock<std::mutex> lock(mutex_);
        if (!changed_.wait_for(lock, timeout, [this] { return state_ == State::Done || state_ == State::Cancelled; })) {
            throw TimeoutException("job did not finish in time");
        }
        if (state_ == State::Cancelled) {
            throw CancellationException("job was cancelled");
        }
    }

private:
    friend class TimerPool;
    enum class State { Pending, Running, Done, Cancelled };

    TimerPool* pool_ = nullptr;
    std::function<void()> job_;
    std::mutex mutex_;
    std::condition_variable changed_;
    State state_ = State::Pending;
};

/**
 * A fixed pool of timer threads fed from a delay queue ordered by due time (like Java's
 * ScheduledThreadPoolExecutor with setRemoveOnCancelPolicy(true)). Threads are joined when the pool is
 * destroyed at program exit; jobs still pending then are dropped, so they never keep the program alive.
 */
class TimerPool {
public:
    explicit TimerPool(int threads) {
        for (int i = 0; i < threads; ++i) {
            workers_.emplace_back([this] { run(); });
        }
    }

    TimerPool(const TimerPool&) = delete;
    TimerPool& operator=(const TimerPool&) = delete;

    ~TimerPool() {
        {
            std::lock_guard<std::mutex> guard(mutex_);
            stopping_ = true;
        }
        wake_.notify_all();
        for (std::thread& worker : workers_) {
            worker.join();
        }
    }

    std::shared_ptr<ScheduledFuture> schedule(std::function<void()> f, int64_t delayMs) {
        auto future = std::make_shared<ScheduledFuture>();
        future->pool_ = this;
        future->job_ = std::move(f);
        auto due = Clock::now() + std::chrono::milliseconds(delayMs);   // a negative delay is already due
        {
            std::lock_guard<std::mutex> guard(mutex_);
            queue_.emplace(Key{due, nextId_++}, future);
        }
        wake_.notify_all();
        return future;
    }

    void remove(const std::shared_ptr<ScheduledFuture>& future) {
        std::lock_guard<std::mutex> guard(mutex_);
        for (auto it = queue_.begin(); it != queue_.end(); ++it) {
            if (it->second == future) {
                queue_.erase(it);
                return;
            }
        }
    }

private:
    using Clock = std::chrono::steady_clock;
    using Key = std::pair<Clock::time_point, int64_t>;

    void run() {
        std::unique_lock<std::mutex> lock(mutex_);
        while (!stopping_) {
            if (queue_.empty()) {
                wake_.wait(lock);
                continue;
            }
            auto first = queue_.begin();
            // Copy the due time: wait_until() keeps a reference to its argument while the lock is released, and
            // another worker may erase (and free) this map node in the meantime.
            const Clock::time_point due = first->first.first;
            if (due > Clock::now()) {
                wake_.wait_until(lock, due);
                continue;
            }
            std::shared_ptr<ScheduledFuture> future = std::move(first->second);
            queue_.erase(first);
            lock.unlock();
            execute(*future);
            lock.lock();
        }
    }

    static void execute(ScheduledFuture& future) {
        {
            std::lock_guard<std::mutex> guard(future.mutex_);
            if (future.state_ != ScheduledFuture::State::Pending) {
                return;
            }
            future.state_ = ScheduledFuture::State::Running;
        }
        try {
            future.job_();
        } catch (...) {
            // like a Java future, an exception thrown by the job is swallowed by the executor
        }
        {
            std::lock_guard<std::mutex> guard(future.mutex_);
            future.state_ = ScheduledFuture::State::Done;
        }
        future.changed_.notify_all();
    }

    std::mutex mutex_;
    std::condition_variable wake_;
    std::map<Key, std::shared_ptr<ScheduledFuture>> queue_;
    int64_t nextId_ = 0;
    bool stopping_ = false;
    std::vector<std::thread> workers_;   // declared last: threads start after every other member is initialised
};

static TimerPool& timer() {
    static TimerPool pool(4);   // timer threads, so a pending job never keeps the program alive
    return pool;
}

bool ScheduledFuture::cancel(bool) {
    {
        std::lock_guard<std::mutex> guard(mutex_);
        if (state_ != State::Pending) {
            return false;
        }
        state_ = State::Cancelled;
    }
    changed_.notify_all();
    return true;
}

/**
 * Schedules f to run after n milliseconds on a background timer thread, and returns the underlying
 * ScheduledFuture so callers can cancel() it if needed (or get() it to wait for the job to finish).
 * Arguments are passed to f by capturing them in the lambda, e.g. schedule([] { add(3, 4); }, 20).
 * A non-positive n runs the job as soon as a timer thread is free.
 *
 * Time Complexity: O(log k) to schedule among k pending jobs (a delay queue); the callback itself runs
 * after a delay of n milliseconds, off the calling thread.
 * Space Complexity: O(1) per scheduled job
 */
static std::shared_ptr<ScheduledFuture> schedule(std::function<void()> f, int64_t n) {
    return timer().schedule(std::move(f), n);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static void awaitQuietly(const std::shared_ptr<ScheduledFuture>& future) {
    try {
        future->get(std::chrono::seconds(1));
    } catch (const std::exception&) {
        // a cancelled or timed-out future is reported by the checks below
    }
}

int main() {
    using Clock = std::chrono::steady_clock;
    auto elapsedMs = [](Clock::time_point since) {
        return static_cast<int64_t>(std::chrono::duration_cast<std::chrono::milliseconds>(Clock::now() - since).count());
    };

    // Test 1: callback fires after the requested delay, not before.
    std::atomic<bool> fired{false};
    auto start = Clock::now();
    auto timer1 = schedule([&fired] { fired = true; }, 50);
    bool firedBeforeDelay = fired.load();   // should be false, we just started it
    awaitQuietly(timer1);
    int64_t elapsedMillis = elapsedMs(start);
    check(1, !firedBeforeDelay && fired.load() && elapsedMillis >= 49,
          std::format("callback fires after the requested delay, not before | Elapsed ms: {}", elapsedMillis));

    // Test 2: arguments are passed through correctly.
    std::atomic<int32_t> captured{-1};
    int32_t x = 3;
    int32_t y = 4;
    auto timer2 = schedule([&captured, x, y] { captured = x + y; }, 20);
    awaitQuietly(timer2);
    check(2, captured.load() == 7, std::format("arguments are passed through correctly | Got: {}", captured.load()));

    // Test 3: cancel() prevents the callback from firing.
    std::atomic<bool> cancelFired{false};
    auto timer3 = schedule([&cancelFired] { cancelFired = true; }, 100);
    bool cancelled = timer3->cancel(false);
    std::this_thread::sleep_for(std::chrono::milliseconds(150));   // well past the 100 ms delay
    check(3, cancelled && timer3->isCancelled() && !cancelFired.load(), "cancel() prevents the callback from firing");

    // Test 4 (extra): jobs run in order of their delay, regardless of the order they were scheduled in.
    std::mutex orderLock;   // Java's StringBuffer is synchronized
    std::string order;
    auto append = [&order, &orderLock](char c) {
        std::lock_guard<std::mutex> guard(orderLock);
        order.push_back(c);
    };
    auto late = schedule([&append] { append('c'); }, 90);
    auto middle = schedule([&append] { append('b'); }, 60);
    auto early = schedule([&append] { append('a'); }, 30);
    awaitQuietly(late);
    awaitQuietly(middle);
    awaitQuietly(early);
    std::string orderSeen;
    {
        std::lock_guard<std::mutex> guard(orderLock);
        orderSeen = order;
    }
    check(4, orderSeen == "abc", "jobs fire in order of their delay | Got: " + orderSeen);

    // Test 5 (extra): scheduling returns immediately (the caller is not blocked for n milliseconds).
    auto before = Clock::now();
    auto slow = schedule([] {}, 200);
    int64_t scheduleMillis = elapsedMs(before);
    slow->cancel(false);
    check(5, scheduleMillis < 100, std::format("schedule() does not block the caller | Took ms: {}", scheduleMillis));

    return failures > 0 ? 1 : 0;
}
