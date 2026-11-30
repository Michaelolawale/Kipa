"""Add population and out-of-school RATES to the country table.

Input: a World Bank WDI population CSV (indicator SP.POP.TOTL), saved to
data/population.csv. Download from https://data.worldbank.org/indicator/SP.POP.TOTL
using "CSV" export. Metadata lines above the header are skipped automatically.

For each country, population is taken from the same year as its out-of-school
figure, falling back to the nearest available year.

Output: data/country_indicators.csv gains population and oos_per_100k.
Run from ml/:  python add_population.py ../data
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

import pandas as pd


def load_population(path: Path) -> pd.DataFrame:
    # Find the header row by content, since metadata line counts vary between exports.
    lines = path.read_text(encoding="utf-8-sig").splitlines()
    header_idx = next(i for i, line in enumerate(lines) if line.startswith('"Series Name"') or line.startswith("Series Name"))
    from io import StringIO
    wide = pd.read_csv(StringIO("\n".join(lines[header_idx:])))
    # Year columns look like "2000 [YR2000]" or "2000".
    year_cols = {c: int(re.match(r"(\d{4})", str(c)).group(1))
                 for c in wide.columns if re.match(r"^\d{4}", str(c))}
    long = wide.melt(id_vars=["Country Code"], value_vars=list(year_cols),
                     var_name="raw_year", value_name="population")
    long["year"] = long["raw_year"].map(year_cols)
    long = long.dropna(subset=["population"]).rename(columns={"Country Code": "iso"})
    return long[["iso", "year", "population"]]


def attach(table: pd.DataFrame, pop: pd.DataFrame) -> pd.DataFrame:
    out = table.copy()
    populations, used_years = [], []
    by_iso = {iso: g.sort_values("year") for iso, g in pop.groupby("iso")}
    for _, row in out.iterrows():
        g = by_iso.get(row["iso"])
        if g is None or pd.isna(row["oos_total_year"]):
            populations.append(float("nan")); used_years.append(float("nan"))
            continue
        target = int(row["oos_total_year"])
        nearest = g.iloc[(g["year"] - target).abs().argsort()[:1]].iloc[0]
        populations.append(nearest["population"])
        used_years.append(nearest["year"])
    out["population"] = populations
    out["population_year"] = used_years
    out["oos_per_100k"] = out["oos_total"] / out["population"] * 100_000
    return out


def main(data_dir: str) -> None:
    path = Path(data_dir)
    pop_file = path / "population.csv"
    if not pop_file.exists():
        sys.exit(f"Missing {pop_file}. Download the WDI population CSV first (see docstring).")
    table = pd.read_csv(path / "country_indicators.csv")
    result = attach(table, load_population(pop_file))
    result.to_csv(path / "country_indicators.csv", index=False)
    matched = result["oos_per_100k"].notna().sum()
    print(f"Population matched for {matched} countries with out-of-school data.")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../data")
