from enum import Enum
from dataclasses import dataclass, field
from typing import List, Optional, Union

class Player(Enum):
    P1 = "p1"
    P2 = "p2"

class MatchStatus(Enum):
    NOT_STARTED = "not_started"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    RETIRED = "retired"

@dataclass
class GameState:
    p1_points: Union[str, int] = "0"
    p2_points: Union[str, int] = "0"
    is_tiebreak: bool = False

@dataclass
class SetState:
    p1_games: int = 0
    p2_games: int = 0
    is_completed: bool = False
    winner: Optional[Player] = None

@dataclass
class MatchState:
    match_id: str
    format: str

    server: Player
    current_game: GameState = field(default_factory=GameState)
    current_set: SetState = field(default_factory=SetState)

    completed_sets: List[SetState] = field(default_factory=list)

    status: MatchStatus = MatchStatus.IN_PROGRESS
    winner: Optional[Player] = None

MATCH_FORMAT_RULES = {
    # --- STANDARD SINGLE SETS ---
    "1_set_standard": {
        "sets_to_win": 1,
        "games_per_set": 6,
        "tiebreak_at": 6,
        "no_ad": False
    },
    "1_set_no_ad": {
        "sets_to_win": 1,
        "games_per_set": 6,
        "tiebreak_at": 6,
        "no_ad": True
    },

    # --- BEST OF 3 SETS (WTA, ATP standard, League) ---
    "best_of_3": {
        "sets_to_win": 2, 
        "games_per_set": 6, 
        "tiebreak_at": 6,
        "no_ad": False
    },
    "best_of_3_no_ad": {
        "sets_to_win": 2, 
        "games_per_set": 6, 
        "tiebreak_at": 6,
        "no_ad": True
    },

    # --- BEST OF 5 SETS (Men's Grand Slams) ---
    "best_of_5": {
        "sets_to_win": 3,
        "games_per_set": 6,
        "tiebreak_at": 6,
        "no_ad": False
    },

    # --- PRO SETS (Common in College, High School, and Club) ---
    "8_game_pro_set": {
        "sets_to_win": 1,
        "games_per_set": 8,
        "tiebreak_at": 8,
        "no_ad": False
    },
    "8_game_pro_set_no_ad": {
        "sets_to_win": 1,
        "games_per_set": 8,
        "tiebreak_at": 8,
        "no_ad": True
    },
    "10_game_pro_set": {
        "sets_to_win": 1,
        "games_per_set": 10,
        "tiebreak_at": 10,
        "no_ad": False
    },

    # --- SUPERSETS & SHORT FORMATS ---
    "9_game_superset": {
        "sets_to_win": 1, 
        "games_per_set": 9, 
        "tiebreak_at": 8,  # Plays tiebreak at 8-all
        "no_ad": False
    },
    "best_of_3_short_sets": {  # Common in Junior tournaments
        "sets_to_win": 2,
        "games_per_set": 4,
        "tiebreak_at": 4,
        "no_ad": False
    },

    # --- FAST4 (Modern ATP experimental format) ---
    "fast_4": {
        "sets_to_win": 2, # Played as best of 3 short sets
        "games_per_set": 4,
        "tiebreak_at": 3, # Tiebreak played at 3-all
        "no_ad": True     # Fast4 strictly uses sudden death
    }
}

