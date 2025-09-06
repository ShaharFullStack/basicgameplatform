/**
 * Game - Main game class that orchestrates all systems
 */
import { SceneManager } from './core/SceneManager.js';
import { InputManager } from './core/InputManager.js';
import { CharacterController } from './character/CharacterController.js';

export class Game {
    constructor() {
        this.clock = new THREE.Clock();
        this.sceneManager = new SceneManager();
        this.inputManager = new InputManager();
        this.characterController = new CharacterController(this.sceneManager, this.inputManager);
        
        this.init();
    }

    async init() {
        // Initialize systems
        this.sceneManager.init();
        
        // Pass input manager to scene manager for access in character controller
        this.sceneManager.inputManager = this.inputManager;
        
        // Setup input callbacks
        this.setupInputCallbacks();
        
        // Load character
        await this.characterController.loadCharacter();
        
        // Start game loop
        this.animate();
        
        console.log('Game initialized successfully');
    }

    setupInputCallbacks() {
        // Mouse movement callback
        this.inputManager.onMouseMove = (deltaX, deltaY) => {
            this.characterController.handleMouseMove(deltaX, deltaY);
        };

        // Mouse wheel callback
        this.inputManager.onWheel = (deltaY) => {
            this.characterController.handleWheel(deltaY);
        };

        // Key action callback
        this.inputManager.onKeyAction = (key, isPressed) => {
            if (!isPressed) return;
            
            // Handle special keys
            if (key === ' ') {
                this.characterController.handleJump();
            }
        };
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const delta = this.clock.getDelta();
        
        // Update character movement
        this.characterController.updateMovement(delta, this.inputManager.keys);
        
        // Update gamepad camera control
        this.characterController.handleGamepadCamera(delta);
        
        // Update character animations and camera
        this.characterController.update(delta);
        
        // Render scene
        this.sceneManager.render();
    }
}