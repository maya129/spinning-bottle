// ── Input Manager ──────────────────────────────────────────
// Cross-platform input abstraction: Touch vs Keyboard.

let _deviceType = null;
const _listeners = [];

// ── Device Detection ───────────────────────────────────────

export function detectDevice() {
    if (_deviceType) return _deviceType;

    const hasTouch =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia('(pointer: coarse)').matches;

    _deviceType = hasTouch ? 'touch' : 'desktop';
    document.documentElement.setAttribute('data-device', _deviceType);
    return _deviceType;
}

export function getDeviceType() {
    return _deviceType || detectDevice();
}

// ── Unified Action ─────────────────────────────────────────
// Fires callback on Spacebar (desktop) or touchstart (mobile).

export function onUnifiedAction(element, callback) {
    const device = getDeviceType();

    if (device === 'touch') {
        const handler = (e) => {
            e.preventDefault();
            callback(e);
        };
        element.addEventListener('touchstart', handler, { passive: false });
        _listeners.push({ element, event: 'touchstart', handler });
    } else {
        const handler = (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                callback(e);
            }
        };
        document.addEventListener('keydown', handler);
        _listeners.push({ element: document, event: 'keydown', handler });
    }
}

// ── Duel Controls ──────────────────────────────────────────
// Two-player simultaneous input.
// Mobile: left-half tap = P1, right-half tap = P2.
// Desktop: 'A' = P1, 'L' = P2.

export function onDuel(element, cbPlayer1, cbPlayer2) {
    const device = getDeviceType();

    if (device === 'touch') {
        const handler = (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const midX = window.innerWidth / 2;
            if (touch.clientX < midX) {
                cbPlayer1(e);
            } else {
                cbPlayer2(e);
            }
        };
        element.addEventListener('touchstart', handler, { passive: false });
        _listeners.push({ element, event: 'touchstart', handler });
    } else {
        const handler = (e) => {
            if (e.code === 'KeyA') {
                e.preventDefault();
                cbPlayer1(e);
            } else if (e.code === 'KeyL') {
                e.preventDefault();
                cbPlayer2(e);
            }
        };
        document.addEventListener('keydown', handler);
        _listeners.push({ element: document, event: 'keydown', handler });
    }
}

// ── Cleanup ────────────────────────────────────────────────

export function removeAllListeners() {
    _listeners.forEach(({ element, event, handler }) => {
        element.removeEventListener(event, handler);
    });
    _listeners.length = 0;
}

// ── Helper: instruction text ───────────────────────────────

export function actionLabel(verb = 'Start') {
    return getDeviceType() === 'touch'
        ? `Tap to ${verb}`
        : `Press SPACE to ${verb}`;
}

export function duelLabel() {
    return getDeviceType() === 'touch'
        ? 'Tap your side of the screen!'
        : 'Player 1: press A  •  Player 2: press L';
}
