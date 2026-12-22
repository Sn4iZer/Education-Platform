/**
 * Python code that runs a learner's program and its tests. It is shared by the
 * browser worker and `pnpm verify:exercises`, so both judge code the same way.
 *
 * `run_request(json)` takes a RunRequest and returns a RunReport as JSON.
 */
export const HARNESS = String.raw`
import ast as _ast
import builtins as _builtins
import io as _io
import json as _json
import sys as _sys
import traceback as _traceback

_MAX_OUTPUT = 100_000
_MAX_REPR = 300
_FILE = "main.py"


class _Output(_io.TextIOBase):
    """Keeps printed text up to a limit, so endless printing cannot fill memory."""

    def __init__(self):
        self.parts = []
        self.size = 0
        self.truncated = False

    def writable(self):
        return True

    def write(self, text):
        text = str(text)
        room = _MAX_OUTPUT - self.size
        if len(text) > room:
            self.truncated = True
        if room > 0:
            self.parts.append(text[:room])
            self.size += min(len(text), room)
        return len(text)

    def value(self):
        return "".join(self.parts)


def _describe(error):
    """Reduces an exception to its type, message and line in the learner's code."""
    line = None
    if isinstance(error, SyntaxError) and error.filename == _FILE:
        line = error.lineno
        message = error.msg
    else:
        message = str(error)
        for frame in _traceback.extract_tb(error.__traceback__):
            if frame.filename == _FILE:
                line = frame.lineno
    return {"type": type(error).__name__, "message": message[:1000], "line": line}


def _execute(code, stdin):
    """Runs a program from a clean state. Prompts are shown but never graded."""
    shown, printed = _Output(), _Output()
    lines = iter(stdin.splitlines())

    class _Stdout(_Output):
        def write(self, text):
            printed.write(text)
            return shown.write(text)

    def _input(prompt=""):
        shown.write(prompt)
        try:
            line = next(lines)
        except StopIteration:
            raise EOFError("EOF when reading a line") from None
        shown.write(line + "\n")
        return line

    namespace = {"__name__": "__main__", "__builtins__": _builtins}
    saved = _sys.stdout, _sys.stderr, _builtins.input
    _sys.stdout, _sys.stderr, _builtins.input = _Stdout(), shown, _input
    error = None
    try:
        exec(compile(code, _FILE, "exec"), namespace)
    except SystemExit:
        pass
    except BaseException as caught:
        error = _describe(caught)
    finally:
        _sys.stdout, _sys.stderr, _builtins.input = saved
    return {
        "namespace": namespace,
        "shown": shown.value(),
        "printed": printed.value(),
        "truncated": shown.truncated,
        "error": error,
    }


def _normalize(text):
    return "\n".join(line.rstrip() for line in text.strip().splitlines())


def _short(value):
    text = repr(value)
    return text if len(text) <= _MAX_REPR else text[:_MAX_REPR] + "..."


def _check_assertion(code, namespace):
    """Runs a test. For "assert a == b", also reports both values."""
    tree = _ast.parse(code)
    last = tree.body[-1] if tree.body else None
    expected = actual = None
    sink = _Output()
    saved = _sys.stdout
    _sys.stdout = sink
    try:
        if (
            isinstance(last, _ast.Assert)
            and isinstance(last.test, _ast.Compare)
            and len(last.test.ops) == 1
            and isinstance(last.test.ops[0], _ast.Eq)
        ):
            setup = _ast.Module(body=tree.body[:-1], type_ignores=[])
            exec(compile(setup, "<test>", "exec"), namespace)
            left = eval(compile(_ast.Expression(last.test.left), "<test>", "eval"), namespace)
            right = eval(
                compile(_ast.Expression(last.test.comparators[0]), "<test>", "eval"), namespace
            )
            actual, expected = _short(left), _short(right)
            passed = bool(left == right)
        else:
            exec(compile(tree, "<test>", "exec"), namespace)
            passed = True
        return {"passed": passed, "actual": actual, "expected": expected, "error": None}
    except AssertionError:
        return {"passed": False, "actual": actual, "expected": expected, "error": None}
    except BaseException as caught:
        return {
            "passed": False,
            "actual": actual,
            "expected": expected,
            "error": _describe(caught),
        }
    finally:
        _sys.stdout = saved


def _run_test(test, request, main):
    if request["kind"] == "script":
        stdin = test.get("stdin") or ""
        run = _execute(request["code"], stdin)
        actual = _normalize(run["printed"])
        expected = _normalize(test["expected_stdout"])
        result = {
            "passed": run["error"] is None and actual == expected,
            "actual": actual[:2000],
            "expected": expected[:2000],
            "stdin": stdin or None,
            "error": run["error"],
        }
    else:
        result = _check_assertion(test["test_code"], dict(main["namespace"]))
        result["stdin"] = None

    result["label"] = test["label"]
    result["hidden"] = test["kind"] == "hidden"
    if result["hidden"]:
        result["actual"] = result["expected"] = result["stdin"] = result["error"] = None
    return result


def run_request(text):
    request = _json.loads(text)
    main = _execute(request["code"], request.get("stdin") or "")
    tests = request.get("tests") or []

    # A program that needs input can fail on its own and still pass its tests,
    # so script tests always run. Syntax errors make every test pointless.
    is_script = request["kind"] == "script"
    can_test = main["error"] is None or (
        is_script and main["error"]["type"] not in ("SyntaxError", "IndentationError", "TabError")
    )
    results = [_run_test(test, request, main) for test in tests] if can_test else []
    return _json.dumps(
        {
            "output": main["shown"],
            "truncated": main["truncated"],
            "error": main["error"],
            "tests": results,
        }
    )
`;
