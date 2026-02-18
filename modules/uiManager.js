// ── UI Manager ─────────────────────────────────────────────
// Screen transitions, DOM updates, toasts.

import { getDeviceType, actionLabel } from './inputManager.js';

// ── Screen Transitions ────────────────────────────────────

const screens = () => document.querySelectorAll('[data-screen]');

export function showScreen(screenId) {
    screens().forEach((el) => {
        if (el.dataset.screen === screenId) {
            el.classList.remove('hidden');
            el.classList.add('screen-enter');
            // Remove animation class after transition
            el.addEventListener(
                'animationend',
                () => el.classList.remove('screen-enter'),
                { once: true }
            );
        } else {
            el.classList.add('hidden');
            el.classList.remove('screen-enter');
        }
    });
}

// ── Welcome Screen ─────────────────────────────────────────

export function updateWelcomeHint() {
    const hint = document.getElementById('welcome-hint');
    if (hint) hint.textContent = actionLabel('Start');
}

// ── Setup Screen ───────────────────────────────────────────

export function updatePlayerList(players, onRemove) {
    const container = document.getElementById('player-list');
    if (!container) return;
    container.innerHTML = '';

    players.forEach((p) => {
        const chip = document.createElement('div');
        chip.className = 'player-chip';
        chip.innerHTML = `
      <span class="player-chip__name">${escapeHtml(p.name)}</span>
      <button class="player-chip__remove" data-id="${p.id}" aria-label="Remove ${escapeHtml(p.name)}">✕</button>
    `;
        chip.querySelector('.player-chip__remove').addEventListener('click', () => {
            onRemove(p.id);
        });
        container.appendChild(chip);
    });

    // Enable / disable start button
    const startBtn = document.getElementById('btn-start');
    if (startBtn) {
        startBtn.disabled = players.length < 2;
    }
}

export function updateIntensityButtons(current) {
    document.querySelectorAll('[data-intensity]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.intensity === current);
    });
}

// ── Game Screen ────────────────────────────────────────────

export function updateGameUI(player, instruction) {
    const nameEl = document.getElementById('current-player-name');
    const instrEl = document.getElementById('game-instruction');
    if (nameEl) nameEl.textContent = player ? player.name : '';
    if (instrEl) instrEl.textContent = instruction || '';
}

export function updateScoreboard(players) {
    const container = document.getElementById('scoreboard');
    if (!container) return;

    // Sort by score descending
    const sorted = [...players].sort((a, b) => b.score - a.score);

    container.innerHTML = sorted
        .map(
            (p, i) => `
    <div class="score-row ${i === 0 ? 'score-row--leader' : ''}">
      <span class="score-row__rank">${i + 1}</span>
      <span class="score-row__name">${escapeHtml(p.name)}</span>
      <span class="score-row__score">${p.score} pts</span>
      <span class="score-row__sips">🍺 ${p.stats.sipsTaken}</span>
    </div>`
        )
        .join('');
}

// ── Toast ──────────────────────────────────────────────────

export function showToast(message, duration = 2000) {
    let toastContainer = document.getElementById('toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toast-container';
        document.body.appendChild(toastContainer);
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toastContainer.appendChild(toast);

    // Trigger enter animation
    requestAnimationFrame(() => toast.classList.add('toast--visible'));

    setTimeout(() => {
        toast.classList.remove('toast--visible');
        toast.addEventListener('transitionend', () => toast.remove(), {
            once: true,
        });
    }, duration);
}

// ── Helpers ────────────────────────────────────────────────

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
