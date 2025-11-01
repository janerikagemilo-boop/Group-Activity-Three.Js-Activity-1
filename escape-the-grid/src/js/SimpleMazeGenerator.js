class SimpleMazeGenerator {
  constructor() {
    this.maze = new THREE.Group();
    this.grid = this.createSimpleGrid();
  }

  createSimpleGrid() {
    // Create a simple 10x10 grid with basic walls
    const grid = [];
    for (let y = 0; y < 10; y++) {
      grid[y] = [];
      for (let x = 0; x < 10; x++) {
        // Create boundary walls and some internal walls
        if (x === 0 || x === 9 || y === 0 || y === 9) {
          grid[y][x] = 1; // Wall
        } else if (x === 5 && y > 2 && y < 7) {
          grid[y][x] = 1; // Vertical wall
        } else {
          grid[y][x] = 0; // Path
        }
      }
    }
    return grid;
  }

  generateMaze(width, height) {
    console.log("🎯 Generating simple maze...");

    const wallGeometry = new THREE.BoxGeometry(1, 2, 1);
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x666666 });

    // Create walls from grid
    for (let y = 0; y < this.grid.length; y++) {
      for (let x = 0; x < this.grid[0].length; x++) {
        if (this.grid[y][x] === 1) {
          const wall = new THREE.Mesh(wallGeometry, wallMaterial);
          wall.position.set(x - 5, 1, y - 5);
          wall.castShadow = true;
          this.maze.add(wall);
        }
      }
    }

    // Create floor
    const floorGeometry = new THREE.PlaneGeometry(10, 10);
    const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.maze.add(floor);

    console.log("✅ Simple maze generated");
    return this.maze;
  }

  checkCollision(x, z, radius) {
    const gridX = Math.floor(x + 5);
    const gridZ = Math.floor(z + 5);

    // Boundary check
    if (gridX < 0 || gridX >= 10 || gridZ < 0 || gridZ >= 10) {
      return true;
    }

    // Wall check
    return this.grid[gridZ][gridX] === 1;
  }
}
