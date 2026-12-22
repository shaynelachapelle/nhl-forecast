from statistics import fmean

import psycopg

from nhl_forecast.ingest.odds import ODDS_ENDPOINT


def implied_probability(odds: float) -> float:
    """American odds as a probability, still including the bookmaker's cut."""
    return -odds / (100 - odds) if odds < 0 else 100 / (100 + odds)


def market_probability(home_odds: float, away_odds: float) -> float:
    home, away = implied_probability(home_odds), implied_probability(away_odds)
    return home / (home + away)


def load_market(conn: psycopg.Connection) -> dict[int, float]:
    """Home-win probability per game: each bookmaker's last pre-game odds, averaged."""
    # The payload's lastUpdatedUTC can predate puck drop on in-game odds, so only fetched_at counts.
    rows = conn.execute(
        """
        select distinct on (g.game_id, r.params->>'region')
               g.game_id, home::float as home, away::float as away
        from raw_api_responses r
        cross join jsonb_array_elements(r.payload->'games') x
        cross join jsonb_path_query(
            x, '$.homeTeam.odds[*] ? (@.description == "MONEY_LINE_2_WAY").value') home
        cross join jsonb_path_query(
            x, '$.awayTeam.odds[*] ? (@.description == "MONEY_LINE_2_WAY").value') away
        join games g on g.game_id = (x->>'gameId')::bigint
        where r.endpoint = %s and r.fetched_at < g.start_time_utc
        order by g.game_id, r.params->>'region', r.fetched_at desc
        """,
        (ODDS_ENDPOINT,),
    ).fetchall()
    by_game: dict[int, list[float]] = {}
    for r in rows:
        by_game.setdefault(r["game_id"], []).append(market_probability(r["home"], r["away"]))
    return {game_id: fmean(ps) for game_id, ps in by_game.items()}
