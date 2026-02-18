// ── Game Logic ─────────────────────────────────────────────
// Core loop with 7-event dispatch: chance games, content, and skill games.

import * as State from './stateManager.js';
import * as Input from './inputManager.js';
import * as UI from './uiManager.js';
import { play as playWheel } from './games/wheel.js';
import { playSlots, playRoulette, sipReward } from './games/chance.js';
import { playAirHockey, playReaction, playCamera } from './games/skillGames.js';
import { pickContent } from '../data/content.js';

// ── Start Game ─────────────────────────────────────────────

export function startGame() {
    const players = State.getPlayers();
    if (players.length < 2) {
        UI.showToast('Add at least 2 players!');
        return false;
    }

    State.setGameStarted(true);
    State.advanceRound();
    UI.showScreen('game');
    UI.updateScoreboard(State.getPlayers());

    nextTurn();
    return true;
}

// ── Turn Cycle ─────────────────────────────────────────────

export function nextTurn() {
    Input.removeAllListeners();

    const player = State.nextPlayer();
    if (!player) return;

    const instruction = Input.actionLabel('Spin');
    UI.updateGameUI(player, instruction);
    UI.updateScoreboard(State.getPlayers());

    const gameArea = document.getElementById('game-action-area');
    Input.onUnifiedAction(gameArea, () => {
        triggerEvent(player);
    });
}

// ── Event Dispatch (7 types) ───────────────────────────────
//  15% Wheel | 10% Slots | 10% Roulette
//  20% Group Question | 20% Duel
//  15% Skill Game | 10% Challenge / Hot Seat

function triggerEvent(player) {
    Input.removeAllListeners();

    const overlay = document.getElementById('minigame-overlay');
    const roll = Math.random();

    if (roll < 0.15) {
        // ── Wheel of Fate ──
        UI.updateGameUI(player, '🎡 Wheel of Fate…');
        playWheel(player, overlay, () => endTurn(player, 'wheel'));
    } else if (roll < 0.25) {
        // ── Slot Machine ──
        UI.updateGameUI(player, '🎰 Slot Machine…');
        playSlots(player, overlay, () => endTurn(player, 'slots'));
    } else if (roll < 0.35) {
        // ── Fate Roulette ──
        UI.updateGameUI(player, '🎯 Fate Roulette…');
        playRoulette(player, overlay, () => endTurn(player, 'roulette'));
    } else if (roll < 0.55) {
        // ── Group Question ──
        triggerGroupQuestion(player, overlay);
    } else if (roll < 0.75) {
        // ── Duel Question ──
        triggerDuelQuestion(player, overlay);
    } else if (roll < 0.90) {
        // ── Skill Game ──
        triggerSkillGame(player, overlay);
    } else {
        // ── Challenge / Hot Seat ──
        triggerChallengeOrHotSeat(player, overlay);
    }
}

// ═══════════════════════════════════════════════════════════
//  CONTENT FLOWS
// ═══════════════════════════════════════════════════════════

// ── Group Question ─────────────────────────────────────────
// Shows Hebrew text → 3-second countdown → "Next" button.

function triggerGroupQuestion(player, overlay) {
    const content = pickContent('group');
    if (!content) { nextTurn(); return; }

    UI.updateGameUI(player, '🗣️ שאלה קבוצתית');
    overlay.innerHTML = '';
    overlay.classList.add('active');

    const wrapper = document.createElement('div');
    wrapper.className = 'skill-wrapper';
    wrapper.innerHTML = `
    <div class="minigame-title">🗣️ Group Question</div>
    <div class="content-card content-card--rtl glass-card">
      <p>${content.text}</p>
    </div>
    <div class="countdown-display" id="group-countdown">3</div>
    <p class="countdown-hint">הצביעו על מישהו!</p>
  `;
    overlay.appendChild(wrapper);

    // Countdown 3 → 2 → 1
    const countdownEl = wrapper.querySelector('#group-countdown');
    let count = 3;

    const interval = setInterval(() => {
        count--;
        if (count > 0) {
            countdownEl.textContent = count;
            countdownEl.classList.add('countdown-pulse');
            setTimeout(() => countdownEl.classList.remove('countdown-pulse'), 300);
        } else {
            clearInterval(interval);
            countdownEl.textContent = '👉';
            countdownEl.style.fontSize = '3rem';

            // 🔊 Sound placeholder: buzzer
            console.log('🔊 [Sound] countdown-buzz');

            // Show "Next" button
            const nextBtn = document.createElement('button');
            nextBtn.className = 'btn-start';
            nextBtn.style.marginTop = '1.5rem';
            nextBtn.textContent = 'Next ▶';
            nextBtn.addEventListener('click', () => {
                overlay.classList.remove('active');
                overlay.innerHTML = '';
                endTurn(player, 'group');
            });
            wrapper.appendChild(nextBtn);
        }
    }, 1000);
}

// ── Duel Question ──────────────────────────────────────────
// Picks 2 random players. Shows comparison question. Vote to pick winner.
// Winner gets points AND sips (critical rule).

function triggerDuelQuestion(player, overlay) {
    const content = pickContent('duel');
    if (!content) { nextTurn(); return; }

    // Pick 2 random players for the duel
    const allPlayers = State.getPlayers();
    const shuffled = [...allPlayers].sort(() => Math.random() - 0.5);
    const pA = shuffled[0];
    const pB = shuffled[1];

    const isTouch = Input.getDeviceType() === 'touch';

    UI.updateGameUI(player, '⚔️ דו-קרב!');
    overlay.innerHTML = '';
    overlay.classList.add('active');

    const wrapper = document.createElement('div');
    wrapper.className = 'skill-wrapper';
    wrapper.innerHTML = `
    <div class="minigame-title">⚔️ Duel</div>
    <div class="content-card content-card--rtl glass-card">
      <p>${content.text}</p>
    </div>
    <div class="duel-matchup">
      <span class="duel-name duel-name--a">${pA.name}</span>
      <span class="duel-vs">VS</span>
      <span class="duel-name duel-name--b">${pB.name}</span>
    </div>
    <div class="duel-vote">
      <button class="duel-vote-btn duel-vote-btn--a" id="vote-a">
        ${pA.name}
        <span class="duel-vote-key">${isTouch ? 'TAP' : '← Left'}</span>
      </button>
      <button class="duel-vote-btn duel-vote-btn--b" id="vote-b">
        ${pB.name}
        <span class="duel-vote-key">${isTouch ? 'TAP' : 'Right →'}</span>
      </button>
    </div>
    <div class="minigame-result" id="duel-result"></div>
  `;
    overlay.appendChild(wrapper);

    let resolved = false;

    function resolveVote(winner) {
        if (resolved) return;
        resolved = true;
        cleanupDuel();

        // CRITICAL RULE: Winner gets points AND sips
        const pts = 150;
        State.updateScore(winner.id, pts);
        const sipPts = sipReward();
        State.addSip(winner.id);
        State.updateScore(winner.id, sipPts);

        // 🔊 Sound placeholder: duel winner fanfare
        console.log('🔊 [Sound] duel-winner');

        const resultEl = wrapper.querySelector('#duel-result');
        resultEl.textContent = `🏆 ${winner.name} wins! +${pts} pts + sip (+${sipPts} pts)`;
        resultEl.classList.add('visible');

        setTimeout(() => {
            overlay.classList.remove('active');
            overlay.innerHTML = '';
            endTurn(player, 'duel');
        }, 2500);
    }

    // Button clicks
    wrapper.querySelector('#vote-a').addEventListener('click', () => resolveVote(pA));
    wrapper.querySelector('#vote-b').addEventListener('click', () => resolveVote(pB));

    // Keyboard: Arrow keys
    let duelKeyHandler = null;
    if (!isTouch) {
        duelKeyHandler = (e) => {
            if (e.code === 'ArrowLeft') { e.preventDefault(); resolveVote(pA); }
            if (e.code === 'ArrowRight') { e.preventDefault(); resolveVote(pB); }
        };
        document.addEventListener('keydown', duelKeyHandler);
    }

    function cleanupDuel() {
        if (duelKeyHandler) document.removeEventListener('keydown', duelKeyHandler);
    }
}

// ── Skill Game ─────────────────────────────────────────────
// Picks a random skill game and 2 random players.

function triggerSkillGame(player, overlay) {
    const allPlayers = State.getPlayers();
    const shuffled = [...allPlayers].sort(() => Math.random() - 0.5);
    const pA = shuffled[0];
    const pB = shuffled[1];

    const onComplete = () => endTurn(player, 'skill');

    // 50/50 between Air Hockey and Reaction Test
    if (Math.random() < 0.5) {
        UI.updateGameUI(player, '🏒 Air Hockey!');
        playAirHockey(pA, pB, overlay, onComplete);
    } else {
        UI.updateGameUI(player, '⚡ Reaction Test!');
        playReaction(pA, pB, overlay, onComplete);
    }
}

// ── Challenge / Hot Seat ───────────────────────────────────

function triggerChallengeOrHotSeat(player, overlay) {
    // 50/50 between challenge and hot seat
    if (Math.random() < 0.5) {
        const content = pickContent('challenge');
        if (content) {
            if (content.requiresCamera) {
                UI.updateGameUI(player, '📸 אתגר!');
                playCamera(player, content.text, overlay, () => endTurn(player, 'challenge'));
            } else {
                // Text-only challenge
                showTextContent(player, content, overlay, 'challenge');
            }
            return;
        }
    }

    // Hot Seat
    const content = pickContent('hotSeat');
    if (!content) { nextTurn(); return; }

    UI.updateGameUI(player, '🔥 כיסא חם!');
    showTextContent(player, content, overlay, 'hotSeat');
}

// ── Text Content (Hot Seat / text-only challenges) ─────────

function showTextContent(player, content, overlay, eventType) {
    overlay.innerHTML = '';
    overlay.classList.add('active');

    const emoji = eventType === 'hotSeat' ? '🔥' : '📋';
    const title = eventType === 'hotSeat' ? 'Hot Seat' : 'Challenge';

    const wrapper = document.createElement('div');
    wrapper.className = 'skill-wrapper';
    wrapper.innerHTML = `
    <div class="minigame-title">${emoji} ${title}</div>
    <div class="hotseat-player">${player.name}</div>
    <div class="content-card content-card--rtl glass-card">
      <p>${content.text}</p>
    </div>
    <div class="minigame-result" id="text-result"></div>
  `;

    const verifyBtn = document.createElement('button');
    verifyBtn.className = 'btn-start';
    verifyBtn.style.marginTop = '1.5rem';
    verifyBtn.textContent = eventType === 'hotSeat' ? 'Done ✓' : 'Verify ✓';
    verifyBtn.addEventListener('click', () => {
        State.updateScore(player.id, 100);
        const resultEl = wrapper.querySelector('#text-result');
        resultEl.textContent = `✅ ${player.name} +100 pts!`;
        resultEl.classList.add('visible');

        // 🔊 Sound placeholder: completion chime
        console.log('🔊 [Sound] text-complete');

        setTimeout(() => {
            overlay.classList.remove('active');
            overlay.innerHTML = '';
            endTurn(player, eventType);
        }, 1500);
    });

    wrapper.appendChild(verifyBtn);
    overlay.appendChild(wrapper);
}

// ── End Turn ───────────────────────────────────────────────

function endTurn(player, eventType) {
    State.recordTurn(player.id, eventType);
    UI.updateScoreboard(State.getPlayers());

    setTimeout(() => {
        const instruction = Input.actionLabel('Continue');
        UI.updateGameUI(null, instruction);

        const gameArea = document.getElementById('game-action-area');
        Input.onUnifiedAction(gameArea, () => {
            nextTurn();
        });
    }, 800);
}
