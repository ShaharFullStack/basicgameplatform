# Character Animation Game

A 3D character animation game built with Three.js that supports GLB model loading and character movement controls.

## Project Structure

```
/
├── index.html              # Main HTML file
├── css/
│   └── styles.css         # Game styles
├── js/
│   ├── main.js            # Entry point
│   ├── Game.js            # Main game controller
│   ├── core/
│   │   ├── SceneManager.js    # Scene, camera, renderer setup
│   │   └── InputManager.js    # Keyboard and mouse input
│   └── character/
│       └── CharacterController.js # Character movement and animations
└── assets/
    ├── models/
    │   ├── nati.glb       # Character model
    │   └── nati.json      # Model metadata
    └── textures/          # Future texture files
```

## Features

- 3D character model loading (GLB format)
- Third-person camera system with mouse look
- WASD movement with running (Shift)
- Animation system with multiple character animations
- Pointer lock mouse controls
- Responsive design

## Controls

- **Click**: Enable pointer lock for mouse look
- **WASD**: Character movement
- **Shift + WASD**: Running
- **Space**: Jump animation
- **Mouse**: Camera rotation (when pointer locked)
- **Mouse Wheel**: Zoom in/out
- **Numbers 1-6**: Manual animation selection
- **ESC**: Release pointer lock

## Development

This is a client-side application using ES6 modules. Simply open `index.html` in a modern web browser that supports ES6 modules.

### Animation Mapping

The game automatically maps GLB animation tracks:
- NlaTrack.003 → walk
- NlaTrack.004 → run  
- NlaTrack.005 → idle
- NlaTrack.008 → hurt
- NlaTrack.010 → jump

## Browser Compatibility

Requires a modern browser with ES6 module support and WebGL capabilities.