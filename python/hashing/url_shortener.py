"""
This problem was asked by Microsoft.

Implement a URL shortener with the following methods:

shorten(url), which shortens the url into a six-character alphanumeric
string, such as zLg6wl.
restore(short), which expands the shortened string into the original
url. If no such shortened string exists, return null.

Hint: What if we enter the same URL twice?
"""

import random
import string

ALPHABET = string.ascii_letters + string.digits
CODE_LENGTH = 6


class UrlShortener:
    """
    Not a hashing-based scheme (there's no hash of the URL -- just a
    random code with collision detection and retry); it lives alongside
    `file_sync_delta.py` under `hashing/` because both solve "two
    resources need a short, collision-aware mapping between each other."

    Keeps two dicts so both directions are O(1): url -> short code, and
    short code -> url. shorten() is idempotent per the prompt's hint --
    shortening the same url twice returns the same code instead of
    minting (and leaking) a new one.

    Time Complexity: O(1) expected per call (random-code collisions are
    rare; retry loop terminates in O(1) expected tries)
    Space Complexity: O(n), one entry pair per shortened url
    """

    def __init__(self, code_generator=None):
        self.url_to_code = {}
        self.code_to_url = {}
        self._code_generator = code_generator or self._random_code

    def _random_code(self):
        return ''.join(random.choice(ALPHABET) for _ in range(CODE_LENGTH))

    def shorten(self, url):
        if url in self.url_to_code:
            return self.url_to_code[url]

        code = self._code_generator()
        while code in self.code_to_url:
            code = self._code_generator()

        self.url_to_code[url] = code
        self.code_to_url[code] = url
        return code

    def restore(self, short):
        return self.code_to_url.get(short)


# --- Test Suite ---

def run_tests():
    shortener = UrlShortener()

    code1 = shortener.shorten("https://example.com/a")
    result1 = len(code1) == CODE_LENGTH and all(c in ALPHABET for c in code1)
    print(f"Test 1: {'PASS' if result1 else 'FAIL'} | shorten() returns a 6-char alphanumeric code | Got: {code1}")

    restored1 = shortener.restore(code1)
    print(f"Test 2: {'PASS' if restored1 == 'https://example.com/a' else 'FAIL'} | restore() round-trips | Expected: https://example.com/a, Got: {restored1}")

    # Same url twice -> same code (per the prompt's hint), not a new one.
    code2 = shortener.shorten("https://example.com/a")
    print(f"Test 3: {'PASS' if code2 == code1 else 'FAIL'} | shorten() is idempotent | Expected: {code1}, Got: {code2}")

    # Unknown short code.
    missing = shortener.restore("zzzzzz")
    print(f"Test 4: {'PASS' if missing is None else 'FAIL'} | restore(unknown) | Expected: None, Got: {missing}")

    # Forced collision: inject a generator that returns the same code
    # twice before a fresh one, and confirm the retry produces a
    # *different* code for a second, distinct url.
    forced_sequence = iter(["AAAAAA", "AAAAAA", "BBBBBB"])
    collision_shortener = UrlShortener(code_generator=lambda: next(forced_sequence))
    first_code = collision_shortener.shorten("https://a.com")
    second_code = collision_shortener.shorten("https://b.com")
    collision_handled = first_code == "AAAAAA" and second_code == "BBBBBB" and second_code != first_code
    print(f"Test 5: {'PASS' if collision_handled else 'FAIL'} | Collision retry yields distinct codes | first={first_code}, second={second_code}")
    print(f"Test 6: {'PASS' if collision_shortener.restore('BBBBBB') == 'https://b.com' else 'FAIL'} | Second url restores correctly after collision retry")


if __name__ == "__main__":
    run_tests()
