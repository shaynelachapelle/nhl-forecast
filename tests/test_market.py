import pytest
from psycopg.types.json import Jsonb

from nhl_forecast.eval.market import implied_probability, load_market, market_probability
from nhl_forecast.ingest.odds import ODDS_ENDPOINT

GAME = 2026020001


def test_implied_probability_of_american_odds():
    assert implied_probability(-150) == pytest.approx(0.6)
    assert implied_probability(130) == pytest.approx(100 / 230)
    assert implied_probability(100) == implied_probability(-100) == 0.5


def test_market_probability_removes_the_bookmakers_cut():
    home = market_probability(-150, 130)

    assert home == pytest.approx(0.5798, abs=1e-4)
    assert home + market_probability(130, -150) == pytest.approx(1)


@pytest.fixture
def game(db):
    db.execute(
        "insert into teams (team_id, abbrev, name) values (901, 'AAA', 'A'), (902, 'BBB', 'B')"
    )
    db.execute(
        """
        insert into games (game_id, season, game_type, game_date, start_time_utc,
                           home_team_id, away_team_id, game_state)
        values (%s, 20262027, 2, current_date, now(), 901, 902, 'LIVE')
        """,
        (GAME,),
    )
    return db


def save_odds(db, region, fetched, home, away):
    def side(value):
        lines = [{"description": "MONEY_LINE_3_WAY", "value": 900.0, "qualifier": "Draw"}]
        if value is not None:
            lines.append({"description": "MONEY_LINE_2_WAY", "value": value, "qualifier": ""})
        return {"odds": lines}

    game = {"gameId": GAME, "homeTeam": side(home), "awayTeam": side(away)}
    save_payload(db, region, fetched, {"lastUpdatedUTC": "2026-10-01T00:00:00Z", "games": [game]})


def save_payload(db, region, fetched, payload):
    db.execute(
        """
        insert into raw_api_responses
            (source, endpoint, url, params, fetched_at, http_status, payload, payload_sha256)
        values ('nhl_web', %s, %s, %s, now() + %s::interval, 200, %s, gen_random_uuid()::text)
        """,
        (ODDS_ENDPOINT, region, Jsonb({"region": region}), fetched, Jsonb(payload)),
    )


@pytest.mark.db
def test_uses_the_last_odds_saved_before_puck_drop(game):
    save_odds(game, "US", "-5 hours", 200, -240)
    save_odds(game, "US", "-10 minutes", -150, 130)

    assert load_market(game) == {GAME: pytest.approx(market_probability(-150, 130))}


@pytest.mark.db
def test_ignores_odds_saved_after_puck_drop_even_if_marked_earlier(game):
    save_odds(game, "US", "-1 hour", -150, 130)
    save_odds(game, "US", "6 hours", -100000, 7500)

    assert load_market(game) == {GAME: pytest.approx(market_probability(-150, 130))}


@pytest.mark.db
def test_reads_a_real_saved_response(game, load_fixture):
    payload = load_fixture("web_odds_2026-12-22.json")
    payload["games"][0]["gameId"] = GAME
    save_payload(game, "US", "-1 hour", payload)

    assert load_market(game) == {GAME: pytest.approx(market_probability(-238, 195))}


@pytest.mark.db
def test_averages_the_bookmakers(game):
    save_odds(game, "US", "-1 hour", -150, 130)
    save_odds(game, "CA", "-1 hour", 110, -130)
    expected = (market_probability(-150, 130) + market_probability(110, -130)) / 2

    assert load_market(game) == {GAME: pytest.approx(expected)}


@pytest.mark.db
def test_falls_back_to_earlier_odds_when_the_moneyline_is_missing(game):
    save_odds(game, "US", "-2 hours", -150, 130)
    save_odds(game, "US", "-1 hour", None, None)

    assert load_market(game) == {GAME: pytest.approx(market_probability(-150, 130))}


@pytest.mark.db
def test_a_game_without_pre_game_odds_is_left_out(game):
    save_odds(game, "US", "1 hour", -150, 130)

    assert load_market(game) == {}
