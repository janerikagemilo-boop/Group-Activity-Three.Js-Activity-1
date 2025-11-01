class CameraController {
  constructor(target) {
    this.target = target;
    this.currentMode = "third";
    this.modes = {
      first: { distance: 0, height: 0.8, angle: 0 },
      third: { distance: 6, height: 3, angle: 0 },
      top: { distance: 15, height: 15, angle: -Math.PI / 2 },
    };

    this.createCamera();
    this.setMode("third");
    this.setupEventListeners();
  }

  createCamera() {
    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
  }

  setMode(mode) {
    if (!this.modes[mode]) {
      console.warn(`Camera mode '${mode}' not found. Using 'third' instead.`);
      mode = "third";
    }

    this.currentMode = mode;
    console.log(`📷 Camera mode switched to: ${mode}`);
  }

  cycleMode() {
    const modes = Object.keys(this.modes);
    const currentIndex = modes.indexOf(this.currentMode);
    const nextIndex = (currentIndex + 1) % modes.length;
    this.setMode(modes[nextIndex]);
  }

  update() {
    if (!this.target) return;

    const targetPos = this.target.position.clone();
    const config = this.modes[this.currentMode];

    switch (this.currentMode) {
      case "first":
        // First-person: camera at player's head level
        this.camera.position.copy(targetPos);
        this.camera.position.y += config.height;
        // Look in the direction the player is facing
        const lookDirection = new THREE.Vector3(0, 0, -1);
        lookDirection.applyQuaternion(this.target.quaternion);
        this.camera.lookAt(
          targetPos.x + lookDirection.x,
          targetPos.y + lookDirection.y,
          targetPos.z + lookDirection.z
        );
        break;

      case "third":
        // Third-person: behind and above player
        const angle = this.target.rotation.y;
        const offsetX = Math.sin(angle) * config.distance;
        const offsetZ = Math.cos(angle) * config.distance;

        this.camera.position.set(
          targetPos.x - offsetX,
          targetPos.y + config.height,
          targetPos.z - offsetZ
        );
        this.camera.lookAt(targetPos);
        break;

      case "top":
        // Top-down: directly above looking down
        this.camera.position.set(
          targetPos.x,
          targetPos.y + config.height,
          targetPos.z
        );
        this.camera.rotation.x = config.angle;
        this.camera.lookAt(targetPos.x, 0, targetPos.z);
        break;
    }
  }

  setupEventListeners() {
    window.addEventListener("keydown", (e) => {
      if (e.code === "KeyC") {
        this.cycleMode();
        e.preventDefault();
      }
    });
  }

  getCurrentModeName() {
    return this.currentMode.charAt(0).toUpperCase() + this.currentMode.slice(1);
  }
}
