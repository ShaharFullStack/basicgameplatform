/**
 * InputManager - Handles keyboard, mouse, and gamepad input
 */
export class InputManager {
    constructor() {
        // WASD controls
        this.keys = {
            w: false,
            a: false,
            s: false,
            d: false,
            shift: false,
            space: false
        };

        // Mouse controls
        this.mouse = new THREE.Vector2();
        this.mouseDelta = new THREE.Vector2();
        this.isMouseDown = false;
        this.mouseSensitivity = 0.002;
        this.isPointerLocked = false;

        // Gamepad controls
        this.gamepad = null;
        this.gamepadConnected = false;
        this.gamepadAxes = { leftX: 0, leftY: 0, rightX: 0, rightY: 0 };
        this.gamepadButtons = {
            a: false, b: false, x: false, y: false,
            lb: false, rb: false, lt: false, rt: false,
            start: false, select: false,
            leftStick: false, rightStick: false,
            dpadUp: false, dpadDown: false, dpadLeft: false, dpadRight: false
        };
        this.deadzone = 0.1;
        this.gamepadSensitivity = 3.0;

        this.onMouseMove = null;
        this.onWheel = null;
        this.onKeyAction = null;
        this.onGamepadConnected = null;
        this.onGamepadDisconnected = null;

        this.setupEventListeners();
        this.setupGamepadSupport();
    }

    setupGamepadSupport() {
        // Gamepad connection events
        window.addEventListener('gamepadconnected', (e) => {
            console.log('Gamepad connected:', e.gamepad.id);
            this.gamepad = e.gamepad;
            this.gamepadConnected = true;
            if (this.onGamepadConnected) {
                this.onGamepadConnected(e.gamepad);
            }
        });

        window.addEventListener('gamepaddisconnected', (e) => {
            console.log('Gamepad disconnected:', e.gamepad.id);
            this.gamepad = null;
            this.gamepadConnected = false;
            this.resetGamepadState();
            if (this.onGamepadDisconnected) {
                this.onGamepadDisconnected(e.gamepad);
            }
        });
    }

    resetGamepadState() {
        this.gamepadAxes = { leftX: 0, leftY: 0, rightX: 0, rightY: 0 };
        Object.keys(this.gamepadButtons).forEach(key => {
            this.gamepadButtons[key] = false;
        });
    }

    updateGamepadState() {
        if (!this.gamepadConnected) return;

        const gamepads = navigator.getGamepads();
        if (!gamepads || !gamepads[this.gamepad.index]) return;

        const gp = gamepads[this.gamepad.index];

        // Update axes with deadzone
        this.gamepadAxes.leftX = this.applyDeadzone(gp.axes[0]);
        this.gamepadAxes.leftY = this.applyDeadzone(gp.axes[1]);
        this.gamepadAxes.rightX = this.applyDeadzone(gp.axes[2]);
        this.gamepadAxes.rightY = this.applyDeadzone(gp.axes[3]);

        // Update buttons
        this.gamepadButtons.a = gp.buttons[0].pressed;
        this.gamepadButtons.b = gp.buttons[1].pressed;
        this.gamepadButtons.x = gp.buttons[2].pressed;
        this.gamepadButtons.y = gp.buttons[3].pressed;
        this.gamepadButtons.lb = gp.buttons[4].pressed;
        this.gamepadButtons.rb = gp.buttons[5].pressed;
        this.gamepadButtons.lt = gp.buttons[6].pressed;
        this.gamepadButtons.rt = gp.buttons[7].pressed;
        this.gamepadButtons.select = gp.buttons[8].pressed;
        this.gamepadButtons.start = gp.buttons[9].pressed;
        this.gamepadButtons.leftStick = gp.buttons[10].pressed;
        this.gamepadButtons.rightStick = gp.buttons[11].pressed;
        this.gamepadButtons.dpadUp = gp.buttons[12].pressed;
        this.gamepadButtons.dpadDown = gp.buttons[13].pressed;
        this.gamepadButtons.dpadLeft = gp.buttons[14].pressed;
        this.gamepadButtons.dpadRight = gp.buttons[15].pressed;
    }

    applyDeadzone(value) {
        return Math.abs(value) < this.deadzone ? 0 : value;
    }

    setupEventListeners() {
        const canvas = document.getElementById('gameCanvas');

        // Mouse controls
        canvas.addEventListener('mousedown', (e) => {
            this.isMouseDown = true;
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
            // Request pointer lock on click for immersive experience
            if (!this.isPointerLocked) {
                canvas.requestPointerLock();
            }
        });

        canvas.addEventListener('mousemove', (e) => {
            if (this.onMouseMove) {
                if (this.isPointerLocked) {
                    // Use raw movement data when pointer is locked; let consumer apply sensitivity
                    this.onMouseMove(e.movementX, e.movementY);
                } else {
                    // Allow mouse look without pointer lock; send raw deltas
                    const deltaX = e.clientX - this.mouse.x;
                    const deltaY = e.clientY - this.mouse.y;
                    this.onMouseMove(deltaX, deltaY);
                    this.mouse.x = e.clientX;
                    this.mouse.y = e.clientY;
                }
            }
        });

        canvas.addEventListener('mouseup', () => {
            this.isMouseDown = false;
        });

        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            if (this.onWheel) {
                this.onWheel(e.deltaY);
            }
        }, { passive: false });

        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            // Use e.code for consistent physical key mapping (WASD/Space/Shift)
            switch (e.code) {
                case 'KeyW': this.keys.w = true; break;
                case 'KeyA': this.keys.a = true; break;
                case 'KeyS': this.keys.s = true; break;
                case 'KeyD': this.keys.d = true; break;
                case 'ShiftLeft': case 'ShiftRight': this.keys.shift = true; break;
                case 'Space': this.keys.space = true; break;
                default:
                    // Fallback: handle letter keys via e.key
                    const key = e.key.toLowerCase();
                    if (key in this.keys) this.keys[key] = true;
            }

            // Special key actions
            if (this.onKeyAction) {
                this.onKeyAction(e.key, true);
            }

            // Escape to release pointer lock
            if (e.key === 'Escape' && this.isPointerLocked) {
                document.exitPointerLock();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            switch (e.code) {
                case 'KeyW': this.keys.w = false; break;
                case 'KeyA': this.keys.a = false; break;
                case 'KeyS': this.keys.s = false; break;
                case 'KeyD': this.keys.d = false; break;
                case 'ShiftLeft': case 'ShiftRight': this.keys.shift = false; break;
                case 'Space': this.keys.space = false; break;
                default:
                    const key = e.key.toLowerCase();
                    if (key in this.keys) this.keys[key] = false;
            }
        });
        
        // Pointer lock
        canvas.addEventListener('click', () => {
            if (!this.isPointerLocked) {
                canvas.requestPointerLock();
            }
        });
        
        document.addEventListener('pointerlockchange', () => {
            this.isPointerLocked = document.pointerLockElement === canvas;
        });
        
        // Mouse look when pointer is locked
        document.addEventListener('mousemove', (e) => {
            if (this.isPointerLocked && this.onMouseMove) {
                // Send raw movement; consumer applies sensitivity and clamping
                this.onMouseMove(e.movementX, e.movementY);
            }
        });
    }

    // Combined input methods for unified control
    getMovementInput() {
        // Update gamepad state
        this.updateGamepadState();

        const input = { x: 0, y: 0, sprint: false, jump: false };

        // Keyboard input
        if (this.keys.w || this.keys.dpadUp) input.y -= 1;
        if (this.keys.s || this.keys.dpadDown) input.y += 1;
        if (this.keys.a || this.keys.dpadLeft) input.x -= 1;
        if (this.keys.d || this.keys.dpadRight) input.x += 1;
        if (this.keys.shift || this.gamepadButtons.lb) input.sprint = true;
        if (this.keys.space || this.gamepadButtons.a) input.jump = true;

        // Gamepad input (analog sticks)
        if (this.gamepadConnected) {
            input.x += this.gamepadAxes.leftX * this.gamepadSensitivity;
            input.y += this.gamepadAxes.leftY * this.gamepadSensitivity;
            if (this.gamepadButtons.x) input.sprint = true; // X button for sprint
            if (this.gamepadButtons.b) input.jump = true; // B button for jump
        }

        // Normalize diagonal movement
        const length = Math.sqrt(input.x * input.x + input.y * input.y);
        if (length > 1) {
            input.x /= length;
            input.y /= length;
        }

        return input;
    }

    getCameraInput() {
        // Update gamepad state
        this.updateGamepadState();

        const input = { x: 0, y: 0 };

        // Gamepad right stick for camera control
        if (this.gamepadConnected) {
            input.x = this.gamepadAxes.rightX * this.gamepadSensitivity;
            input.y = this.gamepadAxes.rightY * this.gamepadSensitivity;
        }

        return input;
    }

    // Utility method to check if any movement input is active
    hasMovementInput() {
        const input = this.getMovementInput();
        return Math.abs(input.x) > 0 || Math.abs(input.y) > 0;
    }
}