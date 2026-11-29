"""
This problem was asked by Google.

Suppose we represent our file system by a string in the following manner:

The string "dir\\n\\tsubdir1\\n\\tsubdir2\\n\\t\\tfile.ext" represents:

dir
    subdir1
    subdir2
        file.ext

The directory dir contains an empty sub-directory subdir1 and a
sub-directory subdir2 containing a file file.ext.

The string "dir\\n\\tsubdir1\\n\\t\\tfile1.ext\\n\\t\\tsubsubdir1\\n\\tsubdir2\\n\\t\\tsubsubdir2\\n\\t\\t\\tfile2.ext"
represents:

dir
    subdir1
        file1.ext
        subsubdir1
    subdir2
        subsubdir2
            file2.ext

The directory dir contains two sub-directories subdir1 and subdir2.
subdir1 contains a file file1.ext and an empty second-level sub-directory
subsubdir1. subdir2 contains a second-level sub-directory subsubdir2
containing a file file2.ext.

We are interested in finding the longest (number of characters) absolute
path to a file within our file system. For example, in the second example
above, the longest absolute path is "dir/subdir2/subsubdir2/file2.ext", and
its length is 32 (not including the double quotes).

Given a string representing the file system in the above format, return
the length of the longest absolute path to a file in the abstracted file
system. If there is no file in the system, return 0.

Note:
The name of a file contains at least a period and an extension.
The name of a directory or sub-directory will not contain a period.
"""


def longest_absolute_file_path(fs):
    """
    Each line's indentation depth (count of leading tabs) tells us where it
    sits in the tree. We track, per depth, the cumulative path length built
    so far (a "stack" keyed by depth rather than a literal stack, since a
    line can jump back to any shallower depth). Directories extend the
    length at depth+1 (name + a separator); files are only ever candidates
    for the answer, never extended further.

    Time Complexity: O(total characters in fs)
    Space Complexity: O(max depth)
    """
    if not fs:
        return 0

    max_len = 0
    path_len_at_depth = {0: 0}

    for line in fs.split("\n"):
        name = line.lstrip("\t")
        depth = len(line) - len(name)

        if "." in name:
            max_len = max(max_len, path_len_at_depth[depth] + len(name))
        else:
            path_len_at_depth[depth + 1] = path_len_at_depth[depth] + len(name) + 1

    return max_len


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("dir\n\tsubdir1\n\tsubdir2\n\t\tfile.ext", len("dir/subdir2/file.ext")),
        (
            "dir\n\tsubdir1\n\t\tfile1.ext\n\t\tsubsubdir1\n\tsubdir2\n\t\tsubsubdir2\n\t\t\tfile2.ext",
            32,
        ),
        ("dir\n\tsubdir1\n\tsubdir2", 0),   # no files anywhere
        ("", 0),
        ("a.txt", len("a.txt")),           # single file at the root
    ]

    for i, (fs, expected) in enumerate(test_cases, 1):
        result = longest_absolute_file_path(fs)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
