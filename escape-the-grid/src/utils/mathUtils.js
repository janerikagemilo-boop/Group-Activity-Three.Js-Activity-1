// Math utility functions for 3D games
class MathUtils {
  static DEG2RAD = Math.PI / 180;
  static RAD2DEG = 180 / Math.PI;

  // Convert degrees to radians
  static degToRad(degrees) {
    return degrees * this.DEG2RAD;
  }

  // Convert radians to degrees
  static radToDeg(radians) {
    return radians * this.RAD2DEG;
  }

  // Smooth damp function for smooth camera movement
  static smoothDamp(
    current,
    target,
    currentVelocity,
    smoothTime,
    maxSpeed,
    deltaTime
  ) {
    smoothTime = Math.max(0.0001, smoothTime);
    const num = 2 / smoothTime;
    const num2 = num * deltaTime;
    const num3 =
      1 / (1 + num2 + 0.48 * num2 * num2 + 0.235 * num2 * num2 * num2);
    let num4 = current - target;
    const num5 = target;
    const num6 = maxSpeed * smoothTime;
    num4 = Math.max(Math.min(num4, num6), -num6);
    target = current - num4;
    const num7 = (currentVelocity + num * num4) * deltaTime;
    currentVelocity = (currentVelocity - num * num7) * num3;
    let num8 = target + (num4 + num7) * num3;
    if (num5 - current > 0 === num8 > num5) {
      num8 = num5;
      currentVelocity = (num8 - num5) / deltaTime;
    }
    return [num8, currentVelocity];
  }

  // Check if a point is inside a circle
  static pointInCircle(pointX, pointZ, circleX, circleZ, radius) {
    const dx = pointX - circleX;
    const dz = pointZ - circleZ;
    return dx * dx + dz * dz <= radius * radius;
  }

  // Check if a point is inside a rectangle
  static pointInRect(pointX, pointZ, rectX, rectZ, rectWidth, rectHeight) {
    return (
      pointX >= rectX &&
      pointX <= rectX + rectWidth &&
      pointZ >= rectZ &&
      pointZ <= rectZ + rectHeight
    );
  }
}
