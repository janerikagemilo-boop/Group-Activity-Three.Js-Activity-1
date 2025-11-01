// Utility helper functions
class Helpers {
  static clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  static lerp(start, end, factor) {
    return start + (end - start) * factor;
  }

  static randomRange(min, max) {
    return Math.random() * (max - min) + min;
  }

  static randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  static distance2D(x1, z1, x2, z2) {
    return Math.sqrt((x2 - x1) ** 2 + (z2 - z1) ** 2);
  }

  static formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  // Check if two 3D positions are within a certain distance
  static isWithinDistance(pos1, pos2, distance) {
    return pos1.distanceTo(pos2) <= distance;
  }

  // Create a simple UUID
  static generateId() {
    return "id-" + Math.random().toString(36).substr(2, 9);
  }
}

// Export for use in other files
if (typeof module !== "undefined" && module.exports) {
  module.exports = Helpers;
}
