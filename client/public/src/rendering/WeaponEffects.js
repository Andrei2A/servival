import * as THREE from 'three';

export class WeaponEffects {
  constructor(scene) {
    this.scene = scene;
    this.muzzleFlashes = [];
    this.bulletTrails = [];
    this.impacts = [];
  }

  createMuzzleFlash(position, direction) {
    const flashGeo = new THREE.SphereGeometry(0.15, 8, 8);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffaa00,
      transparent: true,
      opacity: 1.0,
    });
    const flash = new THREE.Mesh(flashGeo, flashMat);
    flash.position.copy(position);
    flash.position.x += direction.x * 0.8;
    flash.position.y += 1.3;
    flash.position.z += direction.z * 0.8;
    this.scene.add(flash);

    // Свет вспышки
    const light = new THREE.PointLight(0xffaa00, 3, 8);
    light.position.copy(flash.position);
    this.scene.add(light);

    this.muzzleFlashes.push({ mesh: flash, light, life: 0.08 });
  }

  createBulletTrail(from, to) {
    const points = [from.clone(), to.clone()];
    points[0].y += 1.3;
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({
      color: 0xffff88,
      transparent: true,
      opacity: 0.6,
    });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.bulletTrails.push({ line, life: 0.1 });
  }

  createImpact(position, isZombie) {
    const color = isZombie ? 0x880000 : 0xffaa00;
    const particleCount = 6;

    for (let i = 0; i < particleCount; i++) {
      const geo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
      const mat = new THREE.MeshBasicMaterial({ color });
      const particle = new THREE.Mesh(geo, mat);
      particle.position.copy(position);

      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 4,
        Math.random() * 3 + 1,
        (Math.random() - 0.5) * 4
      );

      this.scene.add(particle);
      this.impacts.push({ mesh: particle, velocity, life: 0.5 });
    }
  }

  update(deltaTime) {
    // Обновляем вспышки
    for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
      const f = this.muzzleFlashes[i];
      f.life -= deltaTime;
      if (f.life <= 0) {
        this.scene.remove(f.mesh);
        this.scene.remove(f.light);
        f.mesh.geometry.dispose();
        f.mesh.material.dispose();
        this.muzzleFlashes.splice(i, 1);
      }
    }

    // Обновляем следы пуль
    for (let i = this.bulletTrails.length - 1; i >= 0; i--) {
      const t = this.bulletTrails[i];
      t.life -= deltaTime;
      t.line.material.opacity = t.life / 0.1;
      if (t.life <= 0) {
        this.scene.remove(t.line);
        t.line.geometry.dispose();
        t.line.material.dispose();
        this.bulletTrails.splice(i, 1);
      }
    }

    // Обновляем частицы попадания
    for (let i = this.impacts.length - 1; i >= 0; i--) {
      const p = this.impacts[i];
      p.life -= deltaTime;
      p.velocity.y -= 9.8 * deltaTime;
      p.mesh.position.add(p.velocity.clone().multiplyScalar(deltaTime));

      if (p.life <= 0 || p.mesh.position.y < 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.impacts.splice(i, 1);
      }
    }
  }

  dispose() {
    this.muzzleFlashes.forEach(f => { this.scene.remove(f.mesh); this.scene.remove(f.light); });
    this.bulletTrails.forEach(t => this.scene.remove(t.line));
    this.impacts.forEach(p => this.scene.remove(p.mesh));
  }
}
