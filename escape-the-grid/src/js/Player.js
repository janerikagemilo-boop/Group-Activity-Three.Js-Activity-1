class Player {
  constructor() {
    this.speed = 5;
    this.jumpForce = 8;
    this.velocity = new THREE.Vector3();
    this.isOnGround = false;
    this.rotationY = 0;
    this.createPlayerMesh();
  }

  createPlayerMesh() {
    // Create player using standard geometries
    const bodyGeometry = new THREE.CylinderGeometry(0.4, 0.4, 1.2, 16);
    const headGeometry = new THREE.SphereGeometry(0.4, 16, 16);

    const material = new THREE.MeshStandardMaterial({
      color: 0x3498db,
      roughness: 0.7,
      metalness: 0.1,
    });

    // Create body
    this.mesh = new THREE.Mesh(bodyGeometry, material);
    this.mesh.position.set(0, 0.6, 0); // Center the cylinder

    // Create head and add to body
    const head = new THREE.Mesh(headGeometry, material);
    head.position.y = 1.0; // Position head on top of body
    this.mesh.add(head);

    this.mesh.position.set(0, 1, 0);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;

    // Add a direction indicator (arrow)
    const directionGeometry = new THREE.ConeGeometry(0.1, 0.3, 8);
    const directionMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    this.directionIndicator = new THREE.Mesh(
      directionGeometry,
      directionMaterial
    );
    this.directionIndicator.position.z = 0.8;
    this.mesh.add(this.directionIndicator);

    // Add player glow effect
    const glowGeometry = new THREE.SphereGeometry(0.6, 16, 16);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0x3498db,
      transparent: true,
      opacity: 0.3,
    });
    this.glow = new THREE.Mesh(glowGeometry, glowMaterial);
    this.mesh.add(this.glow);
  }

  update(deltaTime, keys, mazeGenerator) {
    const moveVector = new THREE.Vector3();

    // Movement input
    if (keys["KeyW"] || keys["ArrowUp"]) {
      moveVector.z -= 1;
    }
    if (keys["KeyS"] || keys["ArrowDown"]) {
      moveVector.z += 1;
    }
    if (keys["KeyA"] || keys["ArrowLeft"]) {
      moveVector.x -= 1;
    }
    if (keys["KeyD"] || keys["ArrowRight"]) {
      moveVector.x += 1;
    }

    // Normalize and apply speed
    if (moveVector.length() > 0) {
      moveVector.normalize().multiplyScalar(this.speed * deltaTime);

      // Rotate player to face movement direction
      this.rotationY = Math.atan2(moveVector.x, moveVector.z);
      this.mesh.rotation.y = this.rotationY;
    }

    // Apply movement with collision detection
    const newPosition = this.mesh.position.clone().add(moveVector);

    // Safe collision check - only if mazeGenerator is properly initialized
    let hasCollision = false;
    if (mazeGenerator && typeof mazeGenerator.checkCollision === "function") {
      try {
        hasCollision = mazeGenerator.checkCollision(
          newPosition.x,
          newPosition.z,
          0.5
        );
      } catch (error) {
        console.warn("Collision check failed:", error);
        hasCollision = false;
      }
    }

    if (!hasCollision) {
      this.mesh.position.copy(newPosition);
    }

    // Jumping
    if ((keys["Space"] || keys["KeyJ"]) && this.isOnGround) {
      this.velocity.y = this.jumpForce;
      this.isOnGround = false;
    }

    // Apply gravity
    this.velocity.y -= 20 * deltaTime;
    this.mesh.position.y += this.velocity.y * deltaTime;

    // Ground collision
    if (this.mesh.position.y <= 1) {
      this.mesh.position.y = 1;
      this.velocity.y = 0;
      this.isOnGround = true;
    }

    // Boundary checking - keep player in maze (safe fallback)
    const halfMazeSize = 8; // Reduced for safety
    this.mesh.position.x = THREE.MathUtils.clamp(
      this.mesh.position.x,
      -halfMazeSize,
      halfMazeSize
    );
    this.mesh.position.z = THREE.MathUtils.clamp(
      this.mesh.position.z,
      -halfMazeSize,
      halfMazeSize
    );

    // Update glow effect
    this.updateGlowEffect();
  }

  updateGlowEffect() {
    // Pulsing glow effect
    const pulse = Math.sin(Date.now() * 0.005) * 0.1 + 0.3;
    this.glow.material.opacity = pulse;
    this.glow.scale.setScalar(1 + pulse * 0.2);
  }
}
