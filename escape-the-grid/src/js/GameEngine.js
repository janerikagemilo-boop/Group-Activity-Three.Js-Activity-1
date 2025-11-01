class GameEngine {
  constructor() {
    this.scene = null;
    this.renderer = null;
    this.camera = null;
    this.isRunning = false;
    this.missionState = {
      objectives: {
        collectibles: { required: 3, collected: 0 },
        reachExit: false,
        timeBonus: true,
      },
      status: "playing", // 'playing', 'success', 'failed'
      message: "",
    };

    this.loadingSteps = [
      "Creating scene...",
      "Setting up renderer...",
      "Initializing lighting...",
      "Generating maze...",
      "Creating player...",
      "Setting up camera...",
      "Creating mission objectives...",
      "Starting game loop...",
    ];
  }

  init() {
    console.log("🚀 Starting game initialization...");
    this.updateLoadingStatus(0);

    // Check if Three.js is properly loaded
    if (typeof THREE === "undefined") {
      this.updateLoadingStatus("Error: Three.js not loaded");
      throw new Error("Three.js library failed to load");
    }

    try {
      // Step 1: Create scene (Activity 1.1)
      this.updateLoadingStatus(1);
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x001122);
      this.scene.fog = new THREE.Fog(0x001122, 10, 50);
      console.log("✅ Scene created");

      // Step 2: Create renderer (Activity 1.6)
      this.updateLoadingStatus(2);
      this.renderer = new THREE.WebGLRenderer({ antialias: true });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      document
        .getElementById("gameContainer")
        .prepend(this.renderer.domElement);
      console.log("✅ Renderer created");

      // Step 3: Setup lighting
      this.updateLoadingStatus(3);
      this.setupLighting();
      console.log("✅ Lighting setup");

      // Step 4: Generate maze (Activity 1.7) - Initialize this FIRST
      this.updateLoadingStatus(4);
      this.mazeGenerator = new MazeGenerator();
      if (!this.mazeGenerator) {
        throw new Error("Failed to create maze generator");
      }
      this.maze = this.mazeGenerator.generateMaze(10, 10);
      if (!this.maze) {
        throw new Error("Failed to generate maze");
      }
      this.scene.add(this.maze);
      console.log("✅ Maze generated - Grid ready for collision detection");

      // Step 5: Create player (Activity 1.3) - AFTER maze is ready
      this.updateLoadingStatus(5);
      this.player = new Player();
      if (!this.player) {
        throw new Error("Failed to create player");
      }
      this.scene.add(this.player.mesh);
      console.log("✅ Player created");

      // Step 6: Setup camera (Activity 1.5)
      this.updateLoadingStatus(6);
      this.cameraController = new CameraController(this.player.mesh);
      if (!this.cameraController) {
        throw new Error("Failed to create camera controller");
      }
      this.camera = this.cameraController.camera;
      console.log("✅ Camera setup");

      // Step 7: Create mission objects
      this.updateLoadingStatus(7);
      this.createMissionObjects();
      console.log("✅ Mission objects created");

      // Initialize game state
      this.score = 0;
      this.timeLeft = 120;
      this.startTime = Date.now();

      // Setup events
      this.setupEventListeners();

      // Setup debug UI (Activity 1.8)
      if (typeof dat !== "undefined") {
        this.debugUI = new DebugUI(this);
      }

      this.isRunning = true;
      this.clock = new THREE.Clock();

      // Hide loading screen and show mission brief
      setTimeout(() => {
        document.getElementById("loadingScreen").style.display = "none";
        this.showMissionBrief();
        console.log("🎮 Game ready! Maze collision system active");
      }, 1000);

      this.gameLoop();
    } catch (error) {
      console.error("❌ Initialization failed:", error);
      this.updateLoadingStatus("Error: " + error.message);
      this.showErrorScreen(error.message);
    }
  }

  createMissionObjects() {
    // Create collectibles (energy cells)
    this.collectibles = [];
    const collectibleGeometry = new THREE.SphereGeometry(0.3, 16, 16);
    const collectibleMaterial = new THREE.MeshPhongMaterial({
      color: 0x00ff00,
      emissive: 0x004400,
      shininess: 100,
    });

    // Place collectibles in valid positions
    const positions = [
      { x: -6, z: -6 },
      { x: 6, z: -6 },
      { x: -6, z: 6 },
      { x: 6, z: 6 },
      { x: 0, z: 0 },
      { x: 3, z: -3 },
    ];

    positions.forEach((pos) => {
      const collectible = new THREE.Mesh(
        collectibleGeometry,
        collectibleMaterial
      );
      collectible.position.set(pos.x, 1, pos.z);
      collectible.castShadow = true;
      this.scene.add(collectible);
      this.collectibles.push(collectible);
    });

    // Create exit portal
    this.createExitPortal();

    // Create obstacles
    this.createObstacles();

    // Create mission markers
    this.createMissionMarkers();
  }

  createExitPortal() {
    // Exit portal geometry
    const portalGeometry = new THREE.CylinderGeometry(1, 1, 0.2, 32);
    const portalMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ff00,
      transparent: true,
      opacity: 0.7,
    });

    this.exitPortal = new THREE.Mesh(portalGeometry, portalMaterial);
    this.exitPortal.position.set(8, 0.1, 8); // Top-right corner
    this.exitPortal.rotation.x = Math.PI / 2;
    this.scene.add(this.exitPortal);

    // Portal light
    this.portalLight = new THREE.PointLight(0x00ff00, 1, 5);
    this.portalLight.position.copy(this.exitPortal.position);
    this.portalLight.position.y = 2;
    this.scene.add(this.portalLight);

    // Portal particles
    this.portalParticles = [];
    for (let i = 0; i < 20; i++) {
      const particleGeometry = new THREE.SphereGeometry(0.05, 8, 8);
      const particleMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
      const particle = new THREE.Mesh(particleGeometry, particleMaterial);

      const angle = (i / 20) * Math.PI * 2;
      const radius = 1.2;
      particle.position.set(
        this.exitPortal.position.x + Math.cos(angle) * radius,
        0.5,
        this.exitPortal.position.z + Math.sin(angle) * radius
      );

      this.scene.add(particle);
      this.portalParticles.push({
        mesh: particle,
        angle: angle,
        speed: 0.02 + Math.random() * 0.02,
        height: 0.5 + Math.random() * 1.5,
      });
    }
  }

  createObstacles() {
    this.obstacles = [];

    // Rotating blades
    const bladeGeometry = new THREE.CylinderGeometry(0.1, 0.1, 2, 8);
    const bladeMaterial = new THREE.MeshStandardMaterial({ color: 0xff4444 });

    const bladePositions = [
      { x: -4, z: -2 },
      { x: 0, z: -4 },
      { x: 4, z: -2 },
    ];

    bladePositions.forEach((pos, i) => {
      const blade = new THREE.Mesh(bladeGeometry, bladeMaterial);
      blade.position.set(pos.x, 1, pos.z);
      blade.castShadow = true;
      this.scene.add(blade);
      this.obstacles.push({
        mesh: blade,
        type: "rotating",
        speed: 2 + i * 0.5,
      });
    });

    // Moving pistons
    const pistonGeometry = new THREE.BoxGeometry(1.5, 1, 0.5);
    const pistonMaterial = new THREE.MeshStandardMaterial({ color: 0x4444ff });

    const pistonPositions = [
      { x: -2, z: 3 },
      { x: 3, z: 0 },
    ];

    pistonPositions.forEach((pos, i) => {
      const piston = new THREE.Mesh(pistonGeometry, pistonMaterial);
      piston.position.set(pos.x, 0.5, pos.z);
      piston.castShadow = true;
      this.scene.add(piston);
      this.obstacles.push({
        mesh: piston,
        type: "piston",
        originalY: 0.5,
        range: 1.5,
        speed: 1,
        timeOffset: i * Math.PI,
      });
    });
  }

  createMissionMarkers() {
    // Create 3D text markers for objectives (Activity 1.11)
    this.create3DText("EXIT →", 9, 2, 8, 0x00ff00);
    this.create3DText("ENERGY CELLS REQUIRED: 3", 0, 2, -8, 0xffff00);
  }

  create3DText(text, x, y, z, color) {
    // Simple 3D text using basic geometry
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    canvas.width = 512;
    canvas.height = 128;

    context.fillStyle = "#000000";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.font = "bold 40px Arial";
    context.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, canvas.width / 2, canvas.height / 2);

    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ map: texture });
    const sprite = new THREE.Sprite(material);
    sprite.position.set(x, y, z);
    sprite.scale.set(4, 1, 1);
    this.scene.add(sprite);
  }

  updateLoadingStatus(step) {
    const statusElement = document.getElementById("loadingStatus");
    if (statusElement) {
      if (typeof step === "number") {
        statusElement.textContent = this.loadingSteps[step];
      } else {
        statusElement.textContent = step;
      }
    }
  }

  setupLighting() {
    const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(20, 30, 10);
    directionalLight.castShadow = true;
    this.scene.add(directionalLight);

    this.playerLight = new THREE.PointLight(0x3498db, 0.5, 10);
    this.scene.add(this.playerLight);
  }

  setupEventListeners() {
    window.addEventListener("resize", () => this.onWindowResize());

    this.keys = {};
    window.addEventListener("keydown", (e) => {
      this.keys[e.code] = true;

      // Quick restart
      if (e.code === "KeyR") {
        this.restart();
      }
    });
    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
    });

    // Mission brief close
    document.getElementById("startMissionBtn").addEventListener("click", () => {
      document.getElementById("missionBrief").classList.add("hidden");
      this.isRunning = true;
    });
  }

  showMissionBrief() {
    const missionBrief = document.getElementById("missionBrief");
    missionBrief.classList.remove("hidden");

    document.getElementById(
      "missionObjective"
    ).textContent = `Collect ${this.missionState.objectives.collectibles.required} Energy Cells`;
    document.getElementById("missionTime").textContent = `${Math.floor(
      this.timeLeft / 60
    )}:${(this.timeLeft % 60).toString().padStart(2, "0")}`;
  }

  update(deltaTime) {
    if (!this.isRunning || this.missionState.status !== "playing") return;

    try {
      // Update player with safe collision checking
      if (this.player && this.mazeGenerator) {
        this.player.update(deltaTime, this.keys, this.mazeGenerator);
      }

      // Update camera
      if (this.cameraController) {
        this.cameraController.update();
      }

      // Update effects
      if (this.playerLight && this.player) {
        this.playerLight.position.copy(this.player.mesh.position);
        this.playerLight.position.y += 2;
      }

      // Update game objects
      this.updateObstacles(deltaTime);
      this.updateCollectibles(deltaTime);
      this.updatePortalEffects(deltaTime);

      // Check game state
      this.checkMissionProgress();
      this.updateTimer(deltaTime);
      this.updateUI();
    } catch (error) {
      console.error("Error in game update:", error);
    }
  }

  updateObstacles(deltaTime) {
    const currentTime = Date.now() * 0.001;

    this.obstacles.forEach((obstacle) => {
      switch (obstacle.type) {
        case "rotating":
          obstacle.mesh.rotation.y += obstacle.speed * deltaTime;
          break;
        case "piston":
          obstacle.mesh.position.y =
            obstacle.originalY +
            Math.sin(currentTime * obstacle.speed + obstacle.timeOffset) *
              obstacle.range;
          break;
      }
    });
  }

  updateCollectibles(deltaTime) {
    const currentTime = Date.now() * 0.002;

    this.collectibles.forEach((collectible) => {
      collectible.rotation.y += deltaTime * 2;
      collectible.position.y = 1 + Math.sin(currentTime) * 0.2;
    });
  }

  updatePortalEffects(deltaTime) {
    this.portalParticles.forEach((particle) => {
      particle.angle += particle.speed;
      particle.mesh.position.x =
        this.exitPortal.position.x + Math.cos(particle.angle) * 1.2;
      particle.mesh.position.z =
        this.exitPortal.position.z + Math.sin(particle.angle) * 1.2;
      particle.mesh.position.y =
        0.5 + Math.sin(Date.now() * 0.003 + particle.angle) * particle.height;
    });

    // Pulse portal light
    this.portalLight.intensity = 0.5 + Math.sin(Date.now() * 0.002) * 0.5;
  }

  checkMissionProgress() {
    const playerPos = this.player.mesh.position;

    // Check collectible collisions
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const collectible = this.collectibles[i];
      const distance = playerPos.distanceTo(collectible.position);

      if (distance < 1) {
        this.scene.remove(collectible);
        this.collectibles.splice(i, 1);

        this.missionState.objectives.collectibles.collected++;
        this.score += 100;

        this.createCollectionEffect(collectible.position);
        this.updateObjectiveUI();

        console.log(
          `🔋 Energy cell collected! (${this.missionState.objectives.collectibles.collected}/${this.missionState.objectives.collectibles.required})`
        );
      }
    }

    // Check exit portal collision
    const exitDistance = playerPos.distanceTo(this.exitPortal.position);
    if (exitDistance < 1.5) {
      this.missionState.objectives.reachExit = true;
      this.checkMissionComplete();
    }

    // Check obstacle collisions (penalty)
    this.obstacles.forEach((obstacle) => {
      const distance = playerPos.distanceTo(obstacle.mesh.position);
      if (distance < 1.2) {
        this.score = Math.max(0, this.score - 5);
      }
    });
  }

  checkMissionComplete() {
    const objectives = this.missionState.objectives;

    if (
      objectives.reachExit &&
      objectives.collectibles.collected >= objectives.collectibles.required
    ) {
      // Mission Success!
      this.missionState.status = "success";

      // Calculate bonus points
      const timeBonus = Math.floor(this.timeLeft) * 10;
      const completionBonus = 500;
      this.score += timeBonus + completionBonus;

      this.missionState.message =
        `MISSION SUCCESS!\n\n` +
        `Energy Cells: ${objectives.collectibles.collected}/${objectives.collectibles.required}\n` +
        `Time Bonus: +${timeBonus} points\n` +
        `Completion Bonus: +${completionBonus} points\n` +
        `Final Score: ${this.score}`;

      this.endMission();
    } else if (objectives.reachExit) {
      // Reached exit but missing collectibles
      this.missionState.message =
        `MISSION FAILED!\n\n` +
        `You reached the exit but only collected ${objectives.collectibles.collected} of ${objectives.collectibles.required} energy cells.\n` +
        `Return to the maze and find the remaining energy cells!`;

      // Teleport player back to center
      this.player.mesh.position.set(0, 1, 0);
      this.missionState.objectives.reachExit = false;

      this.showTemporaryMessage(this.missionState.message, 3000);
    }
  }

  updateTimer(deltaTime) {
    this.timeLeft -= deltaTime;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.missionState.status = "failed";
      this.missionState.message =
        `MISSION FAILED!\n\n` +
        `Time's up! You only collected ${this.missionState.objectives.collectibles.collected} of ${this.missionState.objectives.collectibles.required} energy cells.\n` +
        `Better luck next time!`;
      this.endMission();
    }
  }

  updateUI() {
    document.getElementById("timer").textContent = Math.ceil(this.timeLeft);
    document.getElementById("score").textContent = this.score;
    document.getElementById(
      "collectibles"
    ).textContent = `${this.missionState.objectives.collectibles.collected}/${this.missionState.objectives.collectibles.required}`;
    document.getElementById(
      "position"
    ).textContent = `${this.player.mesh.position.x.toFixed(
      1
    )}, ${this.player.mesh.position.y.toFixed(
      1
    )}, ${this.player.mesh.position.z.toFixed(1)}`;

    // Update objective status
    this.updateObjectiveUI();
  }

  updateObjectiveUI() {
    const objectivesElement = document.getElementById("missionObjectives");
    if (objectivesElement) {
      const objectives = this.missionState.objectives;
      objectivesElement.innerHTML = `
                <div class="objective ${
                  objectives.collectibles.collected >=
                  objectives.collectibles.required
                    ? "completed"
                    : ""
                }">
                    ${
                      objectives.collectibles.collected >=
                      objectives.collectibles.required
                        ? "✅"
                        : "⏳"
                    } 
                    Collect Energy Cells: ${
                      objectives.collectibles.collected
                    }/${objectives.collectibles.required}
                </div>
                <div class="objective ${
                  objectives.reachExit ? "completed" : ""
                }">
                    ${objectives.reachExit ? "✅" : "⏳"} 
                    Reach the Exit Portal
                </div>
                <div class="objective ${
                  this.timeLeft > 0 ? "in-progress" : "failed"
                }">
                    ${this.timeLeft > 0 ? "⏰" : "💀"} 
                    Time Remaining: ${Math.ceil(this.timeLeft)}s
                </div>
            `;
    }
  }

  createCollectionEffect(position) {
    // Particle explosion effect
    for (let i = 0; i < 8; i++) {
      const geometry = new THREE.SphereGeometry(0.05, 4, 4);
      const material = new THREE.MeshBasicMaterial({ color: 0xffff00 });
      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(position);
      this.scene.add(particle);

      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 4,
        Math.random() * 3,
        (Math.random() - 0.5) * 4
      );

      const startTime = Date.now();
      const animate = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        if (elapsed < 1) {
          particle.position.add(velocity.clone().multiplyScalar(0.016));
          velocity.y -= 0.1;
          requestAnimationFrame(animate);
        } else {
          this.scene.remove(particle);
        }
      };
      animate();
    }
  }

  showTemporaryMessage(message, duration) {
    const tempMessage = document.createElement("div");
    tempMessage.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0,0,0,0.9);
            color: white;
            padding: 20px;
            border: 2px solid #e74c3c;
            border-radius: 10px;
            z-index: 1000;
            text-align: center;
            font-family: Arial, sans-serif;
        `;
    tempMessage.textContent = message;
    document.getElementById("gameContainer").appendChild(tempMessage);

    setTimeout(() => {
      document.getElementById("gameContainer").removeChild(tempMessage);
    }, duration);
  }

  endMission() {
    this.isRunning = false;

    // Show mission result screen
    setTimeout(() => {
      this.showMissionResult();
    }, 1000);
  }

  showMissionResult() {
    const resultScreen = document.getElementById("missionResult");
    const resultTitle = document.getElementById("resultTitle");
    const resultMessage = document.getElementById("resultMessage");
    const resultScore = document.getElementById("resultScore");

    if (this.missionState.status === "success") {
      resultTitle.textContent = "🎉 MISSION SUCCESS! 🎉";
      resultTitle.style.color = "#00ff00";
    } else {
      resultTitle.textContent = "💀 MISSION FAILED";
      resultTitle.style.color = "#ff4444";
    }

    resultMessage.textContent = this.missionState.message;
    resultScore.textContent = `Final Score: ${this.score}`;

    resultScreen.classList.remove("hidden");
  }

  restart() {
    console.log("🔄 Restarting mission...");

    // Clear scene
    this.scene.remove(this.maze);
    this.collectibles.forEach((obj) => this.scene.remove(obj));
    this.obstacles.forEach((obj) => this.scene.remove(obj.mesh));
    this.scene.remove(this.exitPortal);
    this.scene.remove(this.portalLight);
    this.portalParticles.forEach((p) => this.scene.remove(p.mesh));

    // Remove any 3D text sprites
    this.scene.children = this.scene.children.filter(
      (child) => !(child instanceof THREE.Sprite)
    );

    // Reset game state
    this.missionState = {
      objectives: {
        collectibles: { required: 3, collected: 0 },
        reachExit: false,
        timeBonus: true,
      },
      status: "playing",
      message: "",
    };

    this.score = 0;
    this.timeLeft = 120;

    // Regenerate everything
    this.maze = this.mazeGenerator.generateMaze(10, 10);
    this.scene.add(this.maze);
    this.createMissionObjects();

    // Reset player
    this.player.mesh.position.set(0, 1, 0);
    this.player.velocity.set(0, 0, 0);

    // Hide result screen
    document.getElementById("missionResult").classList.add("hidden");

    this.isRunning = true;
  }

  gameLoop() {
    const deltaTime = Math.min(this.clock.getDelta(), 0.1);

    if (this.isRunning) {
      this.update(deltaTime);

      // Update FPS counter
      this.fps = 1 / deltaTime;
      document.getElementById("fps").textContent = Math.round(this.fps);
    }

    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(() => this.gameLoop());
  }

  onWindowResize() {
    if (this.camera && this.renderer) {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
  }
}
