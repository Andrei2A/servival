export class MouseInput {
  constructor(camera) {
    this.camera = camera;
    this.isLocked = false;
    this.shootCallback = null;
    this.lockCallback = null;

    const canvas = document.getElementById('game-canvas');

    // Клик по любому месту экрана запускает игру
    document.addEventListener('click', () => {
      if (!this.isLocked) {
        canvas.requestPointerLock();
      }
    });

    canvas.addEventListener('mousedown', (e) => {
      if (this.isLocked && e.button === 0 && this.shootCallback) {
        this.shootCallback();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement === canvas;

      const instructions = document.getElementById('instructions');
      const hud = document.getElementById('hud');
      const crosshair = document.getElementById('crosshair');

      if (this.isLocked) {
        instructions.style.display = 'none';
        hud.classList.add('active');
        crosshair.classList.add('active');
        if (this.lockCallback) this.lockCallback();
      } else {
        instructions.style.display = 'block';
        hud.classList.remove('active');
        crosshair.classList.remove('active');
      }
    });

    document.addEventListener('mousemove', (e) => {
      if (this.isLocked) {
        this.camera.handleMouseMove(e.movementX, e.movementY);
      }
    });
  }

  onShoot(callback) {
    this.shootCallback = callback;
  }

  onLock(callback) {
    this.lockCallback = callback;
  }
}
