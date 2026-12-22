import logging
from datetime import timedelta

import httpx
import psycopg

from nhl_forecast.ingest.raw import store_raw
from nhl_forecast.nhl_api.client import NhlClient

log = logging.getLogger(__name__)

ODDS_ENDPOINT = "/v1/partner-game/{region}/now"
ODDS_REGIONS = ("CA", "US")
ODDS_WINDOW = timedelta(minutes=15)


def odds_due(conn: psycopg.Connection) -> bool:
    """Whether a game is about to start, so its odds are close to final."""
    return conn.execute(
        "select exists (select from games where start_time_utc > now()"
        " and start_time_utc <= now() + %s) as due",
        (ODDS_WINDOW,),
    ).fetchone()["due"]


def capture_odds(conn: psycopg.Connection, client: NhlClient) -> list[str]:
    """Store the current betting odds; a failure is logged, never fatal."""
    stored = []
    for region in ODDS_REGIONS:
        try:
            response = client.get_json("nhl_web", ODDS_ENDPOINT, path={"region": region})
        except httpx.HTTPError as exc:
            log.warning("odds for %s not captured: %r", region, exc)
            continue
        store_raw(conn, response)
        stored.append(region)
    return stored
