(function () {
  function getTextures() {
    return window.OjolUltraGFX.getUltraPBRTextures();
  }

  function createContactShadow(rx, rz, opacity) {
    const tex = getTextures().glowSprite;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: 0x000000,
      transparent: true,
      opacity: opacity || 0.48,
      depthWrite: false
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(rx, rz), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.03;
    return m;
  }

  function createWheel(radius, width, withDisc) {
    const g = new THREE.Group();
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181b, roughness: 0.86, metalness: 0.08 });
    const rimMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbe3ec,
      roughness: 0.18,
      metalness: 0.92,
      clearcoat: 0.8,
      envMapIntensity: 1.6
    });

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 20), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    g.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.015, 14), rimMat);
    rim.rotation.z = Math.PI / 2;
    g.add(rim);

    // 5-Spoke Sporty Cast Wheel (Velg Racing Honda BeAT 2026)
    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.025, radius * 1.16, 0.032), rimMat);
      spoke.rotation.x = (s / 5) * Math.PI;
      g.add(spoke);
    }

    // Front wave brake disc rotor
    if (withDisc) {
      const discMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.22 });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.45, radius * 0.45, 0.014, 16), discMat);
      disc.rotation.z = Math.PI / 2;
      disc.position.x = -width * 0.56;
      g.add(disc);
    }

    return g;
  }

  function createGojekDriver() {
    const tex = getTextures();
    const rig = new THREE.Group();

    const jacketMat = new THREE.MeshStandardMaterial({
      map: tex.gojekJacket,
      bumpMap: tex.jacketBump,
      bumpScale: 0.015,
      roughness: 0.56,
      metalness: 0.08
    });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x008c24, roughness: 0.52, metalness: 0.06 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1b2432, roughness: 0.85 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x11151c, roughness: 0.58 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.65 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.62 });

    // Glossy Automotive Clearcoat Gojek Helmet
    const helmetMat = new THREE.MeshPhysicalMaterial({
      color: 0x00be34,
      roughness: 0.14,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.8
    });
    const visorMat = new THREE.MeshPhysicalMaterial({
      color: 0x09101d,
      roughness: 0.04,
      metalness: 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.2
    });

    const torso = new THREE.Group();
    torso.position.set(0, 0.84, -0.08);
    rig.add(torso);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.55, 0.25), jacketMat);
    chest.position.y = 0.24;
    chest.castShadow = true;
    torso.add(chest);

    // Subtle backpack / sling strap & padded collar
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.138, 0.09, 12), sleeveMat);
    collar.position.y = 0.54;
    torso.add(collar);

    const head = new THREE.Group();
    head.position.set(0, 0.67, 0.02);
    torso.add(head);

    const face = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 14), skinMat);
    head.add(face);

    const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.68), helmetMat);
    helmetShell.position.y = 0.025;
    helmetShell.castShadow = true;
    head.add(helmetShell);

    const hStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.155, 0.32),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, clearcoat: 1.0 })
    );
    hStripe.position.set(0, 0.102, 0);
    head.add(hStripe);

    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.156, 0.098, 18, 1, true, -0.88, 1.76), visorMat);
    visor.position.set(0, 0.015, 0.016);
    head.add(visor);

    function makeArm(side) {
      const armGroup = new THREE.Group();
      armGroup.position.set(side * 0.255, 0.44, 0.02);
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), sleeveMat);
      armGroup.add(shoulder);

      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.32, 10), sleeveMat);
      upper.position.set(0, -0.14, 0.12);
      upper.rotation.x = -0.82;
      upper.castShadow = true;
      armGroup.add(upper);

      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.30, 10), sleeveMat);
      fore.position.set(-side * 0.02, -0.22, 0.34);
      fore.rotation.x = -1.25;
      armGroup.add(fore);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.049, 10, 10), gloveMat);
      hand.position.set(-side * 0.04, -0.23, 0.49);
      armGroup.add(hand);
      return armGroup;
    }

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    torso.add(leftArm, rightArm);

    function makeLeg(side) {
      const legGroup = new THREE.Group();
      legGroup.position.set(side * 0.14, 0.80, -0.02);

      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.062, 0.38, 10), pantsMat);
      thigh.position.set(0, -0.1, 0.16);
      thigh.rotation.x = -1.15;
      legGroup.add(thigh);

      const shin = new THREE.Group();
      shin.position.set(0, -0.20, 0.33);
      const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.048, 0.40, 10), pantsMat);
      calf.position.set(0, -0.20, 0.0);
      shin.add(calf);

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.085, 0.23), shoeMat);
      shoe.position.set(0, -0.40, 0.06);
      shin.add(shoe);

      legGroup.add(shin);
      legGroup.userData.shin = shin;
      return legGroup;
    }

    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    rig.add(leftLeg, rightLeg);

    return { group: rig, torso, head, leftArm, rightArm, leftLeg, rightLeg, footDownBlend: 0 };
  }

  function animateDriver(rig, dt, time, speedKmh, steerAngle, leanAngle) {
    const stopped = Math.abs(speedKmh) < 2.5;
    const targetFoot = stopped ? 1 : 0;
    rig.footDownBlend += (targetFoot - rig.footDownBlend) * Math.min(1, dt * 7);

    // Left leg smoothly steps down to asphalt when stopped
    rig.leftLeg.rotation.z = -rig.footDownBlend * 0.44;
    rig.leftLeg.rotation.x = rig.footDownBlend * 0.38;
    rig.leftLeg.userData.shin.rotation.x = -rig.footDownBlend * 0.25;

    const idleLook = stopped ? Math.sin(time * 1.35) * 0.30 : 0;
    rig.head.rotation.y = steerAngle * 0.58 + idleLook;
    rig.head.rotation.z = -leanAngle * 0.36;

    const speedNorm = Math.min(1, Math.abs(speedKmh) / 90);
    rig.torso.rotation.x = 0.08 + speedNorm * 0.17 + Math.sin(time * 3.1) * 0.012;
    rig.torso.rotation.y = steerAngle * 0.18;

    rig.leftArm.rotation.y = steerAngle * 0.36;
    rig.rightArm.rotation.y = steerAngle * 0.36;
  }

  function createHondaBeat2026(bodyColorHex) {
    const tex = getTextures();
    const group = new THREE.Group();

    // Automotive Metallic Clearcoat Paint (MeshPhysicalMaterial)
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: bodyColorHex || 0x16191e,
      roughness: 0.18,
      metalness: 0.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.85
    });
    const accentMat = new THREE.MeshPhysicalMaterial({
      color: 0x00c837,
      roughness: 0.22,
      metalness: 0.35,
      clearcoat: 0.9,
      envMapIntensity: 1.5
    });
    const darkPlastic = new THREE.MeshStandardMaterial({ color: 0x171a1f, roughness: 0.72, metalness: 0.12 });
    const chromeMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.1, metalness: 0.98, envMapIntensity: 2.0 });
    const shockRedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.5 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.86 });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe6f9ff,
      emissiveIntensity: 2.2,
      roughness: 0.05
    });
    const brakeLightMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xff1e1e,
      emissiveIntensity: 0.8,
      roughness: 0.15
    });

    // Soft grounded contact shadow underneath the BeAT 2026
    group.add(createContactShadow(1.35, 2.55, 0.55));

    const bikeBody = new THREE.Group();
    group.add(bikeBody);

    // Flat Floorboard Deck (Dek Rata Honda BeAT 2026)
    const floorboard = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.11, 0.80), darkPlastic);
    floorboard.position.set(0, 0.30, 0.08);
    floorboard.castShadow = true;
    bikeBody.add(floorboard);

    // Sculpted Rear Fairing
    const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.90), bodyMat);
    rearBody.position.set(0, 0.56, -0.34);
    rearBody.rotation.x = 0.08;
    rearBody.castShadow = true;
    bikeBody.add(rearBody);

    // Sporty Lime/Emerald Graphic Side Decal
    const decal = new THREE.Mesh(new THREE.BoxGeometry(0.468, 0.072, 0.66), accentMat);
    decal.position.set(0, 0.58, -0.34);
    decal.rotation.x = 0.11;
    bikeBody.add(decal);

    // Contoured Ergonomic Seat
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.125, 0.80), seatMat);
    seat.position.set(0, 0.76, -0.26);
    seat.rotation.x = 0.05;
    seat.castShadow = true;
    bikeBody.add(seat);

    // Rear Chrome Grab Rail (Behel Belakang)
    const grabRail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.045, 0.14), chromeMat);
    grabRail.position.set(0, 0.80, -0.71);
    bikeBody.add(grabRail);

    // Rear Shock Absorber Red Coil Spring
    const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.34, 10), shockRedMat);
    shock.position.set(-0.18, 0.42, -0.54);
    shock.rotation.x = 0.25;
    bikeBody.add(shock);

    // Rear LED Taillight + Additive Glow Sprite + Crisp Indonesian Plate (B 2026 VIR)
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.10, 0.06), brakeLightMat);
    tailLight.position.set(0, 0.66, -0.80);
    bikeBody.add(tailLight);

    const tailGlow = window.OjolUltraGFX.createGlowSprite(0xff2a2a, 0.72, 0.55);
    tailGlow.position.set(0, 0.66, -0.86);
    bikeBody.add(tailGlow);

    const rearFender = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.25, 0.05), darkPlastic);
    rearFender.position.set(0, 0.45, -0.83);
    rearFender.rotation.x = -0.35;
    bikeBody.add(rearFender);

    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.23, 0.10, 0.02),
      new THREE.MeshStandardMaterial({ map: tex.plateTex, roughness: 0.35, metalness: 0.2 })
    );
    plate.position.set(0, 0.47, -0.865);
    plate.rotation.x = -0.35;
    bikeBody.add(plate);

    // Sporty eSP Exhaust Muffler + Chrome Heat Shield
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.55, 12), darkPlastic);
    exhaust.rotation.x = Math.PI / 2 - 0.14;
    exhaust.position.set(0.25, 0.34, -0.45);
    bikeBody.add(exhaust);

    const heatShield = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.10, 0.36), chromeMat);
    heatShield.position.set(0.31, 0.35, -0.44);
    heatShield.rotation.x = -0.14;
    bikeBody.add(heatShield);

    // Front Sharp Tameng Depan Honda BeAT 2026
    const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.68, 0.29), bodyMat);
    frontShield.position.set(0, 0.65, 0.56);
    frontShield.rotation.x = -0.24;
    frontShield.castShadow = true;
    bikeBody.add(frontShield);

    const frontAccent = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.38, 0.31), accentMat);
    frontAccent.position.set(0, 0.68, 0.57);
    frontAccent.rotation.x = -0.24;
    bikeBody.add(frontAccent);

    // Twin Sharp V-LED Headlights + Volumetric Bloom Glows
    const headGlows = [];
    [-0.115, 0.115].forEach((hx, idx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.092, 0.06), headlightMat);
      hl.position.set(hx, 0.68, 0.71);
      hl.rotation.z = idx === 0 ? -0.22 : 0.22;
      bikeBody.add(hl);

      const glow = window.OjolUltraGFX.createGlowSprite(0xdcf6ff, 0.95, 0.65);
      glow.position.set(hx, 0.68, 0.78);
      bikeBody.add(glow);
      headGlows.push(glow);
    });

    // High-power LED SpotLight for Night & Heavy Rain
    const headlightSpot = new THREE.SpotLight(0xf6fbff, 0.0, 56, Math.PI / 3.8, 0.48, 1.2);
    headlightSpot.position.set(0, 0.78, 0.76);
    headlightSpot.target.position.set(0, 0.05, 16);
    bikeBody.add(headlightSpot);
    bikeBody.add(headlightSpot.target);

    // Steerable Front Fork & Handlebar Assembly
    const frontFork = new THREE.Group();
    frontFork.position.set(0, 0.96, 0.48);
    bikeBody.add(frontFork);

    const handleHead = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.16, 0.23), bodyMat);
    handleHead.position.set(0, 0.08, 0.02);
    frontFork.add(handleHead);

    const speedoScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.17, 0.095),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    speedoScreen.position.set(0, 0.168, -0.04);
    speedoScreen.rotation.x = -1.1;
    frontFork.add(speedoScreen);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.70, 10), darkPlastic);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.06, -0.02);
    frontFork.add(bar);

    [-1, 1].forEach((s) => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.18, 6), darkPlastic);
      stalk.position.set(s * 0.24, 0.17, 0);
      stalk.rotation.z = -s * 0.25;
      frontFork.add(stalk);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.068, 0.025), darkPlastic);
      mirror.position.set(s * 0.28, 0.255, 0);
      frontFork.add(mirror);
    });

    [-0.10, 0.10].forEach((x) => {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.70, 10), chromeMat);
      tube.position.set(x, -0.34, 0.12);
      tube.rotation.x = -0.24;
      frontFork.add(tube);
    });

    const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.065, 0.38), bodyMat);
    frontFender.position.set(0, -0.42, 0.20);
    frontFork.add(frontFender);

    const frontWheel = createWheel(0.28, 0.12, true);
    frontWheel.position.set(0, -0.68, 0.22);
    frontFork.add(frontWheel);

    const rearWheel = createWheel(0.28, 0.145, false);
    rearWheel.position.set(0, 0.28, -0.58);
    bikeBody.add(rearWheel);

    const driverRig = window.OjolCharacters ? window.OjolCharacters.createRealisticGojekDriver() : createGojekDriver();
    bikeBody.add(driverRig.group);

    const pillionAnchor = new THREE.Group();
    pillionAnchor.position.set(0, 0.80, -0.44);
    bikeBody.add(pillionAnchor);

    return {
      group,
      bikeBody,
      frontFork,
      frontWheel,
      rearWheel,
      headlightSpot,
      headGlows,
      tailGlow,
      brakeLightMat,
      driverRig,
      pillionAnchor,
      setBodyColor(hex) {
        bodyMat.color.setHex(hex);
      }
    };
  }

  // Animated Human Character (Passengers & Crowded Pedestrians)
  const SHIRT_COLORS = [0x2563eb, 0xdc2626, 0xeab308, 0x7c3aed, 0x0d9488, 0xf97316, 0xec4899, 0xf1f5f9, 0x16a34a, 0x475569];
  const PANTS_COLORS = [0x1e293b, 0x334155, 0x1f2937, 0x3f2e21, 0x1e3a5f];
  const SKIN_COLORS = [0xd4a373, 0xc68b59, 0xe0b48a, 0xb67a4c];

  function createHumanCharacter(opts) {
    const o = opts || {};
    const group = new THREE.Group();
    const shirtColor = o.shirtColor || SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)];
    const pantsColor = o.pantsColor || PANTS_COLORS[Math.floor(Math.random() * PANTS_COLORS.length)];
    const skinColor = o.skinColor || SKIN_COLORS[Math.floor(Math.random() * SKIN_COLORS.length)];

    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.70 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.84 });
    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.62 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x181512, roughness: 0.78 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.68 });

    const bodyPivot = new THREE.Group();
    group.add(bodyPivot);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.54, 0.21), shirtMat);
    torso.position.y = 1.08;
    torso.castShadow = !o.lightweight;
    bodyPivot.add(torso);

    const head = new THREE.Group();
    head.position.set(0, 1.48, 0);
    bodyPivot.add(head);

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), skinMat);
    head.add(headMesh);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.132, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.y = 0.02;
    head.add(hair);

    // Glossy Spare Gojek Green Helmet for Passengers
    const helmetMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.158, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.66),
      new THREE.MeshPhysicalMaterial({ color: 0x00be34, roughness: 0.16, clearcoat: 1.0, envMapIntensity: 1.6 })
    );
    helmetMesh.position.y = 0.025;
    helmetMesh.visible = false;
    head.add(helmetMesh);

    function makeLimb(w, h, mat, yOffset) {
      const p = new THREE.Group();
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat);
      m.position.y = yOffset;
      p.add(m);
      return p;
    }

    const leftArm = makeLimb(0.10, 0.52, shirtMat, -0.22);
    leftArm.position.set(-0.25, 1.30, 0);
    bodyPivot.add(leftArm);

    const rightArm = makeLimb(0.10, 0.52, shirtMat, -0.22);
    rightArm.position.set(0.25, 1.30, 0);
    bodyPivot.add(rightArm);

    const leftLeg = makeLimb(0.125, 0.72, pantsMat, -0.36);
    leftLeg.position.set(-0.10, 0.80, 0);
    const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.20), shoeMat);
    lShoe.position.set(0, -0.74, 0.04);
    leftLeg.add(lShoe);
    bodyPivot.add(leftLeg);

    const rightLeg = makeLimb(0.125, 0.72, pantsMat, -0.36);
    rightLeg.position.set(0.10, 0.80, 0);
    const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.20), shoeMat);
    rShoe.position.set(0, -0.74, 0.04);
    rightLeg.add(rShoe);
    bodyPivot.add(rightLeg);

    return {
      group,
      bodyPivot,
      torso,
      head,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      helmetMesh,
      phase: Math.random() * Math.PI * 2,
      speed: 1.45 + Math.random() * 0.8,
      setHelmet(on) { helmetMesh.visible = on; }
    };
  }

  function animateHuman(ch, time, state) {
    const t = time * ch.speed * 4.2 + ch.phase;
    if (state === 'walk') {
      const swing = Math.sin(t) * 0.62;
      ch.leftLeg.rotation.x = swing;
      ch.rightLeg.rotation.x = -swing;
      ch.leftArm.rotation.x = -swing * 0.85;
      ch.rightArm.rotation.x = swing * 0.85;
      ch.rightArm.rotation.z = 0.05;
      ch.leftArm.rotation.z = -0.05;
      ch.bodyPivot.position.y = Math.abs(Math.cos(t)) * 0.045;
      ch.torso.rotation.y = Math.sin(t) * 0.08;
      ch.head.rotation.y = Math.sin(t * 0.35) * 0.14;
    } else if (state === 'wave') {
      ch.leftLeg.rotation.x = 0;
      ch.rightLeg.rotation.x = 0;
      ch.leftArm.rotation.x = 0;
      ch.leftArm.rotation.z = -0.08;
      ch.rightArm.rotation.x = -2.65;
      ch.rightArm.rotation.z = 0.35 + Math.sin(time * 9.0) * 0.38;
      ch.bodyPivot.position.y = Math.abs(Math.sin(time * 3.5)) * 0.03;
      ch.head.rotation.y = Math.sin(time * 2.4) * 0.22;
    } else if (state === 'sit') {
      ch.bodyPivot.position.y = -0.74;
      ch.leftLeg.rotation.x = -1.15;
      ch.rightLeg.rotation.x = -1.15;
      ch.leftLeg.rotation.z = -0.22;
      ch.rightLeg.rotation.z = 0.22;
      ch.leftArm.rotation.x = -0.78;
      ch.rightArm.rotation.x = -0.78;
      ch.leftArm.rotation.z = 0.12;
      ch.rightArm.rotation.z = -0.12;
      ch.head.rotation.y = Math.sin(time * 1.1) * 0.22;
    } else {
      ch.leftLeg.rotation.x = 0;
      ch.rightLeg.rotation.x = 0;
      ch.leftArm.rotation.x = Math.sin(time * 1.8 + ch.phase) * 0.05;
      ch.rightArm.rotation.x = -Math.sin(time * 1.8 + ch.phase) * 0.05;
      ch.rightArm.rotation.z = 0.06;
      ch.bodyPivot.position.y = Math.sin(time * 2.2 + ch.phase) * 0.015;
      ch.head.rotation.y = Math.sin(time * 0.9 + ch.phase) * 0.35;
    }
  }

  // Ultra HD Clearcoat Indonesian Traffic Vehicles
  const CAR_COLORS = [0xf8fafc, 0x161c26, 0x94a3b8, 0xb91c1c, 0x1d4ed8, 0x2b3647, 0x0f766e];

  function createTrafficVehicle(type) {
    const g = new THREE.Group();
    const wheels = [];
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b1624, roughness: 0.04, metalness: 0.92, clearcoat: 1.0, envMapIntensity: 2.2
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.72, metalness: 0.22 });
    const chromeMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.96, clearcoat: 0.9 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff9e2 });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
    const color = CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)];
    const paintMat = new THREE.MeshPhysicalMaterial({
      color, roughness: 0.18, metalness: 0.52, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.85
    });

    let length = 4.4;
    let width = 1.86;

    if (type === 'moto') {
      // Realistic Indonesian Commuter Motorcycle + Seated Rider (for Flyover & Street Traffic!)
      length = 2.05;
      width = 0.78;
      const motoColors = [0x181c24, 0xdc2626, 0xf8fafc, 0x1d4ed8, 0x0f766e, 0x475569, 0x008c24];
      const mColor = motoColors[Math.floor(Math.random() * motoColors.length)];
      const mBodyMat = new THREE.MeshPhysicalMaterial({
        color: mColor, roughness: 0.16, metalness: 0.45, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.8
      });
      const seatMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.85 });
      const riderJackets = [0x1e293b, 0x008c24, 0x1d4ed8, 0x7c2d12, 0x334155, 0x991b1b, 0x0f766e];
      const jacketMat = new THREE.MeshStandardMaterial({
        color: riderJackets[Math.floor(Math.random() * riderJackets.length)],
        roughness: 0.65
      });
      const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.85 });
      const helmetColors = [0x111827, 0xf8fafc, 0x00a82d, 0xdc2626, 0x2563eb];
      const helmetMat = new THREE.MeshPhysicalMaterial({
        color: helmetColors[Math.floor(Math.random() * helmetColors.length)],
        roughness: 0.14, clearcoat: 1.0, envMapIntensity: 1.8
      });

      // Front & rear spinning wheels
      const fw = createWheel(0.27, 0.10, true);
      fw.position.set(0, 0.27, 0.68);
      const rw = createWheel(0.27, 0.11, false);
      rw.position.set(0, 0.27, -0.64);
      g.add(fw, rw);
      wheels.push(fw, rw);

      // Sleek scooter chassis, front fairing shield, floorboard, rear body & seat
      const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.28), mBodyMat);
      frontShield.position.set(0, 0.68, 0.56);
      frontShield.rotation.x = -0.22;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.06), glassMat);
      visor.position.set(0, 1.04, 0.52);
      visor.rotation.x = -0.38;
      const floorboard = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.12, 0.68), trimMat);
      floorboard.position.set(0, 0.34, 0.08);
      const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.40, 0.86), mBodyMat);
      rearBody.position.set(0, 0.62, -0.34);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.72), seatMat);
      seat.position.set(0, 0.84, -0.24);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 8), trimMat);
      handle.rotation.z = Math.PI / 2;
      handle.position.set(0, 0.98, 0.44);
      const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.62, 8), trimMat);
      muffler.rotation.x = Math.PI / 2;
      muffler.position.set(0.23, 0.36, -0.44);
      g.add(frontShield, visor, floorboard, rearBody, seat, handle, muffler);

      // Realistic Seated Rider (Torso, Helmet w/ Dark Visor, Bent Arms on Handlebar, Seated Legs)
      const rider = new THREE.Group();
      rider.position.set(0, 0.86, -0.16);
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.24), jacketMat);
      torso.position.set(0, 0.28, 0);
      torso.rotation.x = 0.22;
      rider.add(torso);

      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), helmetMat);
      helmet.position.set(0, 0.64, 0.08);
      const hVisor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.10, 0.10), glassMat);
      hVisor.position.set(0, 0.63, 0.18);
      rider.add(helmet, hVisor);

      [-0.22, 0.22].forEach((sx) => {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.48, 7), jacketMat);
        arm.position.set(sx, 0.30, 0.26);
        arm.rotation.x = 1.12;
        rider.add(arm);

        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.38, 7), pantsMat);
        thigh.position.set(sx * 0.78, -0.06, 0.16);
        thigh.rotation.x = 1.15;
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.38, 7), pantsMat);
        shin.position.set(sx * 0.82, -0.32, 0.28);
        rider.add(thigh, shin);
      });
      g.add(rider);

      // Headlight, Dynamic Brake Taillight, License Plate & Contact Shadow
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.06), headMat);
      hl.position.set(0, 0.82, 0.72);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.06), tailMat);
      tl.position.set(0, 0.72, -0.78);
      const rPlate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.02), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
      rPlate.position.set(0, 0.56, -0.79);
      g.add(hl, tl, rPlate, createContactShadow(0.95, 2.2, 0.44));

      return { group: g, length, width, type, wheels, tailMat, isMoto: true };
    } else if (type === 'transjakarta') {
      length = 9.8;
      width = 2.48;
      const tjBlue = new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.20, metalness: 0.30, clearcoat: 0.95, envMapIntensity: 1.6 });
      const tjWhite = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.22, clearcoat: 0.85 });

      const lower = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.25, 9.5), tjBlue);
      lower.position.y = 1.08; lower.castShadow = true; g.add(lower);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.38, 9.42), tjWhite);
      upper.position.y = 2.38; upper.castShadow = true; g.add(upper);

      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.92, 8.6), glassMat);
      sideGlass.position.y = 2.22; g.add(sideGlass);
      const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.12, 0.10), glassMat);
      frontGlass.position.set(0, 2.25, 4.74); frontGlass.rotation.x = -0.10; g.add(frontGlass);

      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.22, 0.06), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      ledBar.position.set(0, 2.88, 4.75); g.add(ledBar);
      const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.34, 4.2), tjWhite);
      acPod.position.set(0, 3.22, -0.4); g.add(acPod);

      const fBump = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.42, 0.24), trimMat);
      fBump.position.set(0, 0.62, 4.76); g.add(fBump);
      [-1.32, 1.32].forEach((sx) => {
        const mir = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.16), trimMat);
        mir.position.set(sx, 2.32, 4.75); g.add(mir);
      });

      [-3.1, 3.1].forEach((z) => {
        [-1.18, 1.18].forEach((x) => {
          const w = createWheel(0.48, 0.28, false);
          w.position.set(x, 0.48, z);
          g.add(w); wheels.push(w);
        });
      });
    } else if (type === 'angkot') {
      // Mikrotrans JakLingko / Angkot Jakarta realistis
      length = 4.15;
      width = 1.66;
      const jlWhite = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.22, clearcoat: 0.9 });
      const jlBlue = new THREE.MeshPhysicalMaterial({ color: 0x0369a1, roughness: 0.24, clearcoat: 0.85 });
      const lower = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.78, 4.02), jlBlue);
      lower.position.y = 0.72; lower.castShadow = true; g.add(lower);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.92, 3.88), jlWhite);
      upper.position.set(0, 1.54, -0.05); upper.castShadow = true; g.add(upper);
      const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.63, 0.62, 3.1), glassMat);
      sideWin.position.set(0, 1.56, -0.12); g.add(sideWin);
      const fWin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.68, 0.08), glassMat);
      fWin.position.set(0, 1.54, 1.94); fWin.rotation.x = -0.22; g.add(fWin);
      const acTop = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.18, 1.45), jlWhite);
      acTop.position.set(0, 2.08, -0.2); g.add(acTop);
      const bump = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.26, 0.18), trimMat);
      bump.position.set(0, 0.44, 2.04); g.add(bump);

      [-1.30, 1.30].forEach((z) => {
        [-0.80, 0.80].forEach((x) => {
          const w = createWheel(0.32, 0.18, false);
          w.position.set(x, 0.32, z);
          g.add(w); wheels.push(w);
        });
      });
    } else if (type === 'truck') {
      length = 6.4;
      width = 2.18;
      const cabMat = new THREE.MeshPhysicalMaterial({ color: 0xeab308, roughness: 0.24, clearcoat: 0.9, envMapIntensity: 1.5 });
      const boxMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.18 });
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.32, 5.9), trimMat);
      chassis.position.set(0, 0.62, 0); g.add(chassis);

      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.88, 1.86), cabMat);
      cab.position.set(0, 1.54, 2.08); cab.castShadow = true; g.add(cab);
      const wind = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.78, 0.08), glassMat);
      wind.position.set(0, 1.95, 3.01); wind.rotation.x = -0.14; g.add(wind);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.44, 0.08), trimMat);
      grille.position.set(0, 1.16, 3.02); g.add(grille);

      const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.16, 2.38, 4.18), boxMat);
      cargo.position.set(0, 1.92, -1.04); cargo.castShadow = true; g.add(cargo);
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.34, 0.20), trimMat);
      bumper.position.set(0, 0.68, 3.06); g.add(bumper);

      [-1.95, 1.95].forEach((z) => {
        [-1.02, 1.02].forEach((x) => {
          const w = createWheel(0.45, 0.25, false);
          w.position.set(x, 0.45, z);
          g.add(w); wheels.push(w);
        });
      });
    } else {
      // MPV Indonesia (Avanza/Xpander/Innova) & Sedan Aerodinamis
      const isMpv = type === 'mpv';
      length = isMpv ? 4.52 : 4.25;
      width = 1.84;

      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.82, isMpv ? 0.66 : 0.56, length - 0.16), paintMat);
      lowerBody.position.set(0, 0.66, 0); lowerBody.castShadow = true; g.add(lowerBody);

      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.20, 1.18), paintMat);
      hood.position.set(0, isMpv ? 0.98 : 0.90, length * 0.31);
      hood.rotation.x = 0.09; g.add(hood);

      const cabLen = isMpv ? 2.55 : 1.95;
      const cabH = isMpv ? 0.66 : 0.54;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.58, cabH, cabLen), paintMat);
      cabin.position.set(0, isMpv ? 1.32 : 1.20, isMpv ? -0.32 : -0.18);
      cabin.castShadow = true; g.add(cabin);

      // Sloped front & rear windshields
      const fWind = new THREE.Mesh(new THREE.BoxGeometry(1.52, cabH * 0.92, 0.07), glassMat);
      fWind.position.set(0, isMpv ? 1.29 : 1.18, isMpv ? 1.08 : 0.94);
      fWind.rotation.x = -0.58; g.add(fWind);

      const rWind = new THREE.Mesh(new THREE.BoxGeometry(1.48, cabH * 0.88, 0.07), glassMat);
      rWind.position.set(0, isMpv ? 1.30 : 1.18, isMpv ? -1.68 : -1.32);
      rWind.rotation.x = isMpv ? 0.32 : 0.58; g.add(rWind);

      const sGlass = new THREE.Mesh(new THREE.BoxGeometry(1.61, cabH * 0.72, cabLen * 0.92), glassMat);
      sGlass.position.set(0, isMpv ? 1.32 : 1.20, isMpv ? -0.32 : -0.18); g.add(sGlass);

      // Bumpers, chrome grille, side mirrors, MPV roof rails
      const fBump = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.30, 0.24), trimMat);
      fBump.position.set(0, 0.46, length * 0.48); g.add(fBump);
      const rBump = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.30, 0.22), trimMat);
      rBump.position.set(0, 0.46, -length * 0.48); g.add(rBump);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.06), trimMat);
      grille.position.set(0, 0.74, length * 0.49); g.add(grille);
      const chromeBar = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.08), chromeMat);
      chromeBar.position.set(0, 0.84, length * 0.495); g.add(chromeBar);

      [-0.96, 0.96].forEach((mx) => {
        const mir = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.12), paintMat);
        mir.position.set(mx, 1.08, 0.72); g.add(mir);
      });

      if (isMpv) {
        [-0.66, 0.66].forEach((rx) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.9), chromeMat);
          rail.position.set(rx, 1.67, -0.35); g.add(rail);
        });
      }

      [-length * 0.30, length * 0.30].forEach((z) => {
        [-0.88, 0.88].forEach((x) => {
          const w = createWheel(0.35, 0.21, false);
          w.position.set(x, 0.35, z);
          g.add(w); wheels.push(w);
        });
      });
    }

    g.add(createContactShadow(width * 1.24, length * 1.14, 0.46));

    // Indonesian White License Plates & Headlights / Dynamic Brake Taillights
    const plateMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const fPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.03), plateMat);
    fPlate.position.set(0, 0.50, length / 2 + 0.03); g.add(fPlate);
    const rPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.03), plateMat);
    rPlate.position.set(0, 0.56, -length / 2 - 0.03); g.add(rPlate);

    [-width * 0.35, width * 0.35].forEach((x) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.06), headMat);
      hl.position.set(x, 0.82, length / 2 + 0.01); g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.06), tailMat);
      tl.position.set(x, 0.86, -length / 2 - 0.01); g.add(tl);
    });

    return { group: g, length, width, type, wheels, tailMat };
  }

  // ULTRA HD KAI Commuter (KRL JR 205 / Seri 6000 — Stainless Steel Reflection + Lit Windows)
  function createKRLTrain() {
    const tex = getTextures();
    const train = new THREE.Group();
    const carLen = 17.5;
    const gap = 0.8;
    const numCars = 6;

    const sideMat = new THREE.MeshPhysicalMaterial({
      map: tex.krlSide,
      emissive: 0xffe4a0,
      emissiveMap: tex.trainWindowEmissive,
      emissiveIntensity: 0.45,
      roughness: 0.24,
      metalness: 0.62,
      clearcoat: 0.65,
      envMapIntensity: 1.6
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.55, metalness: 0.35 });
    const frontMat = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.22, metalness: 0.3, clearcoat: 0.9 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });

    for (let i = 0; i < numCars; i++) {
      const car = new THREE.Group();
      const zOff = (i - (numCars - 1) / 2) * (carLen + gap);
      car.position.z = zOff;

      const body = new THREE.Mesh(new THREE.BoxGeometry(2.95, 3.35, carLen), [
        sideMat, sideMat, roofMat, darkMat,
        i === numCars - 1 ? frontMat : darkMat,
        i === 0 ? frontMat : darkMat
      ]);
      body.position.y = 2.25;
      body.castShadow = true;
      car.add(body);

      for (let a = -5.5; a <= 5.5; a += 5.5) {
        const ac = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.36, 2.4), roofMat);
        ac.position.set(0, 4.08, a);
        car.add(ac);
      }

      if (i === 1 || i === 4) {
        const panto = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.14), darkMat);
        panto.position.set(0, 4.45, 0);
        car.add(panto);
      }

      [-5.6, 5.6].forEach((bz) => {
        const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.65, 2.8), darkMat);
        bogie.position.set(0, 0.55, bz);
        car.add(bogie);
      });

      if (i === numCars - 1 || i === 0) {
        const dir = i === numCars - 1 ? 1 : -1;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.98, 0.42, 0.12), yellowMat);
        stripe.position.set(0, 1.4, dir * (carLen / 2 + 0.04));
        car.add(stripe);
        [-0.9, 0.9].forEach((lx) => {
          const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 10), lampMat);
          lamp.rotation.x = Math.PI / 2;
          lamp.position.set(lx, 1.4, dir * (carLen / 2 + 0.08));
          car.add(lamp);
          const glow = window.OjolUltraGFX.createGlowSprite(0xfff4c2, 1.8, 0.72);
          glow.position.set(lx, 1.4, dir * (carLen / 2 + 0.22));
          car.add(glow);
        });
      }

      train.add(car);
    }
    train.userData.sideMat = sideMat;
    return train;
  }

  // ULTRA HD PT KAI Jarak Jauh (Lokomotif CC201 / CC206 + 5 Gerbong Eksekutif)
  function createPTKAITrain() {
    const tex = getTextures();
    const train = new THREE.Group();

    const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.24, metalness: 0.25, clearcoat: 0.8, envMapIntensity: 1.5 });
    const orangeMat = new THREE.MeshPhysicalMaterial({ color: 0xf97316, roughness: 0.26, clearcoat: 0.8 });
    const navyMat = new THREE.MeshPhysicalMaterial({ color: 0x1e3a8a, roughness: 0.26, clearcoat: 0.8 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });
    const coachMat = new THREE.MeshPhysicalMaterial({
      map: tex.kaiSide,
      emissive: 0xffe4a0,
      emissiveMap: tex.trainWindowEmissive,
      emissiveIntensity: 0.45,
      roughness: 0.26,
      metalness: 0.45,
      clearcoat: 0.7,
      envMapIntensity: 1.5
    });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });

    const loco = new THREE.Group();
    loco.position.z = 48;

    const locoBody = new THREE.Mesh(new THREE.BoxGeometry(2.85, 3.1, 14.2), whiteMat);
    locoBody.position.y = 2.25;
    locoBody.castShadow = true;
    loco.add(locoBody);

    const locoOrange = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.55, 14.25), orangeMat);
    locoOrange.position.y = 1.6;
    loco.add(locoOrange);

    const locoNavy = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.55, 14.25), navyMat);
    locoNavy.position.y = 1.05;
    loco.add(locoNavy);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.55, 2.2), whiteMat);
    nose.position.set(0, 1.55, 7.8);
    loco.add(nose);

    const cabGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.85, 0.2),
      new THREE.MeshPhysicalMaterial({ color: 0x0c1626, metalness: 0.92, roughness: 0.06, clearcoat: 1.0, envMapIntensity: 2.0 })
    );
    cabGlass.position.set(0, 2.95, 7.12);
    loco.add(cabGlass);

    const headLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12), lampMat);
    headLamp.rotation.x = Math.PI / 2;
    headLamp.position.set(0, 3.45, 7.15);
    loco.add(headLamp);

    const locoGlow = window.OjolUltraGFX.createGlowSprite(0xffefc2, 2.6, 0.85);
    locoGlow.position.set(0, 3.45, 7.35);
    loco.add(locoGlow);

    [-4.6, 4.6].forEach((bz) => {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.72, 3.4), darkMat);
      bogie.position.set(0, 0.55, bz);
      loco.add(bogie);
    });
    train.add(loco);

    const coachLen = 17.5;
    for (let i = 0; i < 5; i++) {
      const car = new THREE.Group();
      car.position.z = 30.5 - i * (coachLen + 0.9);
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.92, 3.3, coachLen), [
        coachMat, coachMat, whiteMat, darkMat, darkMat, darkMat
      ]);
      body.position.y = 2.25;
      body.castShadow = true;
      car.add(body);
      [-5.5, 5.5].forEach((bz) => {
        const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.65, 2.8), darkMat);
        bogie.position.set(0, 0.55, bz);
        car.add(bogie);
      });
      train.add(car);
    }

    train.userData.sideMat = coachMat;
    return train;
  }

  window.OjolVehicles = {
    getTextures,
    createHondaBeat2026,
    createGojekDriver: () => window.OjolCharacters ? window.OjolCharacters.createRealisticGojekDriver() : createGojekDriver(),
    animateDriver: (rig, dt, time, speedKmh, steer, lean, throttle) => window.OjolCharacters ? window.OjolCharacters.animateRealisticDriver(rig, dt, time, speedKmh, steer, lean, throttle) : animateDriver(rig, dt, time, speedKmh, steer, lean),
    createHumanCharacter: (opts) => window.OjolCharacters ? window.OjolCharacters.createRealisticHuman(opts) : createHumanCharacter(opts),
    animateHuman: (ch, time, state, opts) => window.OjolCharacters ? window.OjolCharacters.animateRealisticHuman(ch, time, state, opts) : animateHuman(ch, time, state),
    createTrafficVehicle,
    createKRLTrain,
    createPTKAITrain
  };
})();
