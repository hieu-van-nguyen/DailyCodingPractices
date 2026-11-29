// Good morning! Here's your coding interview problem for today.
//
// Given a 2-D matrix representing an image, a location of a pixel in the
// screen and a color C, replace the color of the given pixel and all
// adjacent same colored pixels with C.
//
// For example, given the following matrix, and location pixel of (2, 2),
// and 'G' for green:
//
// B B W
// W W W
// W W W
// B B B
//
// Becomes
//
// B B G
// G G G
// G G G
// B B B

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Iterative DFS from the starting pixel through 4-directionally adjacent pixels that share the starting
/// pixel's original color, recoloring each as it is visited. Recoloring doubles as the visited marker, which is
/// why the case where the new color equals the old one returns immediately -- otherwise nothing would ever look
/// "visited" and the fill would never terminate.
///
/// Mutates `image` in place (Java also returned the same array; here the caller simply keeps using its
/// `image`). A pixel outside the image returns Err (Java: IndexOutOfBoundsException).
///
/// Time Complexity: O(rows * cols)
/// Space Complexity: O(rows * cols) for the stack in the worst case
pub fn flood_fill(image: &mut Vec<Vec<char>>, pixel: [i32; 2], color: char) -> Result<(), String> {
    let row: i32 = pixel[0];
    let col: i32 = pixel[1];
    let rows: i32 = image.len() as i32;
    let cols: i32 = if image.is_empty() { 0 } else { image[0].len() as i32 };
    if !(row >= 0 && row < rows && col >= 0 && col < cols) {
        return Err(format!("pixel {:?} is outside the image", pixel));
    }

    let original: char = image[row as usize][col as usize];
    if original == color {
        return Ok(());
    }

    let directions: [(i32, i32); 4] = [(1, 0), (-1, 0), (0, 1), (0, -1)];
    let mut stack: Vec<(i32, i32)> = Vec::new();
    stack.push((row, col));
    image[row as usize][col as usize] = color;
    while let Some((cr, cc)) = stack.pop() {
        for &(dr, dc) in directions.iter() {
            let nr: i32 = cr + dr;
            let nc: i32 = cc + dc;
            if nr >= 0 && nr < rows && nc >= 0 && nc < cols && image[nr as usize][nc as usize] == original {
                image[nr as usize][nc as usize] = color;
                stack.push((nr, nc));
            }
        }
    }
    Ok(())
}

fn picture(lines: &[&str]) -> Vec<Vec<char>> {
    let mut result: Vec<Vec<char>> = Vec::new();
    for line in lines.iter() {
        result.push(line.chars().collect());
    }
    result
}

fn fresh_image() -> Vec<Vec<char>> {
    picture(&["BBW", "WWW", "WWW", "BBB"])
}

fn show(image: &Vec<Vec<char>>) -> String {
    let mut sb = String::from("[");
    for i in 0..image.len() {
        if i > 0 {
            sb.push_str(", ");
        }
        let line: String = image[i].iter().collect();
        sb.push_str(&line);
    }
    sb.push(']');
    sb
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

    let mut expected: Vec<Vec<char>> = picture(&["BBG", "GGG", "GGG", "BBB"]);
    let mut image: Vec<Vec<char>> = fresh_image();
    // The Java test also checked that the returned array is the same object; in Rust the fill is in place by construction.
    let r1: Result<(), String> = flood_fill(&mut image, [2, 2], 'G');
    t.check(1, r1.is_ok() && image == expected, &format!("prompt example | Got: {}", show(&image)));

    // Same color as the target: must terminate and leave the image alone.
    image = fresh_image();
    let r2: Result<(), String> = flood_fill(&mut image, [2, 2], 'W');
    t.check(
        2,
        r2.is_ok() && image == fresh_image(),
        "new color equals old color (must terminate, no change)",
    );

    // Filling a region that is walled off by a different color.
    image = fresh_image();
    let _ = flood_fill(&mut image, [0, 0], 'X');
    expected = picture(&["XXW", "WWW", "WWW", "BBB"]);
    t.check(3, image == expected, &format!("fill stops at differently colored pixels | Got: {}", show(&image)));

    // Diagonal neighbours are NOT adjacent.
    image = picture(&["AB", "BA"]);
    let _ = flood_fill(&mut image, [0, 0], 'Z');
    t.check(
        4,
        image == picture(&["ZB", "BA"]),
        &format!("diagonal pixels are not connected | Got: {}", show(&image)),
    );

    // Single pixel image.
    image = picture(&["A"]);
    let _ = flood_fill(&mut image, [0, 0], 'B');
    t.check(5, image == picture(&["B"]), "1x1 image");

    // Fill the whole image.
    image = picture(&["AAA", "AAA"]);
    let _ = flood_fill(&mut image, [1, 1], 'C');
    t.check(6, image == picture(&["CCC", "CCC"]), "uniform image fills completely");

    let mut outside: Vec<Vec<char>> = fresh_image();
    let r7: Result<(), String> = flood_fill(&mut outside, [9, 9], 'G');
    if r7.is_err() {
        t.check(7, true, "pixel outside image returns an error (Java: IndexOutOfBoundsException)");
    } else {
        t.check(7, false, "pixel outside image | Expected: error, Got: no error");
    }

    // The fixture builder returns a brand-new board each call, so earlier tests cannot leak mutations into later ones.
    let mut a: Vec<Vec<char>> = fresh_image();
    let b: Vec<Vec<char>> = fresh_image();
    let _ = flood_fill(&mut a, [2, 2], 'G');
    t.check(8, b == fresh_image(), "boards are independent copies");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
