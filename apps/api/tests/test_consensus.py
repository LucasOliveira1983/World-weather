import pytest

from app.consensus import consolidate, consolidate_series, daily, rain_chance, rain_limit, skill_weights

V = {"ecmwf_ifs025": 20, "ecmwf_aifs025_single": 22, "gfs_seamless": 18, "icon_seamless": 21,
     "meteofrance_seamless": None, "jma_seamless": 19, "gem_seamless": 25, "ukmo_seamless": 20}


def test_same_family_counts_once():
    c = consolidate(V, mode="mean")
    # 7 modelos com dado, mas IFS e AIFS formam um só grupo -> 6 grupos
    assert c.n_models == 7 and c.n_groups == 6
    # grupo ECMWF vale 21 (média de 20 e 22)
    assert c.value == pytest.approx((21 + 18 + 21 + 19 + 25 + 20) / 6)


def test_redistributed_copies_do_not_inflate_consensus():
    # Cinco cópias do mesmo modelo não podem pesar como cinco previsões.
    groups = {"a1": "a", "a2": "a", "a3": "a", "a4": "a", "a5": "a", "b": "b"}
    vals = {"a1": 30, "a2": 30, "a3": 30, "a4": 30, "a5": 30, "b": 10}
    assert consolidate(vals, mode="mean", groups=groups).value == 20


def test_modes():
    assert consolidate(V, mode="median").value == pytest.approx(20.5)
    # consenso: média aparada (descarta 18 e 25)
    assert consolidate(V, mode="consensus").value == pytest.approx((19 + 20 + 21 + 21) / 4)
    w = consolidate(V, mode="weighted", weights={"gem_seamless": 0.0}).value
    assert w == pytest.approx((21 + 18 + 21 + 19 + 20) / 5)


def test_agreement_and_band():
    tight = consolidate({"gfs_seamless": 20, "icon_seamless": 20, "jma_seamless": 20})
    assert tight.agreement == 100 and tight.spread == 0
    wide = consolidate(V)
    assert 0 < wide.agreement < 100
    assert wide.p10 <= wide.value <= wide.p90
    assert (wide.min, wide.max) == (18, 25)


def test_rain_probability():
    c = consolidate({"gfs_seamless": 1.0, "icon_seamless": 0.0, "jma_seamless": 0.5}, kind="rain")
    assert c.rain_prob == pytest.approx(2 / 3)
    assert c.agreement == 33


def test_rain_limit_depends_on_heat():
    assert [rain_limit(h, 5) for h in (3, 6, 24)] == [0.2, 0.5, 1.0]
    assert [rain_limit(h, 30) for h in (3, 6, 24)] == [1.0, 2.0, 2.0]
    assert rain_limit(6, 21) == pytest.approx(1.25)          # no meio do caminho entre 18 e 24 °C
    assert rain_limit(6) == 0.5                              # sem temperatura, vale o do frio
    assert rain_limit(1, 5) == pytest.approx(0.2 / 3)


def test_drizzle_is_a_small_chance_not_zero():
    V = {"gfs_seamless": 1.2, "icon_seamless": 1.0, "jma_seamless": 0.0}
    hot = consolidate(V, kind="rain", rain_threshold=rain_limit(24, 30), rain_floor=rain_limit(24))
    assert hot.rain_prob == 0 and hot.rain_some == pytest.approx(2 / 3) and rain_chance(hot) == 0.1
    cold = consolidate(V, kind="rain", rain_threshold=rain_limit(24, 5), rain_floor=rain_limit(24))
    assert rain_chance(cold) == pytest.approx(2 / 3)
    assert rain_chance(consolidate({"gfs_seamless": 0.1}, kind="rain", rain_threshold=2, rain_floor=1)) == 0


def test_empty_and_series():
    assert consolidate({"gfs_seamless": None}) is None
    s = consolidate_series({"gfs_seamless": [1, 2, None], "icon_seamless": [3, None]}, mode="mean")
    assert [x.value if x else None for x in s] == [2, 2, None]
    r = consolidate_series({"gfs_seamless": [0.5, 0.5]}, kind="rain", rain_thresholds=[1.0, 0.2])
    assert [x.rain_prob for x in r] == [0, 1]


def test_daily_and_skill_weights():
    assert daily([1, 5, 2, 3, None, None, 7, 1], 4, "max") == [5, None]
    w = skill_weights({"a": 1.0, "b": 2.0})
    assert w["a"] > w["b"] and sum(w.values()) / 2 == pytest.approx(1)
