"""Load the four KIPA regional datasets and build one country-level table.

Strategy: latest-available. For each country and indicator, keep the most
recent value and record its year. Years may differ between indicators; they
are kept in the output so the UI can show them.

Run from the ml/ folder:
    python load_datasets.py ../data
"""

from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

FILES = {
    "oos": "out_of_school_children.csv",
    "lays": "learning_adjusted_years.csv",
    "share": "basic_edu_share.csv",
    "gap": "gender_edu_gap.csv",
}

OOS_MALE = "Out-of-school children, adolescents and youth of primary and secondary school age, male (number)"
OOS_FEMALE = "Out-of-school children, adolescents and youth of primary and secondary school age, female (number)"
LAYS_COL = "Learning-Adjusted Years of School"
NO_EDU_COL = "Share of population with no formal education, 1820-2020"
TERT_F = "Combined gross enrolment ratio for tertiary education, female"
TERT_M = "Combined gross enrolment ratio for tertiary education, male"
SEC_M = "Combined total net enrolment rate, secondary, male"
SEC_F = "Combined total net enrolment rate, secondary, female"
PRI_F = "Combined total net enrolment rate, primary, female"
PRI_M = "Combined total net enrolment rate, primary, male"


def read_countries(path: Path) -> pd.DataFrame:
    """Read a file and keep only real countries (rows with an ISO code)."""
    df = pd.read_csv(path)
    return df.dropna(subset=["Code"]).rename(columns={"Entity": "country", "Code": "iso", "Year": "year"})


def latest_per_country(df: pd.DataFrame, value_col: str, out_name: str) -> pd.DataFrame:
    """For each country, keep the most recent non-missing value and its year."""
    valid = df.dropna(subset=[value_col])
    latest = valid.sort_values("year").groupby("iso").tail(1)
    return latest[["iso", "country", "year", value_col]].rename(
        columns={value_col: out_name, "year": f"{out_name}_year"}
    )


def build_indicators(data_dir: Path) -> dict[str, pd.DataFrame]:
    out = {}

    oos = read_countries(data_dir / FILES["oos"])
    oos["oos_total"] = oos[OOS_MALE].fillna(0) + oos[OOS_FEMALE].fillna(0)
    oos.loc[oos[OOS_MALE].isna() & oos[OOS_FEMALE].isna(), "oos_total"] = float("nan")
    out["oos_total"] = latest_per_country(oos, "oos_total", "oos_total")

    lays = read_countries(data_dir / FILES["lays"])
    out["lays"] = latest_per_country(lays, LAYS_COL, "lays")

    share = read_countries(data_dir / FILES["share"])
    out["no_formal_pct"] = latest_per_country(share, NO_EDU_COL, "no_formal_pct")

    gap = read_countries(data_dir / FILES["gap"])
    gap["tertiary_gap"] = gap[TERT_M] - gap[TERT_F]
    gap["secondary_gap"] = gap[SEC_M] - gap[SEC_F]
    gap["primary_gap"] = gap[PRI_M] - gap[PRI_F]
    for col in ["tertiary_gap", "secondary_gap", "primary_gap"]:
        out[col] = latest_per_country(gap, col, col)

    # Transition proxy (fills the dropout gap): primary minus secondary net enrolment,
    # averaged over sexes, in the same country-year. Both levels must be present.
    # This is a proxy, not a cohort transition rate.
    gap["prim_total"] = gap[[PRI_M, PRI_F]].mean(axis=1, skipna=False)
    gap["sec_total"] = gap[[SEC_M, SEC_F]].mean(axis=1, skipna=False)
    gap["transition_loss"] = gap["prim_total"] - gap["sec_total"]
    out["transition_loss"] = latest_per_country(gap, "transition_loss", "transition_loss")

    return out


def combine(indicators: dict[str, pd.DataFrame]) -> pd.DataFrame:
    """Join every indicator onto one row per country (outer join keeps partial coverage)."""
    base = None
    for name, frame in indicators.items():
        keep = frame.drop(columns=["country"])
        base = keep if base is None else base.merge(keep, on="iso", how="outer")
    names = pd.concat([f[["iso", "country"]] for f in indicators.values()]).drop_duplicates("iso")
    return names.merge(base, on="iso", how="left")


def coverage_report(table: pd.DataFrame, indicators: dict[str, pd.DataFrame]) -> str:
    lines = [f"Countries in table: {len(table)}", ""]
    for name in indicators:
        n = table[name].notna().sum()
        yrs = table[f"{name}_year"].dropna()
        span = f"{int(yrs.min())}-{int(yrs.max())}" if len(yrs) else "n/a"
        lines.append(f"{name:<16} {n:>4} countries   years {span}")
    complete = table[["oos_total", "lays"]].notna().all(axis=1).sum()
    lines += ["", f"Countries with both out-of-school and LAYS: {complete}"]
    return "\n".join(lines)


def main(data_dir: str) -> None:
    path = Path(data_dir)
    indicators = build_indicators(path)
    table = combine(indicators)
    print(coverage_report(table, indicators))
    out_path = path / "country_indicators.csv"
    table.to_csv(out_path, index=False)
    print(f"\nWritten: {out_path}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../data")
