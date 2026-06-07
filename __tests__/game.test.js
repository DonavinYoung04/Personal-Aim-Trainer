/**
 * @jest-environment jsdom
 */

const {
  state,
  GAME_DURATION,
  MAX_TARGETS,
  TARGET_LIFETIME,
  getElements,
  showMessageBox,
  spawnTarget,
  updateTimer,
  startGame,
  endGame,
  resetGame,
} = require('../src/game');

// ── Helpers ──────────────────────────────────────────────────────────────

/** Builds the minimal DOM the game needs and returns the elements map. */
function setupDOM() {
  document.body.innerHTML = `
    <div id="message-box" style="display:none"></div>
    <div id="game-container" style="width:800px;height:600px;">
      <div id="game-overlay">
        <button id="startButton">Start Game</button>
      </div>
      <div id="score">0</div>
      <div id="time">30</div>
    </div>
    <button id="resetButton" class="hidden">Reset Game</button>
  `;
  return getElements(document);
}

/** Resets the shared state to initial values between tests. */
function resetState() {
  clearInterval(state.gameInterval);
  clearInterval(state.targetSpawnInterval);
  state.score = 0;
  state.timeLeft = GAME_DURATION;
  state.gameStarted = false;
  state.targetCount = 0;
  state.gameInterval = null;
  state.targetSpawnInterval = null;
}

// ── Test suites ──────────────────────────────────────────────────────────

describe('getElements', () => {
  test('returns an object keyed by camelCase id', () => {
    const elements = setupDOM();
    expect(elements.gameContainer).toBeDefined();
    expect(elements.score).toBeDefined();
    expect(elements.time).toBeDefined();
    expect(elements.startButton).toBeDefined();
    expect(elements.resetButton).toBeDefined();
    expect(elements.gameOverlay).toBeDefined();
    expect(elements.messageBox).toBeDefined();
  });

  test('throws when an element is missing', () => {
    document.body.innerHTML = '<div id="game-container"></div>';
    expect(() => getElements(document)).toThrow(/Missing element/);
  });
});

// ─────────────────────────────────────────────────────────────────────────

describe('showMessageBox', () => {
  let elements;

  beforeEach(() => {
    jest.useFakeTimers();
    elements = setupDOM();
    resetState();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('sets text content and makes the box visible', () => {
    showMessageBox(elements, 'Hello');
    expect(elements.messageBox.textContent).toBe('Hello');
    expect(elements.messageBox.style.display).toBe('block');
  });

  test('hides the box after the specified duration', () => {
    showMessageBox(elements, 'Goodbye', 1000);
    expect(elements.messageBox.style.display).toBe('block');
    jest.advanceTimersByTime(1000);
    expect(elements.messageBox.style.display).toBe('none');
  });

  test('uses default 2000 ms duration when none specified', () => {
    showMessageBox(elements, 'Default');
    jest.advanceTimersByTime(1999);
    expect(elements.messageBox.style.display).toBe('block');
    jest.advanceTimersByTime(1);
    expect(elements.messageBox.style.display).toBe('none');
  });
});

// ─────────────────────────────────────────────────────────────────────────

describe('spawnTarget', () => {
  let elements;

  beforeEach(() => {
    jest.useFakeTimers();
    elements = setupDOM();
    resetState();
    state.gameStarted = true;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('returns null when game has not started', () => {
    state.gameStarted = false;
    expect(spawnTarget(elements)).toBeNull();
  });

  test('returns null when target count is at maximum', () => {
    state.targetCount = MAX_TARGETS;
    expect(spawnTarget(elements)).toBeNull();
  });

  test('appends a .target element to the game container', () => {
    const target = spawnTarget(elements);
    expect(target).not.toBeNull();
    expect(target.classList.contains('target')).toBe(true);
    expect(elements.gameContainer.contains(target)).toBe(true);
  });

  test('increments targetCount after spawning', () => {
    expect(state.targetCount).toBe(0);
    spawnTarget(elements);
    expect(state.targetCount).toBe(1);
  });

  test('positions target within container bounds', () => {
    const target = spawnTarget(elements);
    const left = parseInt(target.style.left);
    const top = parseInt(target.style.top);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(top).toBeGreaterThanOrEqual(0);
  });

  test('clicking a target increments score and removes it', () => {
    const target = spawnTarget(elements);
    // Prevent the recursive spawnTarget from running during this test
    state.gameStarted = false;
    target.click();
    expect(state.score).toBe(1);
    expect(elements.gameContainer.contains(target)).toBe(false);
  });

  test('target auto-removes after TARGET_LIFETIME ms', () => {
    const target = spawnTarget(elements);
    expect(elements.gameContainer.contains(target)).toBe(true);
    jest.advanceTimersByTime(TARGET_LIFETIME);
    expect(elements.gameContainer.contains(target)).toBe(false);
    expect(state.targetCount).toBe(0);
  });

  test('clicking target decrements targetCount', () => {
    spawnTarget(elements);
    expect(state.targetCount).toBe(1);
    state.gameStarted = false; // prevent recursive spawn
    document.querySelector('.target').click();
    expect(state.targetCount).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────

describe('updateTimer', () => {
  let elements;

  beforeEach(() => {
    jest.useFakeTimers();
    elements = setupDOM();
    resetState();
    state.gameStarted = true;
    state.timeLeft = 5;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('decrements timeLeft by one', () => {
    updateTimer(elements);
    expect(state.timeLeft).toBe(4);
    expect(elements.time.textContent).toBe('4');
  });

  test('calls endGame when timeLeft reaches 0', () => {
    state.timeLeft = 1;
    updateTimer(elements);
    expect(state.timeLeft).toBe(0);
    expect(state.gameStarted).toBe(false); // endGame sets this
  });

  test('does not end game when timeLeft is still positive', () => {
    state.timeLeft = 2;
    updateTimer(elements);
    expect(state.timeLeft).toBe(1);
    expect(state.gameStarted).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────

describe('startGame', () => {
  let elements;

  beforeEach(() => {
    jest.useFakeTimers();
    elements = setupDOM();
    resetState();
  });

  afterEach(() => {
    jest.useRealTimers();
    resetState();
  });

  test('resets score and timeLeft', () => {
    state.score = 42;
    state.timeLeft = 5;
    startGame(elements);
    expect(state.score).toBe(0);
    expect(state.timeLeft).toBe(GAME_DURATION);
  });

  test('sets gameStarted to true', () => {
    startGame(elements);
    expect(state.gameStarted).toBe(true);
  });

  test('hides the overlay and shows the reset button', () => {
    startGame(elements);
    expect(elements.gameOverlay.classList.contains('hidden')).toBe(true);
    expect(elements.resetButton.classList.contains('hidden')).toBe(false);
  });

  test('spawns initial targets (3)', () => {
    startGame(elements);
    const targets = elements.gameContainer.querySelectorAll('.target');
    expect(targets.length).toBe(3);
    expect(state.targetCount).toBe(3);
  });

  test('clears existing targets from a previous game', () => {
    // Manually add a stale target
    const stale = document.createElement('div');
    stale.classList.add('target');
    elements.gameContainer.appendChild(stale);

    startGame(elements);
    // Only the 3 freshly spawned targets should be present
    const targets = elements.gameContainer.querySelectorAll('.target');
    expect(targets.length).toBe(3);
  });

  test('sets up game and spawn intervals', () => {
    startGame(elements);
    expect(state.gameInterval).not.toBeNull();
    expect(state.targetSpawnInterval).not.toBeNull();
  });

  test('updates DOM display elements', () => {
    startGame(elements);
    expect(elements.score.textContent).toBe('0');
    expect(elements.time.textContent).toBe(String(GAME_DURATION));
  });
});

// ─────────────────────────────────────────────────────────────────────────

describe('endGame', () => {
  let elements;

  beforeEach(() => {
    jest.useFakeTimers();
    elements = setupDOM();
    resetState();
    startGame(elements);
  });

  afterEach(() => {
    jest.useRealTimers();
    resetState();
  });

  test('sets gameStarted to false', () => {
    endGame(elements);
    expect(state.gameStarted).toBe(false);
  });

  test('clears all intervals', () => {
    const clearSpy = jest.spyOn(global, 'clearInterval');
    endGame(elements);
    expect(clearSpy).toHaveBeenCalledWith(state.gameInterval);
    expect(clearSpy).toHaveBeenCalledWith(state.targetSpawnInterval);
    clearSpy.mockRestore();
  });

  test('removes all targets from the container', () => {
    endGame(elements);
    expect(elements.gameContainer.querySelectorAll('.target').length).toBe(0);
    expect(state.targetCount).toBe(0);
  });

  test('shows the overlay and changes button text to Play Again', () => {
    endGame(elements);
    expect(elements.gameOverlay.classList.contains('hidden')).toBe(false);
    expect(elements.startButton.textContent).toBe('Play Again');
  });

  test('displays game-over message with final score', () => {
    state.score = 7;
    endGame(elements);
    expect(elements.messageBox.textContent).toContain('7');
    expect(elements.messageBox.textContent).toContain('Game Over');
  });
});

// ─────────────────────────────────────────────────────────────────────────

describe('resetGame', () => {
  let elements;

  beforeEach(() => {
    jest.useFakeTimers();
    elements = setupDOM();
    resetState();
    startGame(elements);
    // Simulate scoring
    state.score = 10;
    state.timeLeft = 15;
  });

  afterEach(() => {
    jest.useRealTimers();
    resetState();
  });

  test('resets all state fields', () => {
    resetGame(elements);
    expect(state.score).toBe(0);
    expect(state.timeLeft).toBe(GAME_DURATION);
    expect(state.gameStarted).toBe(false);
    expect(state.targetCount).toBe(0);
  });

  test('removes all targets', () => {
    resetGame(elements);
    expect(elements.gameContainer.querySelectorAll('.target').length).toBe(0);
  });

  test('shows overlay and hides reset button', () => {
    resetGame(elements);
    expect(elements.gameOverlay.classList.contains('hidden')).toBe(false);
    expect(elements.resetButton.classList.contains('hidden')).toBe(true);
  });

  test('restores start button text', () => {
    resetGame(elements);
    expect(elements.startButton.textContent).toBe('Start Game');
  });

  test('updates DOM displays to initial values', () => {
    resetGame(elements);
    expect(elements.score.textContent).toBe('0');
    expect(elements.time.textContent).toBe(String(GAME_DURATION));
  });
});

// ─────────────────────────────────────────────────────────────────────────

describe('Constants', () => {
  test('GAME_DURATION is 30 seconds', () => {
    expect(GAME_DURATION).toBe(30);
  });

  test('MAX_TARGETS is 10', () => {
    expect(MAX_TARGETS).toBe(10);
  });

  test('TARGET_LIFETIME is 1500 ms', () => {
    expect(TARGET_LIFETIME).toBe(1500);
  });
});

// ─────────────────────────────────────────────────────────────────────────

describe('Integration: full game lifecycle', () => {
  let elements;

  beforeEach(() => {
    jest.useFakeTimers();
    elements = setupDOM();
    resetState();
  });

  afterEach(() => {
    jest.useRealTimers();
    resetState();
  });

  test('start → play → end → reset cycle works', () => {
    // Start
    startGame(elements);
    expect(state.gameStarted).toBe(true);

    // Simulate clicking a target
    const target = elements.gameContainer.querySelector('.target');
    target.click();
    expect(state.score).toBe(1);

    // Tick the timer down to 0
    for (let i = 0; i < GAME_DURATION; i++) {
      if (state.gameStarted) updateTimer(elements);
    }
    expect(state.gameStarted).toBe(false);
    expect(state.timeLeft).toBe(0);

    // Reset
    resetGame(elements);
    expect(state.score).toBe(0);
    expect(state.timeLeft).toBe(GAME_DURATION);
    expect(elements.startButton.textContent).toBe('Start Game');
  });
});
