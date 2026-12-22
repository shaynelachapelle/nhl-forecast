"""Facts about the undocumented NHL APIs that the rest of the code relies on.

If the NHL changes a response, these fail first and say exactly what moved.
"""


def test_schedule_week_has_paging_and_season_bounds(load_fixture):
    week = load_fixture("web_schedule_2025-10-11.json")
    assert {"gameWeek", "nextStartDate", "regularSeasonStartDate", "regularSeasonEndDate"} <= set(
        week
    )
    assert len(week["gameWeek"]) == 7
    assert week["nextStartDate"] == "2025-10-18"


def test_schedule_game_fields(load_fixture):
    game = load_fixture("web_schedule_2025-10-11.json")["gameWeek"][0]["games"][0]
    assert {
        "id",
        "season",
        "gameType",
        "startTimeUTC",
        "neutralSite",
        "venueTimezone",
        "gameState",
        "gameOutcome",
        "homeTeam",
        "awayTeam",
    } <= set(game)
    assert {"id", "abbrev", "score"} <= set(game["homeTeam"])
    assert game["gameOutcome"]["lastPeriodType"] in {"REG", "OT", "SO"}


def test_odds_have_a_two_way_moneyline_for_both_teams(load_fixture):
    games = load_fixture("web_odds_2026-12-22.json")["games"]
    assert games
    for game in games:
        assert isinstance(game["gameId"], int)
        for side in ("homeTeam", "awayTeam"):
            values = [
                o["value"] for o in game[side]["odds"] if o["description"] == "MONEY_LINE_2_WAY"
            ]
            assert len(values) == 1 and abs(values[0]) >= 100


def test_utah_has_two_team_ids_and_a_new_franchise(load_fixture):
    """Why rating_lineage exists: neither abbrev nor franchise id links UTA to ARI."""
    teams = {t["id"]: t for t in load_fixture("stats_team.json")["data"]}
    assert teams[53]["triCode"] == "ARI"
    assert teams[59]["triCode"] == teams[68]["triCode"] == "UTA"
    assert teams[59]["franchiseId"] == teams[68]["franchiseId"] != teams[53]["franchiseId"]


def test_standings_name_teams_by_abbrev_only(load_fixture):
    """Why load_team_seasons matches abbreviations through each season's games."""
    rows = load_fixture("web_standings_2026-11-10.json")["standings"]
    assert len(rows) == 32
    assert {"seasonId", "teamAbbrev", "conferenceName", "divisionName"} <= set(rows[0])
    assert not {"id", "teamId"} & set(rows[0])


def test_2020_21_standings_have_no_conferences(load_fixture):
    rows = load_fixture("web_standings_2021-05-19.json")["standings"]
    assert len(rows) == 31
    assert all(r.get("conferenceName") is None for r in rows)
    assert {r["divisionName"] for r in rows} == {
        "Discover Central",
        "Honda West",
        "MassMutual East",
        "Scotia North",
    }
