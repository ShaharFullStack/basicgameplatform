/**
 * CharacterController - Handles character movement, rotation, and animations
 */
export class CharacterController {
    constructor(sceneManager, inputManager) {
        this.sceneManager = sceneManager;
        this.inputManager = inputManager;
        this.model = null;
        this.mixer = null;
        this.actions = {};
        this.currentAction = null;
        
        // Character properties
        this.characterPosition = new THREE.Vector3(0, 0, 0);
        this.characterRotation = 0;
        this.moveSpeed = 3;
        this.runSpeedMultiplier = 2.0;
        this.rotationSpeed = 8;
        this.isMoving = false;
        this.isJumping = false;
        this.isTurning = false;
        this.lastRotation = 0;
        this.rotationDifference = 0;

        // Camera properties - TPS setup
        this.cameraHeight = 5; // Height above character
        this.cameraDistance = 8; // Distance behind character
        this.cameraOffset = new THREE.Vector3(0, 0, 0); // Optional offset
    // Use YXZ order so pitch (x) is applied before yaw (y) which is common for camera look
    this.cameraRotation = new THREE.Euler(0, 0, 0, 'YXZ'); // Camera rotation for mouse look
        this.mouseSensitivity = 0.002;
    }

    async loadCharacter() {
        const loader = new GLTFLoader();
        
        try {
            const gltf = await this.loadGLBFile('./assets/models/nati.glb', loader);
            this.handleGLTFLoad(gltf);
        } catch (error) {
            console.error('Error loading nati.glb:', error);
            this.createDemoCharacter();
        }
    }

    loadGLBFile(url, loader) {
        return new Promise((resolve, reject) => {
            loader.load(url, resolve, undefined, reject);
        });
    }

    handleGLTFLoad(gltf) {
        // Remove existing model
        if (this.model) {
            this.sceneManager.scene.remove(this.model);
        }

        // Create wrapper group for proper skinned mesh handling
        this.model = new THREE.Group();
        this.model.add(gltf.scene);
        
        // Configure shadows
        gltf.scene.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });

        // Scale and position
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        
        const maxSize = Math.max(size.x, size.y, size.z);
        const scale = maxSize > 10 ? 2 / maxSize : maxSize < 0.1 ? 10 : 1;
        
        gltf.scene.scale.setScalar(scale);
        gltf.scene.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
        
        this.model.position.copy(this.characterPosition);
        this.sceneManager.scene.add(this.model);

        // Setup animations
        this.setupAnimations(gltf);
        console.log('Character loaded successfully');
    }

    setupAnimations(gltf) {
        if (gltf.animations && gltf.animations.length > 0) {
            this.mixer = new THREE.AnimationMixer(gltf.scene);
            this.actions = {};

            gltf.animations.forEach((clip, index) => {
                const action = this.mixer.clipAction(clip);
                const animName = clip.name.toLowerCase();
                let standardName = this.mapAnimationName(animName, index);
                
                this.actions[standardName] = action;
                this.actions[animName] = action;
                
                console.log(`Animation ${index}: "${clip.name}" -> "${standardName}"`);
            });

            // Start with idle animation
            const idleAction = this.actions.idle || this.actions[Object.keys(this.actions)[10]];
            if (idleAction) {
                this.currentAction = idleAction;
                this.currentAction.play();
            }
        }
    }

    mapAnimationName(animName, index) {
        if (animName.includes('nlatrack')) {
            const trackNumber = animName.match(/\d+/);
            if (trackNumber) {
                const num = parseInt(trackNumber[0]);
                switch(num) {
                    case 3: return 'walk';
                    case 4: return 'run';
                    case 5: return 'idle';
                    case 7: return 'turn';
                    case 8: return 'hurt';
                    case 10: return 'jump';
                    default: return `anim_${num}`;
                }
            }
        }
        
        // Standard mappings
        if (animName.includes('idle')) return 'idle';
        if (animName.includes('walk')) return 'walk';
        if (animName.includes('run')) return 'run';
        if (animName.includes('jump')) return 'jump';
        if (animName.includes('turn')) return 'turn';
        if (animName.includes('hurt')) return 'hurt';
        
        return `anim_${index}`;
    }

    createDemoCharacter() {
        // Create simple demo character
        const group = new THREE.Group();
        
        // Body parts
        const bodyGeometry = new THREE.CylinderGeometry(0.3, 0.4, 1.2, 8);
        const bodyMaterial = new THREE.MeshLambertMaterial({ color: 0x4169E1 });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = 0.6;
        body.castShadow = true;
        group.add(body);

        // Add other body parts...
        this.model = group;
        this.model.position.copy(this.characterPosition);
        this.sceneManager.scene.add(group);
        
        console.log('Demo character created');
    }

    playAnimation(name) {
        if (!this.actions[name]) return;

        if (this.currentAction) {
            this.currentAction.fadeOut(0.3);
        }

        this.currentAction = this.actions[name];
        this.currentAction.reset().fadeIn(0.3).play();
    }

    updateMovement(delta, keys) {
        // Get combined input from keyboard and gamepad
        const input = this.inputManager.getMovementInput();
        
        let moveVector = new THREE.Vector3(input.x, 0, input.y);
        this.isMoving = moveVector.length() > 0;
        let isRunning = input.sprint;
        
        // Handle jump
        if (input.jump && !this.isJumping) {
            this.handleJump();
        }
        
        if (this.isMoving) {
            this.processMovement(moveVector, delta, isRunning);
        } else if (!this.isJumping && this.actions.idle && this.currentAction !== this.actions.idle) {
            this.playAnimation('idle');
        }
    }

    processMovement(moveVector, delta, isRunning) {
        moveVector.normalize();
        
        // Get camera's forward and right vectors for relative movement
        const cameraDirection = new THREE.Vector3();
        this.sceneManager.camera.getWorldDirection(cameraDirection);
        cameraDirection.y = 0; // Remove vertical component
        cameraDirection.normalize();
        
    const cameraRight = new THREE.Vector3();
    // Use world up vector directly for compatibility across Three.js versions
    cameraRight.crossVectors(cameraDirection, new THREE.Vector3(0, 1, 0));
        cameraRight.normalize();
        
        // Calculate movement relative to camera
        const finalMove = new THREE.Vector3();
        finalMove.addScaledVector(cameraRight, moveVector.x); // A/D keys (strafe)
        finalMove.addScaledVector(cameraDirection, -moveVector.z); // W/S keys (forward/backward)
        
        // Apply movement
        const currentSpeed = isRunning ? this.moveSpeed * this.runSpeedMultiplier : this.moveSpeed;
        this.characterPosition.add(finalMove.multiplyScalar(currentSpeed * delta));
        
        // Update character rotation to face movement direction or camera direction
        if (finalMove.length() > 0) {
            const targetRotation = Math.atan2(-finalMove.x, -finalMove.z);
            this.characterRotation = THREE.MathUtils.lerp(
                this.characterRotation, targetRotation, this.rotationSpeed * delta
            );
        } else {
            // When not moving, face the camera direction
            this.characterRotation = THREE.MathUtils.lerp(
                this.characterRotation, this.cameraRotation.y, this.rotationSpeed * delta
            );
        }
        
        // Update model
        if (this.model) {
            this.model.position.copy(this.characterPosition);
            this.model.rotation.y = this.characterRotation + Math.PI / 2;
        }
        
        // Animation priority system
        if (this.isJumping) {
            // Jump has highest priority, don't change animation
        } else {
            // Regular movement animations
            const targetAnimation = isRunning ? 'run' : 'walk';
            if (this.isMoving && this.actions[targetAnimation] && this.currentAction !== this.actions[targetAnimation]) {
                this.playAnimation(targetAnimation);
            } else if (!this.isMoving && this.actions.idle && this.currentAction !== this.actions.idle) {
                this.playAnimation('idle');
            }
        }
    }

    updateCamera() {
        // Calculate camera position behind character
        const cameraOffset = new THREE.Vector3(0, 0, this.cameraDistance);
        cameraOffset.applyEuler(this.cameraRotation);
        
        const cameraPosition = new THREE.Vector3();
        cameraPosition.copy(this.characterPosition);
        cameraPosition.add(cameraOffset);
        cameraPosition.y += this.cameraHeight;
        
        // Smooth camera movement
        this.sceneManager.camera.position.lerp(cameraPosition, 0.1);
        
        // Look at character with slight offset for better view
        const lookAtTarget = new THREE.Vector3();
        lookAtTarget.copy(this.characterPosition);
        lookAtTarget.y += 1.5; // Look slightly above character's center
        
        this.sceneManager.camera.lookAt(lookAtTarget);
    }

    handleMouseMove(deltaX, deltaY) {
        // Update camera rotation based on mouse movement
        this.cameraRotation.y -= deltaX * this.mouseSensitivity;
        this.cameraRotation.x -= deltaY * this.mouseSensitivity;
        
        // Clamp vertical rotation to prevent flipping
        this.cameraRotation.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, this.cameraRotation.x));
        
        // Update camera immediately for responsive feel
        this.updateCamera();
    }

    handleGamepadCamera(delta) {
        // Handle gamepad camera input
        const cameraInput = this.inputManager.getCameraInput();
        if (cameraInput.x !== 0 || cameraInput.y !== 0) {
            this.cameraRotation.y -= cameraInput.x * this.mouseSensitivity * delta * 60; // Scale for frame rate
            this.cameraRotation.x -= cameraInput.y * this.mouseSensitivity * delta * 60;
            
            // Clamp vertical rotation
            this.cameraRotation.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, this.cameraRotation.x));
            
            this.updateCamera();
        }
    }

    handleWheel(deltaY) {
        // Adjust camera distance with mouse wheel
        this.cameraDistance = Math.max(3, Math.min(15, this.cameraDistance + deltaY * 0.01));
        this.updateCamera();
    }

    handleJump() {
        if (!this.isJumping && this.actions.jump) {
            this.isJumping = true;
            this.playAnimation('jump');
            
            // Reset jump state after animation duration
            setTimeout(() => {
                this.isJumping = false;
            }, 1000); // Adjust based on your jump animation length
        }
    }

    update(delta) {
        if (this.mixer) {
            this.mixer.update(delta);
        }
        this.updateCamera();
    }
}