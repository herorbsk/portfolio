# Automated Forensic Analysis Pipeline

A Python reconstruction of the portfolio project. It inventories exported files, correlates them with normalized Autopsy events, counts bulk_extractor features, and produces a case report. The original runtime benchmark has yet to be reproduced on this implementation.

## Run the synthetic demo

Requires Python 3.11 or later. The project uses the Python standard library.

```shell
python forensic_pipeline.py sample/evidence case-output --autopsy-csv sample/autopsy.csv --bulk-extractor-dir sample/bulk-extractor
python -m unittest -v
```

The example produces one file hash, two timeline events, and one email feature record. Sample addresses use the reserved `example.test` domain.

## Prepare exports

- **Evidence:** use a local folder exported by your forensic tool. The pipeline reads files and skips symbolic links. Export filesystem timestamps can differ from original artifact timestamps.
- **Autopsy:** map the event timestamp, evidence path, and event type from your Autopsy report to a UTF-8 CSV with headers `timestamp,path,event`. Use an ISO 8601 timestamp with a timezone offset, such as `2025-01-20T09:00:00+05:45`. The exact source columns depend on your Autopsy export.
- **bulk_extractor:** pass its completed output directory. Feature counts include tab-separated feature records and exclude histograms and comments.

## Outputs

| File | Contents |
| --- | --- |
| `manifest.csv` | Relative paths, byte counts, SHA-256 hashes, and export modification times |
| `timeline.csv` | UTC timestamps, evidence paths, event labels, and source provenance |
| `bulk-feature-counts.json` | Record counts by feature file |
| `report.md` | Case totals and timestamp interpretation |

The pipeline expects already exported files. Perform acquisition and maintain case records in your forensic tooling. Keep real evidence and case output outside the Git working tree.
