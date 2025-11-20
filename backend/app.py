from flask import Flask, request, jsonify
from flask_cors import CORS
import database

app = Flask(__name__)
CORS(app)  # Enable CORS for Angular frontend

# Initialize database
database.init_db()

@app.route('/api/users', methods=['GET'])
def get_users():
    """Get all users."""
    users = database.get_all_users()
    return jsonify(users)

@app.route('/api/users', methods=['POST'])
def create_user():
    """Create a new user."""
    data = request.get_json()
    name = data.get('name', '').strip()
    
    if not name:
        return jsonify({'error': 'Name is required'}), 400
    
    user = database.create_user(name)
    if user is None:
        return jsonify({'error': 'User with this name already exists'}), 409
    
    return jsonify(user), 201

@app.route('/api/games', methods=['POST'])
def save_game():
    """Save a game result."""
    data = request.get_json()
    player1_id = data.get('player1_id')
    player2_id = data.get('player2_id')
    winner_id = data.get('winner_id')
    result = data.get('result')
    
    if not all([player1_id, player2_id, result]):
        return jsonify({'error': 'Missing required fields'}), 400
    
    if result not in ['win', 'draw']:
        return jsonify({'error': 'Invalid result'}), 400
    
    if result == 'win' and not winner_id:
        return jsonify({'error': 'Winner ID required for win result'}), 400
    
    database.save_game(player1_id, player2_id, winner_id, result)
    return jsonify({'message': 'Game saved successfully'}), 201

@app.route('/api/leaderboard', methods=['GET'])
def get_leaderboard():
    """Get the leaderboard."""
    leaderboard = database.get_leaderboard()
    return jsonify(leaderboard)

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint."""
    return jsonify({'status': 'ok'})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8080, debug=True)
