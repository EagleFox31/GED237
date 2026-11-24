"""Pick the uat specs a pull request must run, from its changed paths and `uatSpecs` in the impact map.

The uat specs drive the browser and never import the pages, so `playwright --only-changed` cannot
find them: the map links paths to specs instead. Every doubt runs the whole campaign.

Usage: select_uat_specs.py [--check] [changed path ...]   (no path given: read from stdin, one per line)
Prints `none`, `all`, or the spec paths relative to frontend/, space-separated.
--check only validates the map against the tracked files (also run by check-impact-gates.py).
"""

import json
import re
import subprocess
import sys
from pathlib import Path

IMPACT_MAP = Path(".github/appfactory-impact.json")


def glob_to_regex(pattern: str) -> re.Pattern:
    """Same glob rules as the impact map: `**` crosses directories, `*` and `?` do not."""
    out = []
    i = 0
    while i < len(pattern):
        if pattern.startswith("**/", i):
            out.append("(?:.*/)?")
            i += 3
        elif pattern.startswith("**", i):
            out.append(".*")
            i += 2
        elif pattern[i] == "*":
            out.append("[^/]*")
            i += 1
        elif pattern[i] == "?":
            out.append("[^/]")
            i += 1
        else:
            out.append(re.escape(pattern[i]))
            i += 1
    return re.compile("".join(out) + r"\Z")


def matches(path: str, patterns: list[str]) -> bool:
    return any(glob_to_regex(p).match(path) for p in patterns)


def load_map(root: Path = Path(".")) -> tuple[dict, list[str]]:
    data = json.loads((root / IMPACT_MAP).read_text(encoding="utf-8"))
    return data["uatSpecs"], data.get("ignorePaths", [])


def spec_path(cfg: dict, name: str) -> str:
    return f"{cfg['specDir']}/{name}.spec.ts"


def select(changed: list[str], cfg: dict, ignore: list[str], exists=lambda p: Path(p).is_file()) -> str:
    specs: set[str] = set()
    nightly = set(cfg.get("nightlyOnly", []))
    spec_re = glob_to_regex(f"{cfg['specDir']}/*.spec.ts")
    for path in changed:
        path = path.strip().replace("\\", "/")
        if not path or matches(path, ignore):
            continue
        # `all` comes before `scope`: the files that build the uat run (ci.yml, this map, the selector)
        # sit outside frontend/ and must still run the whole campaign.
        if matches(path, cfg["all"]):
            return "all"
        if not matches(path, cfg["scope"]):
            continue
        if spec_re.match(path):
            if path not in nightly and exists(path):
                specs.add(path)
            continue
        hits = [rule for rule in cfg["rules"] if matches(path, rule["paths"])]
        if not hits:
            return "all"
        specs.update(spec_path(cfg, name) for rule in hits for name in rule["specs"])
    if not specs:
        return "none"
    prefix = "frontend/"
    return " ".join(sorted(s[len(prefix):] if s.startswith(prefix) else s for s in specs))


def check(cfg: dict, tracked: list[str]) -> list[str]:
    """Map errors: a spec no rule reaches, a missing spec, a glob matching no tracked file, a dead rule glob.

    sharedOnly lists the specs whose screens are all shared code (in `all`): only `all` runs them.
    """
    errors = []
    spec_re = glob_to_regex(f"{cfg['specDir']}/*.spec.ts")
    on_disk = {p for p in tracked if spec_re.match(p)}
    nightly = set(cfg.get("nightlyOnly", []))
    shared = set(cfg.get("sharedOnly", []))
    named = {spec_path(cfg, name) for rule in cfg["rules"] for name in rule["specs"]}
    for spec in sorted(on_disk - nightly - shared - named):
        errors.append(f"{spec}: no uatSpecs rule lists it, so no page change would run it in a pull request")
    for spec in sorted(named - on_disk):
        errors.append(f"uatSpecs names {spec}, which does not exist: rename or drop it")
    for key, listed in (("nightlyOnly", nightly), ("sharedOnly", shared)):
        for spec in sorted(listed - on_disk):
            errors.append(f"uatSpecs.{key} names {spec}, which does not exist")
    for pattern in cfg["all"]:
        if not any(glob_to_regex(pattern).match(p) for p in tracked):
            errors.append(f"uatSpecs path '{pattern}' matches no tracked file: the page moved, update the map")
    for pattern in (p for rule in cfg["rules"] for p in rule["paths"]):
        hits = [p for p in tracked if glob_to_regex(pattern).match(p)]
        if not hits:
            errors.append(f"uatSpecs path '{pattern}' matches no tracked file: the page moved, update the map")
        elif all(matches(p, cfg["all"]) for p in hits):
            errors.append(f"uatSpecs rule path '{pattern}' only matches files of uatSpecs.all: the rule never applies, drop it")
    errors.extend(check_routes(cfg, tracked))
    return errors


APP = "frontend/App.tsx"
IMPORT_RE = re.compile(r"^import (\w+) from '\./([^']+)';", re.MULTILINE)
ROUTE_RE = re.compile(r'<Route path="([^"]+)" element=\{(.*)\} />')
NAVIGATE_RE = re.compile(r'^<Navigate to="([^"]+)"')
TAG_RE = re.compile(r"<([A-Z]\w*)")
WRAPPERS = {"Navigate", "RequireProfile"}
GOTO_RE = re.compile(r"goto\(\s*['`]/?([A-Za-z0-9_-]*)")


def route_pages(app_text: str, tracked: list[str]) -> dict[str, str]:
    """Route path -> page file, from the routes declared in App.tsx (redirects followed)."""
    files = set(tracked)
    imports = {}
    for name, rel in IMPORT_RE.findall(app_text):
        base = f"frontend/{rel}"
        for candidate in (base, f"{base}.tsx", f"{base}.ts", f"{base}/index.tsx"):
            if candidate in files:
                imports[name] = candidate
                break
    pages, redirects = {}, {}
    for path, element in ROUTE_RE.findall(app_text):
        target = NAVIGATE_RE.match(element)
        if target:
            redirects[path] = target.group(1)
            continue
        tag = next((t for t in TAG_RE.findall(element) if t not in WRAPPERS), None)
        if tag in imports:
            pages[path] = imports[tag]
    for path, target in redirects.items():
        if target in pages:
            pages[path] = pages[target]
    return pages


def check_routes(cfg: dict, tracked: list[str], read=lambda p: Path(p).read_text(encoding="utf-8")) -> list[str]:
    """A spec that opens a page by URL must be run by a change to that page.

    Fine when the page is in `all`, when no rule maps it (the selection falls back to all), or when
    a rule that maps it lists the spec. Gotos inside page objects are not seen: those are in `all`.
    """
    if APP not in tracked:
        return []
    pages = route_pages(read(APP), tracked)
    nightly = set(cfg.get("nightlyOnly", []))
    spec_re = glob_to_regex(f"{cfg['specDir']}/*.spec.ts")
    errors = []
    for spec in sorted(p for p in tracked if spec_re.match(p) and p not in nightly):
        name = spec.rsplit("/", 1)[1][: -len(".spec.ts")]
        for route in sorted({"/" + seg for seg in GOTO_RE.findall(read(spec))}):
            page = pages.get(route)
            if page is None or matches(page, cfg["all"]):
                continue
            rules = [rule for rule in cfg["rules"] if matches(page, rule["paths"])]
            if rules and not any(name in rule["specs"] for rule in rules):
                errors.append(f"{spec} opens {route} ({page}), but no uatSpecs rule for that page lists '{name}'")
    return errors


def tracked_files() -> list[str]:
    out = subprocess.run(["git", "ls-files"], check=True, capture_output=True, text=True).stdout
    return out.splitlines()


def main(argv: list[str]) -> int:
    cfg, ignore = load_map()
    if argv[:1] == ["--check"]:
        errors = check(cfg, tracked_files())
        for error in errors:
            print(f"select_uat_specs: {error}", file=sys.stderr)
        return 1 if errors else 0
    changed = list(argv) if argv else sys.stdin.read().splitlines()
    print(select(changed, cfg, ignore))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
