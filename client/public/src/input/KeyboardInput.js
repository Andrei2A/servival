export class KeyboardInput {
  constructor() {
    this.keys = {};

    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  isPressed(code) {
    return !!this.keys[code];
  }

  getMovement() {
    let forward = 0;
    let right = 0;

    if (this.isPressed('KeyW') || this.isPressed('ArrowUp')) forward += 1;
    if (this.isPressed('KeyS') || this.isPressed('ArrowDown')) forward -= 1;
    if (this.isPressed('KeyA') || this.isPressed('ArrowLeft')) right -= 1;
    if (this.isPressed('KeyD') || this.isPressed('ArrowRight')) right += 1;

    // Нормализуем диагональное движение
    const length = Math.sqrt(forward * forward + right * right);
    if (length > 0) {
      forward /= length;
      right /= length;
    }

    return { forward, right };
  }

  getWeaponSwitch() {
    if (this.isPressed('Digit1')) return '1';
    if (this.isPressed('Digit2')) return '2';
    if (this.isPressed('Digit3')) return '3';
    if (this.isPressed('Digit4')) return '4';
    if (this.isPressed('Digit5')) return '5';
    if (this.isPressed('Digit6')) return '6';
    if (this.isPressed('Digit7')) return '7';
    return null;
  }

  isSprinting() {
    return this.isPressed('ShiftLeft') || this.isPressed('ShiftRight');
  }

  isCrouching() {
    return this.isPressed('ControlLeft') || this.isPressed('ControlRight') || this.isPressed('KeyC');
  }

}
