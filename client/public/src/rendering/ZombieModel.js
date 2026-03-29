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
      default: // regular
        skinColor = 0x6a9a5a; clothColor = 0x556644; tearColor = 0x445533;
        break;
    }

    // Dimension multipliers per type
    const bodyWidthMul = zombieType === 'fat' ? 1.5 : (zombieType === 'runner' ? 0.7 : 1.0);
    const bodyHeightMul = zombieType === 'fat' ? 0.7 : 1.0;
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

    const headScale = zombieType === 'fat' ? 1.2 : 1.0;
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
      case 'red':
        eyeColor = 0xff0000; eyeEmissiveIntensity = 3.0;
        break;
      case 'crawler':
        eyeColor = 0xaaff00; eyeEmissiveIntensity = 2.5;
        break;
      case 'runner':
        eyeColor = 0xffffff; eyeEmissiveIntensity = 2.0;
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

    // Crawler: glowing eyes light
    if (zombieType === 'crawler') {
      const crawlerGlow = new THREE.PointLight(0xaaff00, 1.5, 5);
      crawlerGlow.position.set(0, 0, -0.2);
      headGroup.add(crawlerGlow);
    }

    // Runner: subtle white eye glow
    if (zombieType === 'runner') {
      const runnerGlow = new THREE.PointLight(0xffffff, 1.0, 4);
      runnerGlow.position.set(0, 0, -0.2);
      headGroup.add(runnerGlow);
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

    scene.add(this.group);
  }

  setPosition(x, y, z) {
    // Crawler sits lower to the ground
    const yOffset = this.zombieType === 'crawler' ? -0.3 : 0;
    this.group.position.set(x, y + yOffset, z);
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

    // Walk animation speed scales with zombie type
    const walkSpeed = this.isRedEyed ? 7 : (this.zombieType === 'runner' ? 9 : (this.zombieType === 'crawler' ? 8 : (this.zombieType === 'fat' ? 3 : 5)));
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
      this.standUp(); // сброс позиций частей
    }
    this.isTackling = false;
    this.tackleProgress = 0;
    this.group.rotation.x = 0;
    this.group.rotation.y = 0;
    this.group.rotation.z = Math.PI / 2;
    this.group.position.y = this.zombieType === 'crawler' ? -0.5 : -0.3;
  }

  dispose() {
    this.scene.remove(this.group);
  }
}
