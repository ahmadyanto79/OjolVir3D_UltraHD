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
    });

    ROAD_COORDS.forEach((rz) => {
      const road = new THREE.Mesh(sharedRoadGeo, sharedRoadMat);
      road.rotation.x = -Math.PI / 2;
      road.rotation.z = Math.PI / 2;
      road.position.set(0, 0.075, rz);
      road.receiveShadow = true;
      worldGroup.add(road);
    });

    // 4b. Crisp Intersection Pads with 4-Way Zebra Crossings, Stop Bars & Yellow Box Junction
    const interMat = new THREE.MeshStandardMaterial({
      map: tex.intersection,
      bumpMap: tex.asphaltBump,
      bumpScale: 0.04,
      roughness: 0.84,
      metalness: 0.12
    });
    const interGeo = new THREE.PlaneGeometry(ROAD_WIDTH + 1.4, ROAD_WIDTH + 1.4);
    ROAD_COORDS.forEach((rx) => {
      ROAD_COORDS.forEach((rz) => {
        if (Math.abs(rx) > 1260 && Math.abs(rz) > 1260) return;
        const pad = new THREE.Mesh(interGeo, interMat);
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(rx, 0.086, rz);
        pad.receiveShadow = true;
        worldGroup.add(pad);
      });
    });

    // 4c. Realistic Segmented Indonesian Sidewalks (Crisp Tiled Paving, 3D Kanstin Curbs, Bollards & Benches)
    const curbLightMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
    const curbDarkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.78 });
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    const bollardTopMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.78 });
    const benchLegMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.4 });
    const drainMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.55, roughness: 0.5 });

    for (let i = 0; i < ROAD_COORDS.length - 1; i++) {
      const a = ROAD_COORDS[i] + ROAD_WIDTH * 0.5 + 1.1;
      const b = ROAD_COORDS[i + 1] - ROAD_WIDTH * 0.5 - 1.1;
      const segLen = b - a;
      const mid = (a + b) * 0.5;
      if (segLen < 20) continue;

      const swGeo = new THREE.BoxGeometry(3.8, 0.22, segLen);
      const curbGeo = new THREE.BoxGeometry(0.28, 0.26, segLen);

      // North-South main corridors
      [-720, -360, 0, 360, 720].forEach((rx) => {
        [-1, 1].forEach((side) => {
          const sx = rx + side * (ROAD_WIDTH / 2 + 1.9);
          const sw = new THREE.Mesh(swGeo, sidewalkMat);
          sw.position.set(sx, 0.11, mid);
          sw.receiveShadow = true;
          worldGroup.add(sw);

          const curb = new THREE.Mesh(curbGeo, ((i + (side > 0 ? 1 : 0)) % 2 === 0) ? curbLightMat : curbDarkMat);
          curb.position.set(rx + side * (ROAD_WIDTH / 2 + 0.14), 0.13, mid);
          worldGroup.add(curb);

          // Urban street furniture (Bollards, benches, drainage grates) in core Jabodetabek corridors
          if (Math.abs(rx) <= 360 && Math.abs(mid) <= 1150) {
            for (let z = a + 14; z < b - 14; z += 44) {
              const bx = rx + side * (ROAD_WIDTH / 2 + 0.48);
              const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.80, 8), bollardMat);
              bol.position.set(bx, 0.62, z);
              const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.08, 8), bollardTopMat);
              bCap.position.set(bx, 0.96, z);
              worldGroup.add(bol, bCap);

              const drain = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.72), drainMat);
              drain.position.set(rx + side * (ROAD_WIDTH / 2 - 0.35), 0.078, z + 6);
              worldGroup.add(drain);
            }
            // Sidewalk pedestrian bench
            const benchG = new THREE.Group();
            benchG.position.set(rx + side * (ROAD_WIDTH / 2 + 3.05), 0.22, mid);
            const seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 2.2), benchWoodMat);
            seat.position.y = 0.44;
            const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 2.2), benchWoodMat);
            back.position.set(side * 0.26, 0.66, 0);
            const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.10), benchLegMat);
            leg1.position.set(0, 0.21, -0.85);
            const leg2 = leg1.clone();
            leg2.position.z = 0.85;
            benchG.add(seat, back, leg1, leg2);
            worldGroup.add(benchG);
          }
        });
      });

      // East-West main corridors (rotated 90deg so sidewalk UV tiling stays crisp & unstretched!)
      [-360, 0, 360, 720].forEach((rz) => {
        [-1, 1].forEach((side) => {
          const sz = rz + side * (ROAD_WIDTH / 2 + 1.9);
          const sw = new THREE.Mesh(swGeo, sidewalkMat);
          sw.rotation.y = Math.PI / 2;
          sw.position.set(mid, 0.11, sz);
          sw.receiveShadow = true;
          worldGroup.add(sw);

          const curb = new THREE.Mesh(curbGeo, (i % 2 === 0) ? curbLightMat : curbDarkMat);
          curb.rotation.y = Math.PI / 2;
          curb.position.set(mid, 0.13, rz + side * (ROAD_WIDTH / 2 + 0.14));
          worldGroup.add(curb);
        });
      });
    }

    // 4d. CONTINUOUS UNINTERRUPTED ELEVATED HIGHWAYS (Jalan Layang / Tol Layang Tidak Terpotong!)
    // Level 1 (Y = 11.4m): North-South Full 3,420m Corridor (x = 0: Monas - Manggarai - Depok - Bogor - Bali)
    // Level 2 (Y = 16.0m): East-West Full 3,420m Corridors (z = 0 & z = 360: Tangerang - Jakarta - Bekasi)
    const flyConcreteMat = new THREE.MeshStandardMaterial({
      map: tex.flyoverConcrete,
      bumpMap: tex.flyoverConcreteBump,
      bumpScale: 0.06,
      roughness: 0.82,
      metalness: 0.06
    });
    const flyPierMat = new THREE.MeshStandardMaterial({
      color: 0xbec5cd,
      bumpMap: tex.flyoverConcreteBump,
      bumpScale: 0.05,
      roughness: 0.84
    });
    const flyAsphaltMat = new THREE.MeshStandardMaterial({
      map: tex.flyoverAsphalt,
      bumpMap: tex.asphaltBump,
      bumpScale: 0.04,
      roughness: 0.82,
      metalness: 0.14
    });
    roadMats.push(flyAsphaltMat);
    const flyGuardrailMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.28 });
    const flyHazardMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const flyLampBulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    const flyLampPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });

    const FLY_WIDTH = 13.0;
    const FLY_LEN = ROAD_LEN; // Full 3,420m uninterrupted end-to-end!
    const flyoverCorridors = [
      { axis: 'z', coord: 0,   deckY: 11.4, label: 'TOL LAYANG DALAM KOTA', sub: 'MONAS • MANGGARAI • DEPOK • BOGOR' },
      { axis: 'x', coord: 0,   deckY: 16.0, label: 'JLNT THAMRIN - CASABLANCA', sub: 'TANGERANG • JAKARTA • BEKASI' },
      { axis: 'x', coord: 360, deckY: 16.0, label: 'TOL LAYANG MBZ NUSANTARA', sub: 'BSD TANGERANG • MANGGARAI • BEKASI' }
    ];

    const sharedDeckGeo = new THREE.BoxGeometry(FLY_WIDTH, 0.88, FLY_LEN);
    const sharedGirderGeo = new THREE.BoxGeometry(8.2, 0.92, FLY_LEN);
    const sharedAsphaltGeo = new THREE.PlaneGeometry(FLY_WIDTH - 0.9, FLY_LEN);
    const sharedBarrierGeo = new THREE.BoxGeometry(0.46, 1.05, FLY_LEN);
    const sharedRailGeo = new THREE.BoxGeometry(0.14, 0.18, FLY_LEN);

    flyoverCorridors.forEach((fc) => {
      const fg = new THREE.Group();
      if (fc.axis === 'z') {
        fg.position.set(fc.coord, 0, 0);
      } else {
        fg.position.set(0, 0, fc.coord);
        fg.rotation.y = Math.PI / 2;
      }

      // 1. Uninterrupted Full-Length Concrete Box-Girder + Road Deck (Zero gaps / zero cuts!)
      const deck = new THREE.Mesh(sharedDeckGeo, flyConcreteMat);
      deck.position.set(0, fc.deckY, 0);
      deck.receiveShadow = true;
      fg.add(deck);

      const girder = new THREE.Mesh(sharedGirderGeo, flyPierMat);
      girder.position.set(0, fc.deckY - 0.88, 0);
      fg.add(girder);

      // 2. Crisp 4-Lane Toll Highway Asphalt Top Surface
      const topRoad = new THREE.Mesh(sharedAsphaltGeo, flyAsphaltMat);
      topRoad.rotation.x = -Math.PI / 2;
      topRoad.position.set(0, fc.deckY + 0.46, 0);
      fg.add(topRoad);

      // 3. Continuous Left & Right Concrete Jersey Barriers + Steel Safety Guardrails
      [-1, 1].forEach((side) => {
        const bx = side * (FLY_WIDTH / 2 - 0.24);
        const barrier = new THREE.Mesh(sharedBarrierGeo, flyPierMat);
        barrier.position.set(bx, fc.deckY + 0.92, 0);
        fg.add(barrier);

        const rail = new THREE.Mesh(sharedRailGeo, flyGuardrailMat);
        rail.position.set(bx, fc.deckY + 1.56, 0);
        fg.add(rail);
      });

      // 4. Reinforced Concrete Portal Pier Bents (Outside Sidewalks at +/-12.0m — Never Blocks Road, Sidewalk, Intersections, or Trains!)
      const pierH = fc.deckY - 1.35;
      const colGeo = new THREE.BoxGeometry(1.15, pierH, 1.45);
      const capGeo = new THREE.BoxGeometry(25.6, 1.05, 1.65);
      const footGeo = new THREE.BoxGeometry(1.55, 0.55, 1.85);
      const hazGeo = new THREE.BoxGeometry(1.22, 0.36, 1.52);

      for (let d = -1656; d <= 1656; d += 48) {
        // Keep intersections (every 360m) and railway corridors completely clear underneath!
        if (Math.abs(d % 360) < 26) continue;
        if (fc.axis === 'z' && Math.abs(d - 328) < 20) continue;
        if (fc.axis === 'x' && Math.abs(d - 32) < 20) continue;
        if (fc.axis === 'z' && fc.coord === 0 && Math.abs(d + 56) < 30 && false) continue;

        // Transverse Pier Head Beam spanning cleanly above the lower road
        const cap = new THREE.Mesh(capGeo, flyPierMat);
        cap.position.set(0, fc.deckY - 1.32, d);
        fg.add(cap);

        // Twin Outer Columns outside sidewalks
        [-12.0, 12.0].forEach((px) => {
          const col = new THREE.Mesh(colGeo, flyPierMat);
          col.position.set(px, pierH / 2, d);
          const foot = new THREE.Mesh(footGeo, flyConcreteMat);
          foot.position.set(px, 0.28, d);
          const haz = new THREE.Mesh(hazGeo, flyHazardMat);
          haz.position.set(px, 1.25, d);
          fg.add(col, foot, haz);
        });

        // Flyover Overhead Streetlights every 96m
        if (Math.abs(d) % 96 === 0 && Math.abs(d) <= 1350) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 6), flyLampPoleMat);
          pole.position.set(0, fc.deckY + 3.0, d);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.12), flyLampPoleMat);
          arm.position.set(0, fc.deckY + 5.5, d);
          const bulbL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), flyLampBulbMat);
          bulbL.position.set(-1.5, fc.deckY + 5.42, d);
          const bulbR = bulbL.clone();
          bulbR.position.x = 1.5;
          fg.add(pole, arm, bulbL, bulbR);

          if (Math.abs(d) <= 780) {
            const halo = window.OjolUltraGFX.createGlowSprite(0xffde8a, 4.0, 0.0);
            halo.position.set(0, fc.deckY + 5.3, d);
            fg.add(halo);
            lampGlows.push(halo);
          }
        }
      }

      // 5. Authentic Green Indonesian Elevated Toll Gantry Signboards
      const gantryTex = createSignTexture(fc.label, fc.sub, '#047857', '#ffffff');
      const gantryMat = new THREE.MeshBasicMaterial({ map: gantryTex });
      [-480, 140, 860].forEach((gz) => {
        const gPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 6.2, 8), flyLampPoleMat);
        gPostL.position.set(-FLY_WIDTH / 2 + 0.3, fc.deckY + 3.5, gz);
        const gPostR = gPostL.clone();
        gPostR.position.x = FLY_WIDTH / 2 - 0.3;
        const gBeam = new THREE.Mesh(new THREE.BoxGeometry(FLY_WIDTH, 0.30, 0.30), flyLampPoleMat);
        gBeam.position.set(0, fc.deckY + 6.4, gz);
        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.0, 0.22), gantryMat);
        signBoard.position.set(0, fc.deckY + 6.0, gz);
        fg.add(gPostL, gPostR, gBeam, signBoard);
      });

      worldGroup.add(fg);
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

    // 9. Iconic Ultra Realistic 3D Indonesian Landmarks (Veined Marble, Clearcoat Gold, Architectural Detail)
    function buildLandmarks() {
      const marbleMat = new THREE.MeshPhysicalMaterial({
        map: tex.marble, bumpMap: tex.marbleBump, bumpScale: 0.03,
        color: 0xf8fafc, roughness: 0.26, clearcoat: 0.48, envMapIntensity: 1.4
      });
      const plazaMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.82 });
      const darkGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.06, metalness: 0.88, clearcoat: 1.0, envMapIntensity: 2.0 });
      const goldMat = new THREE.MeshPhysicalMaterial({
        color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.45,
        metalness: 0.94, roughness: 0.14, clearcoat: 1.0, envMapIntensity: 2.2
      });
      const terracottaMat = new THREE.MeshStandardMaterial({ map: tex.roofTile, bumpMap: tex.roofTileBump, bumpScale: 0.07, roughness: 0.72 });
      const redSteelMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.58 });
      const cableMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.76, metalness: 0.28 });

      // 1. MONAS ULTRA REALISTIS — Jakarta Pusat
      const monas = new THREE.Group();
      monas.position.set(-56, 0, -56);

      // 3-tier monumental plaza stairs & lawn border
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(56, 0.24, 56), new THREE.MeshStandardMaterial({ color: 0x2f6b36, roughness: 0.9 }));
      lawn.position.y = 0.12; lawn.receiveShadow = true;
      monas.add(lawn);

      for (let step = 0; step < 3; step++) {
        const sSize = 44 - step * 4.4;
        const pStep = new THREE.Mesh(new THREE.BoxGeometry(sSize, 0.65, sSize), plazaMat);
        pStep.position.y = 0.45 + step * 0.65;
        pStep.receiveShadow = true;
        monas.add(pStep);
      }

      // Base Museum Sejarah + Cornice + Architectural Columns
      const base = new THREE.Mesh(new THREE.BoxGeometry(30, 5.4, 30), marbleMat);
      base.position.y = 4.7; base.castShadow = true; base.receiveShadow = true;
      const baseCornice = new THREE.Mesh(new THREE.BoxGeometry(32.0, 0.95, 32.0), marbleMat);
      baseCornice.position.y = 7.8;
      monas.add(base, baseCornice);

      for (let c = -12; c <= 12; c += 6) {
        [-15.2, 15.2].forEach((cz) => {
          const colA = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.4, 0.9), marbleMat);
          colA.position.set(c, 4.7, cz);
          const colB = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.4, 0.9), marbleMat);
          colB.position.set(cz, 4.7, c);
          monas.add(colA, colB);
        });
      }

      // Sculpted Stepped Goblet Cup (Pelataran Cawan)
      const cupLow = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 5.4, 3.6, 4), marbleMat);
      cupLow.position.y = 10.0; cupLow.rotation.y = Math.PI / 4;
      const cupHigh = new THREE.Mesh(new THREE.CylinderGeometry(13.4, 8.8, 4.8, 4), marbleMat);
      cupHigh.position.y = 14.2; cupHigh.rotation.y = Math.PI / 4; cupHigh.castShadow = true;
      const cupRim = new THREE.Mesh(new THREE.BoxGeometry(19.8, 0.95, 19.8), marbleMat);
      cupRim.position.y = 17.0;
      monas.add(cupLow, cupHigh, cupRim);

      // Tapered Veined Marble Obelisk Shaft
      const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 4.55, 60, 4), marbleMat);
      obelisk.position.y = 47.0; obelisk.rotation.y = Math.PI / 4; obelisk.castShadow = true;
      monas.add(obelisk);

      // Top Observation Deck (Glass Pavilion + Rim + Flame Pedestal)
      const deckBase = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.3, 8.2), marbleMat);
      deckBase.position.y = 77.4;
      const deckGlass = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.2, 6.8), darkGlassMat);
      deckGlass.position.y = 79.1;
      const deckRoof = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.95, 8.6), marbleMat);
      deckRoof.position.y = 80.6;
      const flamePedestal = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.75, 2.4, 8), marbleMat);
      flamePedestal.position.y = 82.2;
      monas.add(deckBase, deckGlass, deckRoof, flamePedestal);

      // Multi-Lobe Sculpted Golden Independence Flame (Lidah Api Emas)
      const flameCore = new THREE.Mesh(new THREE.ConeGeometry(2.05, 10.6, 14), goldMat);
      flameCore.position.y = 88.4;
      monas.add(flameCore);
      for (let f = 0; f < 6; f++) {
        const ang = (f / 6) * Math.PI * 2;
        const lobe = new THREE.Mesh(new THREE.ConeGeometry(0.95, 6.8, 8), goldMat);
        lobe.position.set(Math.cos(ang) * 1.15, 86.4, Math.sin(ang) * 1.15);
        lobe.rotation.z = -Math.cos(ang) * 0.24;
        lobe.rotation.x = Math.sin(ang) * 0.24;
        monas.add(lobe);
      }
      const flameGlow = window.OjolUltraGFX.createGlowSprite(0xffd75e, 18, 0.64);
      flameGlow.position.y = 89.0;
      monas.add(flameGlow);

      // Sang Saka Merah Putih Flagpole at Monas Corner
      const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 19, 8), poleMat);
      fPole.position.set(23, 9.5, 23);
      const flagRed = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.35, 0.08), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
      flagRed.position.set(25.2, 18.0, 23);
      const flagWhite = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.35, 0.08), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      flagWhite.position.set(25.2, 16.65, 23);
      monas.add(fPole, flagRed, flagWhite);

      worldGroup.add(monas);
      colliders.push({ x: -56, z: -56, r: 22 });

      // 2. Tugu Kujang — Bogor (Stepped Marble Plinth + Arch + Golden Kujang Blade)
      const kujang = new THREE.Group();
      kujang.position.set(-42, 0, 1620);
      const kPlinth = new THREE.Mesh(new THREE.BoxGeometry(12, 2.2, 12), plazaMat); kPlinth.position.y = 1.1;
      const kPed = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.6, 17, 4), marbleMat); kPed.position.y = 10.5; kPed.rotation.y = Math.PI / 4;
      const kCap = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.2, 5.6), marbleMat); kCap.position.y = 19.6;
      const kBlade = new THREE.Mesh(new THREE.ConeGeometry(2.1, 11.5, 6), goldMat); kBlade.position.y = 25.8;
      kujang.add(kPlinth, kPed, kCap, kBlade);
      worldGroup.add(kujang);
      colliders.push({ x: -42, z: 1620, r: 8 });

      // 3. Gedung Sate — Bandung (Colonial Arches, Terracotta Roof, 6 Satay Ornaments Spire)
      const gs = new THREE.Group();
      gs.position.set(1310, 0, 1080);
      const gsPlinth = new THREE.Mesh(new THREE.BoxGeometry(52, 2.2, 24), plazaMat); gsPlinth.position.y = 1.1;
      const gsMain = new THREE.Mesh(new THREE.BoxGeometry(46, 16, 18), marbleMat); gsMain.position.y = 10.2;
      const gsGlass = new THREE.Mesh(new THREE.BoxGeometry(46.3, 4.2, 14), darkGlassMat); gsGlass.position.y = 10.5;
      const gsMainRoof = new THREE.Mesh(new THREE.BoxGeometry(48, 1.2, 20), terracottaMat); gsMainRoof.position.y = 18.8;
      const gsTower = new THREE.Mesh(new THREE.BoxGeometry(10.5, 13, 10.5), marbleMat); gsTower.position.y = 25.4;
      const gsRoof = new THREE.Mesh(new THREE.ConeGeometry(8.6, 6.2, 4), terracottaMat); gsRoof.position.y = 34.8; gsRoof.rotation.y = Math.PI / 4;
      const gsSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 9, 8), goldMat); gsSpire.position.y = 41.2;
      gs.add(gsPlinth, gsMain, gsGlass, gsMainRoof, gsTower, gsRoof, gsSpire);
      for (let s = 0; s < 6; s++) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.52, 8, 8), goldMat);
        orb.position.y = 38.4 + s * 0.95;
        gs.add(orb);
      }
      worldGroup.add(gs);
      colliders.push({ x: 1310, z: 1080, r: 22 });

      // 4. Tugu Jogja — Yogyakarta
      const jogja = new THREE.Group();
      jogja.position.set(1620, 0, -230);
      const jBase = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.2, 8.5), marbleMat); jBase.position.y = 2.1;
      const jCol = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 16, 12), marbleMat); jCol.position.y = 12.2;
      const jRing = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.8, 12), goldMat); jRing.position.y = 19.6;
      const jTip = new THREE.Mesh(new THREE.ConeGeometry(1.3, 4.8, 10), goldMat); jTip.position.y = 22.4;
      jogja.add(jBase, jCol, jRing, jTip);
      worldGroup.add(jogja);

      // 5. Jembatan Suramadu — Surabaya (Cable-Stayed Pylons + Steel Stay Cables)
      const sura = new THREE.Group();
      sura.position.set(1260, 0, -1310);
      [-18, 18].forEach((px) => {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(3.4, 54, 3.4), marbleMat); pylon.position.set(px, 27, 0);
        sura.add(pylon);
        for (let k = 1; k <= 4; k++) {
          const cabL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 22 + k * 5, 6), cableMat);
          cabL.position.set(px, 24 + k * 4.2, -k * 6.5);
          cabL.rotation.x = 0.65;
          const cabR = cabL.clone();
          cabR.position.z = k * 6.5;
          cabR.rotation.x = -0.65;
          sura.add(cabL, cabR);
        }
      });
      const beam1 = new THREE.Mesh(new THREE.BoxGeometry(39, 2.8, 3.2), marbleMat); beam1.position.set(0, 44, 0);
      const beam2 = new THREE.Mesh(new THREE.BoxGeometry(39, 2.2, 3.0), marbleMat); beam2.position.set(0, 26, 0);
      sura.add(beam1, beam2);
      worldGroup.add(sura);

      // 6. Gapura Candi Bentar — Bali (Tiered Carved Red Terracotta Gate)
      const bali = new THREE.Group();
      bali.position.set(0, 0, -1660);
      [-11, 11].forEach((bx) => {
        for (let tier = 0; tier < 5; tier++) {
          const sz = 6.2 - tier * 0.95;
          const seg = new THREE.Mesh(new THREE.BoxGeometry(sz, 4.0, sz), terracottaMat);
          seg.position.set(bx, 2.0 + tier * 4.0, 0);
          bali.add(seg);
        }
        const cap = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.2, 4), terracottaMat);
        cap.position.set(bx, 24.4, 0); cap.rotation.y = Math.PI / 4;
        bali.add(cap);
      });
      worldGroup.add(bali);

      // 7. Jembatan Ampera — Palembang (Twin Red Steel Towers + Cross Truss)
      const ampera = new THREE.Group();
      ampera.position.set(-1260, 0, -1120);
      [-14, 14].forEach((ax) => {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(4.2, 40, 4.2), redSteelMat); tower.position.set(ax, 20, 0);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.6, 5.6), redSteelMat); cap.position.set(ax, 40.5, 0);
        ampera.add(tower, cap);
      });
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(32, 3.4, 3.4), redSteelMat); topBar.position.set(0, 36, 0);
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(28, 1.8, 2.4), redSteelMat); midBar.position.set(0, 24, 0);
      ampera.add(topBar, midBar);
      worldGroup.add(ampera);

      // 8. Istana Garuda IKN — Kalimantan (Layered Sculpted Feather Wings)
      const ikn = new THREE.Group();
      ikn.position.set(-1490, 0, 1080);
      const iknBase = new THREE.Mesh(new THREE.BoxGeometry(42, 4, 18), marbleMat); iknBase.position.y = 2;
      ikn.add(iknBase);
      for (let wIdx = 0; wIdx < 4; wIdx++) {
        const wLen = 28 - wIdx * 3.5;
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(wLen, 3.2, 3.8), stoneMat);
        wingL.position.set(-13 - wIdx * 1.2, 9 + wIdx * 3.8, -wIdx * 0.4);
        wingL.rotation.z = 0.22 + wIdx * 0.08;
        const wingR = new THREE.Mesh(new THREE.BoxGeometry(wLen, 3.2, 3.8), stoneMat);
        wingR.position.set(13 + wIdx * 1.2, 9 + wIdx * 3.8, -wIdx * 0.4);
        wingR.rotation.z = -(0.22 + wIdx * 0.08);
        ikn.add(wingL, wingR);
      }
      const centerCore = new THREE.Mesh(new THREE.BoxGeometry(11, 22, 11), goldMat); centerCore.position.y = 13;
      ikn.add(centerCore);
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

    // 11. Ultra HD Reflective Skyscrapers, Realistic Indonesian Houses & Wind-Swaying Trees
    const glassMat = new THREE.MeshPhysicalMaterial({
      map: tex.buildingGlass,
      roughnessMap: tex.buildingGlassRough,
      emissive: 0xffffff,
      emissiveMap: tex.buildingGlassEmissive,
      emissiveIntensity: 0.08,
      roughness: 0.16,
      metalness: 0.68,
      clearcoat: 0.90,
      envMapIntensity: 1.85
    });
    const warmMat = new THREE.MeshStandardMaterial({
      map: tex.buildingWarm,
      emissive: 0xffd27d,
      emissiveMap: tex.buildingWarmEmissive,
      emissiveIntensity: 0.05,
      roughness: 0.68
    });
    const houseWallMat = new THREE.MeshStandardMaterial({
      map: tex.houseWall,
      emissive: 0xffd78c,
      emissiveMap: tex.houseWallEmissive,
      emissiveIntensity: 0.04,
      roughness: 0.78
    });
    const roofTileMat = new THREE.MeshStandardMaterial({
      map: tex.roofTile,
      bumpMap: tex.roofTileBump,
      bumpScale: 0.09,
      roughness: 0.76
    });
    const concreteTrimMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.72 });
    const podiumGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f1f30, roughness: 0.08, metalness: 0.85, clearcoat: 1.0 });
    const woodDoorMat = new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.70 });
    const awningMats = [0x0f766e, 0xb91c1c, 0x1d4ed8, 0xb45309].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.56 }));
    const navRedMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });

    const barkMat = new THREE.MeshStandardMaterial({ map: tex.bark, bumpMap: tex.barkBump, bumpScale: 0.12, roughness: 0.92 });
    const leafMats = [
      new THREE.MeshStandardMaterial({ map: tex.foliage, color: 0x388e3c, roughness: 0.76 }),
      new THREE.MeshStandardMaterial({ map: tex.foliage, color: 0x2e7d32, roughness: 0.78 }),
      new THREE.MeshStandardMaterial({ map: tex.foliage, color: 0x1f5e24, roughness: 0.82 })
    ];
    const swayingTrees = [];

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
      if (Math.hypot(x + 56, z + 56) < 52) return true;
      return false;
    }

    function createRealisticTree(tx, tz, isPalm) {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      const sc = 0.85 + rand() * 0.42;
      tree.scale.setScalar(sc);

      const canopyPivot = new THREE.Group();
      const clusters = [];

      if (isPalm) {
        // Curved tropical palm trunk + swaying multi-frond crown
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 6.8, 10), barkMat);
        trunk.position.y = 3.4;
        trunk.rotation.z = (rand() - 0.5) * 0.12;
        tree.add(trunk);

        canopyPivot.position.set(trunk.rotation.z * -2.2, 6.65, 0);
        for (let f = 0; f < 8; f++) {
          const ang = (f / 8) * Math.PI * 2;
          const frondPivot = new THREE.Group();
          frondPivot.rotation.y = ang;
          const frond = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 3.5), leafMats[f % 2]);
          frond.position.set(0, 0.18, 1.72);
          frond.rotation.x = 0.32;
          frondPivot.add(frond);
          canopyPivot.add(frondPivot);
          clusters.push({ mesh: frondPivot, baseX: 0, baseZ: 0, phase: rand() * Math.PI * 2 });
        }
      } else {
        // Shady Indonesian Angsana / Trembesi tree with branches & layered organic foliage
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.44, 3.8, 10), barkMat);
        trunk.position.y = 1.9;
        tree.add(trunk);

        canopyPivot.position.set(0, 3.45, 0);
        const offsets = [
          [0, 2.2, 0, 2.45],
          [-1.55, 1.48, 0.92, 1.88],
          [1.60, 1.42, -0.82, 1.95],
          [0.32, 1.38, -1.62, 1.78],
          [-0.92, 1.62, -1.18, 1.66],
          [1.08, 1.72, 1.24, 1.72]
        ];
        for (let b = 1; b <= 3; b++) {
          const br = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.17, 2.2, 7), barkMat);
          br.position.set(offsets[b][0] * 0.44, 0.88, offsets[b][2] * 0.44);
          br.rotation.z = -offsets[b][0] * 0.25;
          br.rotation.x = offsets[b][2] * 0.25;
          canopyPivot.add(br);
        }
        offsets.forEach((o, idx) => {
          const leafMesh = new THREE.Mesh(new THREE.SphereGeometry(o[3], 10, 8), leafMats[idx % leafMats.length]);
          leafMesh.scale.set(1.16, 0.74, 1.16);
          leafMesh.position.set(o[0], o[1], o[2]);
          canopyPivot.add(leafMesh);
          clusters.push({ mesh: leafMesh, baseX: o[0], baseZ: o[2], phase: rand() * Math.PI * 2 });
        });
      }

      tree.add(canopyPivot);
      worldGroup.add(tree);
      swayingTrees.push({
        pivot: canopyPivot,
        clusters,
        x: tx,
        z: tz,
        phase: rand() * Math.PI * 2,
        isPalm
      });
    }

    function createRealisticBuilding(bx, bz, isSkyscraper, isRuko, castShad) {
      const g = new THREE.Group();
      g.position.set(bx, 0, bz);
      g.rotation.y = Math.floor(rand() * 4) * (Math.PI / 2);

      if (isSkyscraper) {
        const w = 15 + rand() * 13;
        const d = 15 + rand() * 13;
        const h = 32 + rand() * 58;

        // Ground lobby podium + glass facade
        const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 5.8, d + 2.4), concreteTrimMat);
        podium.position.y = 2.9;
        const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(w + 2.6, 3.8, d * 0.72), podiumGlassMat);
        lobbyGlass.position.y = 2.6;
        g.add(podium, lobbyGlass);

        // Main curtain-wall tower + upper architectural setback
        const mainH = h * 0.74;
        const tower = new THREE.Mesh(new THREE.BoxGeometry(w, mainH, d), glassMat);
        tower.position.y = 5.8 + mainH / 2;
        if (castShad) { tower.castShadow = true; tower.receiveShadow = true; }
        g.add(tower);

        const crownH = h * 0.24;
        const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, crownH, d * 0.76), glassMat);
        crown.position.y = 5.8 + mainH + crownH / 2;
        const parapet = new THREE.Mesh(new THREE.BoxGeometry(w * 0.80, 1.1, d * 0.80), concreteTrimMat);
        parapet.position.y = 5.8 + mainH + crownH + 0.55;
        g.add(crown, parapet);

        // Rooftop HVAC chiller + communication antenna + aviation beacon
        const topY = 5.8 + mainH + crownH + 1.1;
        const hvac = new THREE.Mesh(new THREE.BoxGeometry(w * 0.26, 2.2, d * 0.26), concreteTrimMat);
        hvac.position.set(w * 0.12, topY + 1.1, 0);
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.20, 10.5, 6), poleMat);
        spire.position.set(-w * 0.14, topY + 5.2, 0);
        const navBulb = new THREE.Mesh(new THREE.SphereGeometry(0.30, 6, 6), navRedMat);
        navBulb.position.set(-w * 0.14, topY + 10.7, 0);
        g.add(hvac, spire, navBulb);

        colliders.push({ x: bx, z: bz, r: Math.max(w, d) * 0.58 });
      } else if (isRuko) {
        // 3-Story Indonesian Shophouse (Ruko) with awning, sign band & rooftop parapet
        const w = 10 + rand() * 8;
        const d = 10 + rand() * 7;
        const h = 11.5 + rand() * 5.5;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), warmMat);
        body.position.y = h / 2;
        if (castShad) { body.castShadow = true; body.receiveShadow = true; }
        const topTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.85, d + 0.8), concreteTrimMat);
        topTrim.position.y = h + 0.42;
        const shopAwning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.26, 2.0), awningMats[Math.floor(rand() * awningMats.length)]);
        shopAwning.position.set(0, 3.5, d / 2 + 0.9);
        shopAwning.rotation.x = 0.14;
        const shopDoor = new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, 2.8, 0.16), podiumGlassMat);
        shopDoor.position.set(0, 1.4, d / 2 + 0.04);
        g.add(body, topTrim, shopAwning, shopDoor);

        colliders.push({ x: bx, z: bz, r: Math.max(w, d) * 0.56 });
      } else {
        // Authentic Indonesian Residential House (Teras, Columns, Clay Tile Roof, Eaves & Wooden Door)
        const w = 9.2 + rand() * 6.8;
        const d = 9.0 + rand() * 6.2;
        const h = (rand() > 0.45 ? 2 : 1) * 4.3;

        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), houseWallMat);
        body.position.y = h / 2;
        if (castShad) { body.castShadow = true; body.receiveShadow = true; }
        const eaves = new THREE.Mesh(new THREE.BoxGeometry(w + 1.5, 0.42, d + 1.5), concreteTrimMat);
        eaves.position.y = h + 0.21;
        const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.45, Math.max(w, d) * 0.78, 3.6, 4), roofTileMat);
        roof.position.y = h + 2.2;
        roof.rotation.y = Math.PI / 4;

        const canopy = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 0.20, 2.2), awningMats[Math.floor(rand() * awningMats.length)]);
        canopy.position.set(0, 3.2, d / 2 + 1.0);
        canopy.rotation.x = 0.12;
        [-w * 0.28, w * 0.28].forEach((px) => {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.1, 0.28), concreteTrimMat);
          col.position.set(px, 1.55, d / 2 + 1.85);
          g.add(col);
        });
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.45, 0.14), woodDoorMat);
        door.position.set(0, 1.25, d / 2 + 0.04);

        g.add(body, eaves, roof, canopy, door);
        colliders.push({ x: bx, z: bz, r: Math.max(w, d) * 0.56 });
      }

      worldGroup.add(g);
    }

    REGIONS.forEach((reg) => {
      const isCore = reg.group === 'Jabodetabek';
      const count = isCore ? 42 : 22;
      const spread = isCore ? 270 : 210;

      for (let i = 0; i < count; i++) {
        const bx = reg.x + (rand() - 0.5) * spread * 2;
        const bz = reg.z + (rand() - 0.5) * spread * 2;
        if (isNearRoadOrRail(bx, bz)) continue;

        const isSkyscraper = (reg.id === 'jakpus' || reg.id === 'jaksel') && rand() > 0.34;
        const isRuko = !isSkyscraper && rand() > 0.52;
        createRealisticBuilding(bx, bz, isSkyscraper, isRuko, profile.shadows && isCore && i < 16);
      }

      const treeCount = (reg.id === 'bogor' || reg.id === 'bali') ? 36 : 20;
      for (let t = 0; t < treeCount; t++) {
        const tx = reg.x + (rand() - 0.5) * 320;
        const tz = reg.z + (rand() - 0.5) * 320;
        if (isNearRoadOrRail(tx, tz)) continue;
        const isPalm = reg.id === 'bali' ? rand() > 0.25 : rand() > 0.78;
        createRealisticTree(tx, tz, isPalm);
      }
    });

    // Neat roadside swaying boulevard trees along Jakarta Pusat - Depok - Bogor corridor
    for (let z = -260; z <= 1560; z += 58) {
      if (Math.abs(z % 360) < 28) continue;
      [-1, 1].forEach((side) => {
        const tx = side * (ROAD_WIDTH / 2 + 5.2);
        if (Math.hypot(tx + 56, z + 56) < 42) return;
        createRealisticTree(tx, z, Math.abs(z) < 220 && rand() > 0.55);
      });
    }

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
    const vehicleTypes = ['mpv', 'sedan', 'angkot', 'mpv', 'transjakarta', 'truck', 'angkot', 'sedan'];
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

    // 13b. Live Vehicles Cruising Smoothly on Top of the Continuous Elevated Highways
    const flyoverTrafficList = [];
    const flyVehicleTypes = ['mpv', 'sedan', 'transjakarta', 'mpv', 'sedan', 'angkot'];
    const flyCount = profile.tier === 'lite' ? 8 : 14;
    for (let i = 0; i < flyCount; i++) {
      const fc = flyoverCorridors[i % flyoverCorridors.length];
      const fv = window.OjolVehicles.createTrafficVehicle(flyVehicleTypes[i % flyVehicleTypes.length]);
      const dir = i % 2 === 0 ? 1 : -1;
      const laneOffset = dir === 1 ? 3.1 : -3.1;
      fv.axis = fc.axis;
      fv.coord = fc.coord;
      fv.deckY = fc.deckY + 0.48;
      fv.dir = dir;
      fv.laneOffset = laneOffset;
      fv.speed = 14 + Math.random() * 10;

      if (fc.axis === 'z') {
        fv.group.position.set(fc.coord + laneOffset, fv.deckY, (Math.random() - 0.5) * 460);
        fv.group.rotation.y = dir === 1 ? 0 : Math.PI;
      } else {
        fv.group.position.set((Math.random() - 0.5) * 460, fv.deckY, fc.coord - laneOffset);
        fv.group.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      }
      worldGroup.add(fv.group);
      flyoverTrafficList.push(fv);
    }

    // 14. Living 14-Joint Realistic Indonesian Citizens (Blinking, Rain Umbrellas, Gaze Tracking, Smartphones)
    const pedestrianList = [];
    const pedCount = profile.pedestrians || 52;
    for (let i = 0; i < pedCount; i++) {
      const ped = window.OjolVehicles.createHumanCharacter({ lightweight: true });
      const side = Math.random() > 0.5 ? 1 : -1;
      ped.group.position.set(
        side * (ROAD_WIDTH / 2 + 1.2 + Math.random() * 1.9),
        0.22,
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

      let topHex = 0x0f52ba;
      let horizonHex = 0xbbe4ff;
      let sunHex = 0xfff2c2;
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
      houseWallMat.emissiveIntensity = cityGlow * 0.72;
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

        // Realistic wheel rotation & active brake lights
        if (v.wheels && v.speed > 0.05) {
          const rotDelta = (v.speed * dt) / 0.36;
          for (let wi = 0; wi < v.wheels.length; wi++) {
            v.wheels[wi].rotation.x += rotDelta;
          }
        }
        if (v.tailMat) {
          v.tailMat.color.setHex((shouldStop || v.speed < 1.5) ? 0xff2b2b : 0x881313);
        }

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

      // Animate vehicles driving continuously on top of the Elevated Highways
      flyoverTrafficList.forEach((fv) => {
        if (fv.wheels) {
          const rotDelta = (fv.speed * dt) / 0.36;
          for (let wi = 0; wi < fv.wheels.length; wi++) {
            fv.wheels[wi].rotation.x += rotDelta;
          }
        }
        if (fv.axis === 'z') {
          fv.group.position.z += fv.dir * fv.speed * dt;
          if (Math.abs(fv.group.position.z - playerPos.z) > 320) {
            fv.group.position.z = playerPos.z - fv.dir * (210 + Math.random() * 80);
          }
        } else {
          fv.group.position.x += fv.dir * fv.speed * dt;
          if (Math.abs(fv.group.position.x - playerPos.x) > 320) {
            fv.group.position.x = playerPos.x - fv.dir * (210 + Math.random() * 80);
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
            nearestRoadX + side * (ROAD_WIDTH / 2 + 1.2 + Math.random() * 1.9),
            0.22,
            playerPos.z + (Math.random() - 0.5) * 210
          );
          ped.walkDir = Math.random() > 0.5 ? 0 : Math.PI;
          ped.group.rotation.y = ped.walkDir;
        }

        // Natural anti-NPC dodge: smoothly turns body & steps away instead of robotic sideways sliding
        if (dist < 5.2 && dist > 0.15) {
          const dodgeAng = Math.atan2(dx, dz);
          let diff = dodgeAng - ped.group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          ped.group.rotation.y += diff * Math.min(1, dt * 6.5);
          ped.group.position.x += Math.sin(ped.group.rotation.y) * 2.35 * dt;
          ped.group.position.z += Math.cos(ped.group.rotation.y) * 2.35 * dt;
          window.OjolVehicles.animateHuman(ped, time, 'walk', animOpts);
          return;
        }

        if (ped.mode === 'walk') {
          const rainRush = isRaining ? 1.28 : 1.0;
          let diff = ped.walkDir - ped.group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          ped.group.rotation.y += diff * Math.min(1, dt * 5.0);
          ped.group.position.x += Math.sin(ped.group.rotation.y) * ped.speed * rainRush * dt;
          ped.group.position.z += Math.cos(ped.group.rotation.y) * ped.speed * rainRush * dt;
        }
        window.OjolVehicles.animateHuman(ped, time, ped.mode, animOpts);
      });
    }

    function updateTreesWind(time, playerPos) {
      const windAmp = 0.044 + state.rainLevel * 0.135;
      const windFreq = 1.65 + state.rainLevel * 2.15;
      for (let i = 0; i < swayingTrees.length; i++) {
        const tr = swayingTrees[i];
        if (Math.abs(tr.x - playerPos.x) > 220 || Math.abs(tr.z - playerPos.z) > 220) continue;
        const gust = Math.sin(time * windFreq + tr.phase) + Math.sin(time * (windFreq * 1.9) + tr.phase * 1.7) * 0.35;
        const mult = tr.isPalm ? 1.48 : 1.0;
        tr.pivot.rotation.z = gust * windAmp * mult;
        tr.pivot.rotation.x = Math.cos(time * (windFreq * 0.85) + tr.phase) * windAmp * 0.62 * mult;
        // Subtle individual foliage cluster / palm frond rustle
        if (tr.clusters) {
          for (let c = 0; c < tr.clusters.length; c++) {
            const cl = tr.clusters[c];
            const rustle = Math.sin(time * (windFreq * 2.4) + cl.phase) * (0.03 + state.rainLevel * 0.06);
            if (tr.isPalm) {
              cl.mesh.rotation.z = rustle * 1.6;
            } else {
              cl.mesh.position.x = cl.baseX + rustle * 1.2;
              cl.mesh.position.z = cl.baseZ + rustle * 0.8;
            }
          }
        }
      }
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
        updateTreesWind(time, playerPos);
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
