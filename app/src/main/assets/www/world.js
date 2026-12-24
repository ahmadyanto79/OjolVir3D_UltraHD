(function () {
  const REGIONS = [
    { id: 'jakpus', name: 'Jakarta Pusat', spot: 'Monas & Bundaran HI', group: 'Jabodetabek', x: 0, z: 0, station: 'Stasiun Gambir' },
    { id: 'jaksel', name: 'Jakarta Selatan', spot: 'SCBD & Blok M', group: 'Jabodetabek', x: 0, z: 540, station: 'Stasiun Manggarai' },
    { id: 'depok', name: 'Depok', spot: 'Jl. Margonda Raya', group: 'Jabodetabek', x: 0, z: 1080, station: 'Stasiun Depok Baru' },
    { id: 'bogor', name: 'Bogor', spot: 'Tugu Kujang & Kebun Raya', group: 'Jabodetabek', x: 0, z: 1620, station: 'Stasiun Bogor' },
    { id: 'tangerang', name: 'Tangerang', spot: 'BSD City & Alun-Alun', group: 'Jabodetabek', x: -720, z: 360, station: 'Stasiun Tangerang' },
    { id: 'bekasi', name: 'Bekasi', spot: 'Summarecon & Patriot', group: 'Jabodetabek', x: 720, z: 360, station: 'Stasiun Bekasi' },
    { id: 'bandung', name: 'Bandung', spot: 'Gedung Sate & Dago', group: 'Jawa Barat', x: 1260, z: 1080, station: 'Stasiun Bandung' },
    { id: 'jogja', name: 'Yogyakarta', spot: 'Tugu Jogja & Malioboro', group: 'DIY / Jawa', x: 1620, z: -180, station: 'Stasiun Tugu' },
    { id: 'surabaya', name: 'Surabaya', spot: 'Jembatan Suramadu', group: 'Jawa Timur', x: 1260, z: -1260, station: 'Stasiun Gubeng' },
    { id: 'bali', name: 'Bali', spot: 'Gapura Kuta & Pantai', group: 'Nusantara', x: 0, z: -1620, station: 'Terminal Mengwi' },
    { id: 'palembang', name: 'Palembang', spot: 'Jembatan Ampera', group: 'Sumatera', x: -1260, z: -1080, station: 'Stasiun Kertapati' },
    { id: 'ikn', name: 'IKN & Makassar', spot: 'Istana Garuda Nusantara', group: 'Kalimantan & Sulawesi', x: -1440, z: 1080, station: 'Stasiun Nusantara' }
  ];

  const ROAD_COORDS = [-1620, -1260, -720, -360, 0, 360, 720, 1260, 1620];
  const ROAD_WIDTH = 16;

  const STATIONS = [
    { name: 'Stasiun Gambir', x: 42, z: -60, axis: 'z', line: 'KAI Commuter & PT KAI' },
    { name: 'Stasiun Manggarai', x: 42, z: 540, axis: 'z', line: 'Hub Sentral KRL & KAI' },
    { name: 'Stasiun Depok Baru', x: 42, z: 1080, axis: 'z', line: 'KRL Commuter Line' },
    { name: 'Stasiun Bogor', x: 42, z: 1580, axis: 'z', line: 'Terminus KRL Bogor' },
    { name: 'Stasiun Tangerang', x: -720, z: 318, axis: 'x', line: 'KAI Commuter Tangerang' },
    { name: 'Stasiun Bekasi', x: 720, z: 318, axis: 'x', line: 'KRL & PT KAI Jarak Jauh' }
  ];

  const PIT_STOPS = [
    { type: 'spbu', name: 'SPBU Pertamina Thamrin', x: -26, z: 180 },
    { type: 'warteg', name: 'Warteg Bahari Blok M', x: 26, z: 720 },
    { type: 'spbu', name: 'SPBU Pertamina Margonda', x: -26, z: 1260 },
    { type: 'spbu', name: 'SPBU Tol Bekasi', x: 540, z: 386 },
    { type: 'warteg', name: 'Warteg Nusantara BSD', x: -540, z: 386 },
    { type: 'spbu', name: 'SPBU Trans-Nusantara Bali', x: 26, z: -1440 }
  ];

  function createSignTexture(title, subtitle, bg, fg) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg || '#0f172a';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = fg || '#ffffff';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 62);
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText(subtitle || '', 256, 102);
    const tex = new THREE.CanvasTexture(c);
    if (window.OjolUltraGFX && window.OjolUltraGFX.setTexSRGB) window.OjolUltraGFX.setTexSRGB(tex); else if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function buildWorld(scene, profile, renderer) {
    const tex = window.OjolUltraGFX.getUltraPBRTextures();
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const colliders = [];
    const trafficLights = [];
    const crossings = [];
    const lampGlows = [];

    // 1. Ultra HD IBL Environment Map (PMREM Reflections) + GLSL Atmospheric Sky Dome
    const ibl = renderer ? window.OjolUltraGFX.createIBLManager(renderer, scene) : null;
    const skyDome = window.OjolUltraGFX.createSkyDome(scene);
    const wetPuddles = window.OjolUltraGFX.createWetPuddleReflections(scene, ROAD_COORDS);

    // 2. Physically-Inspired Lighting & High-Res Shadow Map
    const hemiLight = new THREE.HemisphereLight(0xbde0fe, 0x3b4d3b, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5dc, 1.45);
    sunLight.position.set(160, 240, 120);
    if (profile.shadows) {
      const sSize = profile.shadowSize || 1536;
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(sSize, sSize);
      sunLight.shadow.camera.near = 15;
      sunLight.shadow.camera.far = 420;
      const d = 100;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0004;
    }
    scene.add(sunLight);
    scene.add(sunLight.target);

    scene.fog = new THREE.FogExp2(0x9bd0f5, 0.0019);

    // 3. Massive PBR Terrain Ground
    const groundMat = new THREE.MeshStandardMaterial({
      map: tex.grass,
      bumpMap: tex.grassBump,
      bumpScale: 0.14,
      roughness: 0.92,
      metalness: 0.02
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(4600, 4600), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    worldGroup.add(ground);

    // Reflective Tropical Ocean strip near Bali / North Jakarta
    const seaMat = new THREE.MeshPhysicalMaterial({
      color: 0x0369a1,
      roughness: 0.12,
      metalness: 0.25,
      clearcoat: 1.0,
      envMapIntensity: 1.8
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(4800, 620), seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, 0.04, -2060);
    worldGroup.add(sea);

    // 4. 1024px PBR Asphalt Road Network (with Bump Map + Wet Puddle Roughness Map!)
    const roadMats = [];
    const sidewalkMat = new THREE.MeshStandardMaterial({
      map: tex.sidewalk,
      bumpMap: tex.sidewalkBump,
      bumpScale: 0.05,
      roughness: 0.84
    });

    // Single shared 1024px PBR Road Material across all 18 roads (saves 110+ MB Android GPU VRAM!)
    const ROAD_LEN = 3420;
    tex.asphalt.repeat.set(1, ROAD_LEN / 22);
    tex.asphaltBump.repeat.set(1, ROAD_LEN / 22);
    tex.asphaltRoughness.repeat.set(1, ROAD_LEN / 22);

    const sharedRoadMat = new THREE.MeshStandardMaterial({
      map: tex.asphalt,
      bumpMap: tex.asphaltBump,
      bumpScale: 0.06,
      roughnessMap: tex.asphaltRoughness,
      roughness: 0.86,
      metalness: 0.15,
      envMapIntensity: 0.5
    });
    roadMats.push(sharedRoadMat);

    const sharedRoadGeo = new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_LEN);

    ROAD_COORDS.forEach((rx) => {
      const road = new THREE.Mesh(sharedRoadGeo, sharedRoadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(rx, 0.06, 0);
      road.receiveShadow = true;
      worldGroup.add(road);

      if (Math.abs(rx) <= 720) {
        [-1, 1].forEach((side) => {
          const sw = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, ROAD_LEN), sidewalkMat);
          sw.position.set(rx + side * (ROAD_WIDTH / 2 + 1.6), 0.08, 0);
          sw.receiveShadow = true;
          worldGroup.add(sw);
        });
      }
    });

    ROAD_COORDS.forEach((rz) => {
      const road = new THREE.Mesh(sharedRoadGeo, sharedRoadMat);
      road.rotation.x = -Math.PI / 2;
      road.rotation.z = Math.PI / 2;
      road.position.set(0, 0.075, rz);
      road.receiveShadow = true;
      worldGroup.add(road);
    });

    // 5. Railway Corridors (KAI Commuter N-S at x = 32, PT KAI E-W at z = 328)
    const ballastMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 });
    const railSteelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.92, envMapIntensity: 1.5 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.65 });

    function buildRailTrack(axis, fixedCoord, minC, maxC) {
      const len = maxC - minC;
      const center = (minC + maxC) / 2;
      const ballast = new THREE.Mesh(
        new THREE.BoxGeometry(axis === 'z' ? 5.6 : len, 0.24, axis === 'z' ? len : 5.6),
        ballastMat
      );
      ballast.position.set(axis === 'z' ? fixedCoord : center, 0.12, axis === 'z' ? center : fixedCoord);
      worldGroup.add(ballast);

      [-1.05, 1.05].forEach((offset) => {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(axis === 'z' ? 0.16 : len, 0.28, axis === 'z' ? len : 0.16),
          railSteelMat
        );
        rail.position.set(
          axis === 'z' ? fixedCoord + offset : center,
          0.26,
          axis === 'z' ? center : fixedCoord + offset
        );
        worldGroup.add(rail);
      });

      for (let c = minC; c <= maxC; c += 90) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 7.2, 6), poleMat);
        pole.position.set(axis === 'z' ? fixedCoord + 3.2 : c, 3.6, axis === 'z' ? c : fixedCoord + 3.2);
        worldGroup.add(pole);
      }
    }

    buildRailTrack('z', 32, -400, 1750);
    buildRailTrack('x', 328, -1100, 1500);

    // 6. Realistic Indonesian Railway Stations (PT KAI & KAI Commuter)
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.40, metalness: 0.25 });
    const kaiBlueMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.35, metalness: 0.25 });
    const peronMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.8 });
    const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    STATIONS.forEach((st) => {
      const sg = new THREE.Group();
      sg.position.set(st.x, 0, st.z);
      if (st.axis === 'x') sg.rotation.y = Math.PI / 2;

      const peron = new THREE.Mesh(new THREE.BoxGeometry(9.5, 1.05, 86), peronMat);
      peron.position.set(0, 0.52, 0);
      peron.receiveShadow = true;
      sg.add(peron);

      const yLine = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.07, 86), yellowLineMat);
      yLine.position.set(-4.1, 0.53, 0);
      sg.add(yLine);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.45, 78), st.name.includes('Gambir') ? kaiBlueMat : canopyMat);
      roof.position.set(0, 6.2, 0);
      roof.castShadow = true;
      sg.add(roof);

      for (let z = -34; z <= 34; z += 17) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.4, 8), poleMat);
        pillar.position.set(1.5, 3.5, z);
        sg.add(pillar);
      }

      const signTex = createSignTexture(st.name.toUpperCase(), st.line, '#1e3a8a', '#ffffff');
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 2.2, 14),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      sign.position.set(-5.2, 6.8, 0);
      sg.add(sign);

      worldGroup.add(sg);
    });

    // 7. Animated Railway Crossing Gates (Palang Pintu Kereta Api)
    const gateRedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
    const gateWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });

    [0, 360, 720, 1080].forEach((rz) => {
      const crossing = new THREE.Group();
      crossing.position.set(32, 0, rz);

      const posts = [];
      [-10.5, 10.5].forEach((sideX) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.8, 0.45), gateWhiteMat);
        post.position.set(sideX, 1.4, -9.2);
        crossing.add(post);

        const armPivot = new THREE.Group();
        armPivot.position.set(sideX, 1.6, -9.2);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 15.5), gateRedMat);
        arm.position.set(0, 0, 7.6);
        armPivot.add(arm);
        crossing.add(armPivot);

        const lampMat = new THREE.MeshBasicMaterial({ color: 0x450a0a });
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), lampMat);
        lamp.position.set(sideX, 2.95, -9.2);
        crossing.add(lamp);

        posts.push({ armPivot, lampMat });
      });

      worldGroup.add(crossing);
      crossings.push({ x: 32, z: rz, posts, closed: false });
    });

    // 8. Working 3-Color Traffic Lights
    const tlPoleMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.45, metalness: 0.65 });
    const tlIntersections = [
      { x: 0, z: 0 }, { x: 0, z: 360 }, { x: 0, z: 720 }, { x: 0, z: 1080 },
      { x: -360, z: 0 }, { x: 360, z: 0 }, { x: -720, z: 360 }, { x: 720, z: 360 }
    ];

    tlIntersections.forEach((inter, idx) => {
      const tlGroup = new THREE.Group();
      tlGroup.position.set(inter.x, 0, inter.z);

      const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const yellowMat = new THREE.MeshBasicMaterial({ color: 0x422006 });
      const greenMat = new THREE.MeshBasicMaterial({ color: 0x052e16 });

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.2, 8), tlPoleMat);
      pole.position.set(10.2, 3.1, 10.2);
      tlGroup.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.2, 0.2), tlPoleMat);
      arm.position.set(7.6, 5.9, 10.2);
      tlGroup.add(arm);

      const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.55), tlPoleMat);
      box.position.set(5.4, 5.4, 10.2);
      tlGroup.add(box);

      const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), redMat);
      rBulb.position.set(5.4, 5.9, 10.52);
      const yBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), yellowMat);
      yBulb.position.set(5.4, 5.4, 10.52);
      const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), greenMat);
      gBulb.position.set(5.4, 4.9, 10.52);

      tlGroup.add(rBulb, yBulb, gBulb);
      worldGroup.add(tlGroup);

      trafficLights.push({
        x: inter.x,
        z: inter.z,
        phaseOffset: idx * 3.5,
        state: 'green',
        redMat,
        yellowMat,
        greenMat
      });
    });

    // 9. Iconic 3D Indonesian Landmarks (PBR Marble & Clearcoat Gold)
    function buildLandmarks() {
      const marbleMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f7fa, roughness: 0.26, clearcoat: 0.5, envMapIntensity: 1.3 });
      const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.45, metalness: 0.92, roughness: 0.16, clearcoat: 1.0, envMapIntensity: 2.0 });
      const terracottaMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.72 });
      const redSteelMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.5 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82 });

      // Monas — Jakarta Pusat
      const monas = new THREE.Group();
      monas.position.set(-56, 0, -56);
      const base = new THREE.Mesh(new THREE.BoxGeometry(28, 6, 28), marbleMat);
      base.position.y = 3;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(11, 5.5, 8, 4), marbleMat);
      cup.position.y = 10; cup.rotation.y = Math.PI / 4;
      const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.4, 62, 4), marbleMat);
      obelisk.position.y = 44; obelisk.rotation.y = Math.PI / 4;
      const crown = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.4, 7.2), marbleMat);
      crown.position.y = 75.5;
      const flame = new THREE.Mesh(new THREE.ConeGeometry(2.5, 9.5, 10), goldMat);
      flame.position.y = 81.5;
      const flameGlow = window.OjolUltraGFX.createGlowSprite(0xffd75e, 14, 0.55);
      flameGlow.position.y = 82;
      monas.add(base, cup, obelisk, crown, flame, flameGlow);
      worldGroup.add(monas);
      colliders.push({ x: -56, z: -56, r: 16 });

      // Tugu Kujang — Bogor
      const kujang = new THREE.Group();
      kujang.position.set(-42, 0, 1620);
      const kPed = new THREE.Mesh(new THREE.BoxGeometry(8, 18, 8), marbleMat); kPed.position.y = 9;
      const kBlade = new THREE.Mesh(new THREE.ConeGeometry(2.2, 11, 5), goldMat); kBlade.position.y = 23.5;
      kujang.add(kPed, kBlade);
      worldGroup.add(kujang);
      colliders.push({ x: -42, z: 1620, r: 6 });

      // Gedung Sate — Bandung
      const gs = new THREE.Group();
      gs.position.set(1310, 0, 1080);
      const gsMain = new THREE.Mesh(new THREE.BoxGeometry(46, 18, 18), marbleMat); gsMain.position.y = 9;
      const gsTower = new THREE.Mesh(new THREE.BoxGeometry(10, 14, 10), marbleMat); gsTower.position.y = 24;
      const gsRoof = new THREE.Mesh(new THREE.ConeGeometry(8, 6, 4), terracottaMat); gsRoof.position.y = 33.5; gsRoof.rotation.y = Math.PI / 4;
      const gsSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 8, 6), goldMat); gsSpire.position.y = 39;
      gs.add(gsMain, gsTower, gsRoof, gsSpire);
      worldGroup.add(gs);
      colliders.push({ x: 1310, z: 1080, r: 16 });

      // Tugu Jogja
      const jogja = new THREE.Group();
      jogja.position.set(1620, 0, -230);
      const jBase = new THREE.Mesh(new THREE.BoxGeometry(7, 4, 7), marbleMat); jBase.position.y = 2;
      const jCol = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.2, 16, 8), marbleMat); jCol.position.y = 12;
      const jTip = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4.5, 8), goldMat); jTip.position.y = 22;
      jogja.add(jBase, jCol, jTip);
      worldGroup.add(jogja);

      // Suramadu — Surabaya
      const sura = new THREE.Group();
      sura.position.set(1260, 0, -1310);
      [-18, 18].forEach((px) => {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(3.2, 52, 3.2), marbleMat); pylon.position.set(px, 26, 0);
        sura.add(pylon);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(39, 3, 3.2), marbleMat); beam.position.set(0, 42, 0);
      sura.add(beam);
      worldGroup.add(sura);

      // Gapura Candi Bentar — Bali
      const bali = new THREE.Group();
      bali.position.set(0, 0, -1660);
      [-11, 11].forEach((bx) => {
        const gate = new THREE.Mesh(new THREE.BoxGeometry(5, 19, 5), terracottaMat); gate.position.set(bx, 9.5, 0);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(3.8, 7, 4), terracottaMat); cap.position.set(bx, 22.5, 0); cap.rotation.y = Math.PI / 4;
        bali.add(gate, cap);
      });
      worldGroup.add(bali);

      // Jembatan Ampera — Palembang
      const ampera = new THREE.Group();
      ampera.position.set(-1260, 0, -1120);
      [-14, 14].forEach((ax) => {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(4, 38, 4), redSteelMat); tower.position.set(ax, 19, 0);
        ampera.add(tower);
      });
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(32, 3.5, 3.5), redSteelMat); topBar.position.set(0, 34, 0);
      ampera.add(topBar);
      worldGroup.add(ampera);

      // Istana Garuda IKN — Kalimantan
      const ikn = new THREE.Group();
      ikn.position.set(-1490, 0, 1080);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(28, 16, 4), stoneMat); wingL.position.set(-14, 12, 0); wingL.rotation.z = 0.28;
      const wingR = new THREE.Mesh(new THREE.BoxGeometry(28, 16, 4), stoneMat); wingR.position.set(14, 12, 0); wingR.rotation.z = -0.28;
      const centerCore = new THREE.Mesh(new THREE.BoxGeometry(10, 22, 10), goldMat); centerCore.position.y = 11;
      ikn.add(wingL, wingR, centerCore);
      worldGroup.add(ikn);
    }
    buildLandmarks();

    // 10. SPBU Pertamina & Warteg Pit Stops
    PIT_STOPS.forEach((ps) => {
      const g = new THREE.Group();
      g.position.set(ps.x, 0, ps.z);
      const isSpbu = ps.type === 'spbu';
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(14, 1.2, 10),
        new THREE.MeshPhysicalMaterial({ color: isSpbu ? 0xdc2626 : 0x0ea5e9, roughness: 0.28, clearcoat: 0.8 })
      );
      roof.position.y = 5.4;
      g.add(roof);

      [-5, 5].forEach((px) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.2, 0.7), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        col.position.set(px, 2.6, 0);
        g.add(col);
      });

      const signTex = createSignTexture(isSpbu ? 'PERTAMINA SPBU' : 'WARTEG NUSANTARA', isSpbu ? 'ISI BENSIN' : 'MAKAN & GOFOOD', isSpbu ? '#b91c1c' : '#0369a1', '#ffffff');
      const board = new THREE.Mesh(new THREE.BoxGeometry(10, 2.0, 0.3), new THREE.MeshBasicMaterial({ map: signTex }));
      board.position.set(0, 6.8, 5.1);
      g.add(board);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.8, 3.5, 24),
        new THREE.MeshBasicMaterial({ color: isSpbu ? 0xff4444 : 0x38bdf8, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.14;
      g.add(ring);

      worldGroup.add(g);
    });

    // 11. Ultra HD Reflective Skyscrapers + Emissive Night Windows + Indonesian Housing & Trees
    const glassMat = new THREE.MeshPhysicalMaterial({
      map: tex.buildingGlass,
      roughnessMap: tex.buildingGlassRough,
      emissive: 0xffffff,
      emissiveMap: tex.buildingGlassEmissive,
      emissiveIntensity: 0.08,
      roughness: 0.18,
      metalness: 0.65,
      clearcoat: 0.85,
      envMapIntensity: 1.75
    });
    const warmMat = new THREE.MeshStandardMaterial({
      map: tex.buildingWarm,
      emissive: 0xffd27d,
      emissiveMap: tex.buildingWarmEmissive,
      emissiveIntensity: 0.05,
      roughness: 0.70
    });
    const houseRoofMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.78 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1b5e20, roughness: 0.82 });

    let seed = 202607;
    function rand() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }

    function isNearRoadOrRail(x, z) {
      for (let i = 0; i < ROAD_COORDS.length; i++) {
        if (Math.abs(x - ROAD_COORDS[i]) < 24 || Math.abs(z - ROAD_COORDS[i]) < 24) return true;
      }
      if (Math.abs(x - 32) < 26 && z > -420 && z < 1760) return true;
      if (Math.abs(z - 328) < 26 && x > -1120 && x < 1520) return true;
      if (Math.hypot(x + 56, z + 56) < 48) return true;
      return false;
    }

    REGIONS.forEach((reg) => {
      const isCore = reg.group === 'Jabodetabek';
      const count = isCore ? 42 : 22;
      const spread = isCore ? 270 : 210;

      for (let i = 0; i < count; i++) {
        const bx = reg.x + (rand() - 0.5) * spread * 2;
        const bz = reg.z + (rand() - 0.5) * spread * 2;
        if (isNearRoadOrRail(bx, bz)) continue;

        const isSkyscraper = (reg.id === 'jakpus' || reg.id === 'jaksel') && rand() > 0.35;
        const w = isSkyscraper ? 14 + rand() * 14 : 9 + rand() * 9;
        const d = isSkyscraper ? 14 + rand() * 14 : 9 + rand() * 9;
        const h = isSkyscraper ? 28 + rand() * 62 : 7 + rand() * 14;

        const bMesh = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          isSkyscraper ? glassMat : warmMat
        );
        bMesh.position.set(bx, h / 2, bz);
        if (profile.shadows && isCore && i < 16) {
          bMesh.castShadow = true;
          bMesh.receiveShadow = true;
        }
        worldGroup.add(bMesh);

        if (!isSkyscraper && h < 14) {
          const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, 4.5, 4), houseRoofMat);
          roof.position.set(bx, h + 2.2, bz);
          roof.rotation.y = Math.PI / 4;
          worldGroup.add(roof);
        }

        colliders.push({ x: bx, z: bz, r: Math.max(w, d) * 0.56 });
      }

      const treeCount = (reg.id === 'bogor' || reg.id === 'bali') ? 34 : 18;
      for (let t = 0; t < treeCount; t++) {
        const tx = reg.x + (rand() - 0.5) * 320;
        const tz = reg.z + (rand() - 0.5) * 320;
        if (isNearRoadOrRail(tx, tz)) continue;

        const tree = new THREE.Group();
        tree.position.set(tx, 0, tz);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 4.5, 6), trunkMat);
        trunk.position.y = 2.25;
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8 + rand() * 1.6, 1), leafMat);
        crown.position.y = 5.6;
        tree.add(trunk, crown);
        worldGroup.add(tree);
      }
    });

    // Street lamps with Volumetric Additive Night Glow Halos
    const lampMatBulb = new THREE.MeshBasicMaterial({ color: 0xffefba });
    for (let z = -320; z <= 1600; z += 90) {
      [-10.5, 10.5].forEach((sideX) => {
        const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7.5, 6), tlPoleMat);
        lp.position.set(sideX, 3.75, z);
        worldGroup.add(lp);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.30, 6, 6), lampMatBulb);
        bulb.position.set(sideX * 0.85, 7.4, z);
        worldGroup.add(bulb);
        const halo = window.OjolUltraGFX.createGlowSprite(0xffd27a, 4.2, 0.0);
        halo.position.set(sideX * 0.85, 7.3, z);
        worldGroup.add(halo);
        lampGlows.push(halo);
      });
    }

    // 12. Live Animated Trains (KAI Commuter + PT KAI CC201)
    const krlMesh = window.OjolVehicles.createKRLTrain();
    krlMesh.position.set(32, 0.32, 100);
    worldGroup.add(krlMesh);

    const kaiMesh = window.OjolVehicles.createPTKAITrain();
    kaiMesh.rotation.y = Math.PI / 2;
    kaiMesh.position.set(-400, 0.32, 328);
    worldGroup.add(kaiMesh);

    const trains = [
      {
        name: 'KAI Commuter Line (KRL)',
        mesh: krlMesh,
        axis: 'z',
        pos: 120,
        dir: 1,
        min: -340,
        max: 1640,
        speed: 24,
        stops: [-60, 540, 1080, 1580],
        stopNames: ['Stasiun Gambir', 'Stasiun Manggarai', 'Stasiun Depok Baru', 'Stasiun Bogor'],
        waitTimer: 0,
        lastStopIdx: -1
      },
      {
        name: 'PT KAI Eksekutif CC201',
        mesh: kaiMesh,
        axis: 'x',
        pos: -480,
        dir: 1,
        min: -980,
        max: 1380,
        speed: 30,
        stops: [-720, 720],
        stopNames: ['Stasiun Tangerang', 'Stasiun Bekasi'],
        waitTimer: 0,
        lastStopIdx: -1
      }
    ];

    // 13. Pooled Clearcoat Realistic Traffic AI Vehicles
    const trafficList = [];
    const vehicleTypes = ['mpv', 'sedan', 'mpv', 'transjakarta', 'truck', 'sedan'];
    const trafficCount = profile.traffic || 26;

    for (let i = 0; i < trafficCount; i++) {
      const vType = vehicleTypes[i % vehicleTypes.length];
      const veh = window.OjolVehicles.createTrafficVehicle(vType);
      const axis = i % 2 === 0 ? 'z' : 'x';
      const dir = i % 4 < 2 ? 1 : -1;
      const laneOffset = dir === 1 ? 3.8 : -3.8;
      const roadLine = ROAD_COORDS[Math.floor(Math.random() * ROAD_COORDS.length)];

      veh.axis = axis;
      veh.dir = dir;
      veh.laneOffset = laneOffset;
      veh.roadLine = roadLine;
      veh.speed = 9 + Math.random() * 8;
      veh.maxSpeed = veh.speed;

      if (axis === 'z') {
        veh.group.position.set(roadLine + laneOffset, 0.06, (Math.random() - 0.5) * 420);
        veh.group.rotation.y = dir === 1 ? 0 : Math.PI;
      } else {
        veh.group.position.set((Math.random() - 0.5) * 420, 0.06, roadLine - laneOffset);
        veh.group.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      }

      worldGroup.add(veh.group);
      trafficList.push(veh);
    }

    // 14. Living 14-Joint Realistic Indonesian Citizens (Blinking, Rain Umbrellas, Gaze Tracking, Smartphones)
    const pedestrianList = [];
    const pedCount = profile.pedestrians || 52;
    for (let i = 0; i < pedCount; i++) {
      const ped = window.OjolVehicles.createHumanCharacter({ lightweight: true });
      const side = Math.random() > 0.5 ? 1 : -1;
      ped.group.position.set(
        side * (ROAD_WIDTH / 2 + 1.4 + Math.random() * 2.2),
        0.14,
        (Math.random() - 0.5) * 220
      );
      ped.walkDir = Math.random() > 0.5 ? 0 : Math.PI;
      ped.mode = Math.random() > 0.22 ? 'walk' : 'idle';
      worldGroup.add(ped.group);
      pedestrianList.push(ped);
    }

    // 15. Dynamic 3D Rain Particle System
    const rainCount = (profile.tier === 'ultrahd' || profile.tier === 'ultra') ? 2600 : (profile.tier === 'high' ? 1500 : 800);
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 115;
      rainPos[i * 3 + 1] = Math.random() * 48;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 115;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xdbeafe,
      size: 0.34,
      transparent: true,
      opacity: 0.72
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    rainPoints.visible = false;
    scene.add(rainPoints);

    const WEATHER_MODES = ['sunny', 'cloudy', 'rain', 'storm'];
    const state = {
      weatherIndex: 0,
      weather: 'sunny',
      rainLevel: 0,
      timeOfDay: 9.5,
      daySpeed: 0.08
    };

    const _sunDir = new THREE.Vector3();

    function applyEnvironment(playerPos, dt, time) {
      const h = state.timeOfDay % 24;
      const sunAngle = ((h - 6) / 12) * Math.PI;
      const sunY = Math.sin(sunAngle);
      const isNight = sunY < 0.05;
      const isSunset = h >= 16.5 && h < 19.2;

      _sunDir.set(Math.cos(sunAngle), Math.max(-0.15, sunY), 0.42).normalize();
      sunLight.position.set(
        playerPos.x + _sunDir.x * 190,
        Math.max(26, _sunDir.y * 230 + 30),
        playerPos.z + _sunDir.z * 190
      );
      sunLight.target.position.copy(playerPos);

      let topHex = 0x1565c0;
      let horizonHex = 0x9bd7ff;
      let sunHex = 0xfff5d6;
      let fogColor = new THREE.Color(0x9bd0f5);
      let fogDensity = 0.0018;
      let sunIntensity = Math.max(0.22, sunY * 1.55);
      let nightAmount = 0.0;
      let iblKey = 'day';

      if (isSunset) {
        topHex = 0x2a2f63;
        horizonHex = 0xff9248;
        sunHex = 0xffcb57;
        fogColor.setHex(0xe8925a);
        sunLight.color.setHex(0xffae66);
        nightAmount = Math.max(0, (h - 18.0) / 1.2);
        iblKey = 'sunset';
      } else if (isNight) {
        topHex = 0x040915;
        horizonHex = 0x132540;
        sunHex = 0x93c5fd;
        fogColor.setHex(0x0b1629);
        sunLight.color.setHex(0x6d93c4);
        sunIntensity = 0.36;
        nightAmount = 1.0;
        iblKey = 'night';
      } else {
        sunLight.color.setHex(0xfff5dc);
      }

      if (state.weather === 'cloudy') {
        topHex = 0x475569;
        horizonHex = 0x94a3b8;
        fogColor.lerp(new THREE.Color(0x64748b), 0.6);
        sunIntensity *= 0.65;
        fogDensity = 0.0030;
        iblKey = isNight ? 'night' : 'storm';
      } else if (state.weather === 'rain') {
        topHex = 0x1e293b;
        horizonHex = 0x475569;
        fogColor.lerp(new THREE.Color(0x334155), 0.75);
        sunIntensity *= 0.45;
        fogDensity = 0.0044;
        iblKey = isNight ? 'night' : 'storm';
      } else if (state.weather === 'storm') {
        topHex = 0x0f172a;
        horizonHex = 0x334155;
        fogColor.lerp(new THREE.Color(0x1e293b), 0.88);
        sunIntensity *= 0.30;
        fogDensity = 0.0056;
        iblKey = 'storm';
      }

      if (ibl) ibl.setPreset(iblKey);
      skyDome.update(playerPos, _sunDir, topHex, horizonHex, sunHex, nightAmount, state.rainLevel, dt, time);

      scene.fog.color.copy(fogColor);
      scene.fog.density = fogDensity;
      sunLight.intensity = sunIntensity;
      hemiLight.intensity = isNight ? 0.34 : (state.rainLevel > 0.3 ? 0.52 : 0.80);

      // Glowing city skyscrapers & train windows at night / rain
      const cityGlow = isNight ? 1.15 : (isSunset ? 0.55 : (state.rainLevel > 0.4 ? 0.35 : 0.05));
      glassMat.emissiveIntensity = cityGlow;
      warmMat.emissiveIntensity = cityGlow * 0.85;
      if (krlMesh.userData.sideMat) krlMesh.userData.sideMat.emissiveIntensity = 0.35 + cityGlow * 0.9;
      if (kaiMesh.userData.sideMat) kaiMesh.userData.sideMat.emissiveIntensity = 0.35 + cityGlow * 0.9;

      // Streetlamp night bloom halos
      const haloOp = (isNight || state.rainLevel > 0.45) ? 0.72 : 0.0;
      for (let i = 0; i < lampGlows.length; i++) {
        lampGlows[i].material.opacity = haloOp;
      }

      // Wet reflective asphalt & puddles during rain!
      const wetRough = 0.86 - state.rainLevel * 0.64;
      const wetEnv = 0.45 + state.rainLevel * 1.75;
      for (let i = 0; i < roadMats.length; i++) {
        roadMats[i].roughness = wetRough;
        roadMats[i].envMapIntensity = wetEnv;
      }
      wetPuddles.update(playerPos, state.rainLevel, isNight);
      rainPoints.visible = state.rainLevel > 0.1;

      const rainOverlay = document.getElementById('rain-overlay');
      if (rainOverlay) rainOverlay.style.opacity = String(state.rainLevel * 0.85);

      return { isNight };
    }

    function updateTrafficLights(time) {
      trafficLights.forEach((tl) => {
        const cycle = (time + tl.phaseOffset) % 18;
        if (cycle < 8) {
          tl.state = 'green';
          tl.redMat.color.setHex(0x450a0a);
          tl.yellowMat.color.setHex(0x422006);
          tl.greenMat.color.setHex(0x22c55e);
        } else if (cycle < 10) {
          tl.state = 'yellow';
          tl.redMat.color.setHex(0x450a0a);
          tl.yellowMat.color.setHex(0xfacc15);
          tl.greenMat.color.setHex(0x052e16);
        } else {
          tl.state = 'red';
          tl.redMat.color.setHex(0xef4444);
          tl.yellowMat.color.setHex(0x422006);
          tl.greenMat.color.setHex(0x052e16);
        }
      });
    }

    function updateTrains(dt, playerPos, audio) {
      trains.forEach((tr) => {
        if (tr.waitTimer > 0) {
          tr.waitTimer -= dt;
          return;
        }
        tr.pos += tr.dir * tr.speed * dt;
        if (tr.pos > tr.max) { tr.dir = -1; tr.lastStopIdx = -1; }
        if (tr.pos < tr.min) { tr.dir = 1; tr.lastStopIdx = -1; }

        if (tr.axis === 'z') {
          tr.mesh.position.z = tr.pos;
          tr.mesh.rotation.y = tr.dir === 1 ? 0 : Math.PI;
        } else {
          tr.mesh.position.x = tr.pos;
          tr.mesh.rotation.y = tr.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        }

        tr.stops.forEach((stopCoord, idx) => {
          if (Math.abs(tr.pos - stopCoord) < 1.6 && tr.lastStopIdx !== idx) {
            tr.lastStopIdx = idx;
            tr.waitTimer = 5.5;
            const distPlayer = tr.mesh.position.distanceTo(playerPos);
            if (distPlayer < 260 && audio) {
              const stName = tr.stopNames[idx];
              audio.playSemboyan35(distPlayer);
              audio.announce(`Perhatian, ${tr.name} tiba di ${stName}. Hati-hati saat naik dan turun kereta.`);
            }
          }
        });

        const dist = tr.mesh.position.distanceTo(playerPos);
        if (dist < 170 && audio && Math.random() < 0.015) {
          audio.playSemboyan35(dist);
        }
      });

      const krlPosZ = trains[0].pos;
      crossings.forEach((cr) => {
        const nearTrain = Math.abs(krlPosZ - cr.z) < 120;
        cr.closed = nearTrain;
        const targetRot = nearTrain ? 0 : -Math.PI / 2.2;
        const blink = nearTrain && Math.floor(performance.now() / 280) % 2 === 0;
        cr.posts.forEach((p) => {
          p.armPivot.rotation.x += (targetRot - p.armPivot.rotation.x) * Math.min(1, dt * 5);
          p.lampMat.color.setHex(blink ? 0xff2222 : 0x450a0a);
        });
        if (nearTrain && audio) {
          const dist = Math.hypot(playerPos.x - cr.x, playerPos.z - cr.z);
          if (dist < 110) audio.playCrossingBell(dist);
        }
      });
    }

    function updateTraffic(dt, playerPos) {
      trafficList.forEach((v) => {
        let shouldStop = false;

        for (let i = 0; i < trafficLights.length; i++) {
          const tl = trafficLights[i];
          const isRedForMe = (v.axis === 'z' && tl.state === 'red') || (v.axis === 'x' && tl.state === 'green');
          if (!isRedForMe) continue;
          const dist = Math.hypot(v.group.position.x - tl.x, v.group.position.z - tl.z);
          if (dist > 11 && dist < 24) {
            shouldStop = true;
            break;
          }
        }

        const dxP = playerPos.x - v.group.position.x;
        const dzP = playerPos.z - v.group.position.z;
        const distP = Math.hypot(dxP, dzP);
        if (distP < 11) {
          const ahead = v.axis === 'z' ? (dzP * v.dir > 2 && Math.abs(dxP) < 3.2) : (dxP * v.dir > 2 && Math.abs(dzP) < 3.2);
          if (ahead) shouldStop = true;
        }

        const targetSpd = shouldStop ? 0 : v.maxSpeed;
        v.speed += (targetSpd - v.speed) * Math.min(1, dt * 4.5);

        if (v.axis === 'z') {
          v.group.position.z += v.dir * v.speed * dt;
          if (Math.abs(v.group.position.z - playerPos.z) > 290 || Math.abs(v.group.position.x - playerPos.x) > 290) {
            const nearestRoadX = ROAD_COORDS.reduce((a, b) => Math.abs(b - playerPos.x) < Math.abs(a - playerPos.x) ? b : a);
            v.roadLine = nearestRoadX;
            v.group.position.x = nearestRoadX + v.laneOffset;
            v.group.position.z = playerPos.z - v.dir * (170 + Math.random() * 90);
          }
        } else {
          v.group.position.x += v.dir * v.speed * dt;
          if (Math.abs(v.group.position.x - playerPos.x) > 290 || Math.abs(v.group.position.z - playerPos.z) > 290) {
            const nearestRoadZ = ROAD_COORDS.reduce((a, b) => Math.abs(b - playerPos.z) < Math.abs(a - playerPos.z) ? b : a);
            v.roadLine = nearestRoadZ;
            v.group.position.z = nearestRoadZ - v.laneOffset;
            v.group.position.x = playerPos.x - v.dir * (170 + Math.random() * 90);
          }
        }
      });
    }

    function updatePedestrians(dt, time, playerPos) {
      const isRaining = state.rainLevel > 0.25;
      const animOpts = { dt, isRaining, lookTarget: playerPos };

      pedestrianList.forEach((ped) => {
        const dx = ped.group.position.x - playerPos.x;
        const dz = ped.group.position.z - playerPos.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 145) {
          const nearestRoadX = ROAD_COORDS.reduce((a, b) => Math.abs(b - playerPos.x) < Math.abs(a - playerPos.x) ? b : a);
          const side = Math.random() > 0.5 ? 1 : -1;
          ped.group.position.set(
            nearestRoadX + side * (ROAD_WIDTH / 2 + 1.5 + Math.random() * 2.0),
            0.14,
            playerPos.z + (Math.random() - 0.5) * 210
          );
          ped.walkDir = Math.random() > 0.5 ? 0 : Math.PI;
        }

        // Intelligent anti-NPC dodge away from oncoming Honda BeAT 2026
        if (dist < 4.8 && dist > 0.1) {
          ped.group.position.x += (dx / dist) * 2.8 * dt;
          ped.group.position.z += (dz / dist) * 2.8 * dt;
        }

        if (ped.mode === 'walk') {
          const rainRush = isRaining ? 1.28 : 1.0;
          ped.group.position.x += Math.sin(ped.walkDir) * ped.speed * rainRush * dt;
          ped.group.position.z += Math.cos(ped.walkDir) * ped.speed * rainRush * dt;
          ped.group.rotation.y = ped.walkDir;
        }
        window.OjolVehicles.animateHuman(ped, time, ped.mode, animOpts);
      });
    }

    function updateRain(dt, playerPos) {
      if (!rainPoints.visible) return;
      const arr = rainGeo.attributes.position.array;
      const dropSpd = 40 + state.rainLevel * 26;
      for (let i = 0; i < rainCount; i++) {
        let y = arr[i * 3 + 1] - dropSpd * dt;
        if (y < 0) {
          y = 40 + Math.random() * 12;
          arr[i * 3] = playerPos.x + (Math.random() - 0.5) * 115;
          arr[i * 3 + 2] = playerPos.z + (Math.random() - 0.5) * 115;
        }
        arr[i * 3 + 1] = y;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    return {
      REGIONS,
      STATIONS,
      PIT_STOPS,
      ROAD_COORDS,
      colliders,
      trafficList,
      trains,
      sunLight,
      state,
      setWeather(mode) {
        state.weather = mode;
        state.weatherIndex = WEATHER_MODES.indexOf(mode);
        state.rainLevel = mode === 'storm' ? 1.0 : (mode === 'rain' ? 0.68 : 0.0);
      },
      cycleWeather() {
        state.weatherIndex = (state.weatherIndex + 1) % WEATHER_MODES.length;
        this.setWeather(WEATHER_MODES[state.weatherIndex]);
        return state.weather;
      },
      setTimeOfDay(h) {
        state.timeOfDay = h;
      },
      getRegionAt(x, z) {
        let best = REGIONS[0];
        let minD = Infinity;
        for (let i = 0; i < REGIONS.length; i++) {
          const d = Math.hypot(x - REGIONS[i].x, z - REGIONS[i].z);
          if (d < minD) { minD = d; best = REGIONS[i]; }
        }
        return best;
      },
      getNearestStation(x, z) {
        let best = STATIONS[0];
        let minD = Infinity;
        for (let i = 0; i < STATIONS.length; i++) {
          const d = Math.hypot(x - STATIONS[i].x, z - STATIONS[i].z);
          if (d < minD) { minD = d; best = STATIONS[i]; }
        }
        return { station: best, dist: minD };
      },
      getNearestPitStop(x, z) {
        for (let i = 0; i < PIT_STOPS.length; i++) {
          const d = Math.hypot(x - PIT_STOPS[i].x, z - PIT_STOPS[i].z);
          if (d < 10.5) return PIT_STOPS[i];
        }
        return null;
      },
      update(dt, time, playerPos, audio) {
        state.timeOfDay = (state.timeOfDay + dt * state.daySpeed) % 24;
        const env = applyEnvironment(playerPos, dt, time);
        updateTrafficLights(time);
        updateTrains(dt, playerPos, audio);
        updateTraffic(dt, playerPos);
        updatePedestrians(dt, time, playerPos);
        updateRain(dt, playerPos);
        if (audio) audio.updateWeatherAudio(state.rainLevel);
        return env;
      }
    };
  }

  window.OjolWorld = {
    REGIONS,
    STATIONS,
    PIT_STOPS,
    buildWorld
  };
})();
