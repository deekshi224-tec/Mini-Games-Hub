// Game Helper - Universal score saving for all games
// Include this in your game HTML: <script src="game-helper.js"></script>

/**
 * Save game score to database
 * @param {string} gameName - Name of the game (snake, tetris, memory, etc.)
 * @param {number} score - The score to save
 * @returns {Promise<boolean>} - True if saved successfully
 */
async function saveGameScore(gameName, score) {
    // Validate inputs
    if (!gameName || typeof gameName !== 'string') {
        console.error('Invalid game name:', gameName);
        return false;
    }

    if (typeof score !== 'number' || isNaN(score) || score < 0) {
        console.error('Invalid score:', score);
        return false;
    }

    // Don't save zero scores
    if (score === 0) {
        console.log('Score is 0, not saving to database');
        return false;
    }

    // Check if MG (Mini Games) API is available
    if (typeof window.MG === 'undefined') {
        console.warn('MG API not available, score not saved to database');
        return false;
    }

    if (typeof window.MG.saveScore !== 'function') {
        console.warn('MG.saveScore function not available');
        return false;
    }

    try {
        console.log(`Saving ${gameName} score: ${score}`);
        await window.MG.saveScore(gameName, score);
        console.log(`✅ Score saved successfully: ${gameName} - ${score}`);
        return true;
    } catch (error) {
        console.error(`❌ Error saving ${gameName} score:`, error);
        return false;
    }
}

/**
 * Get high scores from database
 * @param {string} gameName - Name of the game
 * @returns {Promise<Array>} - Array of high scores
 */
async function getGameHighScores(gameName) {
    if (typeof window.MG === 'undefined' || typeof window.MG.getScores !== 'function') {
        console.warn('MG API not available for getting scores');
        return [];
    }

    try {
        const scores = await window.MG.getScores(gameName);
        return scores || [];
    } catch (error) {
        console.error(`Error getting ${gameName} scores:`, error);
        return [];
    }
}

/**
 * Display game over message and save score
 * @param {string} gameName - Name of the game
 * @param {number} score - Final score
 * @param {HTMLElement} element - Element to display message in
 */
async function handleGameOver(gameName, score, element) {
    // Save score to database
    const saved = await saveGameScore(gameName, score);
    
    // Show message
    if (element) {
        let message = `GAME OVER<br>Final Score: ${score}`;
        if (saved) {
            message += '<br><small style="color: #00ff00;">✓ Score saved!</small>';
        }
        element.innerHTML = message;
    }
    
    return saved;
}

// Make functions available globally
window.GameHelper = {
    saveScore: saveGameScore,
    getHighScores: getGameHighScores,
    handleGameOver: handleGameOver
};

console.log('✅ Game Helper loaded');
