/**
 * Aim Trainer – game logic module.
 *
 * Every function in this file is pure-ish logic that reads / writes the shared
 * `state` object and manipulates the DOM elements passed in via `elements`.
 * Extracting them here makes the logic unit-testable with jsdom.
 */

const GAME_DURATION = 30; // seconds
const MAX_TARGETS = 10;
const TARGET_LIFETIME = 1500; // ms
const TARGET_SPAWN_INTERVAL = 700; // ms

/** Shared mutable game state. */
const state = {
  score: 0,
  timeLeft: GAME_DURATION,
  gameStarted: false,
  targetCount: 0,
  gameInterval: null,
  targetSpawnInterval: null,
};

/**
 * Returns references to required DOM elements.
 * Throws if any element is missing.
 */
function getElements(doc) {
  const ids = [
    'game-container',
    'score',
    'time',
    'startButton',
    'resetButton',
    'game-overlay',
    'message-box',
  ];
  const elements = {};
  for (const id of ids) {
    const key = id.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    const el = doc.getElementById(id);
    if (!el) throw new Error(`Missing element #${id}`);
    elements[key] = el;
  }
  return elements;
}

/**
 * Shows a transient message box.
 */
function showMessageBox(elements, message, duration = 2000) {
  const box = elements.messageBox;
  box.textContent = message;
  box.style.display = 'block';
  const timerId = setTimeout(() => {
    box.style.display = 'none';
  }, duration);
  return timerId;
}

/**
 * Spawns a single target inside the game container.
 * Returns the created element (or null if spawn was suppressed).
 */
function spawnTarget(elements) {
  if (!state.gameStarted || state.targetCount >= MAX_TARGETS) return null;

  const doc = elements.gameContainer.ownerDocument;
  const target = doc.createElement('div');
  target.classList.add('target');
  target.textContent = '🎯';
  target.style.width = '50px';
  target.style.height = '50px';
  target.style.fontSize = '1.5rem';

  const containerWidth = elements.gameContainer.offsetWidth || 800;
  const containerHeight = elements.gameContainer.offsetHeight || 600;
  const targetSize = 50;

  const randomX = Math.floor(Math.random() * (containerWidth - targetSize));
  const randomY = Math.floor(Math.random() * (containerHeight - targetSize));
  target.style.left = `${randomX}px`;
  target.style.top = `${randomY}px`;

  target.addEventListener('click', (event) => {
    event.stopPropagation();
    state.score++;
    elements.score.textContent = state.score;
    state.targetCount--;
    target.remove();
    if (state.gameStarted) spawnTarget(elements);
  });

  setTimeout(() => {
    if (target.parentNode) {
      state.targetCount--;
      target.remove();
    }
  }, TARGET_LIFETIME);

  elements.gameContainer.appendChild(target);
  state.targetCount++;
  return target;
}

/**
 * Decrements the timer by one second and ends the game at zero.
 */
function updateTimer(elements) {
  state.timeLeft--;
  elements.time.textContent = state.timeLeft;
  if (state.timeLeft <= 0) {
    endGame(elements);
  }
}

/**
 * Starts a new game session.
 */
function startGame(elements) {
  state.score = 0;
  state.timeLeft = GAME_DURATION;
  elements.score.textContent = state.score;
  elements.time.textContent = state.timeLeft;
  state.gameStarted = true;
  state.targetCount = 0;

  elements.gameOverlay.classList.add('hidden');
  elements.resetButton.classList.remove('hidden');

  const doc = elements.gameContainer.ownerDocument;
  doc.querySelectorAll('.target').forEach((t) => t.remove());

  state.gameInterval = setInterval(() => updateTimer(elements), 1000);
  state.targetSpawnInterval = setInterval(() => spawnTarget(elements), TARGET_SPAWN_INTERVAL);

  for (let i = 0; i < 3; i++) {
    spawnTarget(elements);
  }
}

/**
 * Ends the current game session.
 */
function endGame(elements) {
  state.gameStarted = false;
  clearInterval(state.gameInterval);
  clearInterval(state.targetSpawnInterval);

  const doc = elements.gameContainer.ownerDocument;
  doc.querySelectorAll('.target').forEach((t) => t.remove());
  state.targetCount = 0;

  showMessageBox(elements, `Game Over! Your final score: ${state.score} points!`, 5000);
  elements.gameOverlay.classList.remove('hidden');
  elements.startButton.textContent = 'Play Again';
}

/**
 * Resets the game to initial state.
 */
function resetGame(elements) {
  clearInterval(state.gameInterval);
  clearInterval(state.targetSpawnInterval);
  state.score = 0;
  state.timeLeft = GAME_DURATION;
  elements.score.textContent = state.score;
  elements.time.textContent = state.timeLeft;
  state.gameStarted = false;
  state.targetCount = 0;

  const doc = elements.gameContainer.ownerDocument;
  doc.querySelectorAll('.target').forEach((t) => t.remove());

  elements.gameOverlay.classList.remove('hidden');
  elements.startButton.textContent = 'Start Game';
  elements.resetButton.classList.add('hidden');
}

// ----- Exports (CommonJS for Jest, but also usable as a plain script) -----
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    state,
    GAME_DURATION,
    MAX_TARGETS,
    TARGET_LIFETIME,
    TARGET_SPAWN_INTERVAL,
    getElements,
    showMessageBox,
    spawnTarget,
    updateTimer,
    startGame,
    endGame,
    resetGame,
  };
}
