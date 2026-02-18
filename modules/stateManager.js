// ── State Manager ──────────────────────────────────────────
// Manages players, scores, turn order, history, and settings.

const state = {
    players: [],
    currentPlayerIndex: -1,
    intensity: 'soft', // 'soft' | 'spicy' | 'chaos'
    turnHistory: [],
    roundNumber: 0,
    gameStarted: false,
};

let nextId = 1;

// ── Player CRUD ────────────────────────────────────────────

export function addPlayer(name) {
    const player = {
        id: nextId++,
        name: name.trim(),
        score: 0,
        tokens: 0,
        stats: { sipsTaken: 0, turnsPlayed: 0 },
    };
    state.players.push(player);
    return player;
}

export function removePlayer(id) {
    state.players = state.players.filter((p) => p.id !== id);
}

export function getPlayers() {
    return [...state.players];
}

export function getPlayerById(id) {
    return state.players.find((p) => p.id === id) || null;
}

// ── Intensity ──────────────────────────────────────────────

export function setIntensity(level) {
    if (['soft', 'spicy', 'chaos'].includes(level)) {
        state.intensity = level;
    }
}

export function getIntensity() {
    return state.intensity;
}

// ── Turn Logic ─────────────────────────────────────────────

/**
 * Weighted-random player selection.
 * Players with fewer turns played get a higher weight so the game
 * spreads attention more evenly.
 */
export function nextPlayer() {
    const players = state.players;
    if (players.length === 0) return null;

    // Compute weights (inverse of turnsPlayed + 1 to avoid zero)
    const weights = players.map((p) => 1 / (p.stats.turnsPlayed + 1));
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);

    let rand = Math.random() * totalWeight;
    for (let i = 0; i < players.length; i++) {
        rand -= weights[i];
        if (rand <= 0) {
            state.currentPlayerIndex = i;
            return players[i];
        }
    }

    // Fallback
    state.currentPlayerIndex = 0;
    return players[0];
}

export function getCurrentPlayer() {
    if (state.currentPlayerIndex < 0) return null;
    return state.players[state.currentPlayerIndex] || null;
}

// ── Score & Stats ──────────────────────────────────────────

export function updateScore(playerId, delta) {
    const player = getPlayerById(playerId);
    if (player) player.score += delta;
}

export function addSip(playerId) {
    const player = getPlayerById(playerId);
    if (player) player.stats.sipsTaken += 1;
}

export function recordTurn(playerId, eventType) {
    const player = getPlayerById(playerId);
    if (player) player.stats.turnsPlayed += 1;

    state.turnHistory.push({
        playerId,
        eventType,
        round: state.roundNumber,
        timestamp: Date.now(),
    });
}

export function advanceRound() {
    state.roundNumber += 1;
}

// ── General ────────────────────────────────────────────────

export function getState() {
    return { ...state, players: [...state.players] };
}

export function setGameStarted(val) {
    state.gameStarted = !!val;
}

export function isGameStarted() {
    return state.gameStarted;
}

export function resetGame() {
    state.players.forEach((p) => {
        p.score = 0;
        p.tokens = 0;
        p.stats = { sipsTaken: 0, turnsPlayed: 0 };
    });
    state.currentPlayerIndex = -1;
    state.turnHistory = [];
    state.roundNumber = 0;
    state.gameStarted = false;
}
