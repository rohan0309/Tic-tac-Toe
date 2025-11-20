// ============================================
// API Configuration
// ============================================
const API_BASE_URL = 'http://localhost:8080/api';

// ============================================
// Application State
// ============================================
const state = {
    users: [],
    player1: null,
    player2: null,
    currentPlayer: 'X',
    board: ['', '', '', '', '', '', '', '', ''],
    gameActive: false,
    winner: null
};

// Winning combinations
const winPatterns = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
    [0, 4, 8], [2, 4, 6]             // Diagonals
];

// ============================================
// API Functions
// ============================================
async function fetchUsers() {
    try {
        const response = await fetch(`${API_BASE_URL}/users`);
        const users = await response.json();
        state.users = users;
        return users;
    } catch (error) {
        console.error('Error fetching users:', error);
        return [];
    }
}

async function createUser(name) {
    try {
        const response = await fetch(`${API_BASE_URL}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to create user');
        }

        const user = await response.json();
        state.users.push(user);
        return user;
    } catch (error) {
        alert(error.message);
        return null;
    }
}

async function saveGame(player1Id, player2Id, winnerId, result) {
    try {
        await fetch(`${API_BASE_URL}/games`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                player1_id: player1Id,
                player2_id: player2Id,
                winner_id: winnerId,
                result: result
            })
        });
    } catch (error) {
        console.error('Error saving game:', error);
    }
}

async function fetchLeaderboard() {
    try {
        const response = await fetch(`${API_BASE_URL}/leaderboard`);
        return await response.json();
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        return [];
    }
}

// ============================================
// UI Functions
// ============================================
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

function populatePlayerSelects() {
    const player1Select = document.getElementById('player1Select');
    const player2Select = document.getElementById('player2Select');

    // Clear existing options except the first one
    player1Select.innerHTML = '<option value="">Select Player...</option>';
    player2Select.innerHTML = '<option value="">Select Player...</option>';

    // Add user options
    state.users.forEach(user => {
        const option1 = document.createElement('option');
        option1.value = user.id;
        option1.textContent = `${user.name} (Score: ${user.total_score})`;
        player1Select.appendChild(option1);

        const option2 = document.createElement('option');
        option2.value = user.id;
        option2.textContent = `${user.name} (Score: ${user.total_score})`;
        player2Select.appendChild(option2);
    });
}

function checkStartGameButton() {
    const player1Select = document.getElementById('player1Select');
    const player2Select = document.getElementById('player2Select');
    const startBtn = document.getElementById('startGameBtn');

    const player1Id = parseInt(player1Select.value);
    const player2Id = parseInt(player2Select.value);

    if (player1Id && player2Id && player1Id !== player2Id) {
        startBtn.disabled = false;
    } else {
        startBtn.disabled = true;
    }
}

function initGame() {
    const player1Select = document.getElementById('player1Select');
    const player2Select = document.getElementById('player2Select');

    const player1Id = parseInt(player1Select.value);
    const player2Id = parseInt(player2Select.value);

    state.player1 = state.users.find(u => u.id === player1Id);
    state.player2 = state.users.find(u => u.id === player2Id);
    state.currentPlayer = 'X';
    state.board = ['', '', '', '', '', '', '', '', ''];
    state.gameActive = true;
    state.winner = null;

    // Update UI
    updatePlayerInfo();
    renderBoard();
    updateTurnIndicator();

    showScreen('gameScreen');
}

function updatePlayerInfo() {
    // Player 1
    const player1Name = document.querySelector('#player1Info .player-name');
    const player1Score = document.querySelector('#player1Info .player-score');
    player1Name.textContent = state.player1.name;
    player1Score.textContent = `Score: ${state.player1.total_score} | W: ${state.player1.wins} | L: ${state.player1.losses} | D: ${state.player1.draws}`;

    // Player 2
    const player2Name = document.querySelector('#player2Info .player-name');
    const player2Score = document.querySelector('#player2Info .player-score');
    player2Name.textContent = state.player2.name;
    player2Score.textContent = `Score: ${state.player2.total_score} | W: ${state.player2.wins} | L: ${state.player2.losses} | D: ${state.player2.draws}`;
}

function updateTurnIndicator() {
    const indicator = document.getElementById('turnIndicator');
    const currentPlayerName = state.currentPlayer === 'X' ? state.player1.name : state.player2.name;
    indicator.textContent = `${currentPlayerName}'s Turn (${state.currentPlayer})`;
}

function renderBoard() {
    const cells = document.querySelectorAll('.cell');
    cells.forEach((cell, index) => {
        cell.textContent = state.board[index];
        cell.classList.remove('taken', 'winning');
        cell.removeAttribute('data-player');

        if (state.board[index]) {
            cell.classList.add('taken');
            cell.setAttribute('data-player', state.board[index]);
        }
    });
}

function handleCellClick(index) {
    if (!state.gameActive || state.board[index] !== '') {
        return;
    }

    // Make move
    state.board[index] = state.currentPlayer;
    renderBoard();

    // Check for winner or draw
    const winnerPattern = checkWinner();
    if (winnerPattern) {
        handleGameEnd('win', winnerPattern);
    } else if (state.board.every(cell => cell !== '')) {
        handleGameEnd('draw');
    } else {
        // Switch player
        state.currentPlayer = state.currentPlayer === 'X' ? 'O' : 'X';
        updateTurnIndicator();
    }
}

function checkWinner() {
    for (const pattern of winPatterns) {
        const [a, b, c] = pattern;
        if (state.board[a] &&
            state.board[a] === state.board[b] &&
            state.board[a] === state.board[c]) {
            return pattern;
        }
    }
    return null;
}

async function handleGameEnd(result, winPattern = null) {
    state.gameActive = false;

    if (result === 'win') {
        // Highlight winning cells
        winPattern.forEach(index => {
            document.querySelector(`.cell[data-index="${index}"]`).classList.add('winning');
        });

        state.winner = state.currentPlayer === 'X' ? state.player1 : state.player2;

        // Save game to database
        await saveGame(
            state.player1.id,
            state.player2.id,
            state.winner.id,
            'win'
        );

        // Update local scores
        state.winner.total_score += 3;
        state.winner.wins += 1;
        state.winner.games_played += 1;

        const loser = state.winner.id === state.player1.id ? state.player2 : state.player1;
        loser.losses += 1;
        loser.games_played += 1;

        showResultModal();
    } else {
        // Draw
        await saveGame(
            state.player1.id,
            state.player2.id,
            null,
            'draw'
        );

        // Update local scores
        state.player1.total_score += 1;
        state.player1.draws += 1;
        state.player1.games_played += 1;

        state.player2.total_score += 1;
        state.player2.draws += 1;
        state.player2.games_played += 1;

        showResultModal();
    }
}

function showResultModal() {
    const modal = document.getElementById('resultModal');
    const title = document.getElementById('resultTitle');
    const message = document.getElementById('resultMessage');
    const stats = document.getElementById('resultStats');

    if (state.winner) {
        title.textContent = '🎉 We Have a Winner!';
        message.textContent = `${state.winner.name} wins!`;
    } else {
        title.textContent = '🤝 It\'s a Draw!';
        message.textContent = 'Good game, both players!';
    }

    // Show updated stats
    stats.innerHTML = `
        <div class="stat-item">
            <div class="stat-value">${state.player1.total_score}</div>
            <div class="stat-label">${state.player1.name}</div>
        </div>
        <div class="stat-item">
            <div class="stat-value">${state.player2.total_score}</div>
            <div class="stat-label">${state.player2.name}</div>
        </div>
    `;

    modal.classList.add('active');
}

function hideResultModal() {
    document.getElementById('resultModal').classList.remove('active');
}

function resetGame() {
    state.currentPlayer = 'X';
    state.board = ['', '', '', '', '', '', '', '', ''];
    state.gameActive = true;
    state.winner = null;

    renderBoard();
    updateTurnIndicator();
    hideResultModal();
}

async function showLeaderboard() {
    const content = document.getElementById('leaderboardContent');
    content.innerHTML = '<div class="loading">Loading...</div>';

    showScreen('leaderboardScreen');

    const leaderboard = await fetchLeaderboard();

    if (leaderboard.length === 0) {
        content.innerHTML = '<div class="loading">No players yet!</div>';
        return;
    }

    const table = document.createElement('table');
    table.className = 'leaderboard-table';

    table.innerHTML = `
        <thead>
            <tr>
                <th>Rank</th>
                <th>Player</th>
                <th>Score</th>
                <th>Games</th>
                <th>W-L-D</th>
            </tr>
        </thead>
        <tbody>
            ${leaderboard.map((player, index) => `
                <tr class="leaderboard-row">
                    <td>
                        <span class="rank-badge rank-${index + 1}">
                            ${index + 1}
                        </span>
                    </td>
                    <td><strong>${player.name}</strong></td>
                    <td><span class="stat-badge">${player.total_score}</span></td>
                    <td>${player.games_played}</td>
                    <td>${player.wins}-${player.losses}-${player.draws}</td>
                </tr>
            `).join('')}
        </tbody>
    `;

    content.innerHTML = '';
    content.appendChild(table);
}

// ============================================
// Event Listeners
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
    // Load users on startup
    await fetchUsers();
    populatePlayerSelects();

    // Player selection
    document.getElementById('player1Select').addEventListener('change', checkStartGameButton);
    document.getElementById('player2Select').addEventListener('change', checkStartGameButton);

    // Create new players
    document.getElementById('createPlayer1Btn').addEventListener('click', async () => {
        const nameInput = document.getElementById('player1NewName');
        const name = nameInput.value.trim();

        if (!name) {
            alert('Please enter a name');
            return;
        }

        const user = await createUser(name);
        if (user) {
            nameInput.value = '';
            populatePlayerSelects();
            document.getElementById('player1Select').value = user.id;
            checkStartGameButton();
        }
    });

    document.getElementById('createPlayer2Btn').addEventListener('click', async () => {
        const nameInput = document.getElementById('player2NewName');
        const name = nameInput.value.trim();

        if (!name) {
            alert('Please enter a name');
            return;
        }

        const user = await createUser(name);
        if (user) {
            nameInput.value = '';
            populatePlayerSelects();
            document.getElementById('player2Select').value = user.id;
            checkStartGameButton();
        }
    });

    // Start game
    document.getElementById('startGameBtn').addEventListener('click', initGame);

    // Game board
    document.querySelectorAll('.cell').forEach((cell, index) => {
        cell.addEventListener('click', () => handleCellClick(index));
    });

    // Game actions
    document.getElementById('resetGameBtn').addEventListener('click', resetGame);
    document.getElementById('newPlayersBtn').addEventListener('click', () => {
        showScreen('userSelectionScreen');
    });

    // Leaderboard
    document.getElementById('leaderboardBtn').addEventListener('click', showLeaderboard);
    document.getElementById('closeLeaderboardBtn').addEventListener('click', () => {
        showScreen('userSelectionScreen');
    });

    // Modal actions
    document.getElementById('playAgainBtn').addEventListener('click', resetGame);
    document.getElementById('viewLeaderboardBtn').addEventListener('click', () => {
        hideResultModal();
        showLeaderboard();
    });

    // Enter key support for creating players
    document.getElementById('player1NewName').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('createPlayer1Btn').click();
        }
    });

    document.getElementById('player2NewName').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('createPlayer2Btn').click();
        }
    });
});
