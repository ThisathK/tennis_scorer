from typing import Tuple, Optional
from .state import SetState, Player

def add_game_to_set(
    state: SetState, 
    game_winner: Player,
    games_to_win: int = 6,   # Default to standard 6 games
    tiebreak_at: int = 6     # Go to tie break when 6 all
) -> Tuple[SetState, bool, Optional[Player]]:

    """
    Adds a game to the current set and determines the next state.
    Returns: (Updated SetState, start_tiebreak_boolean, set_winner)
    """

    if game_winner == Player.P1:
        state.p1_games += 1
        winner_games = state.p1_games
        loser_games = state.p2_games
    else:
        state.p2_games += 1
        winner_games = state.p2_games
        loser_games = state.p1_games

    set_winner = None
    tiebreak_start = False

    if winner_games == tiebreak_at and loser_games == tiebreak_at:
        tiebreak_start = True

    elif winner_games >= games_to_win and winner_games - loser_games >= 2:
        set_winner = game_winner
        state.is_completed = True
        state.winner = game_winner

    elif winner_games > tiebreak_at:
        set_winner = game_winner
        state.is_completed = True
        state.winner = game_winner

    return state, tiebreak_start, set_winner
