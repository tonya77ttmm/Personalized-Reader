"""Export all eye-tracking events with complete fixation data."""

import csv
import sqlite3
from contextlib import closing
from pathlib import Path


ANALYSIS_DIR = Path(__file__).resolve().parent
DATABASE_PATH = ANALYSIS_DIR.parent / "storage" / "database" / "documents.db"
OUTPUT_PATH = ANALYSIS_DIR / "eye_tracking_with_fixations.csv"

QUERY = """
SELECT
    events.id AS event_id,
    events.session_id,
    events.timestamp AS timestamp_utc,
    events.event_type,
    gaze.gaze_x,
    gaze.gaze_y,
    gaze.fpog_id,
    gaze.fpog_x,
    gaze.fpog_y
FROM events
JOIN eye_tracking_events AS gaze ON gaze.event_id = events.id
WHERE gaze.fpog_id IS NOT NULL
  AND gaze.fpog_x IS NOT NULL
  AND gaze.fpog_y IS NOT NULL
ORDER BY timestamp_utc, event_id
"""


def main() -> None:
    with closing(sqlite3.connect(f"{DATABASE_PATH.as_uri()}?mode=ro", uri=True)) as db:
        db.row_factory = sqlite3.Row
        rows = db.execute(QUERY).fetchall()

    if not rows:
        raise SystemExit("No eye-tracking events with complete fixation data were found.")

    with OUTPUT_PATH.open("w", encoding="utf-8", newline="") as output:
        writer = csv.writer(output)
        writer.writerow(rows[0].keys())
        writer.writerows(rows)

    print(f"Exported {len(rows)} events to {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
