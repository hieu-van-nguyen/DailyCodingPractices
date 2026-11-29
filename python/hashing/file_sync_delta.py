"""
This problem was asked by Google.

Implement a file syncing algorithm for two computers over a low-bandwidth
network. What if we know the files in the two computers are mostly the
same?
"""

import hashlib

BLOCK_SIZE = 4


def _hash_block(block):
    return hashlib.sha256(block).hexdigest()


def compute_sync_plan(old_data, new_data, block_size=BLOCK_SIZE):
    """
    A simplified version of the rsync idea: instead of resending the
    whole file, split the data the *receiver* already has (old_data)
    into fixed-size blocks and hash each one. Then walk the *sender's*
    new_data in the same fixed-size blocks: if a chunk's hash matches an
    old block, transmit just a tiny ('copy', index) reference instead of
    the raw bytes; otherwise transmit the literal bytes. Only the
    delta -- hashes plus literal/copy instructions -- needs to cross the
    low-bandwidth link, not the whole file.

    Simplification: matches are block-aligned only (no rolling window),
    so an insertion/deletion that shifts later content out of alignment
    with the old block boundaries will fall back to literal blocks for
    everything after the shift. A production implementation (true rsync)
    uses a rolling checksum to find matches at any byte offset.

    Time Complexity: O(n + m), where n/m are the lengths of old/new data
    Space Complexity: O(n) for the old-block hash index
    """
    old_blocks = [old_data[i:i + block_size] for i in range(0, len(old_data), block_size)]
    hash_to_index = {}
    for index, block in enumerate(old_blocks):
        hash_to_index.setdefault(_hash_block(block), index)

    plan = []
    for i in range(0, len(new_data), block_size):
        chunk = new_data[i:i + block_size]
        chunk_hash = _hash_block(chunk)
        if chunk_hash in hash_to_index:
            old_index = hash_to_index[chunk_hash]
            if old_blocks[old_index] == chunk:
                plan.append(('copy', old_index))
                continue
        plan.append(('literal', chunk))

    return plan


def apply_sync_plan(old_data, plan, block_size=BLOCK_SIZE):
    """
    Reconstructs the new file on the receiving side: for each ('copy',
    index) instruction, pull the corresponding block straight out of the
    data already on disk; for each ('literal', bytes) instruction, use
    the bytes that were actually transmitted. Deliberately independent
    of compute_sync_plan -- it must work from the plan alone, the way a
    real receiver (which never sees new_data) would.
    """
    old_blocks = [old_data[i:i + block_size] for i in range(0, len(old_data), block_size)]
    result = bytearray()
    for action, payload in plan:
        if action == 'copy':
            result.extend(old_blocks[payload])
        else:
            result.extend(payload)
    return bytes(result)


# --- Test Suite ---

def run_tests():
    old_data = b"the quick brown fox jumps over the lazy dog"

    # Identical files: every block should be a copy reference.
    plan1 = compute_sync_plan(old_data, old_data)
    all_copies = all(action == 'copy' for action, _ in plan1)
    reconstructed1 = apply_sync_plan(old_data, plan1)
    print(f"Test 1: {'PASS' if all_copies and reconstructed1 == old_data else 'FAIL'} | Identical files -> all copy instructions, round-trips")

    # Completely different file: every block should be literal.
    new_data2 = b"zzzz!!!!####^^^^@@@@&&&&****~~~~"
    plan2 = compute_sync_plan(old_data, new_data2)
    all_literal = all(action == 'literal' for action, _ in plan2)
    reconstructed2 = apply_sync_plan(old_data, plan2)
    print(f"Test 2: {'PASS' if all_literal and reconstructed2 == new_data2 else 'FAIL'} | Completely different file -> all literal, round-trips")

    # Mostly-same file with a block-aligned change in the middle: the
    # unaffected blocks before/after should still be copies.
    new_data3 = b"the quick GREEN fox jumps over the lazy dog"
    plan3 = compute_sync_plan(old_data, new_data3)
    reconstructed3 = apply_sync_plan(old_data, plan3)
    has_mix = any(a == 'copy' for a, _ in plan3) and any(a == 'literal' for a, _ in plan3)
    print(f"Test 3: {'PASS' if has_mix and reconstructed3 == new_data3 else 'FAIL'} | Partial change -> mix of copy/literal, round-trips")

    # Empty old file: nothing to copy from, everything must be literal.
    plan4 = compute_sync_plan(b"", new_data2)
    all_literal4 = all(action == 'literal' for action, _ in plan4)
    reconstructed4 = apply_sync_plan(b"", plan4)
    print(f"Test 4: {'PASS' if all_literal4 and reconstructed4 == new_data2 else 'FAIL'} | Empty old file -> all literal, round-trips")

    # Empty new file: empty plan, empty reconstruction.
    plan5 = compute_sync_plan(old_data, b"")
    reconstructed5 = apply_sync_plan(old_data, plan5)
    print(f"Test 5: {'PASS' if plan5 == [] and reconstructed5 == b'' else 'FAIL'} | Empty new file -> empty plan, empty round-trip")


if __name__ == "__main__":
    run_tests()
