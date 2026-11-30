"""Two-term Priority Risk Index (PRI) over the country table.

    PRI = w_O * O + w_L * L

    O  log-scaled out-of-school total, min-max normalised to 0-100
       (log because raw counts are dominated by population size)
    L  learning deficit: inverted learning-adjusted years, normalised to 0-100

Only countries with both indicators are ranked. The primary-to-secondary
term (D) is omitted because no uploaded dataset measures it.

Run from ml/:  python rank_regions.py ../data
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

W_OUT_OF_SCHOOL = 0.60
W_LEARNING = 0.40


def min_max(s: pd.Series) -> pd.Series:
    lo, hi = s.min(), s.max()
    if hi == lo:
        return pd.Series(0.0, index=s.index)
    return (s - lo) / (hi - lo) * 100.0


def rank(table: pd.DataFrame) -> pd.DataFrame:
    df = table.dropna(subset=["oos_total", "lays"]).copy()
    # Use per-100k rates when population has been added; otherwise raw counts.
    if "oos_per_100k" in df and df["oos_per_100k"].notna().all():
        df["O"] = min_max(np.log1p(df["oos_per_100k"]))
        df.attrs["basis"] = "rate per 100k children"
    else:
        df["O"] = min_max(np.log1p(df["oos_total"]))
        df.attrs["basis"] = "raw count (population not added)"
    df["L"] = min_max(-df["lays"])
    df["contrib_O"] = W_OUT_OF_SCHOOL * df["O"]
    df["contrib_L"] = W_LEARNING * df["L"]
    df["PRI"] = df["contrib_O"] + df["contrib_L"]
    df = df.sort_values("PRI", ascending=False).reset_index(drop=True)
    df["rank"] = df.index + 1
    df["driver"] = np.where(df["contrib_O"] >= df["contrib_L"],
                            "out-of-school burden", "learning deficit")
    return df


def main(data_dir: str) -> None:
    path = Path(data_dir)
    table = pd.read_csv(path / "country_indicators.csv")
    ranked = rank(table)
    cols = ["rank", "country", "iso", "PRI", "driver", "oos_total", "oos_total_year",
            "lays", "lays_year", "O", "L"]
    out_path = path / "pri_ranking.csv"
    ranked[cols].round(2).to_csv(out_path, index=False)

    # JSON for the Next.js dashboard.
    web_dir = path.parent / "public" / "data"
    web_dir.mkdir(parents=True, exist_ok=True)
    payload = {
        "basis": ranked.attrs["basis"],
        "weights": {"out_of_school": W_OUT_OF_SCHOOL, "learning_deficit": W_LEARNING},
        "countries": ranked[cols].round(2).where(ranked[cols].notna(), None).to_dict("records"),
    }
    (web_dir / "pri_ranking.json").write_text(json.dumps(payload, indent=2), encoding="utf-8")

    print(f"Ranked countries: {len(ranked)}  basis: {ranked.attrs['basis']}  "
          f"(weights O={W_OUT_OF_SCHOOL}, L={W_LEARNING})")
    print("\nTop 15:")
    print(ranked[["rank", "country", "PRI", "driver", "oos_total_year", "lays"]]
          .head(15).round(1).to_string(index=False))
    print("\nBottom 5:")
    print(ranked[["rank", "country", "PRI", "driver", "oos_total_year", "lays"]]
          .tail(5).round(1).to_string(index=False))
    print(f"\nWritten: {out_path}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../data")
