// This problem was asked by Google.
//
// Suppose we represent our file system by a string in the following manner:
//
// The string "dir\n\tsubdir1\n\tsubdir2\n\t\tfile.ext" represents:
//
// dir
//     subdir1
//     subdir2
//         file.ext
//
// The directory dir contains an empty sub-directory subdir1 and a
// sub-directory subdir2 containing a file file.ext.
//
// The string "dir\n\tsubdir1\n\t\tfile1.ext\n\t\tsubsubdir1\n\tsubdir2\n\t\tsubsubdir2\n\t\t\tfile2.ext"
// represents:
//
// dir
//     subdir1
//         file1.ext
//         subsubdir1
//     subdir2
//         subsubdir2
//             file2.ext
//
// The directory dir contains two sub-directories subdir1 and subdir2.
// subdir1 contains a file file1.ext and an empty second-level sub-directory
// subsubdir1. subdir2 contains a second-level sub-directory subsubdir2
// containing a file file2.ext.
//
// We are interested in finding the longest (number of characters) absolute
// path to a file within our file system. For example, in the second example
// above, the longest absolute path is "dir/subdir2/subsubdir2/file2.ext", and
// its length is 32 (not including the double quotes).
//
// Given a string representing the file system in the above format, return
// the length of the longest absolute path to a file in the abstracted file
// system. If there is no file in the system, return 0.
//
// Note:
// The name of a file contains at least a period and an extension.
// The name of a directory or sub-directory will not contain a period.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Each line's indentation depth (count of leading tabs) tells us where it sits in the tree. We track, per
/// depth, the cumulative path length built so far (a "stack" keyed by depth rather than a literal stack,
/// since a line can jump back to any shallower depth). Directories extend the length at depth+1 (name + a
/// separator); files are only ever candidates for the answer, never extended further.
///
/// A line indented deeper than any directory seen so far (a malformed file system) returns `Err`, the
/// counterpart of the Python KeyError (Java NoSuchElementException).
///
/// Time Complexity: O(total characters in fs)
/// Space Complexity: O(max depth)
pub fn longest_absolute_file_path(fs: &str) -> Result<usize, String> {
    if fs.is_empty() {
        return Ok(0);
    }

    let mut max_len: usize = 0;
    let mut path_len_at_depth: HashMap<usize, usize> = HashMap::new();
    path_len_at_depth.insert(0, 0);

    for line in fs.split('\n') {
        let bytes: &[u8] = line.as_bytes();
        let mut depth: usize = 0;
        while depth < bytes.len() && bytes[depth] == b'\t' {
            depth += 1;
        }
        // Tabs are single-byte, so slicing at `depth` is always on a char boundary.
        let name: &str = &line[depth..];

        let parent_length: usize = match path_len_at_depth.get(&depth) {
            Some(v) => *v,
            None => {
                return Err(format!("no directory at depth {}", depth as i64 - 1));
            }
        };
        let name_len: usize = name.chars().count();
        if name.contains('.') {
            if parent_length + name_len > max_len {
                max_len = parent_length + name_len;
            }
        } else {
            path_len_at_depth.insert(depth + 1, parent_length + name_len + 1);
        }
    }

    Ok(max_len)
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

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<&str> = vec![
        "dir\n\tsubdir1\n\tsubdir2\n\t\tfile.ext",
        "dir\n\tsubdir1\n\t\tfile1.ext\n\t\tsubsubdir1\n\tsubdir2\n\t\tsubsubdir2\n\t\t\tfile2.ext",
        "dir\n\tsubdir1\n\tsubdir2", // no files anywhere
        "",
        "a.txt", // single file at the root
    ];
    let expecteds: Vec<usize> = vec!["dir/subdir2/file.ext".len(), 32, 0, 0, "a.txt".len()];

    for i in 0..inputs.len() {
        let result: Result<usize, String> = longest_absolute_file_path(inputs[i]);
        let ok = result == Ok(expecteds[i]);
        t.check((i + 1) as u32, ok, &format!("Expected: {}, Got: {:?}", expecteds[i], result));
    }

    // Extra: a malformed indentation jump is reported like the Python KeyError.
    let threw = longest_absolute_file_path("dir\n\t\tfile.ext").is_err();
    t.check(6, threw, "indentation deeper than any known directory returns an error (NoSuchElementException in Java)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
