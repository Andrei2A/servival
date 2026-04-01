import * as THREE from 'three';

export class WeaponEffects {
  constructor(scene) {
    this.scene = scene;
    this.muzzleFlashes = [];
    this.bulletTrails = [];
    this.impacts = [];
    this.bloodSplats = [];
    this.grenades = [];
    this.acidPools = [];
    this.cameraShake = { intensity: 0, decay: 8 };
  }

  shakeCamera(intensity) {
    this.cameraShake.intensity = Math.max(this.cameraShake.intensity, intensity);
  }

  getCameraShakeOffset() {
    if (this.cameraShake.intensity < 0.001) return { x: 0, y: 0 };
    const i = this.cameraShake.intensity;
    return {
      x: (Math.random() - 0.5) * i * 0.1,
      y: (Math.random() - 0.5) * i * 0.1,
    };
  }

  createAcidPool(position) {
    const poolGeo = new THREE.CircleGeometry(0.8, 8);
    const poolMat = new THREE.MeshBasicMaterial({
      color: 0x44ff44,
      transparent: true,
      opacity: 0.7,
    });
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(position.x, 0.03, position.z);
    pool.rotation.x = -Math.PI / 2;
    this.scene.add(pool);

    const glow = new THREE.PointLight(0x44ff44, 2, 4);
    glow.position.set(position.x, 0.3, position.z);
    this.scene.add(glow);

    this.acidPools.push({ mesh: pool, light: glow, life: 5, x: position.x, z: position.z, radius: 1.5, damage: 3 });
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
    const particleCount = isZombie ? 12 : 6;
    const bloodColors = [0x880000, 0xaa0000, 0x660000];

    for (let i = 0; i < particleCount; i++) {
      const color = isZombie
        ? bloodColors[Math.floor(Math.random() * bloodColors.length)]
        : 0xffaa00;
      const geo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
      const mat = new THREE.MeshBasicMaterial({ color });
      const particle = new THREE.Mesh(geo, mat);
      particle.position.copy(position);

      const spread = isZombie ? 6 : 4;
      const upForce = isZombie ? (Math.random() * 5 + 2) : (Math.random() * 3 + 1);
      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * spread,
        upForce,
        (Math.random() - 0.5) * spread
      );

      this.scene.add(particle);
      this.impacts.push({ mesh: particle, velocity, life: isZombie ? 0.8 : 0.5 });
    }

    // Blood splat on ground for zombie hits
    if (isZombie) {
      const splatGeo = new THREE.CircleGeometry(0.3, 8);
      const splatMat = new THREE.MeshBasicMaterial({
        color: bloodColors[Math.floor(Math.random() * bloodColors.length)],
        transparent: true,
        opacity: 0.8,
      });
      const splat = new THREE.Mesh(splatGeo, splatMat);
      splat.position.set(position.x, 0.02, position.z);
      splat.rotation.x = -Math.PI / 2;
      this.scene.add(splat);

      // Remove oldest if exceeding max
      if (this.bloodSplats.length >= 50) {
        const oldest = this.bloodSplats.shift();
        this.scene.remove(oldest.mesh);
        oldest.mesh.geometry.dispose();
        oldest.mesh.material.dispose();
      }

      this.bloodSplats.push({ mesh: splat, life: 10 });
    }
  }

  update(deltaTime, camera) {
    // Camera shake decay
    if (this.cameraShake.intensity > 0) {
      this.cameraShake.intensity -= this.cameraShake.decay * deltaTime;
      if (this.cameraShake.intensity < 0) this.cameraShake.intensity = 0;
      if (camera) {
        const shake = this.getCameraShakeOffset();
        camera.position.x += shake.x;
        camera.position.y += shake.y;
      }
    }

    // Update acid pools
    for (let i = this.acidPools.length - 1; i >= 0; i--) {
      const pool = this.acidPools[i];
      pool.life -= deltaTime;
      pool.mesh.material.opacity = Math.max(0, (pool.life / 5) * 0.7);
      pool.light.intensity = Math.max(0, (pool.life / 5) * 2);
      if (pool.life <= 0) {
        this.scene.remove(pool.mesh);
        this.scene.remove(pool.light);
        pool.mesh.geometry.dispose();
        pool.mesh.material.dispose();
        this.acidPools.splice(i, 1);
      }
    }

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

    // Update blood splats (fade over 10 seconds)
    for (let i = this.bloodSplats.length - 1; i >= 0; i--) {
      const s = this.bloodSplats[i];
      s.life -= deltaTime;
      s.mesh.material.opacity = Math.max(0, (s.life / 10) * 0.8);
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mesh.material.dispose();
        this.bloodSplats.splice(i, 1);
      }
    }
  }

  dispose() {
    this.muzzleFlashes.forEach(f => { this.scene.remove(f.mesh); this.scene.remove(f.light); });
    this.bulletTrails.forEach(t => this.scene.remove(t.line));
    this.impacts.forEach(p => this.scene.remove(p.mesh));
    this.bloodSplats.forEach(s => { this.scene.remove(s.mesh); s.mesh.geometry.dispose(); s.mesh.material.dispose(); });
  }
}
