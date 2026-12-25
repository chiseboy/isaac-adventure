const touchMode = {
    get matches() {
        return navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches ||
            matchMedia('(max-width: 767px), (max-height: 500px) and (hover: none)').matches;
    }
};
function syncTouchLayout() {
    document.documentElement.classList.toggle('touch-layout', touchMode.matches);
}
syncTouchLayout();
window.addEventListener('resize', syncTouchLayout);
const touchPanel = document.getElementById('touch');
const stick = document.getElementById('stick');
const thumb = stick.querySelector('span');
const held = new Map();
const taps = new Set();
let stickPointer = null;
let touchX = 0;
let touchY = 0;

function moveStick(event) {
    if (event.pointerId !== stickPointer) return;
    const rect = stick.getBoundingClientRect();
    const radius = rect.width * 0.28;
    const x = (event.clientX - rect.left - rect.width / 2) / radius;
    const y = (event.clientY - rect.top - rect.height / 2) / radius;
    const distance = Math.hypot(x, y);
    const scale = Math.max(1, distance);
    touchX = distance < 0.2 ? 0 : x / scale;
    touchY = distance < 0.2 ? 0 : y / scale;
    thumb.style.transform = `translate(${touchX * radius}px, ${touchY * radius}px)`;
}

stick.onpointerdown = event => {
    if (stickPointer !== null) return;
    stickPointer = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    moveStick(event);
};
stick.onpointermove = moveStick;
function resetStick() {
    stickPointer = null;
    touchX = touchY = 0;
    thumb.style.transform = '';
}
stick.onlostpointercapture = resetStick;

for (const button of touchPanel.querySelectorAll('button')) {
    button.onpointerdown = event => {
        button.setPointerCapture(event.pointerId);
        held.set(event.pointerId, button);
        button.classList.add('held');
        taps.add(button.dataset.action);
    };
    button.onlostpointercapture = event => {
        held.delete(event.pointerId);
        if (![...held.values()].includes(button)) button.classList.remove('held');
    };
}
function resetTouch() {
    resetStick();
    for (const button of held.values()) button.classList.remove('held');
    held.clear();
    taps.clear();
}
window.addEventListener('blur', resetTouch);
window.addEventListener('resize', resetTouch);
document.addEventListener('visibilitychange', resetTouch);

class Controls {
    constructor(scene) {
        this.scene = scene;
        resetTouch();
        touchPanel.hidden = true;

        this.keys = scene.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,

            arrowUp: Phaser.Input.Keyboard.KeyCodes.UP,
            arrowDown: Phaser.Input.Keyboard.KeyCodes.DOWN,
            arrowLeft: Phaser.Input.Keyboard.KeyCodes.LEFT,
            arrowRight: Phaser.Input.Keyboard.KeyCodes.RIGHT,

            attack: Phaser.Input.Keyboard.KeyCodes.SPACE,
            jump: Phaser.Input.Keyboard.KeyCodes.J,
            kick: Phaser.Input.Keyboard.KeyCodes.K,
            block: Phaser.Input.Keyboard.KeyCodes.L,
            special: Phaser.Input.Keyboard.KeyCodes.I,
            runLeft: Phaser.Input.Keyboard.KeyCodes.SHIFT,
            runRight: Phaser.Input.Keyboard.KeyCodes.SHIFT,
            pause: Phaser.Input.Keyboard.KeyCodes.P,
            restart: Phaser.Input.Keyboard.KeyCodes.R,
            start: Phaser.Input.Keyboard.KeyCodes.ENTER
        });

        this.pad = null;

        if (scene.input.gamepad) {
            const onConnected = pad => {
                this.pad = pad;
            };
            const gamepad = scene.input.gamepad;
            gamepad.on('connected', onConnected);
            scene.events.once('shutdown', () => gamepad.off('connected', onConnected));

            if (scene.input.gamepad.total > 0) {
                this.pad = scene.input.gamepad.getPad(0);
            }
        }
    }

    update() {
        if (!this.pad && this.scene.input.gamepad && this.scene.input.gamepad.total > 0) {
            this.pad = this.scene.input.gamepad.getPad(0);
        }
    }

    getMovement() {
        let x = touchX;
        let y = touchY;

        if (this.keys.left.isDown || this.keys.arrowLeft.isDown) x -= 1;
        if (this.keys.right.isDown || this.keys.arrowRight.isDown) x += 1;
        if (this.keys.up.isDown || this.keys.arrowUp.isDown) y -= 1;
        if (this.keys.down.isDown || this.keys.arrowDown.isDown) y += 1;

        if (this.pad) {
            const deadZone = 0.18;

            let stickX = this.pad.axes.length > 0 ? this.pad.axes[0].getValue() : 0;
            let stickY = this.pad.axes.length > 1 ? this.pad.axes[1].getValue() : 0;

            if (Math.abs(stickX) < deadZone) stickX = 0;
            if (Math.abs(stickY) < deadZone) stickY = 0;

            if (this.pad.left) stickX = -1;
            if (this.pad.right) stickX = 1;
            if (this.pad.up) stickY = -1;
            if (this.pad.down) stickY = 1;

            if (Math.abs(stickX) > Math.abs(x)) x = stickX;
            if (Math.abs(stickY) > Math.abs(y)) y = stickY;
        }

        const length = Math.hypot(x, y);

        if (length > 1) {
            x /= length;
            y /= length;
        }

        return { x, y };
    }

    isRunning() {
        const keyboardRun = Math.hypot(touchX, touchY) >= 0.98 || this.keys.runLeft.isDown || this.keys.runRight.isDown;

        if (!this.pad) return keyboardRun;

        // Standard mapping: button 1 is B / Circle.
        const gamepadRun = this.pad.buttons[1] && this.pad.buttons[1].pressed;

        return keyboardRun || gamepadRun;
    }

    attackJustPressed() {
        const keyboardAttack = taps.delete('attack') || Phaser.Input.Keyboard.JustDown(this.keys.attack);

        let gamepadAttack = false;

        if (this.pad && this.pad.buttons[2]) {
            const button = this.pad.buttons[2];

            if (button.pressed && !button._isaacWasPressed) {
                gamepadAttack = true;
            }

            button._isaacWasPressed = button.pressed;
        }

        return keyboardAttack || gamepadAttack;
    }

    jumpJustPressed() {
        const keyboardJump = taps.delete('jump') || Phaser.Input.Keyboard.JustDown(this.keys.jump);
        const button = this.pad?.buttons[0];
        const gamepadJump = button?.pressed && !button._isaacWasPressed;
        if (button) button._isaacWasPressed = button.pressed;
        return keyboardJump || gamepadJump;
    }

    kickJustPressed() {
        const keyboardKick = taps.delete('kick') || Phaser.Input.Keyboard.JustDown(this.keys.kick);
        const button = this.pad?.buttons[3];
        const gamepadKick = button?.pressed && !button._isaacWasPressed;
        if (button) button._isaacWasPressed = button.pressed;
        return keyboardKick || gamepadKick;
    }

    isBlocking() {
        return touchPanel.querySelector('[data-action="block"]').classList.contains("held") || this.keys.block.isDown || Boolean(this.pad?.buttons[4]?.pressed);
    }

    specialJustPressed() {
        const keyboardSpecial = taps.delete('special') || Phaser.Input.Keyboard.JustDown(this.keys.special);
        const button = this.pad?.buttons[5];
        const gamepadSpecial = button?.pressed && !button._isaacWasPressed;
        if (button) button._isaacWasPressed = button.pressed;
        return keyboardSpecial || gamepadSpecial;
    }

    startJustPressed() {
        const keyboardStart = Phaser.Input.Keyboard.JustDown(this.keys.start);
        const start = this.pad?.buttons[9];
        const confirm = this.pad?.buttons[0];
        const gamepadStart = (start?.pressed && !start._isaacWasPressed) ||
            (confirm?.pressed && !confirm._isaacWasPressed);
        if (start) start._isaacWasPressed = start.pressed;
        if (confirm) confirm._isaacWasPressed = confirm.pressed;
        return keyboardStart || gamepadStart;
    }

    pauseJustPressed(isGameOver = false) {
        const keyboardPause = Phaser.Input.Keyboard.JustDown(this.keys.pause);
        const keyboardRestart = Phaser.Input.Keyboard.JustDown(this.keys.restart);

        let gamepadPause = false;

        if (this.pad && this.pad.buttons[9]) {
            const button = this.pad.buttons[9];

            if (button.pressed && !button._isaacWasPressed) {
                gamepadPause = true;
            }

            button._isaacWasPressed = button.pressed;
        }

        return taps.delete('pause') || (isGameOver ? keyboardRestart : keyboardPause) || gamepadPause;
    }
}
