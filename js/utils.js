/**
 * Shared utility functions for the Aim Trainer game.
 * Centralizes common operations to eliminate code duplication.
 */

/**
 * Removes all target elements from the game container.
 */
function clearAllTargets() {
    document.querySelectorAll('.target').forEach(target => target.remove());
}

/**
 * Clears both the game timer and target spawn intervals.
 * @param {object} intervals - Object containing gameInterval and targetSpawnInterval references.
 * @returns {object} The intervals object with cleared references.
 */
function clearGameIntervals(intervals) {
    clearInterval(intervals.gameInterval);
    clearInterval(intervals.targetSpawnInterval);
    intervals.gameInterval = null;
    intervals.targetSpawnInterval = null;
    return intervals;
}

/**
 * Resets all game state variables to their initial values.
 * @param {object} state - The game state object.
 * @returns {object} The reset state object.
 */
function resetGameState(state) {
    state.score = 0;
    state.timeLeft = 30;
    state.gameStarted = false;
    state.targetCount = 0;
    return state;
}

/**
 * Updates the score and time display elements with current state values.
 * @param {object} state - The game state object with score and timeLeft.
 * @param {object} elements - Object containing scoreDisplay and timeDisplay DOM refs.
 */
function updateDisplays(state, elements) {
    elements.scoreDisplay.textContent = state.score;
    elements.timeDisplay.textContent = state.timeLeft;
}

/**
 * Displays a message in a transient overlay box.
 * @param {HTMLElement} messageBox - The message box DOM element.
 * @param {string} message - The message to display.
 * @param {number} duration - How long the message should be visible in milliseconds.
 */
function showMessage(messageBox, message, duration = 2000) {
    messageBox.textContent = message;
    messageBox.style.display = 'block';
    setTimeout(() => {
        messageBox.style.display = 'none';
    }, duration);
}

/**
 * Creates a target element with randomized position within the container.
 * @param {HTMLElement} container - The game container element.
 * @param {number} size - The target size in pixels.
 * @returns {HTMLElement} The created target element.
 */
function createTargetElement(container, size = 50) {
    const target = document.createElement('div');
    target.classList.add('target');
    target.textContent = '🎯';
    target.style.width = `${size}px`;
    target.style.height = `${size}px`;
    target.style.fontSize = '1.5rem';

    const containerWidth = container.offsetWidth;
    const containerHeight = container.offsetHeight;

    const randomX = Math.floor(Math.random() * (containerWidth - size));
    const randomY = Math.floor(Math.random() * (containerHeight - size));

    target.style.left = `${randomX}px`;
    target.style.top = `${randomY}px`;

    return target;
}
