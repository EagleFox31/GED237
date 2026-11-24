#!/usr/bin/env bash
# Each lesson number is defined once (LESSON-2026-084 was defined twice, see LESSON-2026-096).
# A lesson is defined by a heading: "## LESSON-…" or "### LESSON-…" in the register,
# "# LESSON-…" on the first line of a file in DOCS/engineering/lessons/.
# Fails on:
#   - a number defined more than once (register and folder together);
#   - a file of lessons/ whose name differs from the number of its heading.
# Usage: scripts/check-lesson-ids.sh [repository root, default: current directory]
set -euo pipefail

root="${1:-.}"
register="$root/DOCS/engineering/lessons-learned.md"
folder="$root/DOCS/engineering/lessons"
status=0

defs=""
if [ -f "$register" ]; then
  defs=$(grep -nE '^#{2,3} LESSON-[0-9]{4}-[0-9]{3}\b' "$register" \
    | sed -E 's/^([0-9]+):#+ (LESSON-[0-9]{4}-[0-9]{3}).*/\2\tlessons-learned.md:\1/' || true)
fi
if [ -d "$folder" ]; then
  for f in "$folder"/*.md; do
    [ -e "$f" ] || continue
    id=$(head -n 1 "$f" | sed -nE 's/^# (LESSON-[0-9]{4}-[0-9]{3})\b.*/\1/p')
    name=$(basename "$f" .md)
    if [ -z "$id" ]; then
      echo "lessons/$name.md: first line is not '# LESSON-AAAA-NNN — <summary>'." >&2
      status=1
      continue
    fi
    if [ "$id" != "$name" ]; then
      echo "lessons/$name.md: file name and heading differ ($id)." >&2
      status=1
    fi
    defs=$(printf '%s\n%s\tlessons/%s.md' "$defs" "$id" "$name")
  done
fi

dups=$(printf '%s\n' "$defs" | awk -F'\t' 'NF == 2 { n[$1]++; at[$1] = at[$1] "  " $2 } END { for (k in n) if (n[k] > 1) print k ":" at[k] }' | sort)
if [ -n "$dups" ]; then
  echo "Lesson numbers defined more than once:" >&2
  printf '%s\n' "$dups" | sed 's/^/  /' >&2
  echo "Fix: keep the older one, give the newer one the next free number (highest in the register and lessons/, plus one)." >&2
  status=1
fi

exit "$status"
