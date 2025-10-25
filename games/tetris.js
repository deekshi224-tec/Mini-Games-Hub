// --- Game Setup and Constants ---
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 20; // Matches gameCanvas width (200 / 10)
const BOARD_WIDTH = COLS * BLOCK_SIZE;
const BOARD_HEIGHT = ROWS * BLOCK_SIZE;

const gameCanvas = document.getElementById('gameCanvas');
const nextCanvas = document.getElementById('nextCanvas');
const ctx = gameCanvas.getContext('2d');
const nextCtx = nextCanvas.getContext('2d');

const scoreDisplay = document.getElementById('scoreDisplay');
const linesDisplay = document.getElementById('linesDisplay');
const levelDisplay = document.getElementById('levelDisplay');
const restartBtn = document.getElementById('restartBtn');

// Scaling the context for retina displays (optional, but good practice)
ctx.scale(1, 1); 
nextCtx.scale(1, 1);

// --- Tetromino Definitions (Shapes) ---
// Each shape is defined by its 4x4 grid. 1 represents a block.
const SHAPES = [
    // I: Cyan
    { shape: [[0,0,0,0], [1,1,1,1], [0,0,0,0], [0,0,0,0]], color: '#00FFFF', name: 'I' },
    // J: Blue
    { shape: [[1,0,0], [1,1,1], [0,0,0]], color: '#0000FF', name: 'J' },
    // L: Orange
    { shape: [[0,0,1], [1,1,1], [0,0,0]], color: '#FFA500', name: 'L' },
    // O: Yellow
    { shape: [[1,1], [1,1]], color: '#FFFF00', name: 'O' },
    // S: Green
    { shape: [[0,1,1], [1,1,0], [0,0,0]], color: '#008000', name: 'S' },
    // T: Purple
    { shape: [[0,1,0], [1,1,1], [0,0,0]], color: '#800080', name: 'T' },
    // Z: Red
    { shape: [[1,1,0], [0,1,1], [0,0,0]], color: '#FF0000', name: 'Z' }
];

// --- Game State Variables ---
let board;
let currentBlock;
let nextBlock;
let gameLoop;
let isPlaying = false;

let score = 0;
let lines = 0;
let level = 1;
let dropInterval = 1000; // milliseconds

// --- Block Class ---
class Block {
    constructor(shapeData) {
        this.shape = shapeData.shape;
        this.color = shapeData.color;
        this.name = shapeData.name;
        this.x = Math.floor(COLS / 2) - Math.ceil(this.shape[0].length / 2); // Center horizontally
        this.y = 0;
    }

    // Rotates the block's shape matrix 90 degrees clockwise
    rotate() {
        const N = this.shape.length;
        const newShape = Array.from({ length: N }, () => Array(N).fill(0));
        for (let i = 0; i < N; i++) {
            for (let j = 0; j < N; j++) {
                newShape[j][N - 1 - i] = this.shape[i][j];
            }
        }
        this.shape = newShape;
    }
}

// --- Core Game Functions ---

function initBoard() {
    // Create an empty game board (2D array filled with 0)
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function getRandomBlock() {
    const randomIndex = Math.floor(Math.random() * SHAPES.length);
    return new Block(SHAPES[randomIndex]);
}

function spawnBlock() {
    if (!nextBlock) {
        nextBlock = getRandomBlock();
    }
    currentBlock = nextBlock;
    nextBlock = getRandomBlock();

    // Check for Game Over condition immediately after spawn
    if (checkCollision(0, 0, currentBlock.shape)) {
        gameOver();
        return false;
    }
    
    drawNextBlock();
    return true;
}

function checkCollision(dx, dy, newShape = currentBlock.shape) {
    for (let y = 0; y < newShape.length; y++) {
        for (let x = 0; x < newShape[y].length; x++) {
            if (newShape[y][x]) {
                const newX = currentBlock.x + x + dx;
                const newY = currentBlock.y + y + dy;

                // Check board boundaries (left, right, bottom)
                if (newX < 0 || newX >= COLS || newY >= ROWS) {
                    return true;
                }
                // Check if the target cell is occupied on the main board (and not off the top)
                if (newY >= 0 && board[newY][newX]) {
                    return true;
                }
            }
        }
    }
    return false;
}

function drawBlock(block, context, startX = 0, startY = 0) {
    context.fillStyle = block.color;
    for (let y = 0; y < block.shape.length; y++) {
        for (let x = 0; x < block.shape[y].length; x++) {
            if (block.shape[y][x]) {
                context.fillRect(
                    (startX + block.x + x) * BLOCK_SIZE,
                    (startY + block.y + y) * BLOCK_SIZE,
                    BLOCK_SIZE,
                    BLOCK_SIZE
                );
                // Optional: Draw a border for a cleaner look
                context.strokeStyle = '#000'; 
                context.strokeRect(
                    (startX + block.x + x) * BLOCK_SIZE,
                    (startY + block.y + y) * BLOCK_SIZE,
                    BLOCK_SIZE,
                    BLOCK_SIZE
                );
            }
        }
    }
}

function drawNextBlock() {
    nextCtx.fillStyle = '#111';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    if (!nextBlock) return;

    // Draw the block centered in the small canvas
    // Calculate a small offset to center 3x3 or 4x4 shapes in 80x80 canvas
    const offset = nextBlock.name === 'I' ? -10 : 10;
    const size = nextBlock.shape.length; 
    
    nextCtx.fillStyle = nextBlock.color;
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            if (nextBlock.shape[y][x]) {
                nextCtx.fillRect(
                    x * BLOCK_SIZE + offset,
                    y * BLOCK_SIZE + offset,
                    BLOCK_SIZE,
                    BLOCK_SIZE
                );
                nextCtx.strokeStyle = '#000';
                nextCtx.strokeRect(
                    x * BLOCK_SIZE + offset,
                    y * BLOCK_SIZE + offset,
                    BLOCK_SIZE,
                    BLOCK_SIZE
                );
            }
        }
    }
}

function drawBoard() {
    ctx.fillStyle = '#111'; // Clear the canvas
    ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

    // Draw the permanent blocks
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            if (board[y][x]) {
                ctx.fillStyle = board[y][x];
                ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
                ctx.strokeStyle = '#000';
                ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
            }
        }
    }

    // Draw the current moving block
    if (currentBlock) {
        drawBlock(currentBlock, ctx);
    }
}

function lockBlock() {
    // Merge the current block into the permanent board array
    for (let y = 0; y < currentBlock.shape.length; y++) {
        for (let x = 0; x < currentBlock.shape[y].length; x++) {
            if (currentBlock.shape[y][x]) {
                const boardX = currentBlock.x + x;
                const boardY = currentBlock.y + y;
                if (boardY >= 0) { // Only lock blocks that are fully visible
                    board[boardY][boardX] = currentBlock.color;
                }
            }
        }
    }
    
    checkLines();
    spawnBlock();
}

function checkLines() {
    let linesCleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
        // Check if the row is full (no '0' values)
        if (board[y].every(cell => cell !== 0)) {
            // Line is full: remove the line
            board.splice(y, 1);
            // Add a new empty line to the top
            board.unshift(Array(COLS).fill(0));
            y++; // Check the new row at the same index
            linesCleared++;
        }
    }
    if (linesCleared > 0) {
        updateScore(linesCleared);
    }
}

function updateScore(cleared) {
    // Scoring system (e.g., Nintendo/classic)
    const points = [0, 40, 100, 300, 1200]; // 0, 1, 2, 3, 4 lines
    score += points[cleared] * level;
    lines += cleared;

    // Check for level up
    const newLevel = Math.floor(lines / 10) + 1;
    if (newLevel > level) {
        level = newLevel;
        dropInterval = Math.max(50, dropInterval * 0.9); // Make it faster, minimum 50ms
        clearInterval(gameLoop);
        gameLoop = setInterval(drop, dropInterval);
    }

    scoreDisplay.textContent = score;
    linesDisplay.textContent = lines;
    levelDisplay.textContent = level;
}

function drop() {
    if (currentBlock) {
        if (!checkCollision(0, 1)) {
            currentBlock.y++; // Move down
        } else {
            lockBlock(); // Cannot move down, lock it
        }
    }
    drawBoard();
}

function hardDrop() {
    while (!checkCollision(0, 1)) {
        currentBlock.y++;
        score += 2; // Add bonus points for hard drop
    }
    scoreDisplay.textContent = score;
    lockBlock();
    drawBoard();
}

// --- Input Handling ---

function handleKey(event) {
    if (!isPlaying) return;

    let handled = false;
    const originalShape = currentBlock.shape;
    const originalX = currentBlock.x;
    
    switch (event.key) {
        case 'ArrowLeft':
        case 'a':
            if (!checkCollision(-1, 0)) currentBlock.x--;
            handled = true;
            break;
        case 'ArrowRight':
        case 'd':
            if (!checkCollision(1, 0)) currentBlock.x++;
            handled = true;
            break;
        case 'ArrowDown':
        case 's':
            if (!checkCollision(0, 1)) currentBlock.y++;
            score += 1; // Soft drop bonus point
            scoreDisplay.textContent = score;
            handled = true;
            break;
        case 'ArrowUp':
        case 'x':
            currentBlock.rotate();
            // Wall kick/tuck logic (simple check)
            if (checkCollision(0, 0)) {
                if (!checkCollision(1, 0)) {
                    currentBlock.x++;
                } else if (!checkCollision(-1, 0)) {
                    currentBlock.x--;
                } else {
                    currentBlock.shape = originalShape; // Revert rotation if no kick works
                }
            }
            handled = true;
            break;
        case ' ': // Spacebar for Hard Drop
            hardDrop();
            handled = true;
            break;
    }
    
    if (handled) {
        drawBoard();
        event.preventDefault(); // Prevent scrolling for spacebar/arrows
    }
}

// --- Game Control ---

function gameOver() {
    isPlaying = false;
    clearInterval(gameLoop);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, BOARD_HEIGHT / 2 - 20, BOARD_WIDTH, 40);
    ctx.fillStyle = '#FF0000';
    ctx.font = '20px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER!', BOARD_WIDTH / 2, BOARD_HEIGHT / 2 + 5);
}

function resetGame() {
    clearInterval(gameLoop);
    score = 0;
    lines = 0;
    level = 1;
    dropInterval = 1000;
    scoreDisplay.textContent = 0;
    linesDisplay.textContent = 0;
    levelDisplay.textContent = 1;
    nextBlock = null; // Clear next block
    initBoard();
    drawBoard();
    startGame();
}

function startGame() {
    if (isPlaying) return; // Prevent multiple starts
    initBoard();
    if (!spawnBlock()) return; // Spawn first block and check for instant game over

    isPlaying = true;
    
    // Start the game loop
    gameLoop = setInterval(drop, dropInterval);
}

// --- Event Listeners ---
document.addEventListener('keydown', handleKey);
restartBtn.addEventListener('click', resetGame);

// Initial setup on load
window.addEventListener('load', resetGame);