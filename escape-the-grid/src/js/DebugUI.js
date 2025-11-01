class DebugUI {
  constructor(game) {
    this.game = game;
    this.gui = null;
    this.setupGUI();
  }

  setupGUI() {
    // Check if dat.GUI is available
    if (typeof dat === "undefined") {
      console.warn("dat.GUI not available, creating basic debug panel");
      this.createBasicDebugPanel();
      return;
    }

    try {
      this.gui = new dat.GUI({
        width: 300,
        name: "Mission Debug",
      });

      this.setupDebugFolders();
    } catch (error) {
      console.error("Failed to create dat.GUI:", error);
      this.createBasicDebugPanel();
    }
  }

  createBasicDebugPanel() {
    // Create a simple HTML-based debug panel
    const debugPanel = document.createElement("div");
    debugPanel.style.cssText = `
            position: absolute;
            top: 150px;
            right: 20px;
            background: rgba(0,0,0,0.8);
            color: #0f0;
            padding: 15px;
            border-radius: 5px;
            font-family: monospace;
            font-size: 12px;
            z-index: 100;
            border: 1px solid #0f0;
        `;

    debugPanel.innerHTML = `
            <div style="margin-bottom: 10px; font-weight: bold;">DEBUG PANEL</div>
            <div>Player Speed: <span id="debugSpeed">5</span></div>
            <div>Time Left: <span id="debugTime">120</span>s</div>
            <div>Energy Cells: <span id="debugCells">0/3</span></div>
            <button onclick="gameEngine.player.speed += 1" style="margin: 5px; padding: 5px;">Speed+</button>
            <button onclick="gameEngine.player.speed = Math.max(1, gameEngine.player.speed - 1)" style="margin: 5px; padding: 5px;">Speed-</button>
            <button onclick="gameEngine.timeLeft += 30" style="margin: 5px; padding: 5px;">+30s</button>
        `;

    document.getElementById("gameContainer").appendChild(debugPanel);
    this.basicPanel = debugPanel;
  }

  setupDebugFolders() {
    // Player settings
    const playerFolder = this.gui.addFolder("Player Controls");
    playerFolder.add(this.game.player, "speed", 1, 15).name("Move Speed");
    playerFolder.add(this.game.player, "jumpForce", 5, 20).name("Jump Force");

    // Camera settings
    const cameraFolder = this.gui.addFolder("Camera");
    cameraFolder
      .add(this.game.cameraController, "currentMode", ["first", "third", "top"])
      .name("Camera Mode")
      .onChange((mode) => {
        this.game.cameraController.setMode(mode);
      });

    // Mission settings
    const missionFolder = this.gui.addFolder("Mission");
    missionFolder.add(this.game, "timeLeft", 0, 300).name("Time Left").listen();
    missionFolder
      .add(this.game.missionState.objectives.collectibles, "collected", 0, 6)
      .name("Cells Collected")
      .listen();

    // Debug actions
    const debugFolder = this.gui.addFolder("Debug Actions");
    debugFolder.add(this, "completeMission").name("Complete Mission");
    debugFolder.add(this, "addEnergyCell").name("Add Energy Cell");
    debugFolder.add(this, "resetMission").name("Reset Mission");

    playerFolder.open();
    missionFolder.open();
  }

  completeMission() {
    this.game.missionState.objectives.collectibles.collected = 3;
    this.game.missionState.objectives.reachExit = true;
    this.game.checkMissionComplete();
  }

  addEnergyCell() {
    if (this.game.missionState.objectives.collectibles.collected < 6) {
      this.game.missionState.objectives.collectibles.collected++;
      this.game.score += 100;
      this.game.updateObjectiveUI();
    }
  }

  resetMission() {
    this.game.restart();
  }

  destroy() {
    if (this.gui) {
      this.gui.destroy();
    }
    if (this.basicPanel) {
      this.basicPanel.remove();
    }
  }
}
