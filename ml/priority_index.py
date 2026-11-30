"""Priority Risk Index (PRI) for KIPA regional intelligence.

    PRI = w_O * O + w_D * D + w_L * L

Each component is min-max normalised to 0-100, so a higher PRI means a region
needs intervention sooner.

    O  out-of-school burden        higher = worse
    D  primary-to-secondary loss   higher = worse
    L  learning deficit            derived from LAYS, which is higher = better,
                                   so it is inverted before normalising

Weights are starting values, not validated constants. Calibrate before claiming results.
"""

from __future__ import annotations

from dataclasses import dataclass

import pandas as pd

# Map internal names to the column names in your CSVs.
# TODO: confirm these against the real files in data/.
COLUMN_MAP = {
    "country": "Country",
    "year": "Year",
    "out_of_school": "out_of_school",
    "dropoff": "dropoff",
    "lays": "lays",
}


@dataclass(frozen=True)
class Weights:
    out_of_school: float = 0.40
    dropoff: float = 0.35
    learning_deficit: float = 0.25

    def __post_init__(self) -> None:
        total = self.out_of_school + self.dropoff + self.learning_deficit
        if abs(total - 1.0) > 1e-9:
            raise ValueError(f"Weights must sum to 1.0, got {total:.4f}")


def min_max(series: pd.Series) -> pd.Series:
    """Scale to 0-100. A constant column maps to 0 rather than dividing by zero."""
    lo, hi = series.min(), series.max()
    if hi == lo:
        return pd.Series(0.0, index=series.index)
    return (series - lo) / (hi - lo) * 100.0


def compute_pri(df: pd.DataFrame, weights: Weights = Weights()) -> pd.DataFrame:
    """Return the input rows with normalised components, PRI, and per-component contributions.

    Expects columns named by COLUMN_MAP. Rows with missing inputs are dropped and
    reported in the `dropped` attribute of the returned frame.
    """
    required = [COLUMN_MAP["country"], COLUMN_MAP["year"],
                COLUMN_MAP["out_of_school"], COLUMN_MAP["dropoff"], COLUMN_MAP["lays"]]
    work = df[required].dropna().copy()

    o = min_max(work[COLUMN_MAP["out_of_school"]])
    d = min_max(work[COLUMN_MAP["dropoff"]])
    # Invert LAYS: fewer learning-adjusted years means a bigger deficit.
    l = min_max(-work[COLUMN_MAP["lays"]])

    work["O"] = o
    work["D"] = d
    work["L"] = l
    work["contrib_O"] = weights.out_of_school * o
    work["contrib_D"] = weights.dropoff * d
    work["contrib_L"] = weights.learning_deficit * l
    work["PRI"] = work["contrib_O"] + work["contrib_D"] + work["contrib_L"]

    work = work.sort_values("PRI", ascending=False).reset_index(drop=True)
    work.attrs["dropped"] = len(df) - len(work)
    return work


def explain(row: pd.Series) -> str:
    """Plain-language reason for a score, built from the largest contributions."""
    parts = {
        "out-of-school burden": row["contrib_O"],
        "primary-to-secondary loss": row["contrib_D"],
        "learning deficit": row["contrib_L"],
    }
    top = sorted(parts.items(), key=lambda kv: kv[1], reverse=True)
    return (
        f"PRI {row['PRI']:.1f}. Largest driver: {top[0][0]}; "
        f"then {top[1][0]}."
    )
