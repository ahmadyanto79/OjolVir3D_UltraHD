(function () {
  const _faceTexCache = {};
  const _clothTexCache = {};

  function makeCanvasTex(w, h, drawFn) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    if (window.OjolUltraGFX && window.OjolUltraGFX.setTexSRGB) window.OjolUltraGFX.setTexSRGB(tex); else if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // Procedural High-Detail Realistic Indonesian Face Texture (Open & Blinking states)
  function getFaceTextures(skinHex, isFemale) {
    const key = `${skinHex}_${isFemale ? 'f' : 'm'}`;
    if (_faceTexCache[key]) return _faceTexCache[key];

    const col = new THREE.Color(skinHex);
    const baseRgb = `rgb(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)})`;
    const shadeCol = col.clone().multiplyScalar(0.84);
    const shadeRgb = `rgb(${Math.round(shadeCol.r * 255)},${Math.round(shadeCol.g * 255)},${Math.round(shadeCol.b * 255)})`;

    function drawFace(blink) {
      return makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = baseRgb;
        ctx.fillRect(0, 0, w, h);

        // Subtle warm cheek & temple shading for realistic skin depth
        const cheekGradL = ctx.createRadialGradient(92, 142, 4, 92, 142, 28);
        cheekGradL.addColorStop(0, isFemale ? 'rgba(215,105,95,0.22)' : 'rgba(180,95,70,0.12)');
        cheekGradL.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cheekGradL;
        ctx.fillRect(60, 110, 64, 64);

        const cheekGradR = ctx.createRadialGradient(164, 142, 4, 164, 142, 28);
        cheekGradR.addColorStop(0, isFemale ? 'rgba(215,105,95,0.22)' : 'rgba(180,95,70,0.12)');
        cheekGradR.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cheekGradR;
        ctx.fillRect(132, 110, 64, 64);

        // Eye sockets subtle shading
        ctx.fillStyle = shadeRgb;
        ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.ellipse(98, 112, 16, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(158, 112, 16, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1.0;

        // Expressive Eyebrows
        ctx.strokeStyle = '#1b1612';
        ctx.lineWidth = isFemale ? 4 : 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(82, 96); ctx.quadraticCurveTo(98, 90, 114, 96); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(142, 96); ctx.quadraticCurveTo(158, 90, 174, 96); ctx.stroke();

        // Eyes (detailed sclera + dark brown iris + pupil + specular catchlight, or closed blink)
        [98, 158].forEach((ex) => {
          if (blink) {
            ctx.strokeStyle = '#231b15';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(ex - 12, 113);
            ctx.quadraticCurveTo(ex, 117, ex + 12, 113);
            ctx.stroke();
          } else {
            ctx.fillStyle = '#f8f6f2';
            ctx.beginPath(); ctx.ellipse(ex, 112, 11.5, 6.2, 0, 0, Math.PI * 2); ctx.fill();
            // Dark brown Indonesian iris
            ctx.fillStyle = '#2d1c12';
            ctx.beginPath(); ctx.arc(ex, 112, 5.4, 0, Math.PI * 2); ctx.fill();
            // Pupil
            ctx.fillStyle = '#090706';
            ctx.beginPath(); ctx.arc(ex, 112, 2.7, 0, Math.PI * 2); ctx.fill();
            // Lively eye specular highlight (anti-dead NPC eyes!)
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(ex - 2.2, 110, 1.5, 0, Math.PI * 2); ctx.fill();
            // Upper lash line
            ctx.strokeStyle = '#17120e';
            ctx.lineWidth = isFemale ? 3.2 : 2.4;
            ctx.beginPath();
            ctx.moveTo(ex - 12, 112);
            ctx.quadraticCurveTo(ex, 104, ex + 12, 112);
            ctx.stroke();
          }
        });

        // Subtle nose shadow & nostrils
        ctx.fillStyle = shadeRgb;
        ctx.beginPath();
        ctx.moveTo(128, 116);
        ctx.lineTo(122, 140);
        ctx.lineTo(134, 140);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(45,25,18,0.45)';
        ctx.beginPath(); ctx.arc(123, 141, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(133, 141, 2.2, 0, Math.PI * 2); ctx.fill();

        // Natural warm smile / lips
        ctx.fillStyle = isFemale ? '#b95c58' : '#a05e4d';
        ctx.beginPath();
        ctx.moveTo(111, 162);
        ctx.quadraticCurveTo(128, 158, 145, 162);
        ctx.quadraticCurveTo(128, 173, 111, 162);
        ctx.fill();
        ctx.strokeStyle = 'rgba(65,28,22,0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(112, 162);
        ctx.quadraticCurveTo(128, 166, 144, 162);
        ctx.stroke();
      });
    }

    const pair = { open: drawFace(false), blink: drawFace(true) };
    _faceTexCache[key] = pair;
    return pair;
  }

  // Procedural Realistic Fabric Texture (Batik, Kemeja Kantor, Kaos Kasual, Hoodie)
  function getClothingTexture(baseHex, style) {
    const key = `${baseHex}_${style}`;
    if (_clothTexCache[key]) return _clothTexCache[key];

    const col = new THREE.Color(baseHex);
    const hexStr = '#' + col.getHexString();
    const darkStr = '#' + col.clone().multiplyScalar(0.75).getHexString();
    const lightStr = '#' + col.clone().lerp(new THREE.Color(0xffffff), 0.25).getHexString();

    const tex = makeCanvasTex(256, 256, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, lightStr);
      grad.addColorStop(0.5, hexStr);
      grad.addColorStop(1, darkStr);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Fine fabric weave & natural vertical cloth folds
      for (let i = 0; i < 2400; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }

      if (style === 'batik') {
        // Authentic Indonesian Parang / Kawung subtle batik motif
        ctx.strokeStyle = 'rgba(250, 210, 120, 0.32)';
        ctx.lineWidth = 2.5;
        for (let y = 16; y < h; y += 36) {
          for (let x = 16; x < w; x += 36) {
            ctx.beginPath();
            ctx.arc(x, y, 10, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x + 18, y + 18, 6, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else if (style === 'shirt') {
        // Office shirt button placket & chest pocket
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(w / 2 - 4, 0, 8, h);
        ctx.fillStyle = '#f8fafc';
        for (let y = 26; y < h - 20; y += 34) {
          ctx.beginPath(); ctx.arc(w / 2, y, 3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 2;
        ctx.strokeRect(w * 0.62, 54, 42, 46);
      } else if (style === 'stripe') {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        for (let y = 24; y < h; y += 32) ctx.fillRect(0, y, w, 10);
      }
    });

    _clothTexCache[key] = tex;
    return tex;
  }

  // Build an Umbrella Prop (auto-opens when raining!)
  const UMBRELLA_COLORS = [0x0ea5e9, 0xef4444, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899];
  function createUmbrella() {
    const g = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
    const canopyMat = new THREE.MeshPhysicalMaterial({
      color: UMBRELLA_COLORS[Math.floor(Math.random() * UMBRELLA_COLORS.length)],
      roughness: 0.25,
      clearcoat: 0.7,
      side: THREE.DoubleSide
    });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.86, 6), poleMat);
    pole.position.y = 0.42;
    g.add(pole);

    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.22, 10, 1, true), canopyMat);
    canopy.position.y = 0.80;
    g.add(canopy);

    g.visible = false;
    return g;
  }

  // Sculpted Realistic 14-Joint Humanoid (Passengers & Crowded Living Citizens)
  const SKIN_TONES = [0xd9a87c, 0xc78f60, 0xe2b78e, 0xb87d50, 0xd19c70];
  const SHIRT_PALETTE = [0x1d4ed8, 0xb91c1c, 0x0f766e, 0x7c3aed, 0xd97706, 0x1e293b, 0xec4899, 0x15803d, 0x334155, 0x92400e];
  const PANTS_PALETTE = [0x172030, 0x263244, 0x1e1e24, 0x3f2e22, 0x1e3a5f];
  const HIJAB_PALETTE = [0x1e293b, 0x7c2d12, 0x065f46, 0x581c87, 0xbe185d, 0x475569];
  const CLOTH_STYLES = ['batik', 'shirt', 'stripe', 'casual'];

  function createRealisticHuman(opts) {
    const o = opts || {};
    const isFemale = o.isFemale !== undefined ? o.isFemale : (Math.random() > 0.48);
    const hasHijab = isFemale && (Math.random() > 0.48);
    const hasBackpack = !o.noProps && Math.random() > 0.55;
    const hasPhone = !o.noProps && Math.random() > 0.55;
    const hasGlasses = Math.random() > 0.72;
    const scaleH = o.scale || (isFemale ? 0.94 + Math.random() * 0.06 : 0.99 + Math.random() * 0.08);

    const skinHex = o.skinColor || SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)];
    const shirtHex = o.shirtColor || SHIRT_PALETTE[Math.floor(Math.random() * SHIRT_PALETTE.length)];
    const pantsHex = o.pantsColor || PANTS_PALETTE[Math.floor(Math.random() * PANTS_PALETTE.length)];
    const style = CLOTH_STYLES[Math.floor(Math.random() * CLOTH_STYLES.length)];

    const faceTextures = getFaceTextures(skinHex, isFemale);
    const clothTex = getClothingTexture(shirtHex, style);

    const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.58, metalness: 0.02 });
    const faceMat = new THREE.MeshStandardMaterial({ map: faceTextures.open, roughness: 0.54, metalness: 0.02 });
    const shirtMat = new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.68, metalness: 0.04 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.84 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.72, metalness: 0.08 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x111419, roughness: 0.52 });

    const root = new THREE.Group();
    root.scale.setScalar(scaleH);

    // Subtle grounded contact shadow for lifelike depth
    if (window.OjolUltraGFX) {
      const shTex = window.OjolUltraGFX.getUltraPBRTextures().glowSprite;
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.75, 0.75),
        new THREE.MeshBasicMaterial({ map: shTex, color: 0x000000, transparent: true, opacity: 0.36, depthWrite: false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.02;
      root.add(sh);
    }

    // 1. PELVIS / HIP ROOT (controls vertical stride bounce & hip sway)
    const pelvis = new THREE.Group();
    pelvis.position.set(0, 0.88, 0);
    root.add(pelvis);

    const hipMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(isFemale ? 0.128 : 0.132, 0.10, 6, 12),
      pantsMat
    );
    hipMesh.rotation.z = Math.PI / 2;
    pelvis.add(hipMesh);

    // 2. SPINE / UPPER TORSO (sculpted chest & waist taper, breathing motion)
    const spine = new THREE.Group();
    spine.position.set(0, 0.06, 0);
    pelvis.add(spine);

    const lowerTorso = new THREE.Mesh(
      new THREE.CylinderGeometry(isFemale ? 0.135 : 0.155, isFemale ? 0.125 : 0.138, 0.24, 12),
      shirtMat
    );
    lowerTorso.position.y = 0.12;
    lowerTorso.scale.set(1.08, 1.0, 0.68);
    spine.add(lowerTorso);

    const chest = new THREE.Mesh(
      new THREE.CylinderGeometry(isFemale ? 0.155 : 0.185, isFemale ? 0.135 : 0.155, 0.30, 12),
      shirtMat
    );
    chest.position.y = 0.36;
    chest.scale.set(1.12, 1.0, 0.72);
    chest.castShadow = !o.lightweight;
    spine.add(chest);

    // Backpack (tas ransel kantor/kuliah)
    if (hasBackpack) {
      const packMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.14), packMat);
      pack.position.set(0, 0.31, -0.17);
      spine.add(pack);
    }

    // 3. NECK & SCULPTED HEAD (realistic face, nose, ears, hair/hijab, blinking!)
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.11, 10), skinMat);
    neck.position.set(0, 0.54, 0.01);
    spine.add(neck);

    const head = new THREE.Group();
    head.position.set(0, 0.67, 0.015);
    spine.add(head);

    // Cranium base
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.116, 14, 12), skinMat);
    cranium.scale.set(0.92, 1.08, 0.98);
    head.add(cranium);

    // Curved front face mask bearing the procedural high-detail face texture
    const faceGeo = new THREE.SphereGeometry(0.118, 14, 12, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.18, Math.PI * 0.66);
    const faceOverlay = new THREE.Mesh(faceGeo, faceMat);
    faceOverlay.scale.set(0.92, 1.08, 0.99);
    faceOverlay.rotation.y = Math.PI / 2;
    head.add(faceOverlay);

    // Subtle 3D Nose Bridge & Ears
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.042, 6), skinMat);
    nose.position.set(0, -0.01, 0.118);
    nose.rotation.x = Math.PI / 2.2;
    head.add(nose);

    [-0.105, 0.105].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), skinMat);
      ear.scale.set(0.45, 1.1, 0.75);
      ear.position.set(ex, -0.005, -0.005);
      head.add(ear);
    });

    // Hair / Hijab / Glasses
    if (hasHijab) {
      const hijabMat = new THREE.MeshStandardMaterial({
        color: HIJAB_PALETTE[Math.floor(Math.random() * HIJAB_PALETTE.length)],
        roughness: 0.72
      });
      const hijabCap = new THREE.Mesh(new THREE.SphereGeometry(0.128, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.76), hijabMat);
      hijabCap.scale.set(0.96, 1.08, 1.02);
      hijabCap.position.set(0, 0.005, -0.012);
      head.add(hijabCap);
      const hijabDrape = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 12), hijabMat);
      hijabDrape.position.set(0, -0.13, -0.01);
      head.add(hijabDrape);
    } else {
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.124, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      hairCap.scale.set(0.95, 1.08, 1.03);
      hairCap.position.set(0, 0.018, -0.012);
      head.add(hairCap);
      if (isFemale) {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), hairMat);
        bun.position.set(0, 0.01, -0.125);
        head.add(bun);
      }
    }

    if (hasGlasses) {
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2, metalness: 0.8 });
      [-0.038, 0.038].forEach((gx) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.004, 6, 12), frameMat);
        rim.position.set(gx, 0.016, 0.114);
        head.add(rim);
      });
    }

    // Glossy Spare Gojek Green Helmet (automatically worn when riding passenger!)
    const helmetMesh = new THREE.Group();
    const hShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.152, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.68),
      new THREE.MeshPhysicalMaterial({ color: 0x00be34, roughness: 0.14, clearcoat: 1.0, envMapIntensity: 1.7 })
    );
    hShell.position.y = 0.025;
    const hVisor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.148, 0.148, 0.088, 14, 1, true, -0.85, 1.7),
      new THREE.MeshPhysicalMaterial({ color: 0x09101d, roughness: 0.04, metalness: 0.9, clearcoat: 1.0 })
    );
    hVisor.position.set(0, 0.015, 0.012);
    helmetMesh.add(hShell, hVisor);
    helmetMesh.visible = false;
    head.add(helmetMesh);

    // 4. TWO-BONE ARTICULATED ARMS (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand)
    function makeArm(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * (isFemale ? 0.185 : 0.215), 0.45, 0);

      const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), shirtMat);
      shoulder.add(deltoid);

      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.20, 6, 10), shirtMat);
      upperArm.position.y = -0.14;
      shoulder.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.27, 0);
      shoulder.add(elbow);

      const foreArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.039, 0.19, 6, 10), skinMat);
      foreArm.position.y = -0.125;
      elbow.add(foreArm);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), skinMat);
      hand.scale.set(0.85, 1.15, 0.65);
      hand.position.y = -0.25;
      elbow.add(hand);

      return { shoulder, elbow, hand };
    }

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    spine.add(leftArm.shoulder, rightArm.shoulder);

    // Smartphone in right hand (glowing screen for realistic Jakarta street vibe!)
    let phoneMesh = null;
    if (hasPhone) {
      phoneMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.062, 0.125, 0.012),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.7 })
      );
      phoneMesh.position.set(0, -0.25, 0.04);
      phoneMesh.rotation.x = -0.6;
      rightArm.elbow.add(phoneMesh);
    }

    // Umbrella in left hand (pops open automatically when raining!)
    const umbrella = !o.noProps ? createUmbrella() : null;
    if (umbrella) {
      umbrella.position.set(0, -0.24, 0.04);
      umbrella.rotation.x = 0.22;
      leftArm.elbow.add(umbrella);
    }

    // 5. TWO-BONE ARTICULATED LEGS (Hip -> Thigh -> Knee -> Shin -> Shoe)
    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.095, -0.02, 0);

      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.29, 6, 10), pantsMat);
      thigh.position.y = -0.20;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.set(0, -0.40, 0);
      hip.add(knee);

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.050, 0.30, 6, 10), pantsMat);
      shin.position.y = -0.20;
      knee.add(shin);

      const foot = new THREE.Group();
      foot.position.set(0, -0.42, 0);
      const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.11, 6, 8), shoeMat);
      shoe.rotation.x = Math.PI / 2;
      shoe.position.set(0, 0, 0.05);
      foot.add(shoe);
      knee.add(foot);

      return { hip, knee, foot };
    }

    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    pelvis.add(leftLeg.hip, rightLeg.hip);

    return {
      group: root,
      pelvis,
      spine,
      head,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      helmetMesh,
      faceMat,
      faceTextures,
      phoneMesh,
      umbrella,
      hasPhone,
      phase: Math.random() * Math.PI * 2,
      speed: 1.35 + Math.random() * 0.7,
      blinkTimer: 1.5 + Math.random() * 4.0,
      isBlinking: false,
      setHelmet(on) {
        helmetMesh.visible = on;
        if (umbrella) umbrella.visible = false;
        if (phoneMesh) phoneMesh.visible = !on && hasPhone;
      }
    };
  }

  function damp(cur, target, speed, dt) {
    return cur + (target - cur) * Math.min(1, dt * speed);
  }

  // Lifelike Procedural Motion Capture Animation V4 (Smooth Pose-Blending, Anti-Robot, Dismount/Helmet/ThankYou)
  function animateRealisticHuman(ch, time, state, opts) {
    const o = opts || {};
    const dt = Math.min(0.05, o.dt || 0.016);
    const isRaining = !!o.isRaining;
    const blend = (state === 'dismount' || state === 'removeHelmet' || state === 'thankYou') ? 11.5 : 9.5;

    // 1. Natural involuntary eye blinking every 2.4 - 5.8 seconds
    ch.blinkTimer -= dt;
    if (ch.blinkTimer <= 0) {
      if (!ch.isBlinking) {
        ch.isBlinking = true;
        ch.blinkTimer = 0.12;
        ch.faceMat.map = ch.faceTextures.blink;
      } else {
        ch.isBlinking = false;
        ch.blinkTimer = 2.4 + Math.random() * 3.4;
        ch.faceMat.map = ch.faceTextures.open;
      }
    }

    // 2. Automatic Rain Umbrella Reaction for pedestrians
    const holdUmbrella = Boolean(ch.umbrella && isRaining && (state === 'walk' || state === 'idle'));
    if (ch.umbrella) ch.umbrella.visible = holdUmbrella;

    // 3. Natural Gaze Target (turn head smoothly toward nearby player bike!)
    let gazeYaw = Math.sin(time * 0.85 + ch.phase) * 0.24;
    if (o.lookTarget && state !== 'sit' && state !== 'dismount') {
      const dx = o.lookTarget.x - ch.group.position.x;
      const dz = o.lookTarget.z - ch.group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 18 && dist > 0.4) {
        const angleToTarget = Math.atan2(dx, dz);
        let rel = angleToTarget - ch.group.rotation.y;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        gazeYaw = Math.max(-0.78, Math.min(0.78, rel));
      }
    }

    const tgt = {
      pelvisY: 0.88, pelvisRx: 0, pelvisRy: 0, pelvisRz: 0,
      spineRx: 0, spineRy: 0, spineRz: 0,
      headRx: 0, headRy: gazeYaw, headRz: 0,
      lHipX: 0, lHipZ: 0, rHipX: 0, rHipZ: 0,
      lKneeX: 0.05, rKneeX: 0.05,
      lShX: 0, lShZ: -0.07, rShX: 0, rShZ: 0.07,
      lElbX: -0.18, rElbX: -0.18
    };

    const gaitFreq = (isRaining ? 4.8 : 3.85) * ch.speed;
    const t = time * gaitFreq + ch.phase;

    if (state === 'walk') {
      const stride = Math.sin(t);
      const oppStride = Math.sin(t + Math.PI);
      const liftL = Math.max(0, -Math.cos(t));
      const liftR = Math.max(0, -Math.cos(t + Math.PI));

      // True 2-bone walking biomechanics: knee flexes during swing phase, counter-rotating spine & hips
      tgt.lHipX = stride * 0.55;
      tgt.rHipX = oppStride * 0.55;
      tgt.lKneeX = liftL * 0.82 + 0.05;
      tgt.rKneeX = liftR * 0.82 + 0.05;

      tgt.pelvisY = 0.865 + Math.abs(Math.cos(t)) * 0.04;
      tgt.pelvisRy = stride * 0.10;
      tgt.pelvisRz = stride * 0.04;
      tgt.spineRy = -stride * 0.13;
      tgt.spineRx = isRaining ? 0.15 : 0.06;
      tgt.headRz = -stride * 0.025;

      if (holdUmbrella) {
        tgt.lShX = -0.84;
        tgt.lElbX = -0.78;
      } else {
        tgt.lShX = oppStride * 0.48;
        tgt.lElbX = -0.22 - Math.max(0, -oppStride) * 0.36;
      }

      if (ch.hasPhone && ch.phoneMesh && ch.phoneMesh.visible && !isRaining) {
        tgt.rShX = -0.58;
        tgt.rShZ = -0.18;
        tgt.rElbX = -1.16;
        tgt.headRx = 0.24;
      } else {
        tgt.rShX = stride * 0.48;
        tgt.rElbX = -0.22 - Math.max(0, -stride) * 0.36;
        tgt.headRx = isRaining ? 0.10 : 0.0;
      }
    } else if (state === 'wave') {
      tgt.pelvisY = 0.875 + Math.sin(time * 3.1) * 0.016;
      tgt.spineRz = -0.07;
      tgt.spineRx = 0.04;
      tgt.rShX = -2.42;
      tgt.rShZ = 0.36 + Math.sin(time * 8.4) * 0.22;
      tgt.rElbX = -0.45 - Math.sin(time * 8.4) * 0.30;
      tgt.lShX = -0.14;
      tgt.lElbX = -0.34;
      tgt.headRy = gazeYaw * 0.65;
      tgt.headRx = -0.05;
    } else if (state === 'sit') {
      const lean = o.bikeLean || 0;
      const accelPitch = o.bikePitch || 0;
      tgt.pelvisY = 0.14;
      tgt.spineRx = 0.14 + accelPitch * 0.85 + Math.sin(time * 3.1) * 0.015;
      tgt.spineRz = lean * 0.36;

      tgt.lHipX = -1.24; tgt.rHipX = -1.24;
      tgt.lHipZ = -0.26; tgt.rHipZ = 0.26;
      tgt.lKneeX = 1.28; tgt.rKneeX = 1.28;

      tgt.lShX = -0.58; tgt.rShX = -0.58;
      tgt.lShZ = -0.14; tgt.rShZ = 0.14;
      tgt.lElbX = -0.68; tgt.rElbX = -0.68;

      tgt.headRy = Math.sin(time * 1.1) * 0.26 + lean * 0.65;
      tgt.headRz = -lean * 0.24;
    } else if (state === 'dismount') {
      // Realistic passenger leg-swing dismount from Honda BeAT 2026 rear seat
      const p = Math.max(0, Math.min(1, o.progress || 0));
      const swing = Math.sin(p * Math.PI);
      tgt.pelvisY = 0.16 + p * 0.72 + swing * 0.06;
      tgt.spineRx = 0.18 * (1 - p) + swing * 0.16;
      tgt.spineRz = -swing * 0.24;

      // Left leg plants firmly onto road/sidewalk first
      tgt.lHipX = -1.24 * (1 - p) - 0.12 * swing;
      tgt.lHipZ = -0.32 * (1 - p * 0.85);
      tgt.lKneeX = 1.28 * (1 - p) + 0.18 * swing;

      // Right leg lifts cleanly & swings over the rear pillion seat
      tgt.rHipX = -1.24 * (1 - p) - swing * 0.56;
      tgt.rHipZ = 0.26 * (1 - p) + swing * 1.05;
      tgt.rKneeX = 1.28 * (1 - p) + swing * 0.72;

      // Arms balance smoothly on shoulder/seat rail then release
      tgt.lShX = -0.45 * (1 - p) - 0.24 * swing;
      tgt.rShX = -0.45 * (1 - p) - 0.18 * swing;
      tgt.lShZ = -0.25 * swing - 0.08;
      tgt.rShZ = 0.30 * swing + 0.08;
      tgt.lElbX = -0.55;
      tgt.rElbX = -0.48;
      tgt.headRy = -0.35 * swing;
      tgt.headRx = 0.18 * swing;
    } else if (state === 'removeHelmet') {
      // Both hands lift to head, slide off Gojek helmet, then lower to hand back to driver
      const p = Math.max(0, Math.min(1, o.progress || 0));
      const lift = p < 0.62 ? Math.sin((p / 0.62) * Math.PI * 0.5) : Math.max(0, 1 - (p - 0.62) / 0.38);
      tgt.pelvisY = 0.88;
      tgt.spineRx = 0.04 + (p > 0.62 ? 0.12 : 0);
      tgt.lShX = -2.15 * lift - 0.58 * (1 - lift);
      tgt.rShX = -2.15 * lift - 0.58 * (1 - lift);
      tgt.lShZ = -0.38 * lift - 0.10;
      tgt.rShZ = 0.38 * lift + 0.10;
      tgt.lElbX = -1.35 * lift - 0.45;
      tgt.rElbX = -1.35 * lift - 0.45;
      tgt.headRx = -0.14 * lift + 0.10 * (1 - lift);
      tgt.headRy = gazeYaw * 0.5;
    } else if (state === 'thankYou') {
      // Friendly Indonesian polite nod & farewell hand gesture
      const p = Math.max(0, Math.min(1, o.progress || 0));
      const bow = Math.sin(p * Math.PI);
      tgt.pelvisY = 0.88;
      tgt.spineRx = bow * 0.22;
      tgt.headRx = bow * 0.24;
      tgt.headRy = gazeYaw * 0.5;
      tgt.rShX = -1.45 * bow - 0.20;
      tgt.rShZ = 0.24 + Math.sin(time * 9.0) * 0.14 * bow;
      tgt.rElbX = -0.95 * bow - 0.20;
      tgt.lShX = -0.35 * bow;
      tgt.lElbX = -0.65 * bow;
    } else {
      // Natural breathing idle with weight shift & subtle head scanning
      const breath = Math.sin(time * 2.1 + ch.phase);
      const weightShift = Math.sin(time * 0.68 + ch.phase);
      tgt.pelvisY = 0.88 + breath * 0.008;
      tgt.pelvisRz = weightShift * 0.032;
      tgt.spineRx = breath * 0.02;
      tgt.spineRz = -weightShift * 0.02;
      tgt.headRx = Math.sin(time * 0.55 + ch.phase) * 0.07;

      if (holdUmbrella) {
        tgt.lShX = -0.82;
        tgt.lElbX = -0.78;
      }
      if (ch.hasPhone && ch.phoneMesh && ch.phoneMesh.visible && !isRaining) {
        tgt.rShX = -0.62;
        tgt.rShZ = -0.20;
        tgt.rElbX = -1.22;
        tgt.headRx = 0.28;
      }
    }

    // Smooth joint damping eliminates any stiff/robotic snapping
    ch.pelvis.position.y = damp(ch.pelvis.position.y, tgt.pelvisY, blend, dt);
    ch.pelvis.rotation.x = damp(ch.pelvis.rotation.x, tgt.pelvisRx, blend, dt);
    ch.pelvis.rotation.y = damp(ch.pelvis.rotation.y, tgt.pelvisRy, blend, dt);
    ch.pelvis.rotation.z = damp(ch.pelvis.rotation.z, tgt.pelvisRz, blend, dt);

    ch.spine.rotation.x = damp(ch.spine.rotation.x, tgt.spineRx, blend, dt);
    ch.spine.rotation.y = damp(ch.spine.rotation.y, tgt.spineRy, blend, dt);
    ch.spine.rotation.z = damp(ch.spine.rotation.z, tgt.spineRz, blend, dt);

    ch.head.rotation.x = damp(ch.head.rotation.x, tgt.headRx, blend, dt);
    ch.head.rotation.y = damp(ch.head.rotation.y, tgt.headRy, blend, dt);
    ch.head.rotation.z = damp(ch.head.rotation.z, tgt.headRz, blend, dt);

    ch.leftLeg.hip.rotation.x = damp(ch.leftLeg.hip.rotation.x, tgt.lHipX, blend, dt);
    ch.leftLeg.hip.rotation.z = damp(ch.leftLeg.hip.rotation.z, tgt.lHipZ, blend, dt);
    ch.rightLeg.hip.rotation.x = damp(ch.rightLeg.hip.rotation.x, tgt.rHipX, blend, dt);
    ch.rightLeg.hip.rotation.z = damp(ch.rightLeg.hip.rotation.z, tgt.rHipZ, blend, dt);
    ch.leftLeg.knee.rotation.x = damp(ch.leftLeg.knee.rotation.x, tgt.lKneeX, blend, dt);
    ch.rightLeg.knee.rotation.x = damp(ch.rightLeg.knee.rotation.x, tgt.rKneeX, blend, dt);

    ch.leftArm.shoulder.rotation.x = damp(ch.leftArm.shoulder.rotation.x, tgt.lShX, blend, dt);
    ch.leftArm.shoulder.rotation.z = damp(ch.leftArm.shoulder.rotation.z, tgt.lShZ, blend, dt);
    ch.rightArm.shoulder.rotation.x = damp(ch.rightArm.shoulder.rotation.x, tgt.rShX, blend, dt);
    ch.rightArm.shoulder.rotation.z = damp(ch.rightArm.shoulder.rotation.z, tgt.rShZ, blend, dt);
    ch.leftArm.elbow.rotation.x = damp(ch.leftArm.elbow.rotation.x, tgt.lElbX, blend, dt);
    ch.rightArm.elbow.rotation.x = damp(ch.rightArm.elbow.rotation.x, tgt.rElbX, blend, dt);
  }

  // Sculpted Realistic 14-Joint Gojek Driver (Anti-NPC, Clearcoat Helmet, Jacket Seams, Real Elbow & Knee Joints)
  function createRealisticGojekDriver() {
    const tex = window.OjolUltraGFX.getUltraPBRTextures();
    const faceTex = getFaceTextures(0xd4a373, false);

    const rig = new THREE.Group();
    const jacketMat = new THREE.MeshStandardMaterial({
      map: tex.gojekJacket,
      bumpMap: tex.jacketBump,
      bumpScale: 0.018,
      roughness: 0.54,
      metalness: 0.08
    });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x009226, roughness: 0.52, metalness: 0.06 });
    const blackPanelMat = new THREE.MeshStandardMaterial({ color: 0x131715, roughness: 0.62 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1a2332, roughness: 0.84 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.50 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x16191d, roughness: 0.62 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.58 });
    const faceMat = new THREE.MeshStandardMaterial({ map: faceTex.open, roughness: 0.54 });

    // Automotive Gloss Clearcoat Gojek Helmet
    const helmetMat = new THREE.MeshPhysicalMaterial({
      color: 0x00be34,
      roughness: 0.13,
      metalness: 0.20,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.9
    });
    const visorMat = new THREE.MeshPhysicalMaterial({
      color: 0x08101c,
      roughness: 0.04,
      metalness: 0.94,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.3
    });

    // Torso / Spine Pivot
    const torso = new THREE.Group();
    torso.position.set(0, 0.83, -0.08);
    rig.add(torso);

    // Anatomically sculpted chest + tapered waist wearing Gojek Jacket
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.165, 0.52, 14), jacketMat);
    chest.scale.set(1.12, 1.0, 0.72);
    chest.position.y = 0.26;
    chest.castShadow = true;
    torso.add(chest);

    // Padded black shoulder armor + reflective back collar
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.118, 0.095, 12), blackPanelMat);
    collar.position.y = 0.54;
    torso.add(collar);

    // Head + Realistic Face + Glossy Gojek Helmet
    const head = new THREE.Group();
    head.position.set(0, 0.68, 0.02);
    torso.add(head);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.122, 16, 14), skinMat);
    cranium.scale.set(0.92, 1.06, 0.98);
    head.add(cranium);

    const faceOverlay = new THREE.Mesh(
      new THREE.SphereGeometry(0.124, 14, 12, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.18, Math.PI * 0.66),
      faceMat
    );
    faceOverlay.scale.set(0.92, 1.06, 0.99);
    faceOverlay.rotation.y = Math.PI / 2;
    head.add(faceOverlay);

    const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(0.162, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.68), helmetMat);
    helmetShell.position.y = 0.025;
    helmetShell.castShadow = true;
    head.add(helmetShell);

    const hStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.155, 0.324),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.14, clearcoat: 1.0 })
    );
    hStripe.position.set(0, 0.104, 0);
    head.add(hStripe);

    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.098, 20, 1, true, -0.88, 1.76), visorMat);
    visor.position.set(0, 0.015, 0.016);
    head.add(visor);

    // Sculpted 2-Bone Articulated Arms gripping Honda BeAT 2026 handlebars
    function makeDriverArm(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.24, 0.45, 0.02);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), blackPanelMat);
      shoulder.add(cap);

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 6, 10), sleeveMat);
      upper.position.set(0, -0.11, 0.11);
      upper.rotation.x = -0.82;
      upper.castShadow = true;
      shoulder.add(upper);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.21, 0.22);
      shoulder.add(elbow);

      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.22, 6, 10), sleeveMat);
      fore.position.set(-side * 0.015, -0.02, 0.14);
      fore.rotation.x = -1.42;
      elbow.add(fore);

      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), gloveMat);
      glove.scale.set(0.95, 0.85, 1.15);
      glove.position.set(-side * 0.03, -0.02, 0.28);
      elbow.add(glove);

      return { shoulder, elbow, glove };
    }

    const leftArm = makeDriverArm(-1);
    const rightArm = makeDriverArm(1);
    torso.add(leftArm.shoulder, rightArm.shoulder);

    // Sculpted 2-Bone Articulated Legs (Left leg drops naturally to asphalt when stopped!)
    function makeDriverLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.14, 0.80, -0.02);

      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.28, 6, 10), pantsMat);
      thigh.position.set(0, -0.09, 0.16);
      thigh.rotation.x = -1.12;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.set(0, -0.19, 0.32);
      hip.add(knee);

      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.30, 6, 10), pantsMat);
      calf.position.set(0, -0.20, 0);
      knee.add(calf);

      const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.13, 6, 10), shoeMat);
      shoe.rotation.x = Math.PI / 2;
      shoe.position.set(0, -0.40, 0.06);
      knee.add(shoe);

      return { hip, knee };
    }

    const leftLeg = makeDriverLeg(-1);
    const rightLeg = makeDriverLeg(1);
    rig.add(leftLeg.hip, rightLeg.hip);

    return {
      group: rig,
      torso,
      head,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      footDownBlend: 0
    };
  }

  function animateRealisticDriver(rig, dt, time, speedKmh, steerAngle, leanAngle, throttle) {
    const stopped = Math.abs(speedKmh) < 2.5;
    const targetFoot = stopped ? 1 : 0;
    rig.footDownBlend += (targetFoot - rig.footDownBlend) * Math.min(1, dt * 7.5);

    // Left leg smoothly steps out & plants foot on road when stopping at red lights or pickup
    rig.leftLeg.hip.rotation.z = -rig.footDownBlend * 0.44;
    rig.leftLeg.hip.rotation.x = rig.footDownBlend * 0.40;
    rig.leftLeg.knee.rotation.x = -rig.footDownBlend * 0.24;

    // Head tracks turns naturally & scans traffic when idle
    const idleScan = stopped ? Math.sin(time * 1.3) * 0.32 : 0;
    rig.head.rotation.y = steerAngle * 0.62 + idleScan;
    rig.head.rotation.z = -leanAngle * 0.38;

    // Upper body tucks aero-style at high speed & breathes naturally
    const speedNorm = Math.min(1, Math.abs(speedKmh) / 95);
    rig.torso.rotation.x = 0.08 + speedNorm * 0.20 + Math.sin(time * 3.0) * 0.012;
    rig.torso.rotation.y = steerAngle * 0.20;
    rig.torso.rotation.z = leanAngle * 0.18;

    // Elbows & wrists follow handlebar turning + twist right wrist on gas throttle!
    rig.leftArm.shoulder.rotation.y = steerAngle * 0.38;
    rig.rightArm.shoulder.rotation.y = steerAngle * 0.38;
    rig.rightArm.glove.rotation.x = throttle ? -0.35 : 0;
  }

  window.OjolCharacters = {
    createRealisticHuman,
    animateRealisticHuman,
    createRealisticGojekDriver,
    animateRealisticDriver
  };
})();
