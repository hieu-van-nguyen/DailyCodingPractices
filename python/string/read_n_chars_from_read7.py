"""
This problem was asked by Microsoft.

Using a read7() method that returns 7 characters from a file, implement
readN(n) which reads n characters.

For example, given a file with the content "Hello world", three read7()
returns "Hello w", "orld" and then "".
"""


class FileReader:
    """
    Wraps a read7()-like primitive and buffers whatever it over-reads so
    later readN() calls can pick up exactly where the previous one left
    off. The buffer is the crux of the problem: a read7() chunk rarely
    lines up with the caller's requested n, so leftover characters from
    one call must persist as state into the next.

    Time Complexity: O(n) per readN(n) call (amortized across read7()
    calls, each character is buffered and consumed exactly once)
    Space Complexity: O(1) extra beyond the up-to-6-character buffer
    """

    def __init__(self, read7_fn):
        self._read7 = read7_fn
        self._buffer = ""
        self._exhausted = False

    def read_n(self, n):
        result = []
        remaining = n

        while remaining > 0:
            if self._buffer:
                take = self._buffer[:remaining]
                self._buffer = self._buffer[remaining:]
                result.append(take)
                remaining -= len(take)
            elif not self._exhausted:
                chunk = self._read7()
                if not chunk:
                    self._exhausted = True
                else:
                    self._buffer = chunk
            else:
                break

        return ''.join(result)


def make_read7(content):
    """Builds a read7()-like function that walks through a fixed string."""
    position = [0]

    def read7():
        chunk = content[position[0]:position[0] + 7]
        position[0] += len(chunk)
        return chunk

    return read7


# --- Test Suite ---

def run_tests():
    # Reproduces the prompt's exact read7() sequence: "Hello w", "orld", "".
    reader = FileReader(make_read7("Hello world"))

    result1 = reader.read_n(3)
    print(f"Test 1: {'PASS' if result1 == 'Hel' else 'FAIL'} | readN(3) | Expected: Hel, Got: {result1!r}")

    # Leftover "lo w" from the first read7() call must carry over.
    result2 = reader.read_n(3)
    print(f"Test 2: {'PASS' if result2 == 'lo ' else 'FAIL'} | readN(3) (buffered leftover) | Expected: 'lo ', Got: {result2!r}")

    # Remaining content is "world" (5 chars); asking for 10 should yield
    # just those 5, since the file is exhausted after that.
    result3 = reader.read_n(10)
    print(f"Test 3: {'PASS' if result3 == 'world' else 'FAIL'} | readN(10) past end of file | Expected: world, Got: {result3!r}")

    # Further reads after exhaustion return empty.
    result4 = reader.read_n(5)
    print(f"Test 4: {'PASS' if result4 == '' else 'FAIL'} | readN(5) after exhaustion | Expected: '', Got: {result4!r}")

    # A single readN() call spanning multiple read7() calls.
    reader2 = FileReader(make_read7("abcdefghij"))
    result5 = reader2.read_n(9)
    print(f"Test 5: {'PASS' if result5 == 'abcdefghi' else 'FAIL'} | readN(9) spanning two read7() calls | Expected: abcdefghi, Got: {result5!r}")


if __name__ == "__main__":
    run_tests()
