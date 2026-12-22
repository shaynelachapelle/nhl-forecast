import numpy as np
import psycopg

_MONEYLINE = '$.{side}Team.odds[*] ? (@.description == "MONEY_LINE_2_WAY").value'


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
        with odds as (
            select r.params->>'region' as region, r.fetched_at, g.game_id,
                   (jsonb_path_query_first(x, %(home)s))::float as home,
                   (jsonb_path_query_first(x, %(away)s))::float as away
            from raw_api_responses r
            cross join jsonb_array_elements(r.payload->'games') x
            join games g on g.game_id = (x->>'gameId')::bigint
            where r.endpoint = '/v1/partner-game/{region}/now'
              and r.fetched_at < g.start_time_utc
        )
        select distinct on (game_id, region) game_id, home, away
        from odds
        where home is not null and away is not null
        order by game_id, region, fetched_at desc
        """,
        {side: _MONEYLINE.format(side=side) for side in ("home", "away")},
    ).fetchall()
    by_game: dict[int, list[float]] = {}
    for r in rows:
        by_game.setdefault(r["game_id"], []).append(market_probability(r["home"], r["away"]))
    return {game_id: float(np.mean(ps)) for game_id, ps in by_game.items()}
