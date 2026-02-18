// ── App Entry Point ────────────────────────────────────────
// Wires modules together and handles onboarding events.

import * as State from './modules/stateManager.js';
import * as Input from './modules/inputManager.js';
import * as UI from './modules/uiManager.js';
import * as Game from './modules/gameLogic.js';

// ── Boot ───────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
    Input.detectDevice();
    UI.showScreen('welcome');
    UI.updateWelcomeHint();

    initWelcome();
    initSetup();
});

// ── Welcome Screen ─────────────────────────────────────────

function initWelcome() {
    const welcomeScreen = document.querySelector('[data-screen="welcome"]');

    Input.onUnifiedAction(welcomeScreen, () => {
        Input.removeAllListeners();
        UI.showScreen('setup');
    });
}

// ── Setup Screen ───────────────────────────────────────────

function initSetup() {
    const form = document.getElementById('add-player-form');
    const input = document.getElementById('player-name-input');

    // Add player
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = input.value.trim();
        if (!name) return;

        if (State.getPlayers().length >= 12) {
            UI.showToast('Max 12 players!');
            return;
        }

        // Prevent duplicate names
        if (State.getPlayers().some((p) => p.name.toLowerCase() === name.toLowerCase())) {
            UI.showToast('Name already taken!');
            return;
        }

        State.addPlayer(name);
        input.value = '';
        input.focus();
        refreshPlayerList();
    });

    // Intensity buttons
    document.querySelectorAll('[data-intensity]').forEach((btn) => {
        btn.addEventListener('click', () => {
            State.setIntensity(btn.dataset.intensity);
            UI.updateIntensityButtons(btn.dataset.intensity);
        });
    });

    // Default intensity
    UI.updateIntensityButtons(State.getIntensity());

    // Start game
    document.getElementById('btn-start').addEventListener('click', () => {
        Game.startGame();
    });
}

function refreshPlayerList() {
    UI.updatePlayerList(State.getPlayers(), (id) => {
        State.removePlayer(id);
        refreshPlayerList();
    });
}
