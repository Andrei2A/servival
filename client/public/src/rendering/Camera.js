import * as THREE from 'three';

export class ThirdPersonCamera {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      200
    );

    // Настройки камеры
    this.distance = 6;
    this.heightOffset = 3;
    this.lookAtHeightOffset = 1.5;

    // Углы поворота
    this.yaw = 0;   // горизонтальный поворот
    this.pitch = 0.3; // вертикальный поворот (немного сверху)

    this.pitchMin = -0.5;
    this.pitchMax = 1.2;

    // Чувствительность мыши
    this.sensitivity = 1.0;

    // Плавность
    this.smoothing = 8;
    this.currentPosition = new THREE.Vector3(0, 5, 10);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
    });
  }

  handleMouseMove(dx, dy) {
    const s = 0.002 * this.sensitivity;
    this.yaw -= dx * s;
    this.pitch += dy * s;
    this.pitch = Math.max(this.pitchMin, Math.min(this.pitchMax, this.pitch));
  }

  update(targetPosition, deltaTime) {
    // Вычисляем желаемую позицию камеры
    const offsetX = Math.sin(this.yaw) * Math.cos(this.pitch) * this.distance;
    const offsetY = Math.sin(this.pitch) * this.distance + this.heightOffset;
    const offsetZ = Math.cos(this.yaw) * Math.cos(this.pitch) * this.distance;

    const desiredPosition = new THREE.Vector3(
      targetPosition.x + offsetX,
      targetPosition.y + offsetY,
      targetPosition.z + offsetZ
    );

    // Плавное движение к желаемой позиции
    const t = 1 - Math.exp(-this.smoothing * deltaTime);
    this.currentPosition.lerp(desiredPosition, t);

    this.camera.position.copy(this.currentPosition);

    // Камера смотрит на игрока (чуть выше центра)
    const lookAtPos = new THREE.Vector3(
      targetPosition.x,
      targetPosition.y + this.lookAtHeightOffset,
      targetPosition.z
    );
    this.camera.lookAt(lookAtPos);
  }

  getForwardDirection() {
    return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  getRightDirection() {
    return new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
  }
}
