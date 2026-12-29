from .state import MatchState, GameState, SetState, Player, MatchStatus, MATCH_FORMAT_RULES
from .game_logic import play_point
from .tiebreak_logic import play_tiebreak_point
from .set_logic import add_game_to_set

def toggle_server(current_server: Player) -> Player:
    """
    Toggles the server between Player.P1 and Player.P2.
    """
    return Player.P2 if current_server == Player.P1 else Player.P1

def process_point(match: MatchState, point_winner: Player) -> MatchState:
    """
    Main entry point for the scoring engine
    Takes current match state and point winner and cascades updates downward
    """

    if match.status != MatchStatus.IN_PROGRESS:
        return match

    # 1. Grab the dynamic rules for this specific match format
    rules = MATCH_FORMAT_RULES.get(match.format, MATCH_FORMAT_RULES["best_of_3"])
    use_no_ad = rules.get("no_ad", False)
    tb_length = rules.get("tiebreak_length", 7) # Defaults to 7 if you haven't added it yet

    # 2. Pass the dynamic rules into the point and tiebreak logic
    if match.current_game.is_tiebreak:
        match.current_game, game_winner = play_tiebreak_point(match.current_game, point_winner, tiebreak_length=tb_length)
    else:
        match.current_game, game_winner = play_point(match.current_game, point_winner, no_ad=use_no_ad)

    if game_winner is not None:
        # 3. Pass the dynamic rules into the set logic
        match.current_set, tiebreak_start, set_winner = add_game_to_set(
            match.current_set, 
            game_winner, 
            games_to_win=rules["games_per_set"], 
            tiebreak_at=rules["tiebreak_at"]
        )

        match.current_game = GameState(is_tiebreak=tiebreak_start)
        match.server = toggle_server(match.server) #This changes the server for the next game

        if set_winner is not None:
            # BUG FIX: Append current_set, not current_game!
            match.completed_sets.append(match.current_set)

            p1_sets = sum(1 for s in match.completed_sets if s.winner == Player.P1)
            p2_sets = sum(1 for s in match.completed_sets if s.winner == Player.P2)

            # 4. Use dynamic sets_to_win instead of hardcoded '2'
            if p1_sets == rules["sets_to_win"]:
                match.status = MatchStatus.COMPLETED
                match.winner = Player.P1
            elif p2_sets == rules["sets_to_win"]:
                match.status = MatchStatus.COMPLETED
                match.winner = Player.P2
            else:
                match.current_set = SetState()  # Start a new set

    return match