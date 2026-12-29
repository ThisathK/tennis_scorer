# simulate.py
from engine.state import MatchState, Player
from engine.match import process_point

def print_scoreboard(match: MatchState):
    """Helper function to print the score nicely"""
    game = match.current_game
    set_score = match.current_set
    print(f"Games: P1 [{set_score.p1_games}] - P2 [{set_score.p2_games}] | "
          f"Points: P1 [{game.p1_points}] - P2 [{game.p2_points}] | "
          f"Server: {match.server.value}")

# 1. Create a brand new match
print("Starting match...")
my_match = MatchState(match_id="test-1", format="standard", server=Player.P1)
print_scoreboard(my_match)
print("-" * 40)

# 2. Define a sequence of points (Let's force a Deuce, then P1 wins the game)
# P1, P1, P2, P1, P2, P2 (Deuce) -> P1 (Ad) -> P1 (Game)
simulated_button_presses = [
    Player.P1, Player.P1, Player.P2, Player.P1, Player.P2, Player.P2, 
    Player.P1, Player.P1
]

# 3. Feed the button presses into your engine one by one
for point_number, winner in enumerate(simulated_button_presses, 1):
    print(f"Point {point_number}: {winner.value} wins the point.")
    
    # This is the single API call your frontend will eventually make!
    my_match = process_point(my_match, winner)
    
    print_scoreboard(my_match)
    print("-" * 40)