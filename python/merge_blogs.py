"""Merge living-in blog data from data/blogs/ into public/json/.

For every data/blogs/<region>/<country>.json, writes the five blog entries into
public/json/<Continent>/<country>.json under a top-level "blogs" key, placed
directly after "five_youtube_video_titles".

Idempotent: re-running replaces the existing "blogs" value in place, so it is
safe to run again after the blog data changes or after other scripts rewrite
the country files.

Usage:
    python python/merge_blogs.py
"""

import json
import os
import sys

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLOGS_DIR = os.path.join(ROOT_DIR, "data", "blogs")
PUBLIC_JSON_DIR = os.path.join(ROOT_DIR, "public", "json")

def find_public_file(filename):
    """Locate public/json/<Continent>/<filename>. Filenames are unique across folders."""
    matches = []
    for folder in sorted(os.listdir(PUBLIC_JSON_DIR)):
        candidate = os.path.join(PUBLIC_JSON_DIR, folder, filename)
        if os.path.isfile(candidate):
            matches.append(candidate)
    if len(matches) != 1:
        return None
    return matches[0]


def merge_one(blog_path, public_path):
    with open(blog_path, encoding="utf-8") as f:
        blog_data = json.load(f)
    entries = [
        {
            "header": b["header"],
            "description": b["description"],
            "link": b["link"],
            "language": b.get("language"),
            "translated_link": b.get("translated_link"),
        }
        for b in blog_data.get("blogs", [])
    ]

    with open(public_path, encoding="utf-8") as f:
        raw = f.read()
    json.loads(raw)  # fail early if the country file is not valid JSON

    # The country files mix raw and escaped Unicode, so re-serializing the whole
    # file would rewrite unrelated lines. Instead, edit the text in place: the
    # top-level keys sit at 2-space indent, so a "blogs" block is one run of
    # lines from its key up to the next top-level key (or the closing brace).
    lines = raw.split("\n")
    block = json.dumps(entries, indent=2).split("\n")
    block = ['  "blogs": ' + block[0]] + ["  " + line for line in block[1:]]

    def top_level_key_at(index):
        line = lines[index]
        return line.startswith('  "') or line == "}"

    start = next((i for i, l in enumerate(lines) if l.startswith('  "blogs": ')), None)
    if start is None:
        start = next(i for i, l in enumerate(lines) if l.startswith('  "five_youtube_video_titles": '))
        end = start + 1
        while not top_level_key_at(end):
            end += 1
        # Insert right after the YouTube block (which ends at line end-1).
        if lines[end] == "}":
            # "blogs" becomes the last key: the YouTube block's closing line needs a comma.
            lines[end - 1] += ","
        else:
            block[-1] += ","
        lines[end:end] = block
    else:
        end = start + 1
        while not top_level_key_at(end):
            end += 1
        # Keep the old block's trailing comma, if any.
        if lines[end - 1].endswith(","):
            block[-1] += ","
        lines[start:end] = block

    text = "\n".join(lines)
    json.loads(text)  # verify the result still parses
    with open(public_path, "w", encoding="utf-8") as f:
        f.write(text)
    return len(entries)


def main():
    merged, missing, errors = 0, [], []
    for region in sorted(os.listdir(BLOGS_DIR)):
        region_dir = os.path.join(BLOGS_DIR, region)
        if not os.path.isdir(region_dir):
            continue
        for filename in sorted(os.listdir(region_dir)):
            if not filename.endswith(".json") or filename == "index.json":
                continue
            public_path = find_public_file(filename)
            if public_path is None:
                missing.append(f"{region}/{filename}")
                continue
            try:
                merge_one(os.path.join(region_dir, filename), public_path)
                merged += 1
            except (KeyError, json.JSONDecodeError) as exc:
                errors.append(f"{region}/{filename}: {exc}")

    print(f"Merged blogs into {merged} country files.")
    for line in missing:
        print(f"MISSING public file: {line}")
    for line in errors:
        print(f"ERROR: {line}")
    return 1 if (missing or errors) else 0


if __name__ == "__main__":
    sys.exit(main())
