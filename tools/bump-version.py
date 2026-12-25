#!/usr/bin/env python3
"""Set the Alltagshub release version everywhere it is shipped, or check that it agrees.

Usage:
  python3 tools/bump-version.py patch        # 0.81.8 -> 0.81.9
  python3 tools/bump-version.py minor        # 0.81.8 -> 0.82.0
  python3 tools/bump-version.py major        # 0.81.8 -> 1.0.0
  python3 tools/bump-version.py 0.82.0       # explicit version
  python3 tools/bump-version.py 0.83.0-beta.1  # pre-release for testers
  python3 tools/bump-version.py patch --dry-run
  python3 tools/bump-version.py --check      # exit 1 when a shipped reference disagrees

The manifest is the single source of truth. The tool only touches the files listed in
TARGETS and only the exact current version string inside them. It never edits the
changelogs and never touches feature markers such as "(ab 0.80.0)" or "(from 0.80.0)",
because those describe when a feature arrived, not the current release.
See docs/VERSIONING.md for the policy behind it.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COMPONENT = ROOT / 'custom_components' / 'haushalt_planer'
MANIFEST = COMPONENT / 'manifest.json'
# x.y.z, or x.y.z-beta.n for a pre-release that testers switch on themselves.
SEMVER = re.compile(r'^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-beta\.([1-9]\d*))?$')
VERSION = r'(\d+\.\d+\.\d+(?:-beta\.\d+)?)'
# A feature marker names the release that introduced something. It must survive every bump.
MARKER = re.compile(r'\((?:ab|seit|from|since)\s+\d+\.\d+\.\d+\)', re.I)


def targets() -> list[tuple[Path, int | None]]:
    """Files that carry the current version. The number limits the scan to the first lines."""
    files: list[tuple[Path, int | None]] = [
        (MANIFEST, None),
        (ROOT / 'README.md', 12),
        (ROOT / 'README.de.md', 12),
        (ROOT / 'docs' / 'USER-GUIDE.de.md', 6),
        (ROOT / 'docs' / 'USER-GUIDE.en.md', 6),
        (ROOT / 'android-connect' / 'README.md', 6),
        (ROOT / 'android-connect' / 'app' / 'build.gradle', None),
        (ROOT / '.github' / 'workflows' / 'android-connect.yml', None),
    ]
    files += [(p, None) for p in sorted(COMPONENT.glob('*.py'))]
    files += [(p, None) for p in sorted((COMPONENT / 'static').glob('*.js'))]
    return [(p, limit) for p, limit in files if p.exists()]


def current() -> str:
    version = json.loads(MANIFEST.read_text(encoding='utf-8'))['version']
    if not SEMVER.match(version):
        sys.exit(f'manifest version {version!r} is not MAJOR.MINOR.PATCH or MAJOR.MINOR.PATCH-beta.N')
    return version


# A finished release comes after every one of its pre-releases.
FINAL = 10 ** 6


def order(version: str) -> tuple[int, int, int, int]:
    major, minor, patch, beta = SEMVER.match(version).groups()
    return int(major), int(minor), int(patch), int(beta) if beta else FINAL


def next_version(old: str, part: str) -> str:
    if SEMVER.match(part):
        return part
    major, minor, patch, beta = order(old)
    if part == 'major':
        return f'{major + 1}.0.0'
    if part == 'minor':
        return f'{major}.{minor + 1}.0'
    if part == 'patch' and beta != FINAL:
        sys.exit(f'{old} is a pre-release; give the next version explicitly')
    if part == 'patch':
        return f'{major}.{minor}.{patch + 1}'
    sys.exit(f'unknown version part {part!r}; use major, minor, patch, X.Y.Z or X.Y.Z-beta.N')


def version_code(version: str) -> int:
    major, minor, patch, _ = order(version)
    return major * 10000 + minor * 100 + patch


def shield(version: str) -> str:
    # shields.io reads a doubled dash as a dash inside the label.
    return version.replace('-', '--')


def replace_text(text: str, old: str, new: str, limit: int | None) -> tuple[str, int]:
    pattern = re.compile(r'(?<![\d.])' + re.escape(old) + r'(?![\d]|-beta\.\d)')
    lines = text.split('\n')
    count = 0
    for index, line in enumerate(lines):
        if limit is not None and index >= limit:
            break
        if MARKER.search(line):
            # Keep the marker itself, replace the current version elsewhere on the line.
            parts = re.split(r'(' + MARKER.pattern + r')', line, flags=re.I)
            for i in range(0, len(parts), 2):
                parts[i], n = pattern.subn(new, parts[i])
                count += n
            lines[index] = ''.join(parts)
        else:
            lines[index], n = pattern.subn(new, line)
            count += n
    return '\n'.join(lines), count


def bump(new: str, dry_run: bool) -> int:
    old = current()
    if new == old:
        print(f'Version is already {old}.')
        return 0
    if order(new) < order(old):
        sys.exit(f'refusing to go back from {old} to {new}')
    changed = 0
    for path, limit in targets():
        text = path.read_text(encoding='utf-8')
        badge = text.replace(f'badge/Version-{shield(old)}-', f'badge/Version-{shield(new)}-')
        updated, count = replace_text(badge, old, new, limit)
        if path.name == 'build.gradle':
            updated, codes = re.subn(r'versionCode\s+\d+', f'versionCode {version_code(new)}', updated)
            count += codes
        if updated != text:
            changed += 1
            print(f'{path.relative_to(ROOT)}: {count} change(s)')
            if not dry_run:
                path.write_text(updated, encoding='utf-8')
    print(('Would set' if dry_run else 'Set') + f' version {old} -> {new} in {changed} file(s).')
    if not dry_run:
        print('Next: add "## ' + new + '" to CHANGELOG.md and CHANGELOG.de.md, then run python3 tools/bump-version.py --check.')
    return 0


BADGE = r'(\d+\.\d+\.\d+(?:--beta\.\d+)?)'

CHECKS = [
    (re.compile(r'\?v=' + VERSION), 'frontend import'),
    (re.compile(r'badge/Version-' + BADGE + r'-'), 'README badge'),
    (re.compile(r'protocol_status\(\'' + VERSION + r'\'\)'), 'protocol status'),
    (re.compile(r"'version':'" + VERSION + r"'"), 'backend version'),
    (re.compile(r"^VERSION='" + VERSION + r"'", re.M), 'version told to connected households'),
    (re.compile(r'Frontend ' + VERSION), 'frontend label'),
    (re.compile(r"versionName '" + VERSION + r"-connect-beta'"), 'Android versionName'),
    (re.compile(r'android-connect-development-' + VERSION + r'-debug'), 'Android artifact'),
    (re.compile(r'^(?:Stand: )?Version ' + VERSION, re.M), 'user guide header'),
    (re.compile(r'Alltagshub/' + VERSION + r' '), 'user agent'),
    (re.compile(r"loadDictionary\(lang,'" + VERSION + r"'\)"), 'translation cache key'),
]


def check() -> int:
    version = current()
    problems = []
    for path, limit in targets():
        text = path.read_text(encoding='utf-8')
        if limit is not None:
            text = '\n'.join(text.split('\n')[:limit])
        for pattern, label in CHECKS:
            for match in pattern.finditer(text):
                if match.group(1).replace('--', '-') != version:
                    line = text.count('\n', 0, match.start()) + 1
                    problems.append(f'{path.relative_to(ROOT)}:{line}: {label} says {match.group(1)}')
    gradle = ROOT / 'android-connect' / 'app' / 'build.gradle'
    if gradle.exists():
        code = re.search(r'versionCode\s+(\d+)', gradle.read_text(encoding='utf-8'))
        if code and int(code.group(1)) != version_code(version):
            problems.append(f'android-connect/app/build.gradle: versionCode {code.group(1)}, expected {version_code(version)}')
    for name in ('CHANGELOG.md', 'CHANGELOG.de.md'):
        path = ROOT / name
        if path.exists() and not re.search(r'^## ' + re.escape(version) + r'\s*$', path.read_text(encoding='utf-8'), re.M):
            problems.append(f'{name}: no "## {version}" section yet')
    if problems:
        print(f'Version {version} is not consistent:')
        print('\n'.join('  ' + p for p in problems))
        return 1
    print(f'Version {version} agrees everywhere.')
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('part', nargs='?', help='major, minor, patch or an explicit X.Y.Z')
    parser.add_argument('--dry-run', action='store_true', help='show what would change')
    parser.add_argument('--check', action='store_true', help='verify that every shipped reference agrees')
    args = parser.parse_args()
    if args.check:
        return check()
    if not args.part:
        parser.error('give major, minor, patch or X.Y.Z, or use --check')
    return bump(next_version(current(), args.part), args.dry_run)


if __name__ == '__main__':
    sys.exit(main())
