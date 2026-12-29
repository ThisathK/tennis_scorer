from typing import Tuple, Optional
from .state import GameState, Player

STANDARD_SCORES = ["0", "15", "30", "40"]

def play_point(state: GameState, point_winner: Player, no_ad: bool = False) -> Tuple[GameState, Optional[Player]]:
    """
    Update scores as in a standard tennis game.
    Supports both Advantage and Sudden Death (No-Ad) scoring.
    Returns the updated state and the winner.
    """

    if point_winner == Player.P1:
        winner_score = state.p1_points
        loser_score = state.p2_points
    else:
        winner_score = state.p2_points
        loser_score = state.p1_points

    game_winner = None

    # Handle Deuce (40-40)
    if winner_score == "40" and loser_score == "40":
        if no_ad:
            # Sudden death / Deciding point: winner takes the game immediately
            winner_score = "Game"
            game_winner = point_winner
        else:
            # Standard advantage scoring
            winner_score = "Ad"

    elif winner_score == "Ad":
        winner_score = "Game"
        game_winner = point_winner

    elif loser_score == "Ad":
        # Back to Deuce (40-40)
        loser_score = "40"

    elif winner_score == "40":
        # Win from 40-0, 40-15, or 40-30
        winner_score = "Game"
        game_winner = point_winner

    else:
        current_index = STANDARD_SCORES.index(str(winner_score))
        winner_score = STANDARD_SCORES[current_index + 1]

    # Update the state object
    if point_winner == Player.P1:
        state.p1_points = winner_score
        state.p2_points = loser_score
    else:
        state.p2_points = winner_score
        state.p1_points = loser_score

    return state, game_winner