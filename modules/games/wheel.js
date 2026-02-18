// ── Wheel of Fate ──────────────────────────────────────────
// Canvas-based spinning wheel with GSAP physics animation.

import * as State from '../stateManager.js';
import { sipReward } from './chance.js';

// ── Wheel Segments ─────────────────────────────────────────

const SEGMENTS = [
    { label: '🍺 Sip!', color: '#7c3aed', weight: 25, type: 'sip' },
    { label: '⏭️ Skip Penalty', color: '#2563eb', weight: 15, type: 'skip' },
    { label: '🔄 Pass Turn', color: '#64748b', weight: 10, type: 'pass' },
    { label: '🎁 Bonus Points', color: '#059669', weight: 15, type: 'bonus' },
    { label: '🌶️ Dare', color: '#dc2626', weight: 10, type: 'dare' },
    { label: '🎲 Re-spin', color: '#d97706', weight: 10, type: 'respin' },
    { label: '👑 Crown', color: '#ca8a04', weight: 5, type: 'crown' },
    { label: '💀 Wipeout', color: '#334155', weight: 10, type: 'wipeout' },
];

const TOTAL_WEIGHT = SEGMENTS.reduce((s, seg) => s + seg.weight, 0);

// ── Public API ─────────────────────────────────────────────

/**
 * Play the Wheel of Fate mini-game.
 * @param {object} player - current player object
 * @param {HTMLElement} container - the #minigame-overlay element
 * @param {function} onComplete - callback when game finishes
 */
export function play(player, container, onComplete) {
    container.innerHTML = '';
    container.classList.add('active');

    // Build DOM
    const wrapper = document.createElement('div');
    wrapper.className = 'wheel-wrapper';
    wrapper.innerHTML = `
    <div class="minigame-title">🎡 Wheel of Fate</div>
    <div class="wheel-stage">
      <div class="wheel-pointer" aria-hidden="true">▼</div>
      <canvas id="wheel-canvas" width="320" height="320"></canvas>
    </div>
    <div class="minigame-result" id="wheel-result"></div>
  `;
    container.appendChild(wrapper);

    const canvas = wrapper.querySelector('#wheel-canvas');
    drawWheel(canvas);

    // Spin after a brief pause
    setTimeout(() => {
        spinWheel(canvas, player, container, onComplete);
    }, 400);
}

// ── Draw ───────────────────────────────────────────────────

function drawWheel(canvas, rotationOffset = 0) {
    const ctx = canvas.getContext('2d');
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = Math.min(cx, cy) - 4;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotationOffset);

    let startAngle = 0;

    SEGMENTS.forEach((seg) => {
        const sliceAngle = (seg.weight / TOTAL_WEIGHT) * Math.PI * 2;

        // Segment fill
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius, startAngle, startAngle + sliceAngle);
        ctx.closePath();

        // Gradient fill
        const grad = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius);
        grad.addColorStop(0, lighten(seg.color, 30));
        grad.addColorStop(1, seg.color);
        ctx.fillStyle = grad;
        ctx.fill();

        // Border
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Label
        ctx.save();
        ctx.rotate(startAngle + sliceAngle / 2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff';
        ctx.font = `bold ${radius < 140 ? 11 : 13}px Inter, sans-serif`;
        ctx.fillText(seg.label, radius * 0.6, 0);
        ctx.restore();

        startAngle += sliceAngle;
    });

    // Centre circle
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.13, 0, Math.PI * 2);
    ctx.fillStyle = '#1e1b4b';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
}

// ── Spin Animation ─────────────────────────────────────────

function spinWheel(canvas, player, container, onComplete) {
    // 🔊 Sound placeholder: play spin-start whoosh
    console.log('🔊 [Sound] wheel-spin-start');

    const spinState = { angle: 0 };
    // 5-8 full rotations + random landing
    const totalSpin = Math.PI * 2 * (5 + Math.random() * 3) + Math.random() * Math.PI * 2;

    gsap.to(spinState, {
        angle: totalSpin,
        duration: 3.5,
        ease: 'power4.out',
        onUpdate: () => {
            drawWheel(canvas, spinState.angle);
            // 🔊 Sound placeholder: tick per segment pass
        },
        onComplete: () => {
            // 🔊 Sound placeholder: play landing sound
            console.log('🔊 [Sound] wheel-land');

            const segment = getWinningSegment(spinState.angle);
            resolveOutcome(segment, player, container, canvas, onComplete);
        },
    });
}

// ── Determine Winner ───────────────────────────────────────

function getWinningSegment(finalAngle) {
    // The pointer is at the top (12 o'clock = -π/2).
    // Normalize the angle the pointer "points to" on the wheel.
    const normalized = ((Math.PI * 2 - (finalAngle % (Math.PI * 2))) + Math.PI / 2) % (Math.PI * 2);

    let cumulative = 0;
    for (const seg of SEGMENTS) {
        cumulative += (seg.weight / TOTAL_WEIGHT) * Math.PI * 2;
        if (normalized < cumulative) return seg;
    }
    return SEGMENTS[0];
}

// ── Resolve Outcome ────────────────────────────────────────

function resolveOutcome(segment, player, container, canvas, onComplete) {
    const resultEl = container.querySelector('#wheel-result');
    let message = '';
    let points = 0;

    switch (segment.type) {
        case 'sip': {
            points = sipReward();
            State.addSip(player.id);
            State.updateScore(player.id, points);
            message = `🍺 Take a sip! +${points} pts`;
            break;
        }
        case 'skip': {
            points = 25;
            State.updateScore(player.id, points);
            message = `⏭️ Skip penalty! +${points} pts`;
            break;
        }
        case 'pass': {
            message = `🔄 Pass — no points this time!`;
            break;
        }
        case 'bonus': {
            points = 200;
            State.updateScore(player.id, points);
            message = `🎁 Bonus! +${points} pts`;
            break;
        }
        case 'dare': {
            points = 50;
            State.updateScore(player.id, points);
            console.log(`🌶️ Dare triggered for ${player.name} (placeholder)`);
            message = `🌶️ Dare! +${points} pts (dare coming soon)`;
            break;
        }
        case 'respin': {
            message = `🎲 Re-spin!`;
            resultEl.textContent = message;
            resultEl.classList.add('visible');
            // 🔊 Sound placeholder: re-spin jingle
            console.log('🔊 [Sound] respin-jingle');
            setTimeout(() => {
                resultEl.classList.remove('visible');
                spinWheel(canvas, player, container, onComplete);
            }, 1200);
            return; // don't call onComplete yet
        }
        case 'crown': {
            points = 500;
            State.updateScore(player.id, points);
            message = `👑 CROWN! +${points} pts!`;
            // 🔊 Sound placeholder: royal fanfare
            console.log('🔊 [Sound] crown-fanfare');
            break;
        }
        case 'wipeout': {
            const currentScore = State.getPlayerById(player.id)?.score || 0;
            const loss = Math.floor(currentScore / 2);
            State.updateScore(player.id, -loss);
            message = `💀 Wipeout! Lost ${loss} pts`;
            // 🔊 Sound placeholder: dramatic failure
            console.log('🔊 [Sound] wipeout-buzz');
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

// ── Helpers ────────────────────────────────────────────────

function lighten(hex, percent) {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.min(255, (num >> 16) + percent);
    const g = Math.min(255, ((num >> 8) & 0x00ff) + percent);
    const b = Math.min(255, (num & 0x0000ff) + percent);
    return `rgb(${r},${g},${b})`;
}
