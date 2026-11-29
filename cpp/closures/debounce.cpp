/*
 * This problem was asked by Facebook.
 *
 * Given a function f, and N return a debounced f of N milliseconds.
 *
 * That is, as long as the debounced f continues to be invoked, f itself
 * will not be called for N milliseconds.
 */

#include <chrono>
#include <condition_variable>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <map>
#include <memory>
#include <mutex>
#include <string>
#include <thread>
#include <utility>
#include <vector>

/** Opaque token returned by Scheduler::schedule and later passed to Scheduler::cancel. */
struct Handle {
    virtual ~Handle() = default;
};

/** Something that can run a callback after a delay and cancel it again. Injectable so tests control time. */
class Scheduler {
public:
    virtual ~Scheduler() = default;
    virtual std::unique_ptr<Handle> schedule(int64_t delayMs, std::function<void()> fn) = 0;
    virtual void cancel(const Handle& handle) = 0;
};

/** Real-time scheduler: runs the callback on a background timer thread (joined when the scheduler dies). */
class ThreadingScheduler : public Scheduler {
public:
    ThreadingScheduler() : worker_([this] { run(); }) {}

    ThreadingScheduler(const ThreadingScheduler&) = delete;
    ThreadingScheduler& operator=(const ThreadingScheduler&) = delete;

    ~ThreadingScheduler() override {
        {
            std::lock_guard<std::mutex> guard(mutex_);
            stopping_ = true;
        }
        wake_.notify_all();
        worker_.join();
    }

    std::unique_ptr<Handle> schedule(int64_t delayMs, std::function<void()> fn) override {
        auto due = std::chrono::steady_clock::now() + std::chrono::milliseconds(delayMs);
        int64_t id = 0;
        {
            std::lock_guard<std::mutex> guard(mutex_);
            id = nextId_++;
            queue_.emplace(Key{due, id}, std::move(fn));
        }
        wake_.notify_all();
        return std::make_unique<FutureHandle>(due, id);
    }

    void cancel(const Handle& handle) override {
        // Like ScheduledFuture.cancel(false): a job that already started is left to finish.
        const auto& future = dynamic_cast<const FutureHandle&>(handle);
        std::lock_guard<std::mutex> guard(mutex_);
        queue_.erase(Key{future.due, future.id});
    }

private:
    using Clock = std::chrono::steady_clock;
    using Key = std::pair<Clock::time_point, int64_t>;

    struct FutureHandle : Handle {
        FutureHandle(Clock::time_point dueTime, int64_t handleId) : due(dueTime), id(handleId) {}
        Clock::time_point due;
        int64_t id;
    };

    void run() {
        std::unique_lock<std::mutex> lock(mutex_);
        while (!stopping_) {
            if (queue_.empty()) {
                wake_.wait(lock);
                continue;
            }
            auto first = queue_.begin();
            if (first->first.first > Clock::now()) {
                wake_.wait_until(lock, first->first.first);
                continue;
            }
            std::function<void()> job = std::move(first->second);
            queue_.erase(first);
            lock.unlock();
            job();
            lock.lock();
        }
    }

    std::mutex mutex_;
    std::condition_variable wake_;
    std::map<Key, std::function<void()>> queue_;
    int64_t nextId_ = 0;
    bool stopping_ = false;
    std::thread worker_;   // declared last: starts after every other member is initialised
};

/** Manually advanced clock so tests never sleep. */
class FakeScheduler : public Scheduler {
public:
    std::unique_ptr<Handle> schedule(int64_t delayMs, std::function<void()> fn) override {
        int64_t id = nextHandle_++;
        pending_.emplace(id, Pending{now_ + delayMs, std::move(fn)});
        return std::make_unique<IdHandle>(id);
    }

    void cancel(const Handle& handle) override { pending_.erase(dynamic_cast<const IdHandle&>(handle).id); }

    /** Moves the clock forward, firing every callback that comes due, earliest (then oldest handle) first. */
    void advance(int64_t ms) {
        int64_t target = now_ + ms;
        while (true) {
            bool found = false;
            int64_t bestId = 0;
            for (const auto& [id, entry] : pending_) {   // ids ascend, i.e. insertion order
                if (entry.dueTime > target) {
                    continue;
                }
                if (!found) {
                    bestId = id;
                    found = true;
                    continue;
                }
                const Pending& best = pending_.at(bestId);
                if (entry.dueTime < best.dueTime || (entry.dueTime == best.dueTime && id < bestId)) {
                    bestId = id;
                }
            }
            if (!found) {
                break;
            }
            Pending due = std::move(pending_.at(bestId));
            pending_.erase(bestId);
            now_ = due.dueTime;
            due.fn();
        }
        now_ = target;
    }

private:
    struct Pending {
        int64_t dueTime;
        std::function<void()> fn;
    };

    struct IdHandle : Handle {
        explicit IdHandle(int64_t handleId) : id(handleId) {}
        int64_t id;
    };

    int64_t now_ = 0;
    int64_t nextHandle_ = 0;
    std::map<int64_t, Pending> pending_;   // handle id -> (due time, fn), in insertion order
};

namespace detail {

struct DebounceState {
    std::mutex lock;
    std::unique_ptr<Handle> pending;
};

}   // namespace detail

/**
 * Trailing-edge debounce. The returned function remembers one pending timer: every call cancels the
 * previous timer and schedules a new one nMs in the future that will invoke f with that call's argument. So
 * f runs only once calls have been quiet for nMs, and it receives the argument of the *last* call in the
 * burst.
 *
 * The scheduler is injectable so tests can drive time manually instead of sleeping; the overload without
 * one uses a real timer thread. The scheduler must outlive the returned function.
 *
 * Time Complexity: O(1) per call
 * Space Complexity: O(1)
 */
template <typename T>
static std::function<void(T)> debounce(std::function<void(const T&)> f, int64_t nMs, Scheduler& scheduler,
                                       std::shared_ptr<Scheduler> keepAlive = nullptr) {
    auto state = std::make_shared<detail::DebounceState>();
    return [f = std::move(f), nMs, &scheduler, state, keepAlive = std::move(keepAlive)](T arg) {
        std::lock_guard<std::mutex> guard(state->lock);
        if (state->pending != nullptr) {
            scheduler.cancel(*state->pending);
        }
        state->pending = scheduler.schedule(nMs, [f, arg = std::move(arg)] { f(arg); });
    };
}

/** Same as above for a two-argument function (the Python version forwarded any positional/keyword args). */
template <typename A, typename B>
static std::function<void(A, B)> debounceBi(std::function<void(const A&, const B&)> f, int64_t nMs,
                                            Scheduler& scheduler) {
    std::function<void(const std::pair<A, B>&)> single = [f = std::move(f)](const std::pair<A, B>& args) {
        f(args.first, args.second);
    };
    std::function<void(std::pair<A, B>)> debounced = debounce<std::pair<A, B>>(std::move(single), nMs, scheduler);
    return [debounced = std::move(debounced)](A a, B b) { debounced(std::pair<A, B>(std::move(a), std::move(b))); };
}

/** Debounce using real time (a timer thread owned by the returned function). */
template <typename T>
static std::function<void(T)> debounce(std::function<void(const T&)> f, int64_t nMs) {
    auto scheduler = std::make_shared<ThreadingScheduler>();
    Scheduler& ref = *scheduler;
    return debounce<T>(std::move(f), nMs, ref, std::move(scheduler));
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's List.toString form: [a, b, c]
template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

int main() {
    std::vector<std::string> calls;
    FakeScheduler scheduler;
    std::function<void(std::string)> d =
        debounce<std::string>([&calls](const std::string& s) { calls.push_back(s); }, 100, scheduler);

    d("a");                      // t=0   -> would fire at 100
    scheduler.advance(50);
    d("b");                      // t=50  -> would fire at 150
    scheduler.advance(50);
    d("c");                      // t=100 -> fires at 200

    scheduler.advance(99);       // t=199: still inside the window
    check(1, calls.empty(), "f not called during the quiet window | Expected: [], Got: " + fmt(calls));

    scheduler.advance(1);        // t=200
    check(2, calls == std::vector<std::string>{"c"}, "fires once, with the last call's args | Expected: [c], Got: " + fmt(calls));

    d("d");
    scheduler.advance(100);
    check(3, calls == std::vector<std::string>{"c", "d"}, "a later burst fires separately | Expected: [c, d], Got: " + fmt(calls));

    std::vector<int32_t> calls2;
    FakeScheduler scheduler2;
    std::function<void(int32_t)> d2 =
        debounce<int32_t>([&calls2](const int32_t& v) { calls2.push_back(v); }, 100, scheduler2);
    scheduler2.advance(1000);
    check(4, calls2.empty(), "never invoked -> f never called | Expected: [], Got: " + fmt(calls2));

    // Continuous invocation every 50ms keeps postponing f indefinitely.
    for (int32_t i = 0; i < 10; ++i) {
        d2(i);
        if (i < 9) {
            scheduler2.advance(50);
        }
    }
    scheduler2.advance(99);
    std::vector<int32_t> before = calls2;
    scheduler2.advance(1);
    bool ok = before.empty() && calls2 == std::vector<int32_t>{9};
    check(5, ok, "steady invocations postpone f until quiet | Expected: [] then [9], Got: " + fmt(before) + " then " + fmt(calls2));

    // Several arguments are forwarded (Python: positional and keyword arguments; C++/Java: debounceBi, the two-argument variant).
    std::vector<std::string> calls3;
    FakeScheduler scheduler3;
    std::function<void(int32_t, int32_t)> d3 = debounceBi<int32_t, int32_t>(
        [&calls3](const int32_t& x, const int32_t& y) { calls3.push_back(std::format("({}, {})", x, y)); }, 10,
        scheduler3);
    d3(1, 2);
    scheduler3.advance(10);
    check(6, calls3 == std::vector<std::string>{"(1, 2)"}, "multiple args forwarded | Expected: [(1, 2)], Got: " + fmt(calls3));

    return failures > 0 ? 1 : 0;
}
