import * as THREE from 'three';

export class PlayerModel {
  constructor(scene, isLocal = false) {
    this.scene = scene;
    this.group = new THREE.Group();

    const shirtColor = isLocal ? 0x3388dd : 0x33aa55;
    const pantsColor = 0x334455;
    const skinColor = 0xffcc88;
    const hairColor = 0x443322;
    const shoeColor = 0x333333;

    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor });
    const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x222222 });

    // =====================
    // SHOES
    // =====================
    const shoeGeo = new THREE.CylinderGeometry(0.14, 0.15, 0.12, 8);
    const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
    leftShoe.position.set(0, -0.35, 0);
    leftShoe.castShadow = true;

    const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
    rightShoe.position.set(0, -0.35, 0);
    rightShoe.castShadow = true;

    // =====================
    // LEGS (cylindrical, pivoting from hip)
    // =====================
    const legGeo = new THREE.CylinderGeometry(0.13, 0.12, 0.7, 6);

    // Left leg group - pivot at top of leg (hip)
    const leftLegGroup = new THREE.Group();
    const leftLegMesh = new THREE.Mesh(legGeo, pantsMat);
    leftLegMesh.position.y = -0.35; // offset down from pivot
    leftLegMesh.castShadow = true;
    leftLegGroup.add(leftLegMesh);
    leftLegGroup.add(leftShoe);
    leftLegGroup.position.set(-0.2, 0.7, 0);
    this.group.add(leftLegGroup);
    this.leftLeg = leftLegGroup;

    // Right leg group - pivot at top of leg (hip)
    const rightLegGroup = new THREE.Group();
    const rightLegMesh = new THREE.Mesh(legGeo, pantsMat);
    rightLegMesh.position.y = -0.35;
    rightLegMesh.castShadow = true;
    rightLegGroup.add(rightLegMesh);
    rightLegGroup.add(rightShoe);
    rightLegGroup.position.set(0.2, 0.7, 0);
    this.group.add(rightLegGroup);
    this.rightLeg = rightLegGroup;

    // =====================
    // TORSO (cylinder, slightly wider than tall)
    // =====================
    const torsoGeo = new THREE.CylinderGeometry(0.38, 0.35, 0.7, 10);
    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.y = 1.2;
    torso.castShadow = true;
    this.group.add(torso);

    // =====================
    // ARMS (cylindrical, two-tone: shirt upper, skin lower)
    // =====================
    const upperArmGeo = new THREE.CylinderGeometry(0.12, 0.11, 0.35, 6);
    const lowerArmGeo = new THREE.CylinderGeometry(0.11, 0.10, 0.35, 6);

    // Left arm group - pivot at shoulder
    const leftArmGroup = new THREE.Group();
    const leftUpperArm = new THREE.Mesh(upperArmGeo, shirtMat);
    leftUpperArm.position.y = -0.17;
    leftUpperArm.castShadow = true;
    leftArmGroup.add(leftUpperArm);
    const leftLowerArm = new THREE.Mesh(lowerArmGeo, skinMat);
    leftLowerArm.position.y = -0.52;
    leftLowerArm.castShadow = true;
    leftArmGroup.add(leftLowerArm);
    leftArmGroup.position.set(-0.5, 1.45, 0);
    this.group.add(leftArmGroup);
    this.leftArm = leftArmGroup;

    // Right arm group - pivot at shoulder
    const rightArmGroup = new THREE.Group();
    const rightUpperArm = new THREE.Mesh(upperArmGeo, shirtMat);
    rightUpperArm.position.y = -0.17;
    rightUpperArm.castShadow = true;
    rightArmGroup.add(rightUpperArm);
    const rightLowerArm = new THREE.Mesh(lowerArmGeo, skinMat);
    rightLowerArm.position.y = -0.52;
    rightLowerArm.castShadow = true;
    rightArmGroup.add(rightLowerArm);
    rightArmGroup.position.set(0.5, 1.45, 0);
    this.group.add(rightArmGroup);
    this.rightArm = rightArmGroup;

    // =====================
    // WEAPONS — multiple weapon meshes stored in a map
    // =====================
    const metalColor = 0x444444;
    const woodColor = 0x554433;
    const metalMat = new THREE.MeshStandardMaterial({ color: metalColor });
    const woodMat = new THREE.MeshStandardMaterial({ color: woodColor });

    this.weaponMeshes = {};

    // --- RIFLE (Assault Rifle) — existing weapon model ---
    const rifleGroup = new THREE.Group();

    const receiverGeo = new THREE.BoxGeometry(0.08, 0.10, 0.6);
    const receiver = new THREE.Mesh(receiverGeo, metalMat);
    receiver.position.set(0, 0, -0.3);
    receiver.castShadow = true;
    rifleGroup.add(receiver);

    const barrelGeo = new THREE.BoxGeometry(0.05, 0.05, 0.2);
    const barrel = new THREE.Mesh(barrelGeo, metalMat);
    barrel.position.set(0, 0.01, -0.7);
    barrel.castShadow = true;
    rifleGroup.add(barrel);

    const stockGeo = new THREE.BoxGeometry(0.07, 0.08, 0.18);
    const stock = new THREE.Mesh(stockGeo, woodMat);
    stock.position.set(0, -0.03, 0.08);
    stock.rotation.x = 0.15;
    stock.castShadow = true;
    rifleGroup.add(stock);

    const gripGeo = new THREE.BoxGeometry(0.06, 0.12, 0.06);
    const grip = new THREE.Mesh(gripGeo, woodMat);
    grip.position.set(0, -0.11, -0.1);
    grip.rotation.x = -0.2;
    grip.castShadow = true;
    rifleGroup.add(grip);

    const magGeo = new THREE.BoxGeometry(0.06, 0.15, 0.08);
    const magazine = new THREE.Mesh(magGeo, metalMat);
    magazine.position.set(0, -0.14, -0.28);
    magazine.rotation.x = -0.1;
    magazine.castShadow = true;
    rifleGroup.add(magazine);

    const sightGeo = new THREE.BoxGeometry(0.04, 0.04, 0.06);
    const sight = new THREE.Mesh(sightGeo, metalMat);
    sight.position.set(0, 0.07, -0.45);
    sight.castShadow = true;
    rifleGroup.add(sight);

    const rearSightGeo = new THREE.BoxGeometry(0.04, 0.04, 0.04);
    const rearSight = new THREE.Mesh(rearSightGeo, metalMat);
    rearSight.position.set(0, 0.07, -0.15);
    rearSight.castShadow = true;
    rifleGroup.add(rearSight);

    const rifleMuzzle = new THREE.Object3D();
    rifleMuzzle.position.set(0, 0.01, -0.8);
    rifleGroup.add(rifleMuzzle);

    rifleGroup.position.set(0, -0.52, -0.05);
    rifleGroup.visible = false;
    rightArmGroup.add(rifleGroup);
    this.weaponMeshes.rifle = rifleGroup;

    // --- PISTOL — small box gun ---
    const pistolGroup = new THREE.Group();
    const pistolMat = new THREE.MeshStandardMaterial({ color: 0x333333 });

    const pistolBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, 0.25),
      pistolMat
    );
    pistolBody.position.set(0, 0, -0.15);
    pistolBody.castShadow = true;
    pistolGroup.add(pistolBody);

    const pistolGrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.10, 0.05),
      pistolMat
    );
    pistolGrip.position.set(0, -0.07, -0.02);
    pistolGrip.rotation.x = -0.2;
    pistolGrip.castShadow = true;
    pistolGroup.add(pistolGrip);

    const pistolMuzzle = new THREE.Object3D();
    pistolMuzzle.position.set(0, 0, -0.28);
    pistolGroup.add(pistolMuzzle);

    pistolGroup.position.set(0, -0.52, -0.05);
    pistolGroup.visible = true;
    rightArmGroup.add(pistolGroup);
    this.weaponMeshes.pistol = pistolGroup;

    // --- SHOTGUN — longer barrel, wood stock ---
    const shotgunGroup = new THREE.Group();

    const sgBarrel = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.05, 0.7),
      metalMat
    );
    sgBarrel.position.set(0, 0, -0.4);
    sgBarrel.castShadow = true;
    shotgunGroup.add(sgBarrel);

    const sgStock = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.08, 0.15),
      woodMat
    );
    sgStock.position.set(0, -0.02, 0.05);
    sgStock.rotation.x = 0.15;
    sgStock.castShadow = true;
    shotgunGroup.add(sgStock);

    const sgPump = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, 0.12),
      woodMat
    );
    sgPump.position.set(0, -0.04, -0.35);
    sgPump.castShadow = true;
    shotgunGroup.add(sgPump);

    const sgMuzzle = new THREE.Object3D();
    sgMuzzle.position.set(0, 0, -0.78);
    shotgunGroup.add(sgMuzzle);

    shotgunGroup.position.set(0, -0.52, -0.05);
    shotgunGroup.visible = false;
    rightArmGroup.add(shotgunGroup);
    this.weaponMeshes.shotgun = shotgunGroup;

    // --- BAT — brown cylinder, tilted angle ---
    const batGroup = new THREE.Group();
    const batMat = new THREE.MeshStandardMaterial({ color: 0x8B5A2B });

    const batMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.03, 0.8, 8),
      batMat
    );
    batMesh.position.set(0, 0, -0.25);
    batMesh.rotation.x = Math.PI / 2 + 0.3; // tilt forward
    batMesh.castShadow = true;
    batGroup.add(batMesh);

    // Bat knob (thicker end)
    const batKnob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.04, 0.1, 8),
      batMat
    );
    batKnob.position.set(0, 0.08, -0.55);
    batKnob.rotation.x = Math.PI / 2 + 0.3;
    batKnob.castShadow = true;
    batGroup.add(batKnob);

    batGroup.position.set(0, -0.52, -0.05);
    batGroup.visible = false;
    rightArmGroup.add(batGroup);
    this.weaponMeshes.bat = batGroup;

    // Muzzle flash attachment point — shared reference, updated on weapon switch
    this.muzzleFlashPoint = rifleMuzzle;
    this.muzzlePoints = {
      pistol: pistolMuzzle,
      rifle: rifleMuzzle,
      shotgun: sgMuzzle,
      bat: null,
    };

    // Default weapon reference for backwards compat
    this.weapon = pistolGroup;
    this.currentWeaponType = 'pistol';

    // =====================
    // HEAD (cylinder — Roblox style rounded head)
    // =====================
    const headGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.5, 8);
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 1.85;
    head.castShadow = true;
    this.group.add(head);

    // =====================
    // HAIR (flat cap on top)
    // =====================
    const hairGeo = new THREE.BoxGeometry(0.62, 0.12, 0.62);
    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.y = 2.16;
    hair.castShadow = true;
    this.group.add(hair);

    // Hair front fringe (hangs slightly over forehead on -Z side)
    const fringeGeo = new THREE.BoxGeometry(0.62, 0.18, 0.12);
    const fringe = new THREE.Mesh(fringeGeo, hairMat);
    fringe.position.set(0, 2.08, -0.28);
    fringe.castShadow = true;
    this.group.add(fringe);

    // =====================
    // FACE (on -Z side — front of player)
    // =====================

    // Eyes — small dark spheres
    const eyeGeo = new THREE.SphereGeometry(0.045, 6, 6);

    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.1, 1.88, -0.27);
    this.group.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.1, 1.88, -0.27);
    this.group.add(rightEye);

    // Smile — thin curved line using a torus segment
    const smileGeo = new THREE.TorusGeometry(0.08, 0.015, 4, 8, Math.PI);
    const smileMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
    const smile = new THREE.Mesh(smileGeo, smileMat);
    smile.position.set(0, 1.78, -0.28);
    smile.rotation.x = Math.PI; // flip so it curves downward like a smile
    smile.rotation.z = Math.PI; // orient correctly
    this.group.add(smile);

    // =====================
    // FLASHLIGHT (SpotLight on local player, pointing forward)
    // =====================
    if (isLocal) {
      const flashlight = new THREE.SpotLight(0xffffcc, 3, 25, Math.PI / 5, 0.5);
      flashlight.position.set(0, 1.5, -0.3);
      flashlight.target.position.set(0, 1, -5);
      this.group.add(flashlight);
      this.group.add(flashlight.target);
    }

    // =====================
    // SNIPER — long barrel
    // =====================
    const sniperGroup = new THREE.Group();
    const snBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.9), metalMat);
    snBarrel.position.set(0, 0, -0.5); snBarrel.castShadow = true; sniperGroup.add(snBarrel);
    const snBody = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.5), metalMat);
    snBody.position.set(0, 0, -0.15); snBody.castShadow = true; sniperGroup.add(snBody);
    const snStock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.2), woodMat);
    snStock.position.set(0, -0.02, 0.15); snStock.castShadow = true; sniperGroup.add(snStock);
    const snScope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.15, 6), metalMat);
    snScope.rotation.x = Math.PI / 2; snScope.position.set(0, 0.07, -0.25); sniperGroup.add(snScope);
    const snMuzzle = new THREE.Object3D(); snMuzzle.position.set(0, 0, -0.95); sniperGroup.add(snMuzzle);
    sniperGroup.position.set(0, -0.52, -0.05); sniperGroup.visible = false;
    rightArmGroup.add(sniperGroup);
    this.weaponMeshes.sniper = sniperGroup;
    this.muzzlePoints.sniper = snMuzzle;

    // =====================
    // CROSSBOW
    // =====================
    const crossbowGroup = new THREE.Group();
    const cbBody = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.45), woodMat);
    cbBody.position.set(0, 0, -0.2); cbBody.castShadow = true; crossbowGroup.add(cbBody);
    const cbLimb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.04), woodMat);
    cbLimb.position.set(0, 0.02, -0.4); cbLimb.castShadow = true; crossbowGroup.add(cbLimb);
    const cbString = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.01, 0.01), new THREE.MeshBasicMaterial({ color: 0xcccccc }));
    cbString.position.set(0, 0.02, -0.35); crossbowGroup.add(cbString);
    const cbMuzzle = new THREE.Object3D(); cbMuzzle.position.set(0, 0, -0.45); crossbowGroup.add(cbMuzzle);
    crossbowGroup.position.set(0, -0.52, -0.05); crossbowGroup.visible = false;
    rightArmGroup.add(crossbowGroup);
    this.weaponMeshes.crossbow = crossbowGroup;
    this.muzzlePoints.crossbow = cbMuzzle;

    // =====================
    // CHAINSAW
    // =====================
    const chainsawGroup = new THREE.Group();
    const csMat = new THREE.MeshStandardMaterial({ color: 0xcc6600 });
    const csBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.3), csMat);
    csBody.position.set(0, 0, -0.1); csBody.castShadow = true; chainsawGroup.add(csBody);
    const csBlade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.5), metalMat);
    csBlade.position.set(0, 0, -0.45); csBlade.castShadow = true; chainsawGroup.add(csBlade);
    const csChain = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.5), new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.5 }));
    csChain.position.set(0, 0, -0.45); chainsawGroup.add(csChain);
    chainsawGroup.position.set(0, -0.52, -0.05); chainsawGroup.visible = false;
    rightArmGroup.add(chainsawGroup);
    this.weaponMeshes.chainsaw = chainsawGroup;
    this.muzzlePoints.chainsaw = null;

    // =====================
    // SHADOW BLOB under player
    // =====================
    const shadowGeo = new THREE.CircleGeometry(0.5, 12);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3 });
    this.shadowBlob = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowBlob.rotation.x = -Math.PI / 2;
    this.shadowBlob.position.y = 0.02;
    this.group.add(this.shadowBlob);

    // =====================
    // ANIMATION STATE
    // =====================
    this.walkTime = 0;
    this.isMoving = false;
    this.isFallen = false;
    this.fallenProgress = 0;
    this.struggleTime = 0;
    this.crouchAmount = 0; // 0 = standing, 1 = crouched
    this.recoilAmount = 0;

    scene.add(this.group);
  }

  setWeapon(type) {
    // Hide all weapons
    for (const key in this.weaponMeshes) {
      this.weaponMeshes[key].visible = false;
    }
    // Show selected weapon
    if (this.weaponMeshes[type]) {
      this.weaponMeshes[type].visible = true;
      this.weapon = this.weaponMeshes[type];
      this.currentWeaponType = type;
      // Update muzzle flash point
      if (this.muzzlePoints[type]) {
        this.muzzleFlashPoint = this.muzzlePoints[type];
      }
    }
  }

  setPosition(x, y, z) {
    this.group.position.set(x, y, z);
    this._baseY = y;
  }

  setRotation(angle) {
    if (!this.isFallen) {
      this.group.rotation.y = angle;
    }
  }

  setFallen(fallen) {
    this.isFallen = fallen;
    if (fallen) {
      this.fallenProgress = 0;
      this.struggleTime = 0;
    }
  }

  update(deltaTime, isMoving) {
    this.isMoving = isMoving;

    // Fallen animation — player falls backwards (lying face-up on their back)
    if (this.isFallen) {
      this.fallenProgress = Math.min(1, this.fallenProgress + deltaTime * 3);
      // Fall backwards (positive rotation.x = tilt back, face-up)
      this.group.rotation.x = (Math.PI / 2) * this.fallenProgress;

      // Руки держат голову зомби — тянутся вверх и шевелятся
      this.struggleTime += deltaTime;
      const t = this.struggleTime * 6;
      // Руки вытянуты вверх (к зомби), слегка шевелятся
      this.leftArm.rotation.x = -0.3 + Math.sin(t) * 0.2;
      this.rightArm.rotation.x = -0.3 + Math.sin(t + 1.5) * 0.2;
      // Руки слегка разведены в стороны (держат голову)
      this.leftArm.rotation.z = 0.3 + Math.sin(t * 0.7) * 0.1;
      this.rightArm.rotation.z = -0.3 - Math.sin(t * 0.7) * 0.1;

      // Голова мотается
      this.group.rotation.z = Math.sin(t * 2) * 0.05;

      return;
    } else {
      // Плавно встаём
      if (this.group.rotation.x > 0.01) {
        this.group.rotation.x -= deltaTime * 4;
        return;
      }
      this.group.rotation.x = 0;
    }

    // Crouch — lower the model (absolute offset, not cumulative!)
    const targetCrouch = this.crouchTarget || 0;
    this.crouchAmount += (targetCrouch - this.crouchAmount) * deltaTime * 8;
    // Apply crouch as offset from base Y (set by setPosition)
    this._baseY = this._baseY ?? this.group.position.y;
    this.group.position.y = this._baseY - this.crouchAmount * 0.4;

    // Recoil recovery
    if (this.recoilAmount > 0) {
      this.recoilAmount -= deltaTime * 5;
      if (this.recoilAmount < 0) this.recoilAmount = 0;
    }

    // Walk animation — swing legs and arms
    if (isMoving) {
      this.walkTime += deltaTime * 10;
      const swing = Math.sin(this.walkTime) * 0.5;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * 0.5;
      this.rightArm.rotation.x = swing * 0.5;
    } else {
      this.walkTime = 0;
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
      this.leftArm.rotation.x = 0;
      this.rightArm.rotation.x = 0;
    }
  }

  getPosition() {
    return this.group.position;
  }

  setCrouch(crouching) {
    this.crouchTarget = crouching ? 1 : 0;
  }

  applyRecoil(amount) {
    this.recoilAmount = Math.min(1, this.recoilAmount + amount);
  }

  setClothColor(color) {
    this.group.traverse(child => {
      if (child.isMesh && child.material && child.material.color) {
        // Only change shirt-colored meshes (torso + upper arms)
        const hex = child.material.color.getHex();
        if (hex === 0x3388dd || hex === 0x33aa55 || (hex >> 16 & 0xff) < 0x80) {
          // Skip skin, pants, shoes, hair, eyes
        }
      }
    });
  }

  dispose() {
    this.group.traverse(child => {
      if (child.isMesh) {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      }
    });
    this.scene.remove(this.group);
  }
}
