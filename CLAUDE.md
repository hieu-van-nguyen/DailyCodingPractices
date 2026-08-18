# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Running Tests
Tests are self-contained within each implementation file.

- **Python**: `python <path_to_file>.py`
- **JavaScript**: `node <path_to_file>.js`

## Code Architecture

This repository is a collection of daily coding practices and algorithmic implementations.

### Structure
- `2024/`: Date-based daily practice logs (organized as `year/month/day`), primarily containing Python solutions and problem descriptions.
- `collectionXX/`: Collections of problem statements, notes, and tips in `.txt` files.
- `js/` and `python/`: Categorized algorithmic implementations (e.g., `array`, `heap`, `sliding_window`) providing both JavaScript and Python versions of common problems.

### Patterns
- **Self-Testing**: Most implementation files include a `run_tests()` or `runTests()` function and are designed to execute their test suite when run directly.
- **Documentation**: Problem descriptions are often included as docstrings (Python) or comments (JavaScript) at the top of the file.
