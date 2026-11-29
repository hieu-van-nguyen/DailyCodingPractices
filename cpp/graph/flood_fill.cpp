/*
 * Good morning! Here's your coding interview problem for today.
 *
 * Given a 2-D matrix representing an image, a location of a pixel in the
 * screen and a color C, replace the color of the given pixel and all
 * adjacent same colored pixels with C.
 *
 * For example, given the following matrix, and location pixel of (2, 2),
 * and 'G' for green:
 *
 * B B W
 * W W W
 * W W W
 * B B B
 *
 * Becomes
 *
 * B B G
 * G G G
 * G G G
 * B B B
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

// The image is a vector of strings, one string per row (Java: char[][]).
using Image = std::vector<std::string>;

/**
 * Iterative DFS from the starting pixel through 4-directionally adjacent pixels that share the starting
 * pixel's original color, recoloring each as it is visited. Recoloring doubles as the visited marker, which is
 * why the case where the new color equals the old one returns immediately -- otherwise nothing would ever look
 * "visited" and the fill would never terminate.
 *
 * Mutates image in place and returns a reference to it. A pixel outside the image throws
 * std::out_of_range.
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(rows * cols) for the stack in the worst case
 */
Image& floodFill(Image& image, const std::array<int32_t, 2>& pixel, char color) {
    const int32_t row = pixel[0];
    const int32_t col = pixel[1];
    const int32_t rows = static_cast<int32_t>(image.size());
    if (!(row >= 0 && row < rows && col >= 0 && col < static_cast<int32_t>(image[0].size()))) {
        throw std::out_of_range("pixel [" + std::to_string(row) + ", " + std::to_string(col) + "] is outside the image");
    }
    const int32_t cols = static_cast<int32_t>(image[0].size());

    const auto at = [&image](int32_t r, int32_t c) -> char& {
        return image[static_cast<size_t>(r)][static_cast<size_t>(c)];
    };

    const char original = at(row, col);
    if (original == color) {
        return image;
    }

    static constexpr int32_t directions[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    std::vector<std::array<int32_t, 2>> stack;
    stack.push_back({row, col});
    at(row, col) = color;
    while (!stack.empty()) {
        const std::array<int32_t, 2> cell = stack.back();
        stack.pop_back();
        for (const auto& d : directions) {
            const int32_t nr = cell[0] + d[0];
            const int32_t nc = cell[1] + d[1];
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && at(nr, nc) == original) {
                at(nr, nc) = color;
                stack.push_back({nr, nc});
            }
        }
    }
    return image;
}

static Image freshImage() {
    return Image{"BBW", "WWW", "WWW", "BBB"};
}

static std::string show(const Image& image) {
    std::string out = "[";
    for (size_t i = 0; i < image.size(); i++) {
        out += (i > 0 ? ", " : "") + image[i];
    }
    return out + "]";
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    Image expected = {"BBG", "GGG", "GGG", "BBB"};
    Image image = freshImage();
    Image& result = floodFill(image, {2, 2}, 'G');
    check(1, result == expected && &result == &image, std::format("prompt example | Got: {}", show(result)));

    // Same color as the target: must terminate and leave the image alone.
    image = freshImage();
    floodFill(image, {2, 2}, 'W');
    check(2, image == freshImage(), "new color equals old color (must terminate, no change)");

    // Filling a region that is walled off by a different color.
    image = freshImage();
    floodFill(image, {0, 0}, 'X');
    expected = {"XXW", "WWW", "WWW", "BBB"};
    check(3, image == expected, std::format("fill stops at differently colored pixels | Got: {}", show(image)));

    // Diagonal neighbours are NOT adjacent.
    image = {"AB", "BA"};
    floodFill(image, {0, 0}, 'Z');
    check(4, image == Image{"ZB", "BA"}, std::format("diagonal pixels are not connected | Got: {}", show(image)));

    // Single pixel image.
    image = {"A"};
    floodFill(image, {0, 0}, 'B');
    check(5, image == Image{"B"}, "1x1 image");

    // Fill the whole image.
    image = {"AAA", "AAA"};
    floodFill(image, {1, 1}, 'C');
    check(6, image == Image{"CCC", "CCC"}, "uniform image fills completely");

    try {
        Image outside = freshImage();
        floodFill(outside, {9, 9}, 'G');
        check(7, false, "pixel outside image | Expected: IndexOutOfBoundsException, Got: no exception");
    } catch (const std::out_of_range&) {
        check(7, true, "pixel outside image raises IndexOutOfBoundsException");
    }

    // The fixture builder returns a brand-new board each call, so earlier tests cannot leak mutations into later ones.
    Image a = freshImage();
    const Image b = freshImage();
    floodFill(a, {2, 2}, 'G');
    check(8, b == freshImage(), "boards are independent copies");

    return failures > 0 ? 1 : 0;
}
