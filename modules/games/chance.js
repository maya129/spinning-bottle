// ── Chance Components ──────────────────────────────────────
// Slot Machine & Fate Roulette + shared sip-reward scoring.

import * as State from '../stateManager.js';

// ═══════════════════════════════════════════════════════════
//  SHARED: Sip Reward (bell-curve 50–150 pts)
// ═══════════════════════════════════════════════════════════

function gaussianRandom() {
    // Box-Muller transform → standard normal
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * Bell-curve reward for "Sip" outcomes.
 * Mean = 100, StdDev = 25 → clamped to [50, 150].
 */
export function sipReward() {
    const raw = Math.round(100 + gaussianRandom() * 25);
    return Math.max(50, Math.min(150, raw));
}

// ═══════════════════════════════════════════════════════════
//  SLOT MACHINE
// ═══════════════════════════════════════════════════════════

const SLOT_SYMBOLS = ['🍒', '🔔', '💎', '🍋', '⭐', '7️⃣'];

export function playSlots(player, container, onComplete) {
    container.innerHTML = '';
    container.classList.add('active');

    // Pick final symbols for each reel
    const results = [
        pickSlotSymbol(),
        pickSlotSymbol(),
        pickSlotSymbol(),
    ];

    // Build DOM
    const wrapper = document.createElement('div');
    wrapper.className = 'slots-wrapper';
    wrapper.innerHTML = `
    <div class="minigame-title">🎰 Slot Machine</div>
    <div class="slot-machine">
      ${[0, 1, 2]
            .map(
                (i) => `
        <div class="slot-reel" id="reel-${i}">
          <div class="slot-reel-inner" id="reel-inner-${i}">
            ${buildReelStrip(results[i])}
          </div>
        </div>`
            )
            .join('')}
    </div>
    <div class="minigame-result" id="slots-result"></div>
  `;
    container.appendChild(wrapper);

    // 🔊 Sound placeholder: slot machine pull lever
    console.log('🔊 [Sound] slots-lever-pull');

    // Animate reels with staggered stops
    const reels = [0, 1, 2].map((i) => wrapper.querySelector(`#reel-inner-${i}`));
    const symbolHeight = 72; // matches CSS .slot-symbol height
    const extraSpins = 8; // how many symbols to scroll past

    reels.forEach((reel, i) => {
        // Total travel: extra spins * all symbols + land on our target (last symbol in strip)
        const totalSymbols = SLOT_SYMBOLS.length * extraSpins + SLOT_SYMBOLS.length;
        const targetOffset = -(totalSymbols * symbolHeight) + symbolHeight;

        gsap.to(reel, {
            y: targetOffset,
            duration: 1.5 + i * 0.6, // stagger: 1.5s, 2.1s, 2.7s
            ease: 'power3.out',
            onComplete: () => {
                // 🔊 Sound placeholder: reel stop click
                console.log(`🔊 [Sound] reel-${i}-stop`);

                if (i === 2) {
                    // All reels stopped — resolve
                    resolveSlots(results, player, container, onComplete);
                }
            },
        });
    });
}

function pickSlotSymbol() {
    return SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)];
}

function buildReelStrip(finalSymbol) {
    // Build a long strip of random symbols ending with the target
    let html = '';
    const extraSpins = 8;
    for (let spin = 0; spin < extraSpins; spin++) {
        for (const sym of SLOT_SYMBOLS) {
            html += `<div class="slot-symbol">${sym}</div>`;
        }
    }
    // Final set: put all symbols but ensure finalSymbol is last visible
    const shuffled = [...SLOT_SYMBOLS].sort(() => Math.random() - 0.5);
    // Remove finalSymbol from shuffled and put it first (it will be the landing one at top)
    const filtered = shuffled.filter((s) => s !== finalSymbol);
    const finalSet = [finalSymbol, ...filtered];
    for (const sym of finalSet) {
        html += `<div class="slot-symbol">${sym}</div>`;
    }
    return html;
}

function resolveSlots(results, player, container, onComplete) {
    const resultEl = container.querySelector('#slots-result');
    let message = '';

    // Check matches
    const allSame = results[0] === results[1] && results[1] === results[2];
    const twoSame =
        results[0] === results[1] || results[1] === results[2] || results[0] === results[2];

    if (allSame) {
        // JACKPOT
        const pts = 500;
        State.updateScore(player.id, pts);
        message = `🎰 JACKPOT! ${results[0]}${results[1]}${results[2]} → +${pts} pts!`;
        // 🔊 Sound placeholder: jackpot celebration
        console.log('🔊 [Sound] jackpot-win');
    } else if (twoSame) {
        const pts = 150;
        State.updateScore(player.id, pts);
        message = `🎰 Two match! ${results.join(' ')} → +${pts} pts`;
        // 🔊 Sound placeholder: small win chime
        console.log('🔊 [Sound] small-win');
    } else {
        // No match → sip
        const pts = sipReward();
        State.addSip(player.id);
        State.updateScore(player.id, pts);
        message = `🍺 No match — take a sip! ${results.join(' ')} → +${pts} pts`;
        // 🔊 Sound placeholder: miss buzz
        console.log('🔊 [Sound] slots-miss');
    }

    resultEl.textContent = message;
    resultEl.classList.add('visible');

    setTimeout(() => {
        container.classList.remove('active');
        container.innerHTML = '';
        onComplete();
    }, 2500);
}

// ═══════════════════════════════════════════════════════════
//  FATE ROULETTE
// ═══════════════════════════════════════════════════════════

const ROULETTE_OUTCOMES = [
    { id: 1, label: '🍺 Sip!', type: 'sip', color: '#7c3aed' },
    { id: 2, label: '🎁 +100', type: 'bonus', color: '#059669' },
    { id: 3, label: '🌶️ Dare', type: 'dare', color: '#dc2626' },
    { id: 4, label: '🔄 Pass', type: 'pass', color: '#64748b' },
    { id: 5, label: '🍺 Sip!', type: 'sip', color: '#7c3aed' },
    { id: 6, label: '⭐ +200', type: 'big', color: '#ca8a04' },
    { id: 7, label: '💀 -50', type: 'penalty', color: '#334155' },
    { id: 8, label: '🎁 +75', type: 'small', color: '#2563eb' },
];

export function playRoulette(player, container, onComplete) {
    container.innerHTML = '';
    container.classList.add('active');

    // Pick winner
    const winnerIndex = Math.floor(Math.random() * ROULETTE_OUTCOMES.length);

    // Build DOM
    const wrapper = document.createElement('div');
    wrapper.className = 'roulette-wrapper';
    wrapper.innerHTML = `
    <div class="minigame-title">🎯 Fate Roulette</div>
    <div class="roulette-track">
      ${ROULETTE_OUTCOMES.map(
        (o, i) => `
        <div class="roulette-slot" data-index="${i}" style="--slot-color: ${o.color}">
          <span class="roulette-slot__label">${o.label}</span>
        </div>`
    ).join('')}
    </div>
    <div class="minigame-result" id="roulette-result"></div>
  `;
    container.appendChild(wrapper);

    // 🔊 Sound placeholder: roulette start
    console.log('🔊 [Sound] roulette-start');

    // Animate: cycle through slots with deceleration
    const slots = wrapper.querySelectorAll('.roulette-slot');
    const totalCycles = ROULETTE_OUTCOMES.length * 4 + winnerIndex; // ~4 full loops + land
    let current = 0;
    let delay = 60; // start fast

    function tick() {
        // Remove previous highlight
        slots.forEach((s) => s.classList.remove('roulette-slot--active'));

        const idx = current % ROULETTE_OUTCOMES.length;
        slots[idx].classList.add('roulette-slot--active');

        // 🔊 Sound placeholder: tick
        // console.log('🔊 [Sound] roulette-tick');

        current++;

        if (current <= totalCycles) {
            // Decelerate: increase delay as we approach the end
            const progress = current / totalCycles;
            delay = 60 + progress * progress * 300; // quadratic ease-out feel
            setTimeout(tick, delay);
        } else {
            // Landed!
            // 🔊 Sound placeholder: roulette land
            console.log('🔊 [Sound] roulette-land');

            // Pulse glow on winner
            const winnerSlot = slots[winnerIndex];
            winnerSlot.classList.add('roulette-slot--winner');

            resolveRoulette(ROULETTE_OUTCOMES[winnerIndex], player, container, onComplete);
        }
    }

    setTimeout(tick, 300);
}

function resolveRoulette(outcome, player, container, onComplete) {
    const resultEl = container.querySelector('#roulette-result');
    let message = '';

    switch (outcome.type) {
        case 'sip': {
            const pts = sipReward();
            State.addSip(player.id);
            State.updateScore(player.id, pts);
            message = `🍺 Take a sip! +${pts} pts`;
            break;
        }
        case 'bonus': {
            State.updateScore(player.id, 100);
            message = `🎁 Bonus! +100 pts`;
            break;
        }
        case 'big': {
            State.updateScore(player.id, 200);
            message = `⭐ Big win! +200 pts`;
            break;
        }
        case 'small': {
            State.updateScore(player.id, 75);
            message = `🎁 Nice! +75 pts`;
            break;
        }
        case 'dare': {
            State.updateScore(player.id, 50);
            console.log(`🌶️ Dare triggered for ${player.name} (placeholder)`);
            message = `🌶️ Dare! +50 pts (dare coming soon)`;
            break;
        }
        case 'pass': {
            message = `🔄 Pass — nothing happens!`;
            break;
        }
        case 'penalty': {
            State.updateScore(player.id, -50);
            message = `💀 Ouch! −50 pts`;
            break;
        }
    }

    resultEl.textContent = message;
    resultEl.classList.add('visible');

    setTimeout(() => {
        container.classList.remove('active');
        container.innerHTML = '';
        onComplete();
    }, 2200);
}
