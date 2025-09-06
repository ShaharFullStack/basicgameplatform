/**
 * Main entry point for the game
 */
import { Game } from './Game.js';

// GLTFLoader compatibility fix for older Three.js versions
if (typeof GLTFLoader === 'undefined' && typeof THREE !== 'undefined' && THREE.GLTFLoader) {
    window.GLTFLoader = THREE.GLTFLoader;
}

// Start the game when page loads
window.addEventListener('load', () => {
    new Game();
});