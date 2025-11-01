// Main game initialization with mission system
document.addEventListener("DOMContentLoaded", () => {
  console.log("🚀 Starting Escape the Grid - Mission Control...");

  let gameEngine = null;

  // Check if Three.js is available
  if (typeof THREE === "undefined") {
    showError(
      "Three.js library failed to load. Please check your internet connection."
    );
    return;
  }

  try {
    gameEngine = new GameEngine();
    gameEngine.init();

    // Setup mission control buttons
    setupMissionControls(gameEngine);
  } catch (error) {
    console.error("💥 Game initialization failed:", error);
    showError("Mission initialization failed: " + error.message);
  }
});

function setupMissionControls(gameEngine) {
  // Mission restart button
  document.getElementById("restartMissionBtn").addEventListener("click", () => {
    gameEngine.restart();
  });

  // Main menu button (restart for now)
  document.getElementById("mainMenuBtn").addEventListener("click", () => {
    gameEngine.restart();
  });

  // Global keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    // M for mission brief (when in game)
    if (e.code === "KeyM" && gameEngine.isRunning) {
      document.getElementById("missionBrief").classList.remove("hidden");
      gameEngine.isRunning = false;
    }

    // Escape to close mission brief
    if (e.code === "Escape") {
      const missionBrief = document.getElementById("missionBrief");
      if (!missionBrief.classList.contains("hidden")) {
        missionBrief.classList.add("hidden");
        if (gameEngine.missionState.status === "playing") {
          gameEngine.isRunning = true;
        }
      }
    }
  });
}

function showError(message) {
  const loadingScreen = document.getElementById("loadingScreen");
  if (loadingScreen) {
    loadingScreen.innerHTML = `
            <div class="loading-content">
                <h1 style="color: #e74c3c;">MISSION CONTROL ERROR</h1>
                <p style="margin: 20px 0; color: #ccc;">${message}</p>
                <button onclick="location.reload()" class="mission-btn" style="background: #e74c3c;">
                    RELAUNCH MISSION
                </button>
                <p style="margin-top: 20px; font-size: 12px; color: #666;">
                    Check console (F12) for technical details
                </p>
            </div>
        `;
  } else {
    alert("Mission Control Error: " + message);
  }
}

// Global error handler
window.addEventListener("error", (event) => {
  console.error("Global error caught:", event.error);
  document.getElementById("loadingStatus").textContent =
    "Error: " + event.error.message;
});

// Prevent context menu on right-click
document.addEventListener("contextmenu", (event) => {
  event.preventDefault();
});

// Export for testing
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    GameEngine,
    Player,
    MazeGenerator,
    CameraController,
    DebugUI,
  };
}
