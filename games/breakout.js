const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startBtn = document.getElementById('startBtn');
const scoreDisplay = document.getElementById('scoreDisplay');
const livesDisplay = document.getElementById('livesDisplay');
const levelDisplay = document.getElementById('levelDisplay');
const statusEl = document.getElementById('status');

// --- Game Constants ---
const PADDLE_HEIGHT = 10;
const PADDLE_WIDTH = 75;
const BALL_RADIUS = 5;
const BRICK_ROW_COUNT = 5;
const BRICK_COL_COUNT = 8;
const BRICK_WIDTH = 75;
const BRICK_HEIGHT = 15;
const BRICK_PADDING = 10;
const BRICK_OFFSET_TOP = 30;
const BRICK_OFFSET_LEFT = 30;

// --- Game State ---
let score = 0;
let lives = 3;
let level = 1;
let isGameRunning = false;
let isBallLaunched = false;

let paddle = { x: (canvas.width - PADDLE_WIDTH) / 2, width: PADDLE_WIDTH };
let ball = { x: canvas.width / 2, y: canvas.height - 30, vx: 0, vy: 0 };
let bricks = [];
let powerUps = []; // Array to hold falling power-up objects

// --- Power-Up Constants ---
const POWERUP_TYPES = ['WIDE', 'SLOW', 'MULTI']; 
const POWERUP_SIZE = 15;
const POWERUP_SPEED = 2;

// --- Initialization ---

function initBricks() {
    bricks = [];
    for (let r = 0; r < BRICK_ROW_COUNT; r++) {
        bricks[r] = [];
        for (let c = 0; c < BRICK_COL_COUNT; c++) {
            // Calculate brick position and color based on row
            const colorIndex = r % 3; // Use 3 colors for visual variety
            bricks[r][c] = {
                x: c * (BRICK_WIDTH + BRICK_PADDING) + BRICK_OFFSET_LEFT,
                y: r * (BRICK_HEIGHT + BRICK_PADDING) + BRICK_OFFSET_TOP,
                status: 1, // 1: alive, 0: destroyed
                color: ['#FF6347', '#4682B4', '#3CB371'][colorIndex]
            };
        }
    }
}

function resetBall() {
    ball.x = paddle.x + paddle.width / 2;
    ball.y = canvas.height - 30;
    ball.vx = 0;
    ball.vy = 0;
    isBallLaunched = false;
    paddle.width = PADDLE_WIDTH; // Reset paddle size
}

function startGame() {
    if (isGameRunning) return;
    score = 0;
    lives = 3;
    level = 1;
    initBricks();
    resetBall();
    updateUI();
    isGameRunning = true;
    statusEl.textContent = 'Game started! Press START button or SPACE to launch the ball.';
    gameLoop();
}

function launchBall() {
    if (!isBallLaunched) {
        // Launch ball diagonally
        ball.vx = 3 * (Math.random() > 0.5 ? 1 : -1); // Random horizontal direction
        ball.vy = -3;
        isBallLaunched = true;
    }
}

// --- Drawing Functions ---

function drawBall() {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.closePath();
}

function drawPaddle() {
    ctx.beginPath();
    ctx.rect(paddle.x, canvas.height - PADDLE_HEIGHT, paddle.width, PADDLE_HEIGHT);
    ctx.fillStyle = '#00CED1';
    ctx.fill();
    ctx.closePath();
}

function drawBricks() {
    for (let r = 0; r < BRICK_ROW_COUNT; r++) {
        for (let c = 0; c < BRICK_COL_COUNT; c++) {
            const brick = bricks[r][c];
            if (brick.status === 1) {
                ctx.beginPath();
                ctx.rect(brick.x, brick.y, BRICK_WIDTH, BRICK_HEIGHT);
                ctx.fillStyle = brick.color;
                ctx.fill();
                ctx.closePath();
            }
        }
    }
}

function drawPowerUps() {
    powerUps.forEach(p => {
        ctx.beginPath();
        ctx.rect(p.x, p.y, POWERUP_SIZE, POWERUP_SIZE);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.fillStyle = '#FFF';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(p.type[0], p.x + POWERUP_SIZE / 2, p.y + POWERUP_SIZE / 2 + 3);
        ctx.closePath();
    });
}

// --- Collision Logic ---

function checkWallCollision() {
    // Left/Right Walls
    if (ball.x + ball.vx > canvas.width - BALL_RADIUS || ball.x + ball.vx < BALL_RADIUS) {
        ball.vx = -ball.vx;
    }
    // Top Wall
    if (ball.y + ball.vy < BALL_RADIUS) {
        ball.vy = -ball.vy;
    }
    // Bottom: Lose a life
    if (ball.y + ball.vy > canvas.height - BALL_RADIUS) {
        lives--;
        updateUI();
        if (lives === 0) {
            gameOver(false);
        } else {
            resetBall();
        }
    }
}

function checkPaddleCollision() {
    const paddleBottom = canvas.height - PADDLE_HEIGHT;
    const paddleTop = canvas.height - PADDLE_HEIGHT - BALL_RADIUS;
    
    // Check if ball is hitting the paddle area from above
    if (ball.y + BALL_RADIUS > paddleBottom || ball.y < paddleTop) return; 
    
    // Check horizontal bounds
    if (ball.x > paddle.x && ball.x < paddle.x + paddle.width) {
        // Reverse vertical velocity
        ball.vy = -ball.vy; 
        
        // Calculate deflection based on where the ball hit the paddle (EXTRA FEATURE)
        const hitPoint = ball.x - (paddle.x + paddle.width / 2); // -ve left, +ve right
        const maxDeflection = 4; // Max velocity change
        ball.vx = hitPoint * (maxDeflection / (paddle.width / 2));
    }
}

function checkBrickCollision() {
    for (let r = 0; r < BRICK_ROW_COUNT; r++) {
        for (let c = 0; c < BRICK_COL_COUNT; c++) {
            const brick = bricks[r][c];
            if (brick.status === 1) {
                // AABB Check
                if (ball.x + BALL_RADIUS > brick.x &&
                    ball.x - BALL_RADIUS < brick.x + BRICK_WIDTH &&
                    ball.y + BALL_RADIUS > brick.y &&
                    ball.y - BALL_RADIUS < brick.y + BRICK_HEIGHT) {

                    // *** ADVANCED COLLISION RESOLUTION ***
                    // 1. Determine which axis was hit (Vertical/Horizontal)
                    const prevBallX = ball.x - ball.vx;
                    const prevBallY = ball.y - ball.vy;

                    // If previously outside vertical bounds, it was a side hit (vX change)
                    if (prevBallY + BALL_RADIUS <= brick.y || prevBallY - BALL_RADIUS >= brick.y + BRICK_HEIGHT) {
                        ball.vy = -ball.vy;
                    } 
                    // If previously outside horizontal bounds, it was a top/bottom hit (vY change)
                    else { 
                        ball.vx = -ball.vx;
                    }
                    
                    // 2. Destroy the brick and update score
                    brick.status = 0;
                    score += 10;
                    updateUI();
                    
                    // 3. Drop Power-Up (EXTRA FEATURE)
                    if (Math.random() < 0.2) { // 20% chance to drop
                        spawnPowerUp(brick.x + BRICK_WIDTH / 2, brick.y + BRICK_HEIGHT);
                    }
                    
                    checkWinCondition();
                    return; // Only one collision per frame is simpler
                }
            }
        }
    }
}

// --- Power-Up System ---

function spawnPowerUp(x, y) {
    const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    const color = { 'WIDE': '#00FF00', 'SLOW': '#FFA500', 'MULTI': '#FF00FF' }[type];

    powerUps.push({
        x: x - POWERUP_SIZE / 2,
        y: y,
        type: type,
        color: color,
        dy: POWERUP_SPEED
    });
}

function updatePowerUps() {
    powerUps.forEach((p, index) => {
        p.y += p.dy;

        // Check collision with paddle
        if (p.y + POWERUP_SIZE > canvas.height - PADDLE_HEIGHT &&
            p.y < canvas.height &&
            p.x + POWERUP_SIZE > paddle.x &&
            p.x < paddle.x + paddle.width) {
            
            // Apply effect
            applyPowerUp(p.type);
            powerUps.splice(index, 1); // Remove power-up
        } 
        // Remove if off screen
        else if (p.y > canvas.height) {
            powerUps.splice(index, 1);
        }
    });
}

function applyPowerUp(type) {
    statusEl.textContent = `Power-Up Activated: ${type}!`;
    switch (type) {
        case 'WIDE':
            paddle.width = Math.min(canvas.width, paddle.width + 30); // Max width of canvas
            break;
        case 'SLOW':
            ball.vy = ball.vy * 0.7;
            ball.vx = ball.vx * 0.7;
            break;
        // The MULTI power-up would involve spawning new balls (more complex, but possible)
    }
}

// --- Game Flow ---

function updateGame() {
    if (!isGameRunning) return;
    
    if (isBallLaunched) {
        checkWallCollision();
        checkPaddleCollision();
        checkBrickCollision();
        
        // Update ball position
        ball.x += ball.vx;
        ball.y += ball.vy;
    } else {
        // Ball is stuck to paddle before launch
        ball.x = paddle.x + paddle.width / 2;
    }
    
    updatePowerUps();
}

function checkWinCondition() {
    let allCleared = true;
    for (let r = 0; r < BRICK_ROW_COUNT; r++) {
        for (let c = 0; c < BRICK_COL_COUNT; c++) {
            if (bricks[r][c].status === 1) {
                allCleared = false;
                break;
            }
        }
        if (!allCleared) break;
    }
    
    if (allCleared) {
        gameOver(true);
    }
}

function gameOver(didWin) {
    isGameRunning = false;
    isBallLaunched = false;
    if (didWin) {
        statusEl.textContent = `Level ${level} Cleared! Preparing Level ${level + 1}...`;
        level++;
        setTimeout(() => {
            initBricks();
            resetBall();
            updateUI();
            isGameRunning = true;
            statusEl.textContent = 'Level loaded. Launch ball!';
            gameLoop();
        }, 2000);
    } else {
        statusEl.textContent = `Game Over! Final Score: ${score}.`;
        window.MG && window.MG.saveScore('breakout', score);
    }
}

function updateUI() {
    scoreDisplay.textContent = score;
    livesDisplay.textContent = lives;
    levelDisplay.textContent = level;
}

// --- Main Loop ---

function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (isGameRunning) {
        updateGame();
    }
    
    drawBricks();
    drawBall();
    drawPaddle();
    drawPowerUps();
    
    if (isGameRunning) {
        requestAnimationFrame(gameLoop);
    }
}

// --- Event Handlers ---

// Paddle movement via mouse
canvas.addEventListener('mousemove', e => {
    const relativeX = e.clientX - canvas.offsetLeft;
    if (relativeX > 0 && relativeX < canvas.width) {
        paddle.x = relativeX - paddle.width / 2;
    }
});

// Paddle movement via keys
document.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'd') {
        paddle.x = Math.min(canvas.width - paddle.width, paddle.x + 7);
    } else if (e.key === 'ArrowLeft' || e.key === 'a') {
        paddle.x = Math.max(0, paddle.x - 7);
    } else if (e.key === ' ' || e.key === 'Enter') {
        launchBall();
    }
});

startBtn.addEventListener('click', launchBall);

// Initial setup
startGame();