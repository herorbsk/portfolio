"""Inventory exported evidence, assemble a timeline, and summarize artifacts."""

import argparse
import csv
import hashlib
import json
import os
import shutil
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path


def utc_timestamp(seconds):
    return datetime.fromtimestamp(seconds, timezone.utc).isoformat(
        timespec="microseconds"
    )


def inventory(root):
    records = []
    for folder, _, names in os.walk(root, onerror=raise_walk_error):
        for name in names:
            path = Path(folder) / name
            if path.is_symlink() or not path.is_file():
                continue
            with path.open("rb") as handle:
                before = os.fstat(handle.fileno())
                digest = hashlib.file_digest(handle, "sha256").hexdigest()
                after = os.fstat(handle.fileno())
            if (before.st_size, before.st_mtime_ns) != (
                after.st_size, after.st_mtime_ns
            ):
                raise ValueError(f"Evidence changed while being read: {path}")
            records.append({
                "path": path.relative_to(root).as_posix(),
                "size_bytes": after.st_size,
                "sha256": digest,
                "modified_utc": utc_timestamp(after.st_mtime),
            })
    return sorted(records, key=lambda record: record["path"])


def raise_walk_error(error):
    raise error


def autopsy_events(path):
    required = {"timestamp", "path", "event"}
    events = []
    with path.open(encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        if not required.issubset(reader.fieldnames or ()):
            raise ValueError("Autopsy CSV must have timestamp, path, and event columns")
        for row in reader:
            try:
                event = {key: (row[key] or "").strip() for key in required}
                timestamp = datetime.fromisoformat(event["timestamp"])
                if not all(event.values()) or timestamp.utcoffset() is None:
                    raise ValueError("Missing value or timezone")
            except ValueError as error:
                raise ValueError(f"Invalid Autopsy event on line {reader.line_num}") from error
            events.append({
                "timestamp": timestamp.astimezone(timezone.utc).isoformat(
                    timespec="microseconds"
                ),
                "source": "autopsy",
                "path": event["path"],
                "event": event["event"],
            })
    return events


def summarize_bulk_features(root):
    counts = Counter()
    for path in sorted(root.glob("*.txt")):
        if path.is_symlink() or not path.is_file() or path.stem.endswith("_histogram"):
            continue
        with path.open("rb") as handle:
            counts[path.stem] = sum(
                1 for line in handle
                if not line.startswith((b"#", b"\xef\xbb\xbf#"))
                and line.rstrip(b"\r\n").count(b"\t") >= 2
            )
    return dict(counts)


def write_csv(path, fields, rows):
    with path.open("x", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)


def run(evidence, output, autopsy=None, bulk_extractor=None):
    evidence = evidence.resolve(strict=True)
    output = output.resolve()
    if not evidence.is_dir():
        raise ValueError("Evidence must be an exported directory")
    if output.is_relative_to(evidence):
        raise ValueError("Choose an output path outside the evidence directory")
    if bulk_extractor is not None and (
        not bulk_extractor.is_dir()
        or output.is_relative_to(bulk_extractor.resolve())
    ):
        raise ValueError("Use an existing bulk_extractor directory outside the output")
    if output.exists():
        raise ValueError("Choose a new output directory for each case run")

    records = inventory(evidence)
    events = [
        {
            "timestamp": record["modified_utc"],
            "source": "export_filesystem",
            "path": record["path"],
            "event": "modified",
        }
        for record in records
    ]
    if autopsy is not None:
        events.extend(autopsy_events(autopsy))
    events.sort(key=lambda event: tuple(event[key] for key in (
        "timestamp", "source", "path", "event"
    )))
    features = (
        summarize_bulk_features(bulk_extractor) if bulk_extractor is not None else {}
    )
    event_counts = Counter(event["source"] for event in events)

    # The exclusive mkdir ensures a concurrent run cannot overwrite this case.
    output.mkdir(parents=True)
    try:
        write_csv(output / "manifest.csv", ("path", "size_bytes", "sha256", "modified_utc"), records)
        write_csv(output / "timeline.csv", ("timestamp", "source", "path", "event"), events)
        (output / "bulk-feature-counts.json").write_text(
            json.dumps(features, indent=2, sort_keys=True) + "\n", encoding="utf-8"
        )
        (output / "report.md").write_text(
            "# Forensic analysis summary\n\n"
            f"- Files inventoried: {len(records)}\n"
            f"- Bytes inventoried: {sum(record['size_bytes'] for record in records)}\n"
            f"- Export filesystem events: {event_counts['export_filesystem']}\n"
            f"- Autopsy events: {event_counts['autopsy']}\n"
            f"- bulk_extractor feature records: {sum(features.values())}\n\n"
            "Export timestamps represent the supplied filesystem copy. "
            "The timeline identifies the source of every event.\n",
            encoding="utf-8",
        )
    except (OSError, ValueError):
        shutil.rmtree(output, ignore_errors=True)
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("evidence", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--autopsy-csv", type=Path)
    parser.add_argument("--bulk-extractor-dir", type=Path)
    args = parser.parse_args()
    try:
        run(args.evidence, args.output, args.autopsy_csv, args.bulk_extractor_dir)
    except (OSError, ValueError, csv.Error) as error:
        print(f"Pipeline failed: {error}", file=sys.stderr)
        return 1
    print(f"Reports written to {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
