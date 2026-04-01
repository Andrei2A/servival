export class MouseInput {
  constructor(camera) {
    this.camera = camera;
    this.isLocked = false;
    this.shootCallback = null;
    this.lockCallback = null;

    const canvas = document.getElementById('game-canvas');

    canvas.addEventListener('mousedown', (e) => {
      if (this.isLocked && e.button === 0 && this.shootCallback) {
        this.shootCallback();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement === canvas;

      const hud = document.getElementById('hud');
      const crosshair = document.getElementById('crosshair');

      if (this.isLocked) {
        hud.classList.add('active');
        crosshair.classList.add('active');
        if (this.lockCallback) this.lockCallback();
      } else {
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
