"""Seed sample businesses from data/sample/businesses.csv (geocoded or pre-located)."""

import csv
from pathlib import Path

SAMPLE_CSV = Path(__file__).resolve().parent.parent / "data" / "sample" / "businesses.csv"


def load_sample_rows(csv_path: Path = SAMPLE_CSV):
    with csv_path.open("r", encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


def main():
    rows = load_sample_rows()
    print(f"Loaded {len(rows)} sample businesses from {SAMPLE_CSV}")


if __name__ == "__main__":
    main()
