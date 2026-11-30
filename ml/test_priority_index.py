import pandas as pd
import pytest

from priority_index import COLUMN_MAP, Weights, compute_pri, min_max


def make_frame(rows):
    return pd.DataFrame(
        rows,
        columns=[COLUMN_MAP["country"], COLUMN_MAP["year"], COLUMN_MAP["out_of_school"],
                 COLUMN_MAP["dropoff"], COLUMN_MAP["lays"]],
    )


def test_weights_must_sum_to_one():
    with pytest.raises(ValueError):
        Weights(0.5, 0.5, 0.5)


def test_min_max_constant_column_is_zero():
    assert (min_max(pd.Series([3, 3, 3])) == 0).all()


def test_min_max_bounds():
    out = min_max(pd.Series([1.0, 2.0, 3.0]))
    assert out.iloc[0] == 0 and out.iloc[-1] == 100


def test_lays_is_inverted():
    # Same out-of-school and dropoff; the country with lower LAYS must rank higher.
    df = make_frame([
        ["A", 2019, 100, 10, 8.0],
        ["B", 2019, 100, 10, 4.0],
    ])
    result = compute_pri(df).set_index("Country")
    assert result.loc["B", "L"] > result.loc["A", "L"]
    assert result.loc["B", "PRI"] > result.loc["A", "PRI"]


def test_pri_is_sum_of_contributions():
    df = make_frame([
        ["A", 2019, 100, 10, 8.0],
        ["B", 2019, 300, 30, 4.0],
        ["C", 2019, 200, 20, 6.0],
    ])
    result = compute_pri(df)
    expected = result["contrib_O"] + result["contrib_D"] + result["contrib_L"]
    assert pytest.approx(expected.tolist()) == result["PRI"].tolist()


def test_missing_rows_are_dropped_and_counted():
    df = make_frame([
        ["A", 2019, 100, 10, 8.0],
        ["B", 2019, None, 10, 4.0],
    ])
    result = compute_pri(df)
    assert len(result) == 1
    assert result.attrs["dropped"] == 1
