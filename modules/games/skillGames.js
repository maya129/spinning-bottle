// ── Skill Games ────────────────────────────────────────────
// Air Hockey, Reaction Test, and Camera Challenge.

import * as State from '../stateManager.js';
import * as Input from '../inputManager.js';
import { sipReward } from './chance.js';

// ═══════════════════════════════════════════════════════════
//  A. AIR HOCKEY  (1 vs 1 — Canvas)
// ═══════════════════════════════════════════════════════════

export function playAirHockey(playerA, playerB, container, onComplete) {
    container.innerHTML = '';
    container.classList.add('active');
    Input.removeAllListeners();

    const isTouch = Input.getDeviceType() === 'touch';

    const wrapper = document.createElement('div');
    wrapper.className = 'skill-wrapper';
    wrapper.innerHTML = `
    <div class="minigame-title">🏒 Air Hockey</div>
    <div class="hockey-players-label">
      <span class="hockey-p1">${playerA.name}</span>
      <span style="color:var(--clr-text-muted)">vs</span>
      <span class="hockey-p2">${playerB.name}</span>
    </div>
    <canvas id="hockey-canvas" width="360" height="260"></canvas>
    <div class="hockey-controls-hint">
      ${isTouch
            ? 'Drag your paddle on your side!'
            : `${playerA.name}: W/S &nbsp;•&nbsp; ${playerB.name}: ↑/↓`}
    </div>
    <div class="minigame-result" id="hockey-result"></div>
  `;
    container.appendChild(wrapper);

    const canvas = wrapper.querySelector('#hockey-canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    // Game objects
    const paddleW = 12, paddleH = 60;
    const p1 = { x: 20, y: H / 2 - paddleH / 2, w: paddleW, h: paddleH, vy: 0 };
    const p2 = { x: W - 20 - paddleW, y: H / 2 - paddleH / 2, w: paddleW, h: paddleH, vy: 0 };
    const ball = { x: W / 2, y: H / 2, r: 8, vx: 3 * (Math.random() > 0.5 ? 1 : -1), vy: 2 * (Math.random() > 0.5 ? 1 : -1) };

    let running = true;
    let winner = null;

    // ── Desktop input ────────────────────────────────────────
    const keysDown = {};
    let keyHandler = null;
    let keyUpHandler = null;

    if (!isTouch) {
        keyHandler = (e) => {
            keysDown[e.code] = true;
            if (['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
        };
        keyUpHandler = (e) => { keysDown[e.code] = false; };
        document.addEventListener('keydown', keyHandler);
        document.addEventListener('keyup', keyUpHandler);
    }

    // ── Touch input ──────────────────────────────────────────
    let touchP1Y = null, touchP2Y = null;
    let touchHandler = null;
    let touchMoveHandler = null;

    if (isTouch) {
        const getCanvasY = (touch) => {
            const rect = canvas.getBoundingClientRect();
            return touch.clientY - rect.top;
        };
        const getCanvasX = (touch) => {
            const rect = canvas.getBoundingClientRect();
            return touch.clientX - rect.left;
        };

        touchMoveHandler = (e) => {
            e.preventDefault();
            for (const touch of e.touches) {
                const cx = getCanvasX(touch);
                const cy = getCanvasY(touch);
                if (cx < W / 2) {
                    touchP1Y = cy - paddleH / 2;
                } else {
                    touchP2Y = cy - paddleH / 2;
                }
            }
        };
        touchHandler = touchMoveHandler;

        canvas.addEventListener('touchstart', touchHandler, { passive: false });
        canvas.addEventListener('touchmove', touchMoveHandler, { passive: false });
    }

    // ── Game loop ────────────────────────────────────────────
    function update() {
        if (!running) return;

        // Desktop paddle movement
        if (!isTouch) {
            if (keysDown['KeyW']) p1.y -= 5;
            if (keysDown['KeyS']) p1.y += 5;
            if (keysDown['ArrowUp']) p2.y -= 5;
            if (keysDown['ArrowDown']) p2.y += 5;
        } else {
            if (touchP1Y !== null) p1.y = touchP1Y;
            if (touchP2Y !== null) p2.y = touchP2Y;
        }

        // Clamp paddles
        p1.y = Math.max(0, Math.min(H - paddleH, p1.y));
        p2.y = Math.max(0, Math.min(H - paddleH, p2.y));

        // Ball movement
        ball.x += ball.vx;
        ball.y += ball.vy;

        // Top/bottom bounce
        if (ball.y - ball.r <= 0 || ball.y + ball.r >= H) {
            ball.vy *= -1;
            ball.y = Math.max(ball.r, Math.min(H - ball.r, ball.y));
            // 🔊 Sound placeholder: wall bounce
        }

        // Paddle collision - P1
        if (
            ball.vx < 0 &&
            ball.x - ball.r <= p1.x + p1.w &&
            ball.x + ball.r >= p1.x &&
            ball.y >= p1.y &&
            ball.y <= p1.y + p1.h
        ) {
            ball.vx = Math.abs(ball.vx) * 1.05;
            ball.vy += (ball.y - (p1.y + paddleH / 2)) * 0.1;
            ball.x = p1.x + p1.w + ball.r;
            // 🔊 Sound placeholder: paddle hit
        }

        // Paddle collision - P2
        if (
            ball.vx > 0 &&
            ball.x + ball.r >= p2.x &&
            ball.x - ball.r <= p2.x + p2.w &&
            ball.y >= p2.y &&
            ball.y <= p2.y + p2.h
        ) {
            ball.vx = -Math.abs(ball.vx) * 1.05;
            ball.vy += (ball.y - (p2.y + paddleH / 2)) * 0.1;
            ball.x = p2.x - ball.r;
            // 🔊 Sound placeholder: paddle hit
        }

        // Clamp ball speed
        const maxSpeed = 8;
        ball.vx = Math.max(-maxSpeed, Math.min(maxSpeed, ball.vx));
        ball.vy = Math.max(-maxSpeed, Math.min(maxSpeed, ball.vy));

        // Goal detection
        if (ball.x < 0) {
            winner = playerB;
            running = false;
        } else if (ball.x > W) {
            winner = playerA;
            running = false;
        }
    }

    function draw() {
        // Background
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, W, H);

        // Center line
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(W / 2, 0);
        ctx.lineTo(W / 2, H);
        ctx.stroke();
        ctx.setLineDash([]);

        // Center circle
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, 30, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.stroke();

        // Paddles
        ctx.fillStyle = '#a855f7';
        ctx.shadowColor = 'rgba(168,85,247,0.5)';
        ctx.shadowBlur = 10;
        ctx.fillRect(p1.x, p1.y, p1.w, p1.h);

        ctx.fillStyle = '#ec4899';
        ctx.shadowColor = 'rgba(236,72,153,0.5)';
        ctx.fillRect(p2.x, p2.y, p2.w, p2.h);

        ctx.shadowBlur = 0;

        // Puck
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
        ctx.fillStyle = '#f1f5f9';
        ctx.shadowColor = 'rgba(255,255,255,0.4)';
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    function loop() {
        update();
        draw();
        if (running) {
            requestAnimationFrame(loop);
        } else {
            finishHockey();
        }
    }

    function finishHockey() {
        // Cleanup
        if (keyHandler) {
            document.removeEventListener('keydown', keyHandler);
            document.removeEventListener('keyup', keyUpHandler);
        }
        if (touchHandler) {
            canvas.removeEventListener('touchstart', touchHandler);
            canvas.removeEventListener('touchmove', touchMoveHandler);
        }

        const loser = winner.id === playerA.id ? playerB : playerA;
        State.updateScore(winner.id, 150);
        const sipPts = sipReward();
        State.addSip(loser.id);
        State.updateScore(loser.id, sipPts);

        // 🔊 Sound placeholder: goal horn
        console.log('🔊 [Sound] goal-horn');

        const resultEl = container.querySelector('#hockey-result');
        resultEl.textContent = `🏆 ${winner.name} wins! +150 pts · ${loser.name} sips (+${sipPts} pts)`;
        resultEl.classList.add('visible');

        setTimeout(() => {
            container.classList.remove('active');
            container.innerHTML = '';
            onComplete();
        }, 2500);
    }

    // Start loop
    requestAnimationFrame(loop);
}


// ═══════════════════════════════════════════════════════════
//  B. REACTION TEST  (1 vs 1)
// ═══════════════════════════════════════════════════════════

export function playReaction(playerA, playerB, container, onComplete) {
    container.innerHTML = '';
    container.classList.add('active');
    Input.removeAllListeners();

    const isTouch = Input.getDeviceType() === 'touch';

    const wrapper = document.createElement('div');
    wrapper.className = 'skill-wrapper reaction-wrapper';
    wrapper.innerHTML = `
    <div class="reaction-label" id="reaction-label">Get Ready…</div>
    <div class="reaction-screen reaction-screen--red" id="reaction-screen">
      <div class="reaction-zone reaction-zone--left">
        <span>${playerA.name}</span>
        <span class="reaction-key">${isTouch ? 'TAP' : 'A'}</span>
      </div>
      <div class="reaction-divider"></div>
      <div class="reaction-zone reaction-zone--right">
        <span>${playerB.name}</span>
        <span class="reaction-key">${isTouch ? 'TAP' : 'L'}</span>
      </div>
    </div>
    <div class="minigame-result" id="reaction-result"></div>
  `;
    container.appendChild(wrapper);

    const screen = wrapper.querySelector('#reaction-screen');
    const label = wrapper.querySelector('#reaction-label');
    let phase = 'waiting'; // 'waiting' | 'green' | 'done'
    let greenTimeout = null;

    // Random delay 2-5s
    const delay = 2000 + Math.random() * 3000;

    greenTimeout = setTimeout(() => {
        phase = 'green';
        screen.classList.remove('reaction-screen--red');
        screen.classList.add('reaction-screen--green');
        label.textContent = 'GO! 🟢';
        // 🔊 Sound placeholder: green beep
        console.log('🔊 [Sound] reaction-go');
    }, delay);

    function resolve(winnerPlayer, premature) {
        if (phase === 'done') return;
        phase = 'done';

        if (greenTimeout) clearTimeout(greenTimeout);
        cleanup();

        const resultEl = container.querySelector('#reaction-result');

        if (premature) {
            // Premature reaction = they LOSE
            const loser = winnerPlayer; // the one who pressed is the loser
            const actualWinner = loser.id === playerA.id ? playerB : playerA;

            State.updateScore(actualWinner.id, 200);
            const sipPts = sipReward();
            State.addSip(loser.id);
            State.updateScore(loser.id, sipPts);

            // 🔊 Sound placeholder: buzzer
            console.log('🔊 [Sound] premature-buzz');
            label.textContent = 'Too Early! ❌';
            screen.classList.remove('reaction-screen--red', 'reaction-screen--green');
            screen.classList.add('reaction-screen--fail');
            resultEl.textContent = `❌ ${loser.name} jumped the gun! ${actualWinner.name} wins +200 pts · ${loser.name} sips (+${sipPts})`;
        } else {
            // Correct reaction
            const loser = winnerPlayer.id === playerA.id ? playerB : playerA;
            State.updateScore(winnerPlayer.id, 200);
            const sipPts = sipReward();
            State.addSip(loser.id);
            State.updateScore(loser.id, sipPts);

            // 🔊 Sound placeholder: reaction win
            console.log('🔊 [Sound] reaction-win');
            label.textContent = `${winnerPlayer.name} wins! ⚡`;
            resultEl.textContent = `⚡ ${winnerPlayer.name} +200 pts · ${loser.name} sips (+${sipPts})`;
        }

        resultEl.classList.add('visible');

        setTimeout(() => {
            container.classList.remove('active');
            container.innerHTML = '';
            onComplete();
        }, 2500);
    }

    // Input binding
    function cleanup() {
        if (!isTouch) {
            document.removeEventListener('keydown', keyHandler);
        } else {
            screen.removeEventListener('touchstart', touchHandler);
        }
    }

    let keyHandler, touchHandler;

    if (isTouch) {
        touchHandler = (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const midX = window.innerWidth / 2;
            const who = touch.clientX < midX ? playerA : playerB;

            if (phase === 'waiting') {
                resolve(who, true);
            } else if (phase === 'green') {
                resolve(who, false);
            }
        };
        screen.addEventListener('touchstart', touchHandler, { passive: false });
    } else {
        keyHandler = (e) => {
            let who = null;
            if (e.code === 'KeyA') who = playerA;
            else if (e.code === 'KeyL') who = playerB;
            if (!who) return;
            e.preventDefault();

            if (phase === 'waiting') {
                resolve(who, true);
            } else if (phase === 'green') {
                resolve(who, false);
            }
        };
        document.addEventListener('keydown', keyHandler);
    }
}


// ═══════════════════════════════════════════════════════════
//  C. CAMERA CHALLENGE  (Solo / Group)
// ═══════════════════════════════════════════════════════════

export function playCamera(player, promptText, container, onComplete) {
    container.innerHTML = '';
    container.classList.add('active');
    Input.removeAllListeners();

    const wrapper = document.createElement('div');
    wrapper.className = 'skill-wrapper camera-wrapper';
    wrapper.innerHTML = `
    <div class="minigame-title">📸 Challenge</div>
    <div class="content-card content-card--rtl glass-card">
      <p>${promptText}</p>
    </div>
    <div class="camera-feed-container" id="camera-feed-area">
      <p style="color:var(--clr-text-muted); text-align:center;">Loading camera…</p>
    </div>
    <div class="minigame-result" id="camera-result"></div>
  `;
    container.appendChild(wrapper);

    const feedArea = wrapper.querySelector('#camera-feed-area');
    let stream = null;

    // Try to get camera
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'user' } })
        .then((mediaStream) => {
            stream = mediaStream;
            feedArea.innerHTML = '';

            const video = document.createElement('video');
            video.autoplay = true;
            video.playsInline = true;
            video.muted = true;
            video.className = 'camera-video';
            video.srcObject = stream;
            feedArea.appendChild(video);

            const doneBtn = document.createElement('button');
            doneBtn.className = 'btn-start';
            doneBtn.style.marginTop = '1rem';
            doneBtn.textContent = 'Done ✓';
            doneBtn.addEventListener('click', () => finishCamera(true));
            wrapper.appendChild(doneBtn);
        })
        .catch(() => {
            // Fallback: text-only mode
            feedArea.innerHTML = `
        <div class="camera-fallback glass-card">
          <p>📵 Camera unavailable</p>
          <p style="color:var(--clr-text-muted); font-size:0.85rem; margin-top:0.5rem;">Text-only mode — complete the challenge verbally!</p>
        </div>
      `;
            const doneBtn = document.createElement('button');
            doneBtn.className = 'btn-start';
            doneBtn.style.marginTop = '1rem';
            doneBtn.textContent = 'Complete ✓';
            doneBtn.addEventListener('click', () => finishCamera(false));
            wrapper.appendChild(doneBtn);
        });

    function finishCamera(hadCamera) {
        // Stop camera stream
        if (stream) {
            stream.getTracks().forEach((t) => t.stop());
        }

        State.updateScore(player.id, 100);

        // 🔊 Sound placeholder: camera shutter / completion chime
        console.log('🔊 [Sound] challenge-complete');

        const resultEl = container.querySelector('#camera-result');
        resultEl.textContent = `✅ Challenge complete! ${player.name} +100 pts`;
        resultEl.classList.add('visible');

        setTimeout(() => {
            container.classList.remove('active');
            container.innerHTML = '';
            onComplete();
        }, 2000);
    }
}
