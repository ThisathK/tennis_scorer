from typing import Tuple, Optional
from .state import GameState, Player

def play_tiebreak_point(state: GameState, point_winner: Player, tiebreak_length: int = 7) -> Tuple[GameState, Optional[Player]]:
    """
    Update scores in a tiebreak game.
    Returns the updated state and the winner.
    """

    # Safely convert the string "0" from GameState into integers for math
    if point_winner == Player.P1:
        winner_score = int(state.p1_points)
        loser_score = int(state.p2_points)
    else:
        winner_score = int(state.p2_points)
        loser_score = int(state.p1_points)

    game_winner = None
    winner_score += 1

    # Check for the win
    if winner_score >= tiebreak_length:
        # Fast4 tiebreaks (length 5) are Sudden Death at 4-4 (No win-by-2 required)
        if tiebreak_length == 5:
            game_winner = point_winner
        # Standard tiebreaks (length 7 or 10) require a 2-point margin
        elif (winner_score - loser_score) >= 2:
            game_winner = point_winner

    # Save the scores back to the state
    if point_winner == Player.P1:
        state.p1_points = winner_score
        state.p2_points = loser_score
    else:
        state.p2_points = winner_score
        state.p1_points = loser_score

    return state, game_winner