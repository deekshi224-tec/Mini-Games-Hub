// --- DOM Elements ---
const gridEl = document.getElementById('gameGrid');
const scoreEl = document.getElementById('score');
const timerEl = document.getElementById('timer');
// Assuming you have a wrapper around the grid for the overlay
const gameWrap = gridEl.parentNode; 

// --- Game Constants ---
const NUM_HOLES = 9;
const GAME_DURATION = 30; // seconds
const BOMB_CHANCE = 0.2; // 20% chance for a bomb to appear instead of a mole
const MIN_SPEED = 200; // Fastest mole pop interval

// --- Game State Variables ---
let score = 0;
let time = GAME_DURATION;
let timerId = null;
let popUpTimerId = null;
let lastHole = null;
let holes = []; 
let gameActive = false;
let highScore = parseInt(localStorage.getItem('whackAMoleHighScore') || 0);

// --- FEATURE: Mole Types ---
const MOLE_TYPES = {
    mole: { emoji: '🐹', points: 1, class: 'mole-regular' },
    bomb: { emoji: '💣', points: -5, class: 'mole-bomb' } // Penalty points
};
let currentMoleType = MOLE_TYPES.mole;


// --- FEATURE: Game Over/Start Overlay ---

const overlay = document.createElement('div');
const restartButton = document.createElement('button');

function setupOverlay() {
    overlay.id = 'gameOverlay';
    overlay.style.position = 'absolute';
    // Position over the grid
    overlay.style.top = '0'; 
    overlay.style.left = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.display = 'flex';
    overlay.style.flexDirection = 'column';
    overlay.style.justifyContent = 'center';
    overlay.style.alignItems = 'center';
    overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
    overlay.style.borderRadius = '8px';
    overlay.style.zIndex = '10';
    overlay.style.color = 'white';
    overlay.style.textAlign = 'center';

    restartButton.classList.add('btn');
    restartButton.textContent = 'START GAME';
    restartButton.style.marginTop = '20px';
    restartButton.addEventListener('click', startGame);

    overlay.innerHTML = `<h2 id="overlayTitle">Whack The Mole!</h2><p id="overlayScore">High Score: ${highScore}</p>`;
    overlay.appendChild(restartButton);

    // Append overlay to the wrapper/parent of the grid
    if (gameWrap) {
        gameWrap.style.position = 'relative'; // Ensure parent allows absolute positioning
        gameWrap.appendChild(overlay);
    }
}


// --- DOM Setup ---

function createHoles() {
    gridEl.innerHTML = ''; 
    for (let i = 0; i < NUM_HOLES; i++) {
        const hole = document.createElement('div');
        hole.classList.add('hole');
        hole.addEventListener('click', whack);

        const mole = document.createElement('div');
        mole.classList.add('mole');
        mole.textContent = MOLE_TYPES.mole.emoji; // Default mole emoji
        mole.dataset.type = 'mole'; 
        
        hole.appendChild(mole);
        gridEl.appendChild(hole);
    }
    holes = Array.from(gridEl.children);
}

// --- Game Logic ---

function randomTime(min, max) {
    // FEATURE: Difficulty scaling based on remaining time
    const difficultyMultiplier = 1 - (GAME_DURATION - time) / (GAME_DURATION * 1.5); // Starts at ~1, drops to ~0.3
    const adjustedMax = Math.max(MIN_SPEED, max * difficultyMultiplier);
    const adjustedMin = Math.max(MIN_SPEED / 2, min * difficultyMultiplier);
    
    return Math.round(Math.random() * (adjustedMax - adjustedMin) + adjustedMin);
}

function randomHole() {
    if (holes.length === 0) return null;
    
    const idx = Math.floor(Math.random() * holes.length);
    const hole = holes[idx];
    
    if (hole === lastHole) {
        return randomHole();
    }
    lastHole = hole;
    return hole;
}

function popUp() {
    const timeToStayUp = randomTime(500, 1500);
    const hole = randomHole();
    
    if (!hole || !gameActive) return; 

    // FEATURE: Determine if it's a regular mole or a bomb
    currentMoleType = Math.random() < BOMB_CHANCE ? MOLE_TYPES.bomb : MOLE_TYPES.mole;
    
    const moleEl = hole.querySelector('.mole');
    moleEl.textContent = currentMoleType.emoji;
    moleEl.dataset.type = currentMoleType.class;
    
    hole.classList.add('active');
    
    setTimeout(() => {
        hole.classList.remove('active');
        
        if (gameActive) {
            // Set the next pop-up time shorter than the previous one for faster transitions
            popUpTimerId = setTimeout(popUp, randomTime(200, 1000));
        }
    }, timeToStayUp);
}

function startGame() {
    // 1. Reset state
    score = 0;
    time = GAME_DURATION;
    gameActive = true;
    scoreEl.textContent = `Score: 0 | High: ${highScore}`;
    timerEl.textContent = `Time: ${time}s`;
    
    // 2. Clear any existing timers and hide overlay
    clearTimeout(popUpTimerId);
    clearInterval(timerId);
    overlay.style.display = 'none';

    // 3. Start timer display
    timerId = setInterval(() => {
        time--;
        timerEl.textContent = `Time: ${time}s`;
        
        if (time <= 0) {
            endGame();
        }
    }, 1000);

    // 4. Start mole popping
    popUp();
}

function endGame() {
    clearInterval(timerId);
    clearTimeout(popUpTimerId);
    gameActive = false;
    
    // FEATURE: Update and display high score
    let finalMessage = 'Game Over!';
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('whackAMoleHighScore', highScore);
        finalMessage = 'NEW HIGH SCORE!';
    }
    
    timerEl.textContent = 'Game Over! Final Score: ' + score;
    
    // Show overlay with game over results
    document.getElementById('overlayTitle').textContent = finalMessage;
    document.getElementById('overlayScore').innerHTML = `Final Score: <span style="color:var(--accent);">${score}</span> | High Score: ${highScore}`;
    restartButton.textContent = 'RESTART';
    overlay.style.display = 'flex';
}

function whack(e) {
    const hole = e.currentTarget;
    const moleEl = hole.querySelector('.mole');
    
    if (!hole.classList.contains('active') || !gameActive) return;
    
    const typeClass = moleEl.dataset.type;
    const points = typeClass === MOLE_TYPES.bomb.class ? MOLE_TYPES.bomb.points : MOLE_TYPES.mole.points;
    
    score += points;
    
    // Visual feedback for bomb hit
    if (points < 0) {
        scoreEl.style.color = '#FF5733'; // Briefly turn score red
        setTimeout(() => scoreEl.style.color = 'var(--text)', 200);
    }
    
    scoreEl.textContent = `Score: ${score} | High: ${highScore}`;
    
    // Remove 'active' status immediately to prevent double-whack
    hole.classList.remove('active');
}

// --- Initialization ---

window.addEventListener('load', () => {
    setupOverlay();
    createHoles();
    // Start game state will be shown via the overlay setup
    scoreEl.textContent = `Score: 0 | High: ${highScore}`;
});