"""Publish state/province data from data/states/ into public/json/states/.

For every data/states/<folder>/ this writes:
  public/json/states/<country-slug>/index.json   list of states for the country page
  public/json/states/<country-slug>/<state>.json one file per state (blogs + videos)

Each state gets an "iso_3166_2" code, matched by name against the regions in
public/maps/states-pilot.json (Natural Earth admin-1 data). The map regions use
these codes to link to state pages. Matches are reported; unmatched states are
published with iso_3166_2 = null.

YouTube links are turned into "video_id" values so the in-app video modal can
play them. Non-YouTube links keep "link" and open in a new tab.

Stale state files (removed from data/states) are deleted from the output so
re-running always matches the source.

Adding a new country later:
  1. Create data/states/<folder>/ with the state JSON files (and NOTES.md if you like).
  2. If the folder name is not the plain country name (e.g. "usa"), add it to
     FOLDER_ALIASES below.
  3. If the country is not in the map yet, run with --build-map (it rebuilds
     public/maps/states-pilot.json for every country in Natural Earth).
  4. Run: python3 python/merge_states.py   (or --country <folder>)

Usage:
    python3 python/merge_states.py
    python3 python/merge_states.py --country india
    python3 python/merge_states.py --build-map
"""

import argparse
import glob
import json
import os
import re
import subprocess
import sys

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATES_SRC_DIR = os.path.join(ROOT_DIR, "data", "states")
PUBLIC_JSON_DIR = os.path.join(ROOT_DIR, "public", "json")
PUBLIC_STATES_DIR = os.path.join(PUBLIC_JSON_DIR, "states")
MAP_PATH = os.path.join(ROOT_DIR, "public", "maps", "states-pilot.json")
BUILD_MAP_SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build_states_topology.py")

# data/states folder name -> country name, where the folder is not simply the
# country name in title case. Keys are folder names; values match the "country"
# field in the public country JSON.
FOLDER_ALIASES = {
    "usa": "United States of America",
}

# Lowercased state name in data/states -> lowercased region name in the map,
# for names that differ between the two sources.
NAME_ALIASES = {
    "andaman and nicobar islands": "andaman and nicobar",
}

YOUTUBE_ID_RE = re.compile(r"(?:[?&]v=|youtu\.be/|/shorts/|/embed/)([A-Za-z0-9_-]{11})")


def normalize(text):
    return re.sub(r"[^a-z0-9]", "", text.lower())


def youtube_video_id(link):
    if not link:
        return None
    match = YOUTUBE_ID_RE.search(link)
    return match.group(1) if match else None


def country_slugs_by_name():
    """Map lowercased country name -> (slug, country name), from public/json/<Continent>/<slug>.json."""
    found = {}
    for path in glob.glob(os.path.join(PUBLIC_JSON_DIR, "*", "*.json")):
        if os.path.basename(path) == "index.json":
            continue
        with open(path, encoding="utf-8") as f:
            name = json.load(f).get("country")
        if name:
            found[name.lower()] = (os.path.splitext(os.path.basename(path))[0], name)
    return found


def resolve_country(folder, by_name):
    name = FOLDER_ALIASES.get(folder, folder.replace("-", " ").title())
    key = name.lower()
    if key not in by_name:
        raise SystemExit(f"No public country JSON with country \"{name}\" for data/states/{folder}/")
    return by_name[key]


def load_map_regions():
    """Return {country name: [(region name, iso_3166_2), ...]} from the states map."""
    if not os.path.exists(MAP_PATH):
        return {}
    with open(MAP_PATH, encoding="utf-8") as f:
        topology = json.load(f)
    object_name = next(iter(topology["objects"]))
    regions = {}
    for geometry in topology["objects"][object_name]["geometries"]:
        props = geometry.get("properties") or {}
        country = props.get("admin")
        if country:
            regions.setdefault(country, []).append((props.get("name"), props.get("iso_3166_2")))
    return regions


def match_iso(state_name, regions):
    wanted = normalize(NAME_ALIASES.get(state_name.lower(), state_name))
    for region_name, iso in regions:
        if region_name and normalize(region_name) == wanted:
            return iso
    return None


def publish_folder(folder, by_name, map_regions):
    slug, country_name = resolve_country(folder, by_name)
    source_dir = os.path.join(STATES_SRC_DIR, folder)
    out_dir = os.path.join(PUBLIC_STATES_DIR, slug)
    os.makedirs(out_dir, exist_ok=True)

    regions = map_regions.get(country_name, [])
    warnings = []
    index_states = []
    written = set()

    for path in sorted(glob.glob(os.path.join(source_dir, "*.json"))):
        filename = os.path.basename(path)
        if filename == "index.json":
            continue
        with open(path, encoding="utf-8") as f:
            source = json.load(f)

        state_name = source["state"]
        slug_state = os.path.splitext(filename)[0]
        iso = match_iso(state_name, regions)
        if iso is None:
            warnings.append(f"no map region for {state_name} ({folder}/{filename})")

        videos = []
        for video in source.get("youtube_videos", []):
            entry = dict(video)
            entry["video_id"] = youtube_video_id(video.get("link"))
            videos.append(entry)

        state_out = {
            "state": state_name,
            "iso_3166_2": iso,
            "blogs": source.get("blogs", []),
            "youtube_videos": videos,
        }
        with open(os.path.join(out_dir, filename), "w", encoding="utf-8") as f:
            f.write(json.dumps(state_out, indent=2))
        written.add(filename)

        index_states.append({
            "name": state_name,
            "slug": slug_state,
            "iso_3166_2": iso,
            "blogs": len(state_out["blogs"]),
            "youtube_videos": len(videos),
        })

    index = {"country": country_name, "slug": slug, "states": index_states}
    with open(os.path.join(out_dir, "index.json"), "w", encoding="utf-8") as f:
        f.write(json.dumps(index, indent=2, ensure_ascii=False))
    written.add("index.json")

    # Remove state files that no longer exist in the source.
    removed = []
    for path in glob.glob(os.path.join(out_dir, "*.json")):
        if os.path.basename(path) not in written:
            os.remove(path)
            removed.append(os.path.basename(path))

    return slug, country_name, index_states, warnings, removed


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--country", help="Only publish this data/states folder (e.g. india)")
    parser.add_argument("--build-map", action="store_true",
                        help="Rebuild public/maps/states-pilot.json for every country first")
    args = parser.parse_args()

    if args.build_map:
        subprocess.run([sys.executable, BUILD_MAP_SCRIPT, "--all"], check=True)

    by_name = country_slugs_by_name()
    map_regions = load_map_regions()

    if args.country:
        folders = [args.country]
    else:
        folders = sorted(
            name for name in os.listdir(STATES_SRC_DIR)
            if os.path.isdir(os.path.join(STATES_SRC_DIR, name))
        )

    total_states = 0
    all_warnings = []
    for folder in folders:
        slug, country_name, states, warnings, removed = publish_folder(folder, by_name, map_regions)
        total_states += len(states)
        matched = sum(1 for s in states if s["iso_3166_2"])
        print(f"{country_name} ({slug}): {len(states)} states, {matched} matched to map regions")
        for name in removed:
            print(f"  removed stale {name}")
        all_warnings.extend(f"  {w}" for w in warnings)

    print(f"\nPublished {total_states} state files to {os.path.relpath(PUBLIC_STATES_DIR, ROOT_DIR)}/")
    if all_warnings:
        print("Warnings:")
        for line in all_warnings:
            print(line)
    return 0


if __name__ == "__main__":
    sys.exit(main())
