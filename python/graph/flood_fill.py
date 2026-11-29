"""
Good morning! Here's your coding interview problem for today.

Given a 2-D matrix representing an image, a location of a pixel in the
screen and a color C, replace the color of the given pixel and all
adjacent same colored pixels with C.

For example, given the following matrix, and location pixel of (2, 2),
and 'G' for green:

B B W
W W W
W W W
B B B

Becomes

B B G
G G G
G G G
B B B
"""


def flood_fill(image, pixel, color):
    """
    Iterative DFS from the starting pixel through 4-directionally
    adjacent pixels that share the starting pixel's original color,
    recoloring each as it is visited. Recoloring doubles as the visited
    marker, which is why the case where the new color equals the old one
    returns immediately -- otherwise nothing would ever look "visited"
    and the fill would never terminate.

    Mutates `image` in place and returns it. A pixel outside the image
    raises IndexError.

    Time Complexity: O(rows * cols)
    Space Complexity: O(rows * cols) for the stack in the worst case
    """
    row, col = pixel
    if not (0 <= row < len(image) and 0 <= col < len(image[0])):
        raise IndexError(f"pixel {pixel} is outside the image")

    original = image[row][col]
    if original == color:
        return image

    stack = [(row, col)]
    image[row][col] = color
    while stack:
        r, c = stack.pop()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < len(image) and 0 <= nc < len(image[0]) and image[nr][nc] == original:
                image[nr][nc] = color
                stack.append((nr, nc))
    return image


def fresh_image():
    return [list("BBW"), list("WWW"), list("WWW"), list("BBB")]


# --- Test Suite ---

def run_tests():
    expected = [list("BBG"), list("GGG"), list("GGG"), list("BBB")]
    image = fresh_image()
    result = flood_fill(image, (2, 2), 'G')
    print(f"Test 1: {'PASS' if result == expected and result is image else 'FAIL'} | prompt example | Got: {[''.join(r) for r in result]}")

    # Same color as the target: must terminate and leave the image alone.
    image = fresh_image()
    result = flood_fill(image, (2, 2), 'W')
    print(f"Test 2: {'PASS' if result == fresh_image() else 'FAIL'} | new color equals old color (must terminate, no change)")

    # Filling a region that is walled off by a different color.
    image = fresh_image()
    flood_fill(image, (0, 0), 'X')
    expected = [list("XXW"), list("WWW"), list("WWW"), list("BBB")]
    print(f"Test 3: {'PASS' if image == expected else 'FAIL'} | fill stops at differently colored pixels | Got: {[''.join(r) for r in image]}")

    # Diagonal neighbours are NOT adjacent.
    image = [list("AB"), list("BA")]
    flood_fill(image, (0, 0), 'Z')
    print(f"Test 4: {'PASS' if image == [list('ZB'), list('BA')] else 'FAIL'} | diagonal pixels are not connected | Got: {[''.join(r) for r in image]}")

    # Single pixel image.
    image = [['A']]
    flood_fill(image, (0, 0), 'B')
    print(f"Test 5: {'PASS' if image == [['B']] else 'FAIL'} | 1x1 image")

    # Fill the whole image.
    image = [list("AAA"), list("AAA")]
    flood_fill(image, (1, 1), 'C')
    print(f"Test 6: {'PASS' if image == [list('CCC'), list('CCC')] else 'FAIL'} | uniform image fills completely")

    try:
        flood_fill(fresh_image(), (9, 9), 'G')
        print("Test 7: FAIL | pixel outside image | Expected: IndexError, Got: no exception")
    except IndexError:
        print("Test 7: PASS | pixel outside image raises IndexError")

    # The fixture builder returns a brand-new board each call, so earlier
    # tests cannot leak mutations into later ones.
    a, b = fresh_image(), fresh_image()
    flood_fill(a, (2, 2), 'G')
    print(f"Test 8: {'PASS' if b == fresh_image() else 'FAIL'} | boards are independent copies")


if __name__ == "__main__":
    run_tests()
