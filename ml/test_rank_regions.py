import pandas as pd

from rank_regions import rank, W_OUT_OF_SCHOOL, W_TRANSITION, W_LEARNING


def table(rows):
    return pd.DataFrame(rows, columns=["iso", "country", "oos_total", "transition_loss", "lays"])


def test_weights_sum_to_one():
    assert abs(W_OUT_OF_SCHOOL + W_TRANSITION + W_LEARNING - 1.0) < 1e-9


def test_transition_loss_raises_priority():
    # Same out-of-school count and learning; the larger transition loss must rank higher.
    df = table([
        ["AAA", "Low loss", 1000, 5.0, 8.0],
        ["BBB", "High loss", 1000, 60.0, 8.0],
    ])
    result = rank(df).set_index("iso")
    assert result.loc["BBB", "PRI"] > result.loc["AAA", "PRI"]


def test_lays_is_inverted():
    df = table([
        ["AAA", "Good learning", 1000, 20.0, 10.0],
        ["BBB", "Poor learning", 1000, 20.0, 3.0],
    ])
    result = rank(df).set_index("iso")
    assert result.loc["BBB", "L"] > result.loc["AAA", "L"]


def test_countries_missing_any_term_are_dropped():
    df = table([
        ["AAA", "Complete", 1000, 20.0, 10.0],
        ["BBB", "No transition data", 1000, None, 10.0],
    ])
    result = rank(df)
    assert list(result["iso"]) == ["AAA"]


def test_driver_is_the_largest_contribution():
    df = table([
        ["AAA", "Transition-driven", 0, 70.0, 10.0],
        ["BBB", "Other", 1000, 0.0, 10.0],
    ])
    result = rank(df).set_index("iso")
    assert result.loc["AAA", "driver"] == "transition loss"
