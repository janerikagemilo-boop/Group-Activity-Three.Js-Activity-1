class MazeGenerator {
  constructor() {
    this.maze = null;
    this.grid = [];
    this.wallMaterial = new THREE.MeshStandardMaterial({
      color: 0x666666,
      roughness: 0.8,
      metalness: 0.2,
    });
    this.floorMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.9,
      metalness: 0.1,
    });
  }

  generateMaze(width, height) {
    console.log("🎯 Generating maze...");

    this.maze = new THREE.Group();
    this.maze.name = "Maze";

    // Initialize grid with proper dimensions
    this.grid = this.createEmptyGrid(width, height);

    // Generate maze using recursive backtracking
    this.carvePassages(1, 1);

    // Add entrance and exit
    this.grid[1][0] = 0; // Entrance
    this.grid[height - 2][width - 1] = 0; // Exit

    // Create 3D objects from grid
    this.createWalls();
    this.createFloor();
    this.createExitMarker();

    console.log(
      "✅ Maze generation complete! Grid size:",
      this.grid.length,
      "x",
      this.grid[0].length
    );
    return this.maze;
  }

  createEmptyGrid(width, height) {
    const grid = [];
    for (let y = 0; y < height; y++) {
      grid[y] = [];
      for (let x = 0; x < width; x++) {
        grid[y][x] = 1; // 1 = wall, 0 = path
      }
    }
    return grid;
  }

  carvePassages(x, y) {
    const directions = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].sort(() => Math.random() - 0.5);

    this.grid[y][x] = 0;

    for (const [dx, dy] of directions) {
      const nx = x + dx * 2;
      const ny = y + dy * 2;

      if (
        nx >= 0 &&
        nx < this.grid[0].length &&
        ny >= 0 &&
        ny < this.grid.length &&
        this.grid[ny][nx] === 1
      ) {
        this.grid[y + dy][x + dx] = 0;
        this.carvePassages(nx, ny);
      }
    }
  }

  createWalls() {
    const wallGeometry = new THREE.BoxGeometry(1, 2, 1);

    for (let y = 0; y < this.grid.length; y++) {
      for (let x = 0; x < this.grid[0].length; x++) {
        if (this.grid[y][x] === 1) {
          const wall = new THREE.Mesh(wallGeometry, this.wallMaterial);
          wall.position.set(
            x - this.grid[0].length / 2,
            1,
            y - this.grid.length / 2
          );
          wall.castShadow = true;
          wall.receiveShadow = true;
          this.maze.add(wall);
        }
      }
    }
  }

  createFloor() {
    const floorGeometry = new THREE.PlaneGeometry(
      this.grid[0].length,
      this.grid.length
    );
    const floor = new THREE.Mesh(floorGeometry, this.floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 0);
    floor.receiveShadow = true;
    this.maze.add(floor);

    // Add grid pattern to floor (visual only)
    const gridHelper = new THREE.GridHelper(
      Math.max(this.grid[0].length, this.grid.length),
      Math.max(this.grid[0].length, this.grid.length),
      0x444444,
      0x222222
    );
    gridHelper.position.y = 0.01; // Slightly above floor to avoid z-fighting
    this.maze.add(gridHelper);
  }

  createExitMarker() {
    // Create a visible exit marker
    const exitGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 16);
    const exitMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    const exitMarker = new THREE.Mesh(exitGeometry, exitMaterial);

    const exitX = this.grid[0].length - 1 - this.grid[0].length / 2;
    const exitZ = this.grid.length - 2 - this.grid.length / 2;

    exitMarker.position.set(exitX, 1.1, exitZ);
    this.maze.add(exitMarker);

    // Add glowing effect
    const exitLight = new THREE.PointLight(0x00ff00, 0.5, 3);
    exitLight.position.copy(exitMarker.position);
    this.maze.add(exitLight);
  }

  checkCollision(x, z, radius) {
    // Make sure grid is initialized
    if (!this.grid || !this.grid.length || !this.grid[0].length) {
      console.warn("Maze grid not initialized properly");
      return false;
    }

    const gridX = Math.floor(x + this.grid[0].length / 2);
    const gridZ = Math.floor(z + this.grid.length / 2);

    // Check if position is outside maze boundaries
    if (
      gridX < 0 ||
      gridX >= this.grid[0].length ||
      gridZ < 0 ||
      gridZ >= this.grid.length
    ) {
      return true;
    }

    // Check for walls at current position
    if (this.grid[gridZ][gridX] === 1) {
      return true;
    }

    // Also check adjacent cells for better collision
    const checkPositions = [
      [gridX, gridZ], // Current cell
      [gridX - 1, gridZ], // Left
      [gridX + 1, gridZ], // Right
      [gridX, gridZ - 1], // Up
      [gridX, gridZ + 1], // Down
    ];

    for (const [checkX, checkZ] of checkPositions) {
      if (
        checkX >= 0 &&
        checkX < this.grid[0].length &&
        checkZ >= 0 &&
        checkZ < this.grid.length
      ) {
        if (this.grid[checkZ][checkX] === 1) {
          // Calculate distance to this wall
          const wallX = checkX - this.grid[0].length / 2;
          const wallZ = checkZ - this.grid.length / 2;
          const distance = Math.sqrt((x - wallX) ** 2 + (z - wallZ) ** 2);

          if (distance < radius + 0.5) {
            // 0.5 is half wall width
            return true;
          }
        }
      }
    }

    return false;
  }

  getMazeSize() {
    if (!this.grid || !this.grid.length) {
      return { width: 0, height: 0 };
    }
    return {
      width: this.grid[0].length,
      height: this.grid.length,
    };
  }
}
