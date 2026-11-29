# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview and Architecture

This codebase consists of isolated modules designed for practicing common algorithmic patterns, primarily focusing on array manipulation using Python. The architecture is modular, separating distinct problems—such as pair-finding (`array`) and subarray sum detection (`sliding_window`)—into their own directory structure.

*   **`./array/`**: Contains solutions related to fixed-size lookups or simple traversals within an array, such as the Two Sum problem.
*   **`./sliding_window/`**: Focuses on algorithms that use a variable-sized window over an input sequence to calculate aggregates (e.g., finding contiguous sums).

The modules are currently self-contained and each file includes its own test execution block (`if __name__ == "__main__":`).

## Development Workflow

### 1. Running Tests
Since the project is module-based, testing involves executing the main entry point of the specific module being worked on.

*   **To run tests for Two Sum:** Run `python ./array/two_sum.py`
*   **To run tests for Sliding Window:** Run `python ./sliding_window/sum_to_k.py`

### 2. Local Development and Testing
For a developer to test changes across both modules, the recommended workflow is:
1.  Make necessary code edits within one of the specific files (e.g., `./array/two_sum.py`).
2.  Run the corresponding module's local tests (`python <file>`).
3.  Review any standard deviations or new bugs found during the test run logs to guide further development.

### 3. General Development Practices
*   **Dependencies:** The current modules appear to be pure Python and rely only on built-in data structures (lists, sets). No external libraries are currently used.
*   **Linting/Formatting:** Standard Python formatting tools like Black or flake8 should be applied before committing code changes.
*   **Testing Coverage:** All new features should include unit tests in the corresponding file's test block and ensure they pass locally via `if __name__ == "__main__":`.

This codebase is designed for focused algorithmic problem solving, not as a single cohesive application with a defined entry point beyond running individual files.