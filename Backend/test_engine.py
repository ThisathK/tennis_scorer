# test_engine.py
from engine.state import GameState, Player
from engine.game_logic import play_point

def test_deuce_to_ad():
    # 1. Setup a manual Deuce scenario
    state = GameState(p1_points="40", p2_points="40")
    
    # 2. Player 1 wins the point
    new_state, game_winner = play_point(state, Player.P1)
    
    # 3. Assert the exact expected outcomes
    assert new_state.p1_points == "Ad"
    assert new_state.p2_points == "40"
    assert game_winner is None  # The game shouldn't be over yet

def test_ad_to_win():
    # 1. Setup an Ad-In scenario
    state = GameState(p1_points="Ad", p2_points="40")
    
    # 2. Player 1 wins the point
    new_state, game_winner = play_point(state, Player.P1)
    
    # 3. Assert Player 1 is declared the winner
    assert game_winner == Player.P1