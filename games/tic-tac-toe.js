// --- Game State Variables ---
const board = document.getElementById('board');
const statusDisplay = document.getElementById('status');
const scoreboard = document.getElementById('scoreboard');
const restartButton = document.getElementById('restart');
const modeRadios = document.querySelectorAll('input[name="mode"]');

let gameBoard = ['', '', '', '', '', '', '', '', ''];
let currentPlayer = 'X';
let gameActive = true;
let isCPUMode = false;
let cellElements = [];
let score = { X: 0, O: 0 }; // Score tracking

// --- Winning Conditions ---
const winningConditions = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
    [0, 4, 8], [2, 4, 6]             // Diagonals
];

// --- Initialization and Setup ---

function createBoard() {
    board.innerHTML = ''; // Clear the board
    gameBoard.forEach((cell, index) => {
        const cellElement = document.createElement('div');
        cellElement.classList.add('cell');
        cellElement.dataset.index = index;
        cellElement.style.width = '120px';
        cellElement.style.height = '120px';
        cellElement.style.backgroundColor = '#1e3d59'; // Dark blue cell background
        cellElement.style.borderRadius = '5px';
        cellElement.style.display = 'flex';
        cellElement.style.justifyContent = 'center';
        cellElement.style.alignItems = 'center';
        cellElement.style.fontSize = '3rem';
        cellElement.style.fontWeight = 'bold';
        cellElement.style.cursor = 'pointer';
        cellElement.style.color = 'var(--text)';
        cellElement.style.transition = '0.3s ease';

        cellElement.addEventListener('click', handleCellClick);
        board.appendChild(cellElement);
        cellElements.push(cellElement);
    });
}

function startGame() {
    gameBoard = ['', '', '', '', '', '', '', '', ''];
    currentPlayer = 'X';
    gameActive = true;
    cellElements = [];

    // Check mode
    isCPUMode = document.querySelector('input[name="mode"]:checked').value === 'cpu';

    createBoard();
    updateStatus(`Player ${currentPlayer}'s turn`);
    updateScoreboard();
}

function updateStatus(message) {
    statusDisplay.textContent = message;
}

function updateScoreboard() {
    scoreboard.textContent = `X: ${score.X} | O: ${score.O}`;
}

// --- Game Play ---

function handleCellClick(clickedCellEvent) {
    const clickedCell = clickedCellEvent.target;
    const clickedCellIndex = parseInt(clickedCell.dataset.index);

    // Check if the move is valid
    if (gameBoard[clickedCellIndex] !== '' || !gameActive) {
        return;
    }

    makeMove(clickedCell, clickedCellIndex, currentPlayer);
    
    if (checkResult()) {
        return;
    }

    changePlayer();

    // If in CPU mode and it's O's turn, trigger the CPU move
    if (isCPUMode && currentPlayer === 'O') {
        lockBoardForCPU(true);
        setTimeout(cpuMove, 800);
    }
}

function makeMove(cell, index, player) {
    gameBoard[index] = player;
    cell.textContent = player;
    cell.style.color = player === 'X' ? '#00FFFF' : '#FF5733'; // Set player colors
}

function changePlayer() {
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    updateStatus(`Player ${currentPlayer}'s turn`);
}

function checkResult() {
    let roundWon = false;
    for (let i = 0; i < winningConditions.length; i++) {
        const winCondition = winningConditions[i];
        let a = gameBoard[winCondition[0]];
        let b = gameBoard[winCondition[1]];
        let c = gameBoard[winCondition[2]];

        if (a === '' || b === '' || c === '') {
            continue;
        }
        if (a === b && b === c) {
            roundWon = true;
            // Highlight winning cells
            winCondition.forEach(index => {
                cellElements[index].style.backgroundColor = '#38761d'; // Dark Green
            });
            break;
        }
    }

    if (roundWon) {
        gameActive = false;
        score[currentPlayer]++;
        updateStatus(`Player ${currentPlayer} Wins! 🎉`);
        updateScoreboard();
        return true;
    }

    // Check for a draw
    let roundDraw = !gameBoard.includes('');
    if (roundDraw) {
        gameActive = false;
        updateStatus("It's a Draw! 🤝");
        return true;
    }
    return false;
}

// --- CPU Logic (Simple AI) ---

function getEmptyIndices() {
    return gameBoard.map((val, index) => val === '' ? index : null).filter(val => val !== null);
}

function cpuMove() {
    const availableSpots = getEmptyIndices();
    let moveIndex;

    // A simple, random CPU move
    if (availableSpots.length > 0) {
        const randomIndex = Math.floor(Math.random() * availableSpots.length);
        moveIndex = availableSpots[randomIndex];
    } else {
        // Should not happen if draw check is working, but safety first
        return; 
    }

    const cell = cellElements[moveIndex];
    
    makeMove(cell, moveIndex, currentPlayer);
    
    if (checkResult()) {
        lockBoardForCPU(false);
        return;
    }

    changePlayer();
    lockBoardForCPU(false); // Unlock after CPU turn
}

function lockBoardForCPU(lock) {
    // Disable or enable user clicks on all cells
    cellElements.forEach(cell => {
        cell.style.pointerEvents = lock ? 'none' : 'auto';
    });
}

// --- Event Listeners ---

restartButton.addEventListener('click', startGame);

// Re-start the game when the mode changes
modeRadios.forEach(radio => radio.addEventListener('change', startGame));

// --- Initial Call ---
window.addEventListener('load', startGame);