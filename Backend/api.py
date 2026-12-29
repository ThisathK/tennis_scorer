from fastapi import FastAPI, HTTPException
import sqlite3
import uuid
from pydantic import BaseModel
from engine.state import MatchState, Player
from engine.match import process_point
from enum import Enum
app = FastAPI(title="Tennis Scoring API")

class MatchFormatEnum(str, Enum):
    one_set_standard = "1_set_standard"
    one_set_no_ad = "1_set_no_ad"
    best_of_3 = "best_of_3"
    best_of_3_no_ad = "best_of_3_no_ad"
    best_of_5 = "best_of_5"
    pro_set_8 = "8_game_pro_set"
    pro_set_8_no_ad = "8_game_pro_set_no_ad"
    pro_set_10 = "10_game_pro_set"
    superset_9 = "9_game_superset"
    short_sets = "best_of_3_short_sets"
    fast_4 = "fast_4"

def init_db():
    """Creates the database tables if they don't exist yet"""

    conn = sqlite3.connect("database.db")
    cursor = conn.cursor()

    #Table 1 : Matches (Metadata)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS matches (
        id TEXT PRIMARY KEY,
        format TEXT NOT NULL,
        initial_server TEXT NOT NULL
    )
    """)

    #Table 2 : Match Events
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS match_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        match_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        player TEXT NOT NULL,
        FOREIGN KEY (match_id) REFERENCES matches (id)
    )
    """)

    conn.commit()
    conn.close()

init_db()

class MatchCreateRequest(BaseModel) :
    format : str
    initial_server: str

#Tells FastAPI what to expect when a point is scored
class MatchEventCreate(BaseModel):
    event_type: str
    player: str

@app.get("/")
def health_check():

    return {"status" : "online", "message": "The tennis server is ready."}

@app.post("/match")
def create_match(request: MatchCreateRequest):
    """Create a new match and return unique match ID"""

    match_id = str(uuid.uuid4())

    conn = sqlite3.connect("database.db")
    #cursor is like the hands of the database; it is the specific object
    #that carries your SQL commands through the pipeline and executes them inside the database file.
    cursor = conn.cursor()

    try:
        cursor.execute(
            "INSERT INTO matches (id, format, initial_server) VALUES (?, ?, ?)",
            (match_id, request.format, request.initial_server)

        )
        conn.commit()
    except Exception as e:
        conn.close()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

    conn.close()

    return {
        "status": "success",
        "match_id": match_id,
        "message": f"Match started with {request.initial_server} serving first"
    }

@app.get("/match/{match_id}")
def get_match(match_id: str):
    """Get match details from the database"""

    #Connect to the database
    conn = sqlite3.connect("database.db")
    cursor = conn.cursor()

    #Search for the match in the database
    cursor.execute(
        "SELECT id, format, initial_server FROM matches WHERE id = ?",
        (match_id,)
    )
    match_data = cursor.fetchone()

    conn.close()

    #When the match doesn't exist, return a 404 error
    if match_data is None:
        raise HTTPException(status_code=404, detail="Match not found")

    #Return the match details back to user
    return {
        "status": "success",
        "match_id": match_data[0],
        "format": match_data[1],
        "initial_server": match_data[2]
    }

@app.post("/match/{match_id}/event")
def add_match_event(match_id: str, event: MatchEventCreate):
    """Add a new event to the match"""

    conn = sqlite3.connect("database.db")
    cursor = conn.cursor()

    #check if match exists
    cursor.execute(
        "SELECT id FROM matches WHERE id = ?",
        (match_id,)
    )
    if cursor.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Match not found")

    #Insert new event into the players table
    try:
        cursor.execute(
            "INSERT INTO match_events (match_id, event_type, player) VALUES (?, ?, ?)",
            (match_id, event.event_type, event.player)
        )
        conn.commit()
        event_id = cursor.lastrowid #Grabs the auto generated ID for the event
    except Exception as e:
        conn.close()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

    conn.close()

    return {
        "status": "success",
        "event_id": event_id,
        "message": f"Recorded {event.event_type} for {event.player}."
    }

@app.get("/match/{match_id}/events")
def get_match_events(match_id: str):
    """Retrieves the chronological history of all events in a match."""

    try:
    
        conn = sqlite3.connect("database.db")
        cursor = conn.cursor()

        #Fetch all events chronologically for the given match_id
        cursor.execute(
            "SELECT id, event_type, player FROM match_events WHERE match_id = ? ORDER BY id ASC",
            (match_id,)
        )

        rows = cursor.fetchall()
        conn.close()

        #Order the rows into a list of dictionaries for better readability
        event_list = []
        for row in rows:
            event_list.append({
                "event_id": row[0],
                "event_type": row[1],
                "player": row[2]
            })

        #Return full history
        return {
            "status": "success",
            "match_id": match_id,
            "total_events": len(event_list),
            "events": event_list
        }

    except Exception as e:
        # If it crashes, this safely closes the DB and prints the error to your browser
        if 'conn' in locals():
            conn.close()
        raise HTTPException(status_code=500, detail=f"Server error: {str(e)}")     


#Connecting to python engine to calculate the score in real time
@app.get("/match/{match_id}/score")
def get_match_score(match_id: str):
    """Calculates the current real-world tennis score using the engine."""
    
    try:
        conn = sqlite3.connect("database.db")
        cursor = conn.cursor()
        
        # 1. Fetch the match rules
        cursor.execute("SELECT format, initial_server FROM matches WHERE id = ?", (match_id,))
        match_data = cursor.fetchone()
        
        if match_data is None:
            conn.close()
            raise HTTPException(status_code=404, detail="Match not found")

        match_format = match_data[0]   
        initial_server_str = match_data[1]
        
        # 2. Fetch the chronological event history
        cursor.execute(
            "SELECT event_type, player FROM match_events WHERE match_id = ? ORDER BY id ASC",
            (match_id,)
        )
        events = cursor.fetchall()
        conn.close()
        
        # 3. Boot up your Tennis Engine State
        starting_server = Player.P1 if initial_server_str == "p1" else Player.P2
        
        match_state = MatchState(
            match_id=match_id, 
            format=match_format, 
            server=starting_server
        )
        
        # 4. Replay the match point-by-point
        for event in events:
            event_type = event[0]
            player_str = event[1]
            
            if event_type == "point_won":
                point_winner = Player.P1 if player_str == "p1" else Player.P2
                match_state = process_point(match_state, point_winner) 
                
        # 5. Return the final calculated state
        return {
            "status": "success",
            "match_id": match_id,
            "current_server": match_state.server.name,
            "match_status": match_state.status.name,
            # Wrapping these in str() guarantees FastAPI can send them over the internet safely
            "current_game": str(match_state.current_game),
            "current_set": str(match_state.current_set)
        }
        
    except Exception as e:
        # Unmask the error and safely close the DB!
        if 'conn' in locals():
            conn.close()
        raise HTTPException(status_code=500, detail=f"Engine/Server error: {str(e)}")


