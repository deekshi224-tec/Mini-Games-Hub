// --- DOM Elements ---
const canvas = document.getElementById('snake');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('snakeScore');
const gameWrap = document.querySelector('.game-wrap'); 

// --- Game Setup and Constants ---
const TILE_SIZE = 20;
const BOARD_SIZE = canvas.width / TILE_SIZE; // 20 tiles
const INITIAL_SPEED = 150; // Starting speed in ms (slowest)
let gameLoop;

// --- Game State Variables ---
let snake = [];
let food = {};
let dx = 0;
let dy = 0;
let gameSpeed = INITIAL_SPEED;
let score = 0;
let changingDirection = false;
let gameActive = false;
let highScore = parseInt(localStorage.getItem('snakeHighScore') || 0);

// --- FEATURE: Mode Control (Wall Wrapping) ---
let wallsEnabled = true; // Hard Mode (Default)

// --- DOM Creation for UI Elements ---

// 1. Create a container for extra UI controls (below the canvas)
const uiContainer = document.createElement('div');
uiContainer.style.display = 'flex';
uiContainer.style.justifyContent = 'space-between';
uiContainer.style.alignItems = 'center';
uiContainer.style.width = `${canvas.width}px`;
uiContainer.style.marginTop = '10px';

// 2. Create the Walls Toggle
const toggleLabel = document.createElement('label');
toggleLabel.style.color = 'var(--muted)';
toggleLabel.innerHTML = 'Walls: <span id="wallsModeText" style="color:#FF0000; font-weight:bold;">HARD</span>';

const toggleSwitch = document.createElement('input');
toggleSwitch.type = 'checkbox';
toggleSwitch.checked = wallsEnabled;
toggleSwitch.style.marginLeft = '5px';
toggleSwitch.addEventListener('change', () => {
    wallsEnabled = toggleSwitch.checked;
    document.getElementById('wallsModeText').textContent = wallsEnabled ? 'HARD' : 'EASY';
    document.getElementById('wallsModeText').style.color = wallsEnabled ? '#FF0000' : '#00FF00';
    // Restart game to apply new setting immediately
    if (!gameActive) {
        // If not playing, just update the display
        initGame(false);
    } else {
        // If playing, force a restart
        initGame(true);
    }
});
toggleLabel.prepend(toggleSwitch); // Put the switch before the label text

// 3. Create the High Score & Speed Display
const extraStats = document.createElement('div');
extraStats.style.textAlign = 'right';
extraStats.innerHTML = `
    <div id="highScoreDisplay" style="color:#00FFFF; font-size:1.1em;">High: ${highScore}</div>
    <div id="speedDisplay" style="color:yellow; font-size:0.9em;">Speed: 1</div>
`;

uiContainer.appendChild(toggleLabel);
uiContainer.appendChild(extraStats);

// Insert the new container into the DOM
const canvasElement = document.getElementById('snake');
if (canvasElement && canvasElement.parentNode) {
    canvasElement.parentNode.insertBefore(uiContainer, canvasElement.nextSibling);
}

// 4. Game Over/Retry Overlay (re-using the structure from the last response)
const overlay = document.createElement('div');
overlay.id = 'gameOverlay';
overlay.style.position = 'absolute';
overlay.style.top = `${canvas.offsetTop}px`; 
overlay.style.left = `${canvas.offsetLeft}px`;
overlay.style.width = `${canvas.width}px`;
overlay.style.height = `${canvas.height}px`;
overlay.style.display = 'none';
overlay.style.flexDirection = 'column';
overlay.style.justifyContent = 'center';
overlay.style.alignItems = 'center';
overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
overlay.style.borderRadius = '8px';
overlay.style.zIndex = '10';
overlay.style.color = 'white';
overlay.style.textAlign = 'center';
overlay.style.fontSize = '1.5rem';

const overlayText = document.createElement('p');
overlayText.innerHTML = 'GAME OVER<br>Final Score: 0';
overlayText.style.marginBottom = '20px';
overlayText.style.fontWeight = 'bold';

const retryButton = document.createElement('button');
retryButton.classList.add('btn');
retryButton.textContent = 'RETRY';
retryButton.style.padding = '10px 25px';

overlay.appendChild(overlayText);
overlay.appendChild(retryButton);

if (canvas.parentNode) {
    canvas.parentNode.style.position = 'relative'; 
    canvas.parentNode.appendChild(overlay);
}

retryButton.addEventListener('click', () => initGame(true));


// --- Utility Functions ---

function placeFood() {
    let newFoodX, newFoodY;
    do {
        newFoodX = Math.floor(Math.random() * BOARD_SIZE);
        newFoodY = Math.floor(Math.random() * BOARD_SIZE);
    } while (snake.some(segment => segment.x === newFoodX && segment.y === newFoodY));
    food = { x: newFoodX, y: newFoodY };
}

function updateScore() {
    scoreDisplay.textContent = `Score: ${score}`;
    
    // FEATURE: Update High Score
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
        document.getElementById('highScoreDisplay').textContent = `High: ${highScore}`;
    }
}

function updateSpeedDisplay() {
    // Calculate a simple level based on speed (higher speed = higher level)
    const levelCalc = Math.floor((INITIAL_SPEED - gameSpeed) / 10) + 1;
    document.getElementById('speedDisplay').textContent = `Speed: ${levelCalc}`;
}


// --- Drawing Functions ---

function clearCanvas() {
    ctx.fillStyle = '#071827';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawTile(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    ctx.strokeStyle = '#000';
    ctx.strokeRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
}

function drawSnake() {
    snake.forEach((segment, index) => {
        const color = index === 0 ? '#00FF00' : '#00CC00';
        drawTile(segment.x, segment.y, color);
    });
}

function drawFood() {
    drawTile(food.x, food.y, '#FF0000');
}

// --- Game Logic ---

function advanceSnake() {
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };
    snake.unshift(head);

    const didEatFood = head.x === food.x && head.y === food.y;

    if (didEatFood) {
        score += 10;
        updateScore();
        placeFood();
        
        // FEATURE: Progressive Speed Increase
        if (gameSpeed > 50) {
             gameSpeed = Math.max(50, gameSpeed * 0.96); // Speed up by 4%
            clearInterval(gameLoop);
            gameLoop = setInterval(main, gameSpeed);
            updateSpeedDisplay();
        }
    } else {
        snake.pop();
    }
}

function checkCollision() {
    const head = snake[0];

    // 1. Wall Collision: Varies based on 'wallsEnabled'
    if (wallsEnabled) {
        // HARD MODE: Walls kill you
        if (head.x < 0 || head.x >= BOARD_SIZE || head.y < 0 || head.y >= BOARD_SIZE) {
            return true;
        }
    } else {
        // EASY MODE: Walls wrap around
        if (head.x < 0) head.x = BOARD_SIZE - 1;
        if (head.x >= BOARD_SIZE) head.x = 0;
        if (head.y < 0) head.y = BOARD_SIZE - 1;
        if (head.y >= BOARD_SIZE) head.y = 0;
    }

    // 2. Self Collision: Check if the head hits the body
    for (let i = 1; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            return true;
        }
    }

    return false;
}

// Save score to database
async function saveScoreToDB() {
    if (score > 0 && typeof window.MG !== 'undefined' && typeof window.MG.saveScore === 'function') {
        try {
            await window.MG.saveScore('snake', score);
            console.log('Score saved to database:', score);
        } catch (error) {
            console.error('Error saving score:', error);
        }
    }
}

function gameOver() {
    gameActive = false;
    clearInterval(gameLoop);
    
    // Save score to database
    saveScoreToDB();
    
    // Show the Retry Overlay
    overlayText.innerHTML = `GAME OVER<br>Final Score: <span style="color:#00FFFF; font-size: 1.5em;">${score}</span>`;
    retryButton.textContent = 'RETRY';
    overlay.style.display = 'flex';
}

// --- Main Game Loop ---

function main() {
    if (checkCollision()) {
        gameOver();
        return;
    }

    changingDirection = false;
    clearCanvas();
    drawFood();
    advanceSnake();
    drawSnake();
}

// --- Input Handling ---

function changeDirection(event) {
    const key = event.key.toLowerCase();
    
    if (!gameActive && key.match(/arrow|a|s|d|w/)) {
        if (overlay.style.display === 'flex') {
             initGame(true); // Start the game if a key is pressed while the retry screen is up
        }
        return;
    }

    if (!gameActive || changingDirection) return;
    changingDirection = true;

    const LEFT = ['arrowleft', 'a'];
    const RIGHT = ['arrowright', 'd'];
    const UP = ['arrowup', 'w'];
    const DOWN = ['arrowdown', 's'];

    const goingUp = dy === -1;
    const goingDown = dy === 1;
    const goingRight = dx === 1;
    const goingLeft = dx === -1;

    // Prevent turning back on yourself
    if (LEFT.includes(key) && !goingRight) {
        dx = -1;
        dy = 0;
    } else if (RIGHT.includes(key) && !goingLeft) {
        dx = 1;
        dy = 0;
    } else if (UP.includes(key) && !goingDown) {
        dx = 0;
        dy = -1;
    } else if (DOWN.includes(key) && !goingUp) {
        dx = 0;
        dy = 1;
    }
}

// --- Initialization ---

function initGame(startLoop = false) {
    // Reset all game state
    snake = [{ x: 10, y: 10 }];
    dx = 1; // Start moving right
    dy = 0;
    score = 0;
    gameSpeed = INITIAL_SPEED;
    gameActive = startLoop; // Only set active if we are starting the loop
    
    // Hide the overlay
    overlay.style.display = 'none';
    
    updateScore();
    updateSpeedDisplay();
    placeFood();
    
    clearCanvas(); 
    drawSnake();
    
    if (gameLoop) clearInterval(gameLoop);
    
    if (startLoop) {
        gameLoop = setInterval(main, gameSpeed);
    }
}

// --- Initial Setup on Load ---
window.addEventListener('load', () => {
    document.addEventListener('keydown', changeDirection);
    
    // Initial display: Show START button
    clearCanvas();
    overlayText.innerHTML = 'Press **START** or any **direction key** to play!';
    retryButton.textContent = 'START GAME';
    overlay.style.display = 'flex';
    
    // Initialize score/high score display
    updateScore();
    updateSpeedDisplay();
});