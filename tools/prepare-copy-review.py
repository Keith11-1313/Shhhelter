"""Build the proposed copy review without modifying game files."""
import json
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROPOSALS = json.loads((ROOT / "design/copy-proposals.json").read_text(encoding="utf8"))
PROPOSALS.update(json.loads((ROOT / "design/page-copy.json").read_text(encoding="utf8")))
PROPOSALS.update(json.loads((ROOT / "design/data-copy.json").read_text(encoding="utf8")))
PROPOSALS.update(json.loads((ROOT / "design/item-copy.json").read_text(encoding="utf8")))
PROPOSALS.update(json.loads((ROOT / "design/runtime-copy.json").read_text(encoding="utf8")))
PROPOSALS.update(json.loads((ROOT / "design/action-copy.json").read_text(encoding="utf8")))
PROPOSALS["js/data.js:145"] = "An improvised spear with a cloth grip."
for label in ("Shelter interior", "Supply room", "Survivor quarters", "Field journal"):
    PROPOSALS["text:" + label] = "${regionName}"
source_data = (ROOT / "js/data.js").read_text(encoding="utf8").splitlines()
for number, line in enumerate(source_data, 1):
    for field in ("description", "flavor", "text", "afterText"):
        match = re.search(rf'\b{field}:\s*("(?:\\.|[^"\\])*")', line)
        if match:
            old = json.loads(match[1])
            new = PROPOSALS.get(f"js/data.js:{number}:{field}", PROPOSALS.get(f"js/data.js:{number}", old))
            if new != old:
                PROPOSALS.setdefault("text:" + old, new)
rows = []

def add(file, line, old, new):
    if old.strip():
        rows.append((file, line, old.strip(), new.strip()))

class PageText(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.file = file
        self.skip = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "svg"):
            self.skip.append(tag)
        if not self.skip:
            for key, value in attrs:
                if key in ("title", "placeholder", "aria-label", "alt") and value:
                    record(self.file, self.getpos()[0], value)

    def handle_endtag(self, tag):
        if self.skip and self.skip[-1] == tag:
            self.skip.pop()

    def handle_data(self, data):
        if not self.skip and data.strip():
            record(self.file, self.getpos()[0], " ".join(data.split()))

def record(file, line, old):
    key = f"{file}:{line}"
    new = PROPOSALS.get(key, old)
    new = PROPOSALS.get("text:" + old, new)
    add(file, line, old, new)

for file in ("index.html", "game.html", "wiki.html"):
    parser = PageText(file)
    parser.feed((ROOT / file).read_text(encoding="utf8"))

quoted = re.compile(r'''("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`[^`]*`)''')
for file in ("js/data.js", "js/ui.js", "js/game-engine.js", "tools/world-view.js"):
    lines = (ROOT / file).read_text(encoding="utf8").splitlines()
    for number, line in enumerate(lines, 1):
        stripped = line.strip()
        if stripped.startswith(("//", "/*", "*")):
            continue
        if file == "js/data.js":
            for match in re.finditer(r'\b(description|flavor|text|afterText|label|title)\s*:\s*("(?:\\.|[^"\\])*")', line):
                field, literal = match.groups()
                old = json.loads(literal)
                key = f"{file}:{number}:{field}"
                new = PROPOSALS.get(key, PROPOSALS.get(f"{file}:{number}", old))
                new = PROPOSALS.get("text:" + old, new)
                add(file, number, old, new)
            continue
        if file == "tools/world-view.js" and number not in (12, 145, 217, 222, 223, 268, 269, 271, 272):
            continue
        if re.search(r"\b(?:className|vertexShader|fragmentShader|varying|uniform|matchMedia)\b", line):
            continue
        for match in quoted.finditer(line):
            literal = match.group()
            old = literal[1:-1]
            if not re.search(r"[A-Za-z]{3}", old):
                continue
            if not re.search(r"\s", old) and not old[:1].isupper():
                continue
            if re.search(r"^(?:[.#/]|https?:|[a-z]+[-_][a-z]|[a-z]+$)", old):
                continue
            if "<" in old:
                for attr in re.findall(r'(?:aria-label|title|placeholder)="([^"]+)"', old):
                    record(file, number, attr)
                for fragment in re.findall(r">([^<>]+)<", old):
                    if re.search(r"[A-Za-z]{3}", fragment) and not fragment.startswith("$"):
                        record(file, number, fragment.strip())
                continue
            if re.search(r"(?:icon\(|querySelector|classList|setAttribute\(|getElementById\(|addEventListener|case )", line) and not re.search(r"(?:textContent|reason:|addLog\(|title=)", line):
                continue
            record(file, number, old)

def escape(value):
    return value.replace("|", "&#124;").replace("\n", " ").replace("`", "&#96;")

out = [
    "# Phase 3 copy review",
    "",
    "Proposed wording is shown alongside the current text. Identical entries retain existing names, labels, numbers, or dynamic values. Source line numbers refer to the current checkout. No game files have been changed.",
    "",
    "| Source | Current | Proposed |",
    "| --- | --- | --- |",
]
for file, line, old, new in rows:
    out.append(f"| {file}:{line} | {escape(old)} | {escape(new)} |")
(ROOT / "design/text-review.md").write_text("\n".join(out) + "\n", encoding="utf8", newline="\r\n")
print(f"Prepared {len(rows)} rows, {sum(a != b for _, _, a, b in rows)} changes")
