import sqlite3
from datetime import datetime

DATABASE_NAME = 'tictactoe.db'

def init_db():
    """Initialize the database with required tables."""
    conn = sqlite3.connect(DATABASE_NAME)
    cursor = conn.cursor()
    
    # Create users table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            total_score INTEGER DEFAULT 0,
            games_played INTEGER DEFAULT 0,
            wins INTEGER DEFAULT 0,
            losses INTEGER DEFAULT 0,
            draws INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Create games table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS games (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            player1_id INTEGER NOT NULL,
            player2_id INTEGER NOT NULL,
            winner_id INTEGER,
            result TEXT NOT NULL,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (player1_id) REFERENCES users (id),
            FOREIGN KEY (player2_id) REFERENCES users (id),
            FOREIGN KEY (winner_id) REFERENCES users (id)
        )
    ''')
    
    conn.commit()
    conn.close()

def get_db_connection():
    """Get a database connection."""
    conn = sqlite3.connect(DATABASE_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def create_user(name):
    """Create a new user."""
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute('INSERT INTO users (name) VALUES (?)', (name,))
        conn.commit()
        user_id = cursor.lastrowid
        return {'id': user_id, 'name': name, 'total_score': 0, 'games_played': 0, 'wins': 0, 'losses': 0, 'draws': 0}
    except sqlite3.IntegrityError:
        return None
    finally:
        conn.close()

def get_all_users():
    """Get all users."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT id, name, total_score, games_played, wins, losses, draws FROM users ORDER BY name')
    users = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return users

def get_user_by_id(user_id):
    """Get a user by ID."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT id, name, total_score, games_played, wins, losses, draws FROM users WHERE id = ?', (user_id,))
    user = cursor.fetchone()
    conn.close()
    return dict(user) if user else None

def save_game(player1_id, player2_id, winner_id, result):
    """Save a game result and update user statistics."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Insert game record
    cursor.execute('''
        INSERT INTO games (player1_id, player2_id, winner_id, result)
        VALUES (?, ?, ?, ?)
    ''', (player1_id, player2_id, winner_id, result))
    
    # Update statistics based on result
    if result == 'draw':
        # Both players get 1 point for a draw
        cursor.execute('''
            UPDATE users 
            SET total_score = total_score + 1, 
                games_played = games_played + 1,
                draws = draws + 1
            WHERE id IN (?, ?)
        ''', (player1_id, player2_id))
    else:
        # Winner gets 3 points
        cursor.execute('''
            UPDATE users 
            SET total_score = total_score + 3, 
                games_played = games_played + 1,
                wins = wins + 1
            WHERE id = ?
        ''', (winner_id,))
        
        # Loser gets 0 points but stats are updated
        loser_id = player2_id if winner_id == player1_id else player1_id
        cursor.execute('''
            UPDATE users 
            SET games_played = games_played + 1,
                losses = losses + 1
            WHERE id = ?
        ''', (loser_id,))
    
    conn.commit()
    conn.close()

def get_leaderboard():
    """Get leaderboard sorted by total score."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT id, name, total_score, games_played, wins, losses, draws
        FROM users
        ORDER BY total_score DESC, wins DESC, name ASC
    ''')
    leaderboard = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return leaderboard
