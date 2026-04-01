import * as THREE from 'three';

export class ZombieModel {
  constructor(scene, zombieTypeOrRedEyed = false) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.isDead = false;
    this.deathTimer = 0;

    // Support both old boolean API and new string API
    let zombieType;
    if (typeof zombieTypeOrRedEyed === 'string') {
      zombieType = zombieTypeOrRedEyed;
    } else {
      zombieType = zombieTypeOrRedEyed ? 'red' : 'regular';
    }
    this.zombieType = zombieType;
    this.isRedEyed = (zombieType === 'red');

    // Colors per type
    let skinColor, clothColor, tearColor;
    switch (zombieType) {
      case 'boss':
        skinColor = 0x440000; clothColor = 0x1a0a0a; tearColor = 0x220000;
        break;
      case 'red':
        skinColor = 0x7a4a7a; clothColor = 0x553355; tearColor = 0x882244;
        break;
      case 'fat':
        skinColor = 0x556633; clothColor = 0x3d4a22; tearColor = 0x2e3818;
        break;
      case 'crawler':
        skinColor = 0x444433; clothColor = 0x333322; tearColor = 0x2a2a1a;
        break;
      case 'runner':
        skinColor = 0x8a6a6a; clothColor = 0x993333; tearColor = 0x772222;
        break;
      case 'spitter':
        skinColor = 0x33aa33; clothColor = 0x225522; tearColor = 0x116611;
        break;
      case 'exploder':
        skinColor = 0xcc6622; clothColor = 0x994411; tearColor = 0x883300;
        break;
      case 'invisible':
        skinColor = 0x888888; clothColor = 0x666666; tearColor = 0x555555;
        break;
      case 'screamer':
        skinColor = 0xccccaa; clothColor = 0x998877; tearColor = 0x887766;
        break;
      case 'dog':
        skinColor = 0x554433; clothColor = 0x443322; tearColor = 0x332211;
        break;
      case 'tank':
        skinColor = 0x553333; clothColor = 0x2a1a1a; tearColor = 0x331111;
        break;
      default: // regular
        skinColor = 0x6a9a5a; clothColor = 0x556644; tearColor = 0x445533;
        break;
    }

    this.isBoss = (zombieType === 'boss');
    this.isDog = (zombieType === 'dog');

    // Dog zombie uses a completely different body structure
    if (this.isDog) {
      this._buildDogModel(skinColor, clothColor);
      scene.add(this.group);
      return;
    }

    // Dimension multipliers per type
    const bodyWidthMul = zombieType === 'fat' ? 1.5 : (zombieType === 'runner' ? 0.7 : (zombieType === 'tank' ? 1.4 : (zombieType === 'exploder' ? 1.3 : 1.0)));
    const bodyHeightMul = zombieType === 'fat' ? 0.7 : (zombieType === 'exploder' ? 1.1 : 1.0);
    const legHeightMul = zombieType === 'runner' ? 1.3 : 1.0;
    const legWidthMul = zombieType === 'runner' ? 0.8 : 1.0;

    // Ноги (группы с ботинками внутри)
    const legGeo = new THREE.BoxGeometry(0.25 * legWidthMul, 0.55 * legHeightMul, 0.3);
    const legMat = new THREE.MeshStandardMaterial({ color: tearColor });
    const shoeGeo = new THREE.BoxGeometry(0.35, 0.15, 0.45);
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x443333 });

    const leftLegGroup = new THREE.Group();
    leftLegGroup.position.set(-0.17 * bodyWidthMul, 0.43, 0);
    const leftLegMesh = new THREE.Mesh(legGeo, legMat);
    leftLegMesh.castShadow = true;
    leftLegGroup.add(leftLegMesh);
    const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
    leftShoe.position.set(0, -0.35 * legHeightMul, 0);
    leftLegGroup.add(leftShoe);
    this.group.add(leftLegGroup);
    this.leftLeg = leftLegGroup;

    const rightLegGroup = new THREE.Group();
    rightLegGroup.position.set(0.17 * bodyWidthMul, 0.43, 0);
    const rightLegMesh = new THREE.Mesh(legGeo, legMat);
    rightLegMesh.castShadow = true;
    rightLegGroup.add(rightLegMesh);
    const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
    rightShoe.position.set(0, -0.35 * legHeightMul, 0);
    rightLegGroup.add(rightShoe);
    this.group.add(rightLegGroup);
    this.rightLeg = rightLegGroup;

    // Тело (сгорбленное, рваная одежда)
    const bodyGeo = new THREE.BoxGeometry(0.75 * bodyWidthMul, 0.85 * bodyHeightMul, 0.45);
    const bodyMat = new THREE.MeshStandardMaterial({ color: clothColor });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.set(0, 1.1, 0);
    body.rotation.x = 0.15; // сгорблен
    body.castShadow = true;
    this.group.add(body);

    // Рваный кусок одежды
    const tearGeo = new THREE.BoxGeometry(0.3, 0.2, 0.1);
    const tearMat = new THREE.MeshStandardMaterial({ color: tearColor });
    const tear = new THREE.Mesh(tearGeo, tearMat);
    tear.position.set(0.2, 0.85, -0.25);
    tear.rotation.z = 0.3;
    this.group.add(tear);

    // Голова (группа — чтобы глаза и рот двигались вместе)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.78, -0.08);

    const headScale = zombieType === 'boss' ? 1.5 : (zombieType === 'fat' ? 1.2 : 1.0);
    const headGeo = new THREE.BoxGeometry(0.5 * headScale, 0.5 * headScale, 0.5 * headScale);
    const headMat = new THREE.MeshStandardMaterial({ color: skinColor });
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    // Глаза — внутри головы (позиции относительно головы)
    const eyeGeo = new THREE.BoxGeometry(0.1, 0.1, 0.06);
    let eyeColor;
    let eyeEmissiveIntensity;
    switch (zombieType) {
      case 'boss':
        eyeColor = 0xff0000; eyeEmissiveIntensity = 5.0;
        break;
      case 'red':
        eyeColor = 0xff0000; eyeEmissiveIntensity = 3.0;
        break;
      case 'crawler':
        eyeColor = 0xaaff00; eyeEmissiveIntensity = 2.5;
        break;
      case 'runner':
        eyeColor = 0xffffff; eyeEmissiveIntensity = 2.0;
        break;
      case 'spitter':
        eyeColor = 0x00ff44; eyeEmissiveIntensity = 3.0;
        break;
      case 'exploder':
        eyeColor = 0xff4400; eyeEmissiveIntensity = 4.0;
        break;
      case 'invisible':
        eyeColor = 0x8888ff; eyeEmissiveIntensity = 1.5;
        break;
      case 'screamer':
        eyeColor = 0xffffff; eyeEmissiveIntensity = 4.0;
        break;
      case 'tank':
        eyeColor = 0xff2200; eyeEmissiveIntensity = 3.5;
        break;
      default:
        eyeColor = 0xccff00; eyeEmissiveIntensity = 1.0;
        break;
    }
    const eyeMat = new THREE.MeshStandardMaterial({
      color: eyeColor,
      emissive: eyeColor,
      emissiveIntensity: eyeEmissiveIntensity,
    });

    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.12, 0.04, -0.26);
    headGroup.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.12, 0.04, -0.26);
    headGroup.add(rightEye);

    // Рот
    const mouthGeo = new THREE.BoxGeometry(0.2, 0.06, 0.04);
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0x220000 });
    const mouth = new THREE.Mesh(mouthGeo, mouthMat);
    mouth.position.set(0, -0.08, -0.27);
    headGroup.add(mouth);

    headGroup.rotation.z = this.isRedEyed ? -0.15 : 0.1;
    this.group.add(headGroup);

    // Свечение для красноглазых
    if (this.isRedEyed) {
      const glow = new THREE.PointLight(0xff2200, 2.5, 8);
      glow.position.set(0, 0, -0.2);
      headGroup.add(glow);

      // Красноглазый крупнее
      this.group.scale.set(1.15, 1.15, 1.15);
    }

    // Crawler and runner: no PointLight (performance — too many zombies)
    // Their emissive eye materials provide enough visual distinction

    // Boss: red glow and scale
    if (zombieType === 'boss') {
      const bossGlow = new THREE.PointLight(0xff0000, 5, 15);
      bossGlow.position.set(0, 0, -0.2);
      headGroup.add(bossGlow);
    }

    // Руки (вытянуты вперёд)
    const armGeo = new THREE.BoxGeometry(0.2, 0.6, 0.2);
    const armMat = new THREE.MeshStandardMaterial({ color: skinColor });

    const leftArmGroup = new THREE.Group();
    const leftArmMesh = new THREE.Mesh(armGeo, armMat);
    leftArmGroup.add(leftArmMesh);
    leftArmGroup.position.set(-0.5 * bodyWidthMul, 1.2, -0.15);
    leftArmGroup.rotation.x = -1.3; // вытянуты вперёд
    leftArmGroup.castShadow = true;
    this.group.add(leftArmGroup);
    this.leftArm = leftArmGroup;

    const rightArmGroup = new THREE.Group();
    const rightArmMesh = new THREE.Mesh(armGeo, armMat);
    rightArmGroup.add(rightArmMesh);
    rightArmGroup.position.set(0.5 * bodyWidthMul, 1.2, -0.15);
    rightArmGroup.rotation.x = -1.3;
    rightArmGroup.castShadow = true;
    this.group.add(rightArmGroup);
    this.rightArm = rightArmGroup;

    this.walkTime = Math.random() * Math.PI * 2;
    this.isAttacking = false;
    this.attackTime = 0;
    this.isTackling = false;
    this.tackleProgress = 0;

    // Store head reference for attack animation
    this.head = headGroup;
    this.body = body;

    // Type-specific final adjustments
    if (zombieType === 'crawler') {
      // Crawler: scaled down, low to ground, body tilted forward
      this.group.scale.set(0.6, 0.6, 0.6);
      // position.y offset is handled by setPosition()
      body.rotation.x = 0.8; // tilted forward (crawling)
    }

    if (zombieType === 'fat') {
      // Fat zombie is a bit shorter overall
      this.group.scale.set(1.0, 0.9, 1.0);
    }

    if (zombieType === 'boss') {
      this.group.scale.set(2.5, 2.5, 2.5);
    }

    // Spitter: bloated cheeks, green glow, drool
    if (zombieType === 'spitter') {
      const cheekGeo = new THREE.SphereGeometry(0.15, 6, 6);
      const cheekMat = new THREE.MeshStandardMaterial({ color: 0x44cc44, emissive: 0x22aa22, emissiveIntensity: 0.5 });
      const leftCheek = new THREE.Mesh(cheekGeo, cheekMat);
      leftCheek.position.set(-0.2, -0.05, -0.15);
      headGroup.add(leftCheek);
      const rightCheek = new THREE.Mesh(cheekGeo, cheekMat);
      rightCheek.position.set(0.2, -0.05, -0.15);
      headGroup.add(rightCheek);
      const spitGlow = new THREE.PointLight(0x44ff44, 2, 6);
      spitGlow.position.set(0, 0, -0.3);
      headGroup.add(spitGlow);
    }

    // Exploder: bloated glowing belly
    if (zombieType === 'exploder') {
      const bellyGeo = new THREE.SphereGeometry(0.5, 8, 8);
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xff6600, emissive: 0xff4400, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 });
      const belly = new THREE.Mesh(bellyGeo, bellyMat);
      belly.position.set(0, 0.9, -0.1);
      this.group.add(belly);
      this.belly = belly;
      const exploderGlow = new THREE.PointLight(0xff6600, 3, 8);
      exploderGlow.position.set(0, 0.9, 0);
      this.group.add(exploderGlow);
      this.exploderGlow = exploderGlow;
    }

    // Invisible: transparent materials
    if (zombieType === 'invisible') {
      this.group.traverse((child) => {
        if (child.isMesh && child.material) {
          child.material = child.material.clone();
          child.material.transparent = true;
          child.material.opacity = 0.15;
        }
      });
      this.invisOpacity = 0.15;
    }

    // Screamer: wide open mouth, pale
    if (zombieType === 'screamer') {
      const bigMouthGeo = new THREE.BoxGeometry(0.3, 0.15, 0.06);
      const bigMouthMat = new THREE.MeshStandardMaterial({ color: 0x110000, emissive: 0x220000, emissiveIntensity: 0.5 });
      const bigMouth = new THREE.Mesh(bigMouthGeo, bigMouthMat);
      bigMouth.position.set(0, -0.12, -0.27);
      headGroup.add(bigMouth);
      const screamGlow = new THREE.PointLight(0xffffff, 2, 6);
      screamGlow.position.set(0, 0, -0.3);
      headGroup.add(screamGlow);
    }

    // Tank: massive, armored plates
    if (zombieType === 'tank') {
      this.group.scale.set(1.8, 1.8, 1.8);
      const plateGeo = new THREE.BoxGeometry(0.9, 0.4, 0.1);
      const plateMat = new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.6, metalness: 0.4 });
      const chestPlate = new THREE.Mesh(plateGeo, plateMat);
      chestPlate.position.set(0, 1.3, -0.3);
      this.group.add(chestPlate);
      const shoulderGeo = new THREE.SphereGeometry(0.2, 6, 6);
      const lShoulder = new THREE.Mesh(shoulderGeo, plateMat);
      lShoulder.position.set(-0.6, 1.4, 0);
      this.group.add(lShoulder);
      const rShoulder = new THREE.Mesh(shoulderGeo, plateMat);
      rShoulder.position.set(0.6, 1.4, 0);
      this.group.add(rShoulder);
      const tankGlow = new THREE.PointLight(0xff2200, 3, 10);
      tankGlow.position.set(0, 1.8, -0.2);
      this.group.add(tankGlow);
    }

    scene.add(this.group);
  }

  _buildDogModel(skinColor, clothColor) {
    // Low-poly zombie dog — horizontal body
    const bodyGeo = new THREE.BoxGeometry(0.4, 0.3, 0.8);
    const bodyMat = new THREE.MeshStandardMaterial({ color: skinColor });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.set(0, 0.4, 0);
    body.castShadow = true;
    this.group.add(body);
    this.body = body;

    // Head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.5, -0.5);
    const headGeo = new THREE.BoxGeometry(0.3, 0.25, 0.3);
    const headMat = new THREE.MeshStandardMaterial({ color: skinColor });
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headGroup.add(headMesh);

    // Snout
    const snoutGeo = new THREE.BoxGeometry(0.15, 0.12, 0.2);
    const snout = new THREE.Mesh(snoutGeo, headMat);
    snout.position.set(0, -0.05, -0.2);
    headGroup.add(snout);

    // Red eyes
    const eyeGeo = new THREE.BoxGeometry(0.06, 0.06, 0.04);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 3.0 });
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.08, 0.04, -0.16);
    headGroup.add(leftEye);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.08, 0.04, -0.16);
    headGroup.add(rightEye);

    this.group.add(headGroup);
    this.head = headGroup;

    // 4 legs
    const legGeo = new THREE.BoxGeometry(0.1, 0.3, 0.1);
    const legMat = new THREE.MeshStandardMaterial({ color: clothColor });

    const fl = new THREE.Group(); fl.position.set(-0.15, 0.15, -0.3);
    fl.add(new THREE.Mesh(legGeo, legMat)); this.group.add(fl); this.leftArm = fl;

    const fr = new THREE.Group(); fr.position.set(0.15, 0.15, -0.3);
    fr.add(new THREE.Mesh(legGeo, legMat)); this.group.add(fr); this.rightArm = fr;

    const bl = new THREE.Group(); bl.position.set(-0.15, 0.15, 0.3);
    bl.add(new THREE.Mesh(legGeo, legMat)); this.group.add(bl); this.leftLeg = bl;

    const br = new THREE.Group(); br.position.set(0.15, 0.15, 0.3);
    br.add(new THREE.Mesh(legGeo, legMat)); this.group.add(br); this.rightLeg = br;

    // Tail
    const tailGeo = new THREE.BoxGeometry(0.06, 0.06, 0.25);
    const tail = new THREE.Mesh(tailGeo, legMat);
    tail.position.set(0, 0.5, 0.5);
    tail.rotation.x = -0.5;
    this.group.add(tail);

    // Dog: emissive eyes are enough — no PointLight for performance

    this.walkTime = Math.random() * Math.PI * 2;
    this.isAttacking = false;
    this.attackTime = 0;
    this.isTackling = false;
    this.tackleProgress = 0;
  }

  setPosition(x, y, z) {
    const yOffset = this.zombieType === 'crawler' ? -0.3 : (this.zombieType === 'dog' ? -0.15 : 0);
    this.group.position.set(x, y + yOffset, z);
  }

  setVisibility(opacity) {
    this.group.traverse((child) => {
      if (child.isMesh && child.material) {
        if (!child.material._origTransparent) {
          child.material = child.material.clone();
          child.material._origTransparent = true;
        }
        child.material.transparent = true;
        child.material.opacity = opacity;
      }
    });
  }

  getPosition() {
    return this.group.position;
  }

  lookAt(x, z) {
    const angle = Math.atan2(x - this.group.position.x, z - this.group.position.z);
    this.group.rotation.y = angle + Math.PI;
  }

  startAttack() {
    this.isAttacking = true;
    this.attackTime = 0;
  }

  stopAttack() {
    this.isAttacking = false;
  }

  tackle() {
    this.isTackling = true;
    this.tackleProgress = 0;
    this.isAttacking = false;
  }

  standUp() {
    this.isTackling = false;
    this.tackleProgress = 0;
    this.group.rotation.x = 0;
    this.group.rotation.y = 0;
    this.group.rotation.z = 0;
    this.group.position.y = this.zombieType === 'crawler' ? -0.3 : 0;
    // Сброс позиций частей тела
    this.body.position.set(0, 1.1, 0);
    this.body.rotation.x = this.zombieType === 'crawler' ? 0.8 : 0.15;
    this.head.position.set(0, 1.78, -0.08);
    this.head.rotation.x = 0;
    this.leftLeg.position.set(-0.17, 0.43, 0);
    this.leftLeg.rotation.x = 0;
    this.rightLeg.position.set(0.17, 0.43, 0);
    this.rightLeg.rotation.x = 0;
    this.leftArm.position.set(-0.5, 1.2, -0.15);
    this.leftArm.rotation.x = -1.3;
    this.rightArm.position.set(0.5, 1.2, -0.15);
    this.rightArm.rotation.x = -1.3;
  }

  update(deltaTime) {
    if (this.isDead) {
      this.deathTimer += deltaTime;
      return;
    }

    // Tackle — зомби лежит сверху на игроке, лицом к лицу
    if (this.isTackling) {
      this.group.rotation.x = Math.PI / 2;
      this.group.rotation.y = Math.PI; // развернут на 180 — лицом к игроку
      this.group.rotation.z = 0;
      this.group.position.y = 0.9;

      // Руки хватают игрока (пытается укусить)
      const t2 = Date.now() * 0.008;
      this.leftArm.rotation.x = -1.3 + Math.sin(t2) * 0.3;
      this.rightArm.rotation.x = -1.3 + Math.sin(t2 + 2) * 0.3;
      // Ноги лежат ровно (без дополнительного вращения)
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
      return;
    }

    if (this.isAttacking) {
      this.attackTime += deltaTime;

      const speed = this.isRedEyed ? 14 : 10;
      const t = this.attackTime * speed;

      // Arms swing forward and back in a grabbing motion
      const armRange = this.isRedEyed ? 0.7 : 0.5; // wider swings for red-eyed
      const armCenter = -1.3;
      this.leftArm.rotation.x = armCenter + Math.sin(t) * armRange;
      this.rightArm.rotation.x = armCenter + Math.sin(t + Math.PI * 0.5) * armRange;

      // Legs stop walking (standing still while attacking)
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;

      // Body lunges slightly forward
      const lungeAmount = this.isRedEyed ? 0.12 : 0.06;
      this.body.position.z = Math.sin(t * 0.5) * lungeAmount;

      // Head tilts forward (like biting)
      const headTilt = this.isRedEyed ? -0.25 : -0.15;
      this.head.rotation.x = headTilt + Math.sin(t * 0.8) * 0.1;
      this.head.rotation.z = (this.isRedEyed ? -0.15 : 0.1);

      // Red-eyed zombies: whole group tilts forward aggressively (like tackling)
      if (this.isRedEyed) {
        this.group.rotation.x = Math.sin(t * 0.6) * 0.15;
      }

      return;
    }

    // Reset attack-related transforms when not attacking
    this.body.position.z = 0;
    this.head.rotation.x = 0;
    if (this.isRedEyed) {
      this.group.rotation.x = 0;
    }

    // Invisible: pulse opacity
    if (this.zombieType === 'invisible') {
      this.invisOpacity = 0.1 + Math.sin(Date.now() * 0.003) * 0.05;
      this.group.traverse((child) => {
        if (child.isMesh && child.material && child.material.transparent) {
          child.material.opacity = this.invisOpacity;
        }
      });
    }

    // Exploder: pulsing glow
    if (this.zombieType === 'exploder' && this.belly) {
      const pulse = 0.6 + Math.sin(Date.now() * 0.005) * 0.3;
      this.belly.material.emissiveIntensity = pulse;
      if (this.exploderGlow) this.exploderGlow.intensity = 2 + pulse * 2;
    }

    // Limping when hurt (<50% HP)
    const hpRatio = this.hpRatio !== undefined ? this.hpRatio : 1;
    const limpFactor = hpRatio < 0.5 ? 1 + (0.5 - hpRatio) * 2 : 0; // 0 to 1
    const limpOffset = limpFactor > 0 ? Math.sin(Date.now() * 0.01) * limpFactor * 0.1 : 0;
    if (limpFactor > 0) {
      this.group.rotation.z = limpOffset;
    }

    // Walk animation speed scales with zombie type
    const walkSpeed = this.isBoss ? 3 : (this.isDog ? 12 : (this.isRedEyed ? 7 : (this.zombieType === 'runner' ? 9 : (this.zombieType === 'crawler' ? 8 : (this.zombieType === 'fat' ? 3 : (this.zombieType === 'dog' ? 12 : 5))))));
    this.walkTime += deltaTime * walkSpeed;
    const swing = Math.sin(this.walkTime) * 0.35;
    this.leftLeg.rotation.x = swing;
    this.rightLeg.rotation.x = -swing;

    // Руки покачиваются (жуткое движение)
    this.leftArm.rotation.x = -1.3 + Math.sin(this.walkTime * 0.7) * 0.2;
    this.rightArm.rotation.x = -1.3 + Math.cos(this.walkTime * 0.7) * 0.2;

    // Голова слегка покачивается
    this.head.rotation.z = (this.isRedEyed ? -0.15 : 0.1) + Math.sin(this.walkTime * 0.3) * 0.05;
  }

  die() {
    this.isDead = true;
    if (this.isTackling) {
      this.standUp();
    }
    this.isTackling = false;
    this.tackleProgress = 0;
    // Ragdoll-like random death rotation
    const fallDir = (Math.random() > 0.5 ? 1 : -1);
    this.group.rotation.x = (Math.random() - 0.5) * 0.4;
    this.group.rotation.y += (Math.random() - 0.5) * 0.6;
    this.group.rotation.z = (Math.PI / 2) * fallDir + (Math.random() - 0.5) * 0.3;
    this.group.position.y = this.zombieType === 'crawler' ? -0.5 : (this.zombieType === 'dog' ? -0.2 : -0.3);
  }

  dispose() {
    this.group.traverse((child) => {
      if (child.isMesh) {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      }
      if (child.isLight) {
        // Remove lights from parent before removing group
      }
    });
    this.scene.remove(this.group);
  }
}
