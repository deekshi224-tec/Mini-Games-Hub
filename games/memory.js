// --- Game Data ---
const cardSymbols = [
    '⭐', '🚀', '🌌', '🪐', '💫', '☄️', '🌑', '👽' // 8 unique symbols for 16 cards
];
const CARD_COUNT = 16;
const PAIR_COUNT = cardSymbols.length;

// --- DOM Elements ---
const gameGrid = document.getElementById('gameGrid');
const scoreboard = document.getElementById('scoreboard');
const statusDisplay = document.getElementById('status');
const restartBtn = document.getElementById('restartBtn');

// --- Game State Variables ---
let cards = [];
let hasFlippedCard = false;
let lockBoard = false;
let firstCard = null;
let secondCard = null;
let matchedPairs = 0;
let moves = 0;
let gameActive = false;

// --- Initialization and Setup ---

function createCards() {
    // 1. Duplicate and combine symbols
    let gameSymbols = [...cardSymbols, ...cardSymbols];
    
    // 2. Shuffle the symbols randomly
    gameSymbols.sort(() => 0.5 - Math.random());
    
    // 3. Clear existing grid and cards array
    gameGrid.innerHTML = '';
    cards = [];

    // 4. Create DOM elements
    gameSymbols.forEach((symbol, index) => {
        const cardElement = document.createElement('div');
        cardElement.classList.add('card');
        cardElement.dataset.symbol = symbol; // Store the matching value
        
        const inner = document.createElement('div');
        inner.classList.add('card-inner');

        const front = document.createElement('div');
        front.classList.add('card-front');
        front.textContent = '?'; // Symbol for the card back (unflipped)

        const back = document.createElement('div');
        back.classList.add('card-back');
        back.textContent = symbol; // The actual content of the card
        
        inner.appendChild(back);
        inner.appendChild(front); // Keep front facing up (default state)
        cardElement.appendChild(inner);

        cardElement.addEventListener('click', flipCard);
        gameGrid.appendChild(cardElement);
        cards.push(cardElement);
    });
}

function updateScoreboard() {
    scoreboard.textContent = `Moves: ${moves}`;
}

function updateStatus(message) {
    statusDisplay.textContent = message;
}

function startGame() {
    // Reset state
    [hasFlippedCard, lockBoard] = [false, false];
    [firstCard, secondCard] = [null, null];
    [matchedPairs, moves] = [0, 0];
    gameActive = true;
    
    // Re-create and re-shuffle the board
    createCards();
    updateScoreboard();
    updateStatus('Find all the matching pairs!');
}

// --- Game Logic ---

function flipCard() {
    // 1. Check if the game is active, board is locked, or card is already matched/flipped
    if (!gameActive || lockBoard || this.classList.contains('matched') || this === firstCard) return;

    this.classList.add('flipped');

    if (!hasFlippedCard) {
        // This is the first card flipped
        hasFlippedCard = true;
        firstCard = this;
        return;
    }

    // This is the second card flipped
    secondCard = this;
    moves++;
    updateScoreboard();
    
    checkForMatch();
}

function checkForMatch() {
    let isMatch = firstCard.dataset.symbol === secondCard.dataset.symbol;

    isMatch ? disableCards() : unflipCards();
}

function disableCards() {
    // It's a match! Mark them as matched.
    firstCard.classList.add('matched');
    secondCard.classList.add('matched');
    
    matchedPairs++;
    updateStatus(`Match found! ${matchedPairs}/${PAIR_COUNT}`);
    
    resetBoard();
    
    if (matchedPairs === PAIR_COUNT) {
        // Game is won!
        gameActive = false;
        setTimeout(() => updateStatus(`🎉 YOU WIN! Total moves: ${moves}`), 500);
    }
}

function unflipCards() {
    lockBoard = true; // Lock the board while cards flip back

    setTimeout(() => {
        // No match, flip the cards back over
        firstCard.classList.remove('flipped');
        secondCard.classList.remove('flipped');
        
        updateStatus('No match, try again!');
        resetBoard();
    }, 1000); // Wait 1 second (matches the CSS transition)
}

function resetBoard() {
    // Reset the turn state variables
    [hasFlippedCard, lockBoard] = [false, false];
    [firstCard, secondCard] = [null, null];
}

// --- Event Listeners ---
restartBtn.addEventListener('click', startGame);

// --- Initial Call ---

window.addEventListener('load', () => {
    // Initial text before the first game starts
    updateStatus('Click "Start Game" or restart to begin!');
    updateScoreboard();
    
    // Start the game for the first time
    startGame(); 
});