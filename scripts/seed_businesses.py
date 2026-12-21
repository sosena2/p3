"""Seed sample businesses from data/sample/businesses.csv (geocoded)."""

from pathlib import Path

SAMPLE_CSV = Path(__file__).resolve().parent.parent / "data" / "sample" / "businesses.csv"


def main():
    print(f"Ready to seed businesses from {SAMPLE_CSV}")


if __name__ == "__main__":
    main()
