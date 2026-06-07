/**
 * Main game logic for the Aim Trainer.
 * Uses shared utilities from utils.js to avoid code duplication.
 */

// Game state object (single source of truth)
const gameState = {
    score: 0,
    timeLeft: 30,
    gameStarted: false,
    targetCount: 0,
};

// Interval references
const intervals = {
    gameInterval: null,
    targetSpawnInterval: null,
};

// DOM element references
const elements = {
    gameContainer: document.getElementById('game-container'),
    scoreDisplay: document.getElementById('score'),
    timeDisplay: document.getElementById('time'),
    startButton: document.getElementById('startButton'),
    resetButton: document.getElementById('resetButton'),
    gameOverlay: document.getElementById('game-overlay'),
    messageBox: document.getElementById('message-box'),
};

/**
 * Spawns a new target at a random position within the game container.
 */
function spawnTarget() {
    if (!gameState.gameStarted || gameState.targetCount >= 10) return;

    const target = createTargetElement(elements.gameContainer);

    target.addEventListener('click', (event) => {
        event.stopPropagation();
        gameState.score++;
        elements.scoreDisplay.textContent = gameState.score;
        gameState.targetCount--;
        target.remove();
        if (gameState.gameStarted) spawnTarget();
    });

    // Remove target after a short delay if not clicked
    setTimeout(() => {
        if (target.parentNode) {
            gameState.targetCount--;
            target.remove();
        }
    }, 1500);

    elements.gameContainer.appendChild(target);
    gameState.targetCount++;
}

/**
 * Updates the game timer and ends the game when time runs out.
 */
function updateTimer() {
    gameState.timeLeft--;
    elements.timeDisplay.textContent = gameState.timeLeft;

    if (gameState.timeLeft <= 0) {
        endGame();
    }
}

/**
 * Starts the game by initializing state, hiding overlay, and setting intervals.
 */
function startGame() {
    resetGameState(gameState);
    gameState.gameStarted = true;
    updateDisplays(gameState, elements);

    elements.gameOverlay.classList.add('hidden');
    elements.resetButton.classList.remove('hidden');

    clearAllTargets();

    intervals.gameInterval = setInterval(updateTimer, 1000);
    intervals.targetSpawnInterval = setInterval(spawnTarget, 700);

    // Spawn initial targets immediately
    for (let i = 0; i < 3; i++) {
        spawnTarget();
    }
}

/**
 * Ends the game, clears intervals, and displays final score.
 */
function endGame() {
    gameState.gameStarted = false;
    clearGameIntervals(intervals);
    clearAllTargets();
    gameState.targetCount = 0;

    showMessage(elements.messageBox, `Game Over! Your final score: ${gameState.score} points!`, 5000);
    elements.gameOverlay.classList.remove('hidden');
    elements.startButton.textContent = 'Play Again';
}

/**
 * Resets the game to its initial state, ready for a new game.
 */
function resetGame() {
    clearGameIntervals(intervals);
    resetGameState(gameState);
    updateDisplays(gameState, elements);
    clearAllTargets();

    elements.gameOverlay.classList.remove('hidden');
    elements.startButton.textContent = 'Start Game';
    elements.resetButton.classList.add('hidden');
}

// Event Listeners
elements.startButton.addEventListener('click', startGame);
elements.resetButton.addEventListener('click', resetGame);

// Clicking on the container (miss) shows feedback
elements.gameContainer.addEventListener('click', () => {
    if (gameState.gameStarted) {
        showMessage(elements.messageBox, "Miss!", 500);
    }
});

// Ensure the game is responsive by adjusting target positions on resize
window.addEventListener('resize', () => {
    // Future enhancement: reposition existing targets on resize
});
