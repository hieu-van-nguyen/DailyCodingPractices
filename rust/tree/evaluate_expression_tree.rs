// This problem was asked by Microsoft.
//
// Suppose an arithmetic expression is given as a binary tree. Each leaf is
// an integer and each internal node is one of '+', '-', '*', or '/'.
//
// Given the root to such a tree, write a function to evaluate it.
//
// For example, given the following tree:
//
//     *
//    / \
//   +    +
//  / \  / \
// 3  2  4  5
//
// You should return 45, as it is (3 + 2) * (4 + 5).

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// The value held by a node: a leaf holds a number, an internal node holds one of the operator strings
/// "+", "-", "*" or "/" (the Java node held an `Object`).
#[derive(Debug, Clone, PartialEq)]
pub enum Val {
    Num(i64),
    Op(String),
}

/// Tree node. A leaf holds an integer; an internal node holds an operator and has both children.
pub struct Node {
    pub val: Val,
    pub left: Option<Box<Node>>,
    pub right: Option<Box<Node>>,
}

impl Node {
    pub fn num(value: i64) -> Node {
        Node { val: Val::Num(value), left: None, right: None }
    }

    pub fn op(operator: &str, left: Option<Box<Node>>, right: Option<Box<Node>>) -> Node {
        Node { val: Val::Op(operator.to_string()), left: left, right: right }
    }
}

/// The three failure kinds the Java code distinguished by exception type.
#[derive(Debug, Clone, PartialEq)]
pub enum EvalError {
    /// IllegalArgumentException: missing operand, or a leaf that is not a number.
    InvalidArgument(String),
    /// NoSuchElementException: unknown operator.
    NoSuchElement(String),
    /// ArithmeticException: division by zero.
    Arithmetic(String),
}

fn boxed(node: Node) -> Option<Box<Node>> {
    Some(Box::new(node))
}

/// Post-order recursion: a leaf (no children) evaluates to its own integer value; an internal node evaluates
/// both subtrees first, then applies its operator to the two results.
///
/// Arithmetic is done in `f64` (Python's int arithmetic is unbounded and '/' is true division, so
/// 20 / 4 is 5.0); integer results are therefore exact up to 2^53. Division by zero returns
/// `EvalError::Arithmetic`, an unknown operator `EvalError::NoSuchElement`, and a missing root, a node with
/// only one child, or a leaf that is not a number `EvalError::InvalidArgument`.
///
/// Time Complexity: O(n)
/// Space Complexity: O(h), where h is the tree height
pub fn evaluate(root: Option<&Node>) -> Result<f64, EvalError> {
    let root: &Node = match root {
        Some(r) => r,
        None => return Err(EvalError::InvalidArgument("missing operand".to_string())),
    };
    if root.left.is_none() && root.right.is_none() {
        return match &root.val {
            Val::Num(n) => Ok(*n as f64),
            Val::Op(_) => Err(EvalError::InvalidArgument("a leaf must hold a number".to_string())),
        };
    }

    let left_val: f64 = evaluate(root.left.as_deref())?;
    let right_val: f64 = evaluate(root.right.as_deref())?;
    match &root.val {
        Val::Num(n) => Err(EvalError::NoSuchElement(format!("unknown operator: {}", n))),
        Val::Op(op) => match op.as_str() {
            "+" => Ok(left_val + right_val),
            "-" => Ok(left_val - right_val),
            "*" => Ok(left_val * right_val),
            "/" => {
                if right_val == 0.0 {
                    Err(EvalError::Arithmetic("division by zero".to_string()))
                } else {
                    Ok(left_val / right_val)
                }
            }
            other => Err(EvalError::NoSuchElement(format!("unknown operator: {}", other))),
        },
    }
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

    //     *
    //    / \
    //   +    +
    //  / \  / \
    // 3  2  4  5
    let tree = Node::op(
        "*",
        boxed(Node::op("+", boxed(Node::num(3)), boxed(Node::num(2)))),
        boxed(Node::op("+", boxed(Node::num(4)), boxed(Node::num(5)))),
    );

    let roots: Vec<Node> = vec![
        tree,
        Node::num(7), // single leaf
        Node::op("-", boxed(Node::num(10)), boxed(Node::num(3))),
        Node::op("/", boxed(Node::num(20)), boxed(Node::num(4))),
        // (2*3)+4
        Node::op(
            "+",
            boxed(Node::op("*", boxed(Node::num(2)), boxed(Node::num(3)))),
            boxed(Node::num(4)),
        ),
    ];
    let expecteds: Vec<f64> = vec![45.0, 7.0, 7.0, 5.0, 10.0];
    let mut number: u32 = 0;
    for i in 0..roots.len() {
        number += 1;
        let result: f64 = match evaluate(Some(&roots[i])) {
            Ok(v) => v,
            Err(_) => f64::NAN,
        };
        t.check(number, result == expecteds[i], &format!("Expected: {:?}, Got: {:?}", expecteds[i], result));
    }

    number += 1;
    let div_zero = Node::op("/", boxed(Node::num(1)), boxed(Node::num(0)));
    let zero_rejected = match evaluate(Some(&div_zero)) {
        Err(EvalError::Arithmetic(_)) => true,
        _ => false,
    };
    t.check(number, zero_rejected, "division by zero throws ArithmeticException");

    number += 1;
    let unknown = Node::op("%", boxed(Node::num(1)), boxed(Node::num(2)));
    let unknown_rejected = match evaluate(Some(&unknown)) {
        Err(EvalError::NoSuchElement(_)) => true,
        _ => false,
    };
    t.check(number, unknown_rejected, "an unknown operator throws NoSuchElementException");

    number += 1;
    let missing = Node::op("+", boxed(Node::num(1)), None);
    let malformed_rejected = match evaluate(Some(&missing)) {
        Err(EvalError::InvalidArgument(_)) => true,
        _ => false,
    };
    t.check(number, malformed_rejected, "an operator with a missing operand throws IllegalArgumentException");

    number += 1;
    // 1 / 2 = 0.5 stays fractional, as in Python's true division: (1 / 2) * 4 = 2.0
    let half = Node::op(
        "*",
        boxed(Node::op("/", boxed(Node::num(1)), boxed(Node::num(2)))),
        boxed(Node::num(4)),
    );
    let fractional: f64 = match evaluate(Some(&half)) {
        Ok(v) => v,
        Err(_) => f64::NAN,
    };
    t.check(
        number,
        fractional == 2.0,
        &format!("division is true division: (1 / 2) * 4 | Expected: 2.0, Got: {:?}", fractional),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
