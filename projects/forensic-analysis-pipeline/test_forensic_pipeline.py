import csv
import hashlib
import json
import tempfile
import unittest
from pathlib import Path

from forensic_pipeline import run


SAMPLE = Path(__file__).parent / "sample"


class PipelineTests(unittest.TestCase):
    def test_synthetic_case(self):
        with tempfile.TemporaryDirectory() as temporary:
            output = Path(temporary) / "case"
            run(SAMPLE / "evidence", output, SAMPLE / "autopsy.csv", SAMPLE / "bulk-extractor")
            with (output / "manifest.csv").open(newline="", encoding="utf-8") as handle:
                records = list(csv.DictReader(handle))
            self.assertEqual(len(records), 1)
            self.assertEqual(records[0]["sha256"], hashlib.sha256(
                (SAMPLE / "evidence" / "lab-note.txt").read_bytes()
            ).hexdigest())
            with (output / "timeline.csv").open(newline="", encoding="utf-8") as handle:
                events = list(csv.DictReader(handle))
            self.assertEqual({row["source"] for row in events}, {"autopsy", "export_filesystem"})
            autopsy = next(row for row in events if row["source"] == "autopsy")
            self.assertEqual(autopsy["timestamp"], "2025-01-20T03:15:00.000000+00:00")
            self.assertEqual(json.loads((output / "bulk-feature-counts.json").read_text()), {"email": 1})
            with self.assertRaises(ValueError):
                run(SAMPLE / "evidence", output)

    def test_rejects_timestamp_without_timezone(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            source = root / "invalid.csv"
            source.write_text("timestamp,path,event\n2025-01-20T09:00:00,note.txt,created\n")
            output = root / "case"
            with self.assertRaisesRegex(ValueError, "line 2"):
                run(SAMPLE / "evidence", output, source)
            self.assertFalse(output.exists())


if __name__ == "__main__":
    unittest.main()
