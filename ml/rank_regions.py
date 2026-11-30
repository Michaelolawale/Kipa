"""Three-term Priority Risk Index (PRI) over the country table.

    PRI = w_O * O + w_T * T + w_L * L        (weights 0.40 / 0.35 / 0.25)

    O  out-of-school burden, log-scaled, min-max to 0-100
       (per-100k rate when population is present, otherwise the raw count)
    T  transition loss: primary minus secondary net enrolment, min-max to 0-100
       (a proxy from enrolment rates, not a cohort transition rate)
    L  learning deficit: inverted learning-adjusted years, min-max to 0-100

Only countries with all three indicators are ranked.
Weights are starting values, not validated. Calibrate before claiming results.

Run from ml/:  python rank_regions.py ../data
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

W_OUT_OF_SCHOOL = 0.40
W_TRANSITION = 0.35
W_LEARNING = 0.25

DRIVER_NAMES = {
    "O": "out-of-school burden",
    "T": "transition loss",
    "L": "learning deficit",
}


def min_max(s: pd.Series) -> pd.Series:
    lo, hi = s.min(), s.max()
    if hi == lo:
        return pd.Series(0.0, index=s.index)
    return (s - lo) / (hi - lo) * 100.0


def rank(table: pd.DataFrame) -> pd.DataFrame:
    df = table.dropna(subset=["oos_total", "transition_loss", "lays"]).copy()

    if "oos_per_100k" in df and df["oos_per_100k"].notna().all():
        df["O"] = min_max(np.log1p(df["oos_per_100k"]))
        df.attrs["basis"] = "rate per 100k children"
    else:
        df["O"] = min_max(np.log1p(df["oos_total"]))
        df.attrs["basis"] = "raw count (population not added)"

    df["T"] = min_max(df["transition_loss"])
    df["L"] = min_max(-df["lays"])  # fewer learning-adjusted years = bigger deficit

    df["contrib_O"] = W_OUT_OF_SCHOOL * df["O"]
    df["contrib_T"] = W_TRANSITION * df["T"]
    df["contrib_L"] = W_LEARNING * df["L"]
    df["PRI"] = df["contrib_O"] + df["contrib_T"] + df["contrib_L"]

    contribs = df[["contrib_O", "contrib_T", "contrib_L"]].copy()
    contribs.columns = ["O", "T", "L"]
    df["driver"] = contribs.idxmax(axis=1).map(DRIVER_NAMES)

    df = df.sort_values("PRI", ascending=False).reset_index(drop=True)
    df["rank"] = df.index + 1
    return df


def main(data_dir: str) -> None:
    path = Path(data_dir)
    table = pd.read_csv(path / "country_indicators.csv")
    ranked = rank(table)

    cols = ["rank", "country", "iso", "PRI", "driver",
            "oos_total", "oos_total_year", "transition_loss", "transition_loss_year",
            "lays", "lays_year", "O", "T", "L"]
    out_path = path / "pri_ranking.csv"
    ranked[cols].round(2).to_csv(out_path, index=False)

    web_dir = path.parent / "public" / "data"
    web_dir.mkdir(parents=True, exist_ok=True)
    payload = {
        "basis": ranked.attrs["basis"],
        "weights": {
            "out_of_school": W_OUT_OF_SCHOOL,
            "transition": W_TRANSITION,
            "learning": W_LEARNING,
        },
        "countries": ranked[cols].round(2).where(ranked[cols].notna(), None).to_dict("records"),
    }
    (web_dir / "pri_ranking.json").write_text(json.dumps(payload, indent=2), encoding="utf-8")

    print(f"Ranked countries: {len(ranked)}  basis: {ranked.attrs['basis']}")
    print(f"Weights: out-of-school {W_OUT_OF_SCHOOL}, transition {W_TRANSITION}, learning {W_LEARNING}")
    print(f"\nWritten: {out_path}")
    print(f"Written: {web_dir / 'pri_ranking.json'}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../data")
