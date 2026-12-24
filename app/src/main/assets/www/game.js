(function () {
  // Read Android DeviceOptimizer profile via Java Bridge (fallback for browser)
  let deviceProfile = { tier: 'high', maxDpr: 1.35, shadows: true, pedestrians: 48, traffic: 24, ramGb: 4, cores: 8, model: 'Android' };
  try {
    if (window.AndroidBridge && window.AndroidBridge.getDeviceProfile) {
      deviceProfile = JSON.parse(window.AndroidBridge.getDeviceProfile());
    }
  } catch (e) {}

  const splashInfo = document.getElementById('splash-device-info');
  if (splashInfo) {
    splashInfo.textContent = `Auto-Optimized: ${deviceProfile.model || 'Android'} • Mode ${deviceProfile.tier.toUpperCase()} (${deviceProfile.ramGb || 4}GB RAM)`;
  }

  // Persistent Player Save State
  const SAVE_KEY = 'ojol_vir_3d_save_v1';
  const playerData = Object.assign({
    money: 50000,
    trips: 0,
    rating: 5.0,
    engineLevel: 1,
    bodyColor: 0x16191e,
    fuel: 100,
    stamina: 100
  }, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'));

  function savePlayer() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(playerData)); } catch (e) {}
  }

  function formatRp(n) {
    return 'Rp ' + Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function vibrate(ms) {
    if (window.AndroidBridge && window.AndroidBridge.vibrate) {
      window.AndroidBridge.vibrate(ms);
    }
  }

  // Toast helper
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast-banner');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  // Three.js Renderer Setup
  const canvas = document.getElementById('webgl-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: deviceProfile.tier !== 'lite', powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, deviceProfile.maxDpr || 1.35));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = !!deviceProfile.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 650);

  // Build World
  const world = window.OjolWorld.buildWorld(scene, deviceProfile);

  // Spawn Player Honda BeAT 2026 + Gojek Driver near Jakarta Pusat / Monas
  const bike = window.OjolVehicles.createHondaBeat2026(playerData.bodyColor);
  bike.group.position.set(3.8, 0.06, 20);
  scene.add(bike.group);

  // 3D Floating GPS Arrow above the Honda BeAT 2026
  const gpsArrowGroup = new THREE.Group();
  const arrowCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 1.15, 6),
    new THREE.MeshBasicMaterial({ color: 0x00ff44 })
  );
  arrowCone.rotation.x = Math.PI / 2;
  gpsArrowGroup.add(arrowCone);
  gpsArrowGroup.position.set(0, 2.75, 0);
  gpsArrowGroup.visible = false;
  bike.group.add(gpsArrowGroup);

  // Glowing 3D Pickup / Dropoff Target Beacon
  const beaconGroup = new THREE.Group();
  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(2.0, 2.8, 28),
    new THREE.MeshBasicMaterial({ color: 0x00ff44, side: THREE.DoubleSide })
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = 0.16;
  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.6, 28, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x00ff44, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  beaconBeam.position.y = 14;
  beaconGroup.add(beaconRing, beaconBeam);
  beaconGroup.visible = false;
  scene.add(beaconGroup);

  // Active Passenger Character (reused cleanly for every order)
  let activePassenger = null;

  // Vehicle Physics State
  const phys = {
    speed: 0,           // m/s
    heading: 0,         // radians
    steer: 0,
    lean: 0,
    pitch: 0,
    camMode: 0,         // 0 = TPS Chase, 1 = Helmet POV, 2 = Low Cinematic
    isRunning: false
  };

  // Controls Input State
  const input = { left: false, right: false, gas: false, brake: false, boost: false, horn: false };

  function bindTouchHold(id, key, onChange) {
    const el = document.getElementById(id);
    if (!el) return;
    const down = (e) => {
      e.preventDefault();
      input[key] = true;
      el.classList.add('pressed');
      if (onChange) onChange(true);
    };
    const up = (e) => {
      e.preventDefault();
      input[key] = false;
      el.classList.remove('pressed');
      if (onChange) onChange(false);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  }

  bindTouchHold('btn-left', 'left');
  bindTouchHold('btn-right', 'right');
  bindTouchHold('btn-gas', 'gas');
  bindTouchHold('btn-brake', 'brake');
  bindTouchHold('btn-boost', 'boost');
  bindTouchHold('btn-horn', 'horn', (active) => window.OjolAudio.horn(active));

  // Keyboard support for desktop/emulator testing
  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') input.gas = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.brake = true;
    if (e.code === 'ShiftLeft' || e.code === 'Space') input.boost = true;
    if (e.code === 'KeyH') { input.horn = true; window.OjolAudio.horn(true); }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') input.gas = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.brake = false;
    if (e.code === 'ShiftLeft' || e.code === 'Space') input.boost = false;
    if (e.code === 'KeyH') { input.horn = false; window.OjolAudio.horn(false); }
  });

  // Ojol Order System
  const CUSTOMER_NAMES = [
    'Budi Santoso', 'Siti Rahmawati', 'Dimas Pratama', 'Rina Wijaya',
    'Agus Setiawan', 'Nadia Putri', 'Pak Hendra', 'Kak Nisa',
    'Fajar Nugroho', 'Dewi Lestari', 'Rizky Ramadhan', 'Ibu Kartini'
  ];

  const ORDER_SPOTS = [
    { name: 'Stasiun Gambir', x: 11, z: -60 },
    { name: 'Monas Jakarta Pusat', x: -11, z: -20 },
    { name: 'Bundaran HI Sudirman', x: 11, z: 180 },
    { name: 'Stasiun Manggarai', x: 11, z: 540 },
    { name: 'Blok M Plaza Jaksel', x: -11, z: 620 },
    { name: 'Jl. Margonda Depok', x: 11, z: 1080 },
    { name: 'Stasiun Bogor', x: 11, z: 1580 },
    { name: 'Tugu Kujang Bogor', x: -11, z: 1620 },
    { name: 'BSD City Tangerang', x: -720, z: 371 },
    { name: 'Stasiun Bekasi', x: 720, z: 348 },
    { name: 'Gedung Sate Bandung', x: 1260, z: 1091 },
    { name: 'Tugu Jogja Malioboro', x: 1609, z: -180 },
    { name: 'Jembatan Suramadu Surabaya', x: 1260, z: -1249 },
    { name: 'Pantai Kuta Bali', x: 11, z: -1620 },
    { name: 'Jembatan Ampera Palembang', x: -1260, z: -1069 },
    { name: 'Istana Garuda IKN', x: -1440, z: 1091 }
  ];

  const orderState = {
    status: 'idle', // 'idle' | 'offered' | 'pickup' | 'boarding' | 'dropoff'
    pendingOrder: null,
    activeOrder: null,
    nextOfferTimer: 4.5,
    boardTimer: 0,
    customWaypoint: null
  };

  function generateOrder() {
    const px = bike.group.position.x;
    const pz = bike.group.position.z;

    // Pick a nearby pickup point (within 150m - 650m if possible)
    const sorted = ORDER_SPOTS.slice().sort((a, b) => {
      const da = Math.hypot(a.x - px, a.z - pz);
      const db = Math.hypot(b.x - px, b.z - pz);
      return da - db;
    });
    const pickupPool = sorted.slice(0, Math.min(5, sorted.length));
    const pickup = pickupPool[Math.floor(Math.random() * pickupPool.length)];

    // Choose drop-off (70% Jabodetabek/regional, 30% Nusantara long-distance big fare!)
    const dropPool = ORDER_SPOTS.filter((s) => s.name !== pickup.name);
    const dropoff = dropPool[Math.floor(Math.random() * dropPool.length)];

    const distMeters = Math.hypot(dropoff.x - pickup.x, dropoff.z - pickup.z);
    const distKm = Math.max(0.6, distMeters / 350); // scaled realistic city km
    const fare = Math.round((12000 + distKm * 7500) / 1000) * 1000;
    const customer = CUSTOMER_NAMES[Math.floor(Math.random() * CUSTOMER_NAMES.length)];
    const service = distKm > 3.5 ? 'GORIDE LINTAS KOTA' : 'GORIDE';

    return {
      customer,
      service,
      pickup,
      dropoff,
      distKm: distKm.toFixed(1),
      fare
    };
  }

  function showOrderOffer(order) {
    orderState.status = 'offered';
    orderState.pendingOrder = order;

    document.getElementById('popup-service').textContent = order.service;
    document.getElementById('popup-fare').textContent = formatRp(order.fare);
    document.getElementById('popup-customer').textContent = `Penumpang: ${order.customer} (★ 4.${7 + Math.floor(Math.random() * 3)})`;
    document.getElementById('popup-pickup').textContent = order.pickup.name;
    document.getElementById('popup-dropoff').textContent = order.dropoff.name;
    document.getElementById('popup-meta').textContent = `Jarak: ${order.distKm} km • Antar sampai tujuan dengan aman`;
    document.getElementById('order-popup').classList.remove('hidden');

    window.OjolAudio.playOrderPing();
    vibrate(90);
    window.OjolAudio.announce(`Orderan masuk dari ${order.customer}, jemput di ${order.pickup.name}`);
  }

  function acceptOrder() {
    const o = orderState.pendingOrder;
    if (!o) return;
    orderState.activeOrder = o;
    orderState.pendingOrder = null;
    orderState.status = 'pickup';
    orderState.customWaypoint = null;

    document.getElementById('order-popup').classList.add('hidden');
    showToast(`✅ Order diterima! Jemput ${o.customer} di ${o.pickup.name}`);
    vibrate(50);

    // Spawn waving human passenger at pickup point
    if (activePassenger) {
      if (activePassenger.group.parent) activePassenger.group.parent.remove(activePassenger.group);
    }
    activePassenger = window.OjolVehicles.createHumanCharacter({ lightweight: false });
    activePassenger.group.position.set(o.pickup.x, 0.14, o.pickup.z);
    activePassenger.setHelmet(false);
    scene.add(activePassenger.group);

    // Activate green pickup beacon
    beaconRing.material.color.setHex(0x00ff44);
    beaconBeam.material.color.setHex(0x00ff44);
    arrowCone.material.color.setHex(0x00ff44);
    beaconGroup.position.set(o.pickup.x, 0, o.pickup.z);
    beaconGroup.visible = true;
    gpsArrowGroup.visible = true;
  }

  function rejectOrder() {
    document.getElementById('order-popup').classList.add('hidden');
    orderState.pendingOrder = null;
    orderState.status = 'idle';
    orderState.nextOfferTimer = 6.5;
  }

  document.getElementById('btn-accept-order').addEventListener('click', acceptOrder);
  document.getElementById('btn-reject-order').addEventListener('click', rejectOrder);

  function updateOrders(dt, time) {
    const px = bike.group.position.x;
    const pz = bike.group.position.z;
    const speedKmh = Math.abs(phys.speed * 3.6);
    const titleEl = document.getElementById('hud-order-title');
    const subEl = document.getElementById('hud-order-sub');
    const distEl = document.getElementById('hud-order-dist');

    // Animate beacon pulse
    if (beaconGroup.visible) {
      const s = 1 + Math.sin(time * 4.5) * 0.12;
      beaconRing.scale.set(s, s, 1);
    }

    if (orderState.status === 'idle') {
      if (orderState.customWaypoint) {
        const d = Math.hypot(orderState.customWaypoint.x - px, orderState.customWaypoint.z - pz);
        titleEl.textContent = `GPS: ${orderState.customWaypoint.name}`;
        subEl.textContent = `Menuju ${orderState.customWaypoint.spot}`;
        distEl.textContent = d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
        pointGpsTo(orderState.customWaypoint.x, orderState.customWaypoint.z);
        if (d < 22) {
          showToast(`🏁 Tiba di ${orderState.customWaypoint.name}!`);
          orderState.customWaypoint = null;
          beaconGroup.visible = false;
          gpsArrowGroup.visible = false;
        }
      } else {
        titleEl.textContent = 'Mencari Orderan...';
        subEl.textContent = 'Keliling kota sambil menunggu penumpang';
        distEl.textContent = 'AKTIF';
      }

      orderState.nextOfferTimer -= dt;
      if (orderState.nextOfferTimer <= 0) {
        showOrderOffer(generateOrder());
      }
      return;
    }

    const o = orderState.activeOrder;
    if (!o) return;

    if (orderState.status === 'pickup') {
      const dx = o.pickup.x - px;
      const dz = o.pickup.z - pz;
      const d = Math.hypot(dx, dz);

      titleEl.textContent = `Jemput: ${o.customer}`;
      subEl.textContent = `Lokasi: ${o.pickup.name}`;
      distEl.textContent = d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
      pointGpsTo(o.pickup.x, o.pickup.z);

      // Passenger faces bike & waves hand enthusiastically (anti-kaku!)
      if (activePassenger) {
        activePassenger.group.lookAt(px, 0.14, pz);
        window.OjolVehicles.animateHuman(activePassenger, time, 'wave');
      }

      if (d < 9.0 && speedKmh < 10) {
        orderState.status = 'boarding';
        orderState.boardTimer = 1.6;
        showToast(`👋 ${o.customer} sedang naik & pakai helm Gojek...`);
        window.OjolAudio.playPickup();
      }
    } else if (orderState.status === 'boarding') {
      orderState.boardTimer -= dt;
      titleEl.textContent = `${o.customer} naik ke Honda BeAT...`;
      subEl.textContent = 'Memakai helm hijau pengaman';
      distEl.textContent = '...';

      if (activePassenger) {
        // Walk smoothly toward the motorcycle
        const target = new THREE.Vector3();
        bike.pillionAnchor.getWorldPosition(target);
        activePassenger.group.position.lerp(new THREE.Vector3(target.x, 0.14, target.z), Math.min(1, dt * 3.5));
        window.OjolVehicles.animateHuman(activePassenger, time, 'walk');
      }

      if (orderState.boardTimer <= 0) {
        orderState.status = 'dropoff';
        // Mount passenger cleanly on Honda BeAT 2026 pillion seat wearing Gojek green helmet!
        if (activePassenger) {
          scene.remove(activePassenger.group);
          bike.pillionAnchor.add(activePassenger.group);
          activePassenger.group.position.set(0, 0, 0);
          activePassenger.group.rotation.set(0, 0, 0);
          activePassenger.setHelmet(true);
        }

        // Switch beacon & GPS arrow to Gold Dropoff destination
        beaconRing.material.color.setHex(0xffd43b);
        beaconBeam.material.color.setHex(0xffd43b);
        arrowCone.material.color.setHex(0xffd43b);
        beaconGroup.position.set(o.dropoff.x, 0, o.dropoff.z);

        showToast(`🏍️ Gas antar ${o.customer} ke ${o.dropoff.name}!`);
        window.OjolAudio.announce(`Penumpang sudah naik. Silakan antar menuju ${o.dropoff.name}`);
      }
    } else if (orderState.status === 'dropoff') {
      const dx = o.dropoff.x - px;
      const dz = o.dropoff.z - pz;
      const d = Math.hypot(dx, dz);

      titleEl.textContent = `Antar ke: ${o.dropoff.name}`;
      subEl.textContent = `Penumpang: ${o.customer} • ${formatRp(o.fare)}`;
      distEl.textContent = d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
      pointGpsTo(o.dropoff.x, o.dropoff.z);

      if (activePassenger) {
        window.OjolVehicles.animateHuman(activePassenger, time, 'sit');
      }

      if (d < 10.5 && speedKmh < 12) {
        // Order Complete!
        const tip = Math.random() > 0.45 ? 5000 : 2000;
        const totalEarn = o.fare + tip;
        playerData.money += totalEarn;
        playerData.trips += 1;
        playerData.stamina = Math.max(15, playerData.stamina - 4);
        savePlayer();

        // Passenger hops off safely on sidewalk
        if (activePassenger) {
          bike.pillionAnchor.remove(activePassenger.group);
          scene.add(activePassenger.group);
          activePassenger.group.position.set(px + 2.2, 0.14, pz);
          activePassenger.setHelmet(false);
        }

        window.OjolAudio.playCash();
        vibrate(140);
        showToast(`🎉 Sampai tujuan! +${formatRp(totalEarn)} (Termasuk Tip ${formatRp(tip)} & ★5.0)`);
        window.OjolAudio.announce(`Orderan selesai. Anda menerima ${totalEarn} rupiah. Terima kasih!`);

        orderState.activeOrder = null;
        orderState.status = 'idle';
        orderState.nextOfferTimer = 6.0;
        beaconGroup.visible = false;
        gpsArrowGroup.visible = false;
      }
    }
  }

  function pointGpsTo(tx, tz) {
    gpsArrowGroup.visible = true;
    const dx = tx - bike.group.position.x;
    const dz = tz - bike.group.position.z;
    const worldAngle = Math.atan2(dx, dz);
    gpsArrowGroup.rotation.y = worldAngle - phys.heading;
  }

  // Pit Stop Interaction (SPBU & Warteg)
  let currentPitStop = null;
  const pitstopPrompt = document.getElementById('pitstop-prompt');
  const pitstopBtn = document.getElementById('btn-pitstop-action');

  pitstopBtn.addEventListener('click', () => {
    if (!currentPitStop) return;
    if (playerData.money < 10000) {
      showToast('⚠️ Saldo belum cukup! Selesaikan order dulu.');
      return;
    }
    if (currentPitStop.type === 'spbu') {
      playerData.money -= 15000;
      playerData.fuel = 100;
      showToast('⛽ Bensin Honda BeAT 2026 penuh 100%!');
    } else {
      playerData.money -= 10000;
      playerData.stamina = 100;
      showToast('🍛 Makan di Warteg selesai! Stamina 100%!');
    }
    window.OjolAudio.playCash();
    savePlayer();
  });

  // Circular Radar Minimap Renderer
  const mapCanvas = document.getElementById('minimap');
  const mapCtx = mapCanvas.getContext('2d');

  function drawMinimap() {
    const w = mapCanvas.width;
    const h = mapCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = 0.14; // pixels per world meter

    mapCtx.clearRect(0, 0, w, h);
    mapCtx.fillStyle = '#091510';
    mapCtx.fillRect(0, 0, w, h);

    const px = bike.group.position.x;
    const pz = bike.group.position.z;

    mapCtx.save();
    mapCtx.translate(cx, cy);
    mapCtx.rotate(phys.heading);

    // Draw nearby roads
    mapCtx.strokeStyle = '#334155';
    mapCtx.lineWidth = 3.5;
    world.ROAD_COORDS.forEach((rc) => {
      const rx = (rc - px) * scale;
      const rz = (rc - pz) * scale;
      mapCtx.beginPath(); mapCtx.moveTo(rx, -140); mapCtx.lineTo(rx, 140); mapCtx.stroke();
      mapCtx.beginPath(); mapCtx.moveTo(-140, rz); mapCtx.lineTo(140, rz); mapCtx.stroke();
    });

    // Draw PT KAI / KRL rail lines
    mapCtx.strokeStyle = '#f59e0b';
    mapCtx.lineWidth = 2;
    const railX = (32 - px) * scale;
    mapCtx.beginPath(); mapCtx.moveTo(railX, -140); mapCtx.lineTo(railX, 140); mapCtx.stroke();
    const railZ = (328 - pz) * scale;
    mapCtx.beginPath(); mapCtx.moveTo(-140, railZ); mapCtx.lineTo(140, railZ); mapCtx.stroke();

    // Draw Stations (blue squares)
    mapCtx.fillStyle = '#38bdf8';
    world.STATIONS.forEach((st) => {
      const sx = (st.x - px) * scale;
      const sz = (st.z - pz) * scale;
      mapCtx.fillRect(sx - 3, sz - 3, 6, 6);
    });

    // Draw Live Trains (orange dots)
    mapCtx.fillStyle = '#fb923c';
    world.trains.forEach((tr) => {
      const tx = (tr.mesh.position.x - px) * scale;
      const tz = (tr.mesh.position.z - pz) * scale;
      mapCtx.beginPath(); mapCtx.arc(tx, tz, 3.5, 0, Math.PI * 2); mapCtx.fill();
    });

    // Draw Target Marker (clamped to radar edge so always visible!)
    let targetPt = null;
    let targetCol = '#00ff44';
    if (orderState.status === 'pickup' && orderState.activeOrder) {
      targetPt = orderState.activeOrder.pickup;
      targetCol = '#00ff44';
    } else if (orderState.status === 'dropoff' && orderState.activeOrder) {
      targetPt = orderState.activeOrder.dropoff;
      targetCol = '#ffd43b';
    } else if (orderState.customWaypoint) {
      targetPt = orderState.customWaypoint;
      targetCol = '#38bdf8';
    }

    if (targetPt) {
      let tx = (targetPt.x - px) * scale;
      let tz = (targetPt.z - pz) * scale;
      const d = Math.hypot(tx, tz);
      if (d > 52) { tx = (tx / d) * 52; tz = (tz / d) * 52; }
      mapCtx.fillStyle = targetCol;
      mapCtx.beginPath(); mapCtx.arc(tx, tz, 5, 0, Math.PI * 2); mapCtx.fill();
    }

    mapCtx.restore();

    // Player green arrow at center
    mapCtx.fillStyle = '#00ff44';
    mapCtx.beginPath();
    mapCtx.moveTo(cx, cy - 7);
    mapCtx.lineTo(cx - 5, cy + 6);
    mapCtx.lineTo(cx + 5, cy + 6);
    mapCtx.closePath();
    mapCtx.fill();
  }

  // UI Buttons & Modals
  const mapModal = document.getElementById('modal-map');
  const garageModal = document.getElementById('modal-garage');

  function populateRegionMap() {
    const grid = document.getElementById('region-grid');
    grid.innerHTML = '';
    world.REGIONS.forEach((reg) => {
      const card = document.createElement('div');
      card.className = 'region-card';
      card.innerHTML = `<div class="r-tag">${reg.group}</div><div class="r-name">${reg.name}</div><div class="r-sub">${reg.spot} • ${reg.station}</div>`;
      card.addEventListener('click', () => {
        // Teleport via Gerbang Tol Trans-Nusantara OR set GPS if order active
        if (orderState.status === 'pickup' || orderState.status === 'dropoff') {
          orderState.customWaypoint = reg;
          showToast(`📍 GPS diarahkan ke ${reg.name}`);
        } else {
          bike.group.position.set(reg.x + 3.8, 0.06, reg.z + 18);
          phys.speed = 0;
          phys.heading = 0;
          showToast(`🛣️ Meluncur via Tol Trans-Nusantara ke ${reg.name} (${reg.spot})!`);
          window.OjolAudio.announce(`Selamat datang di ${reg.name}, ${reg.spot}`);
        }
        mapModal.classList.add('hidden');
      });
      grid.appendChild(card);
    });
  }
  populateRegionMap();

  // Garage Color Swatches & Upgrades
  const BEAT_COLORS = [
    { name: 'Matte Black 2026', hex: 0x16191e },
    { name: 'Gojek Emerald', hex: 0x009926 },
    { name: 'Sporty Red', hex: 0xc81e1e },
    { name: 'Deluxe Blue', hex: 0x1d4ed8 },
    { name: 'Pearl White', hex: 0xe2e8f0 },
    { name: 'Matte Silver', hex: 0x64748b }
  ];

  function populateGarage() {
    const wrap = document.getElementById('color-swatches');
    wrap.innerHTML = '';
    BEAT_COLORS.forEach((c) => {
      const btn = document.createElement('button');
      btn.className = 'swatch' + (playerData.bodyColor === c.hex ? ' active' : '');
      btn.style.backgroundColor = '#' + c.hex.toString(16).padStart(6, '0');
      btn.title = c.name;
      btn.addEventListener('click', () => {
        playerData.bodyColor = c.hex;
        bike.setBodyColor(c.hex);
        savePlayer();
        populateGarage();
        showToast(`🎨 Warna Honda BeAT 2026: ${c.name}`);
      });
      wrap.appendChild(btn);
    });

    const upgradeCost = playerData.engineLevel * 45000;
    document.getElementById('upgrade-engine-label').textContent = `Mesin eSP 110cc (Lv.${playerData.engineLevel}/5)`;
    const upBtn = document.getElementById('btn-upgrade-engine');
    upBtn.textContent = playerData.engineLevel >= 5 ? 'MAX LEVEL' : `Upgrade ${formatRp(upgradeCost)}`;
  }
  populateGarage();

  document.getElementById('btn-upgrade-engine').addEventListener('click', () => {
    if (playerData.engineLevel >= 5) return;
    const cost = playerData.engineLevel * 45000;
    if (playerData.money < cost) {
      showToast('⚠️ Saldo kurang! Tarik penumpang dulu.');
      return;
    }
    playerData.money -= cost;
    playerData.engineLevel += 1;
    savePlayer();
    populateGarage();
    window.OjolAudio.playCash();
    showToast(`🔧 Mesin Honda BeAT 2026 naik ke Lv.${playerData.engineLevel}! Makin kencang!`);
  });

  document.getElementById('btn-quick-refill').addEventListener('click', () => {
    if (playerData.money < 15000) { showToast('⚠️ Saldo tidak cukup.'); return; }
    playerData.money -= 15000;
    playerData.fuel = 100;
    playerData.stamina = 100;
    savePlayer();
    window.OjolAudio.playCash();
    showToast('⛽ Bensin & Stamina penuh 100%!');
  });

  // Graphics Tier Switcher
  document.querySelectorAll('#graphics-presets .preset-btn').forEach((btn) => {
    if (btn.dataset.tier === deviceProfile.tier) btn.classList.add('active');
    btn.addEventListener('click', () => {
      const t = btn.dataset.tier;
      deviceProfile.tier = t;
      const dpr = t === 'ultra' ? 1.75 : (t === 'high' ? 1.35 : 0.95);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dpr));
      renderer.shadowMap.enabled = t !== 'lite';
      document.querySelectorAll('#graphics-presets .preset-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      showToast(`✨ Grafis diatur ke mode ${t.toUpperCase()}`);
    });
  });

  // Time presets
  document.querySelectorAll('#time-presets .preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      world.setTimeOfDay(parseFloat(btn.dataset.hour));
      showToast(`🕒 Waktu diubah ke ${btn.textContent}`);
    });
  });

  // Quick Action Buttons
  document.getElementById('btn-map').addEventListener('click', () => mapModal.classList.remove('hidden'));
  document.getElementById('btn-open-map').addEventListener('click', () => mapModal.classList.remove('hidden'));
  document.getElementById('btn-garage').addEventListener('click', () => { populateGarage(); garageModal.classList.remove('hidden'); });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.close).classList.add('hidden');
    });
  });

  document.getElementById('btn-weather').addEventListener('click', () => {
    const w = world.cycleWeather();
    const labels = { sunny: '☀️ Cerah', cloudy: '⛅ Berawan', rain: '🌧️ Hujan Turun', storm: '⛈️ Hujan Badai & Petir' };
    showToast(`Cuaca: ${labels[w] || w}`);
  });

  document.getElementById('btn-camera').addEventListener('click', () => {
    phys.camMode = (phys.camMode + 1) % 3;
    const names = ['Kamera Belakang (TPS)', 'Kamera Helm Gojek (POV)', 'Kamera Sinematik'];
    showToast(`🎥 ${names[phys.camMode]}`);
  });

  const btnMusic = document.getElementById('btn-music');
  const btnBgmModal = document.getElementById('toggle-bgm-btn');
  function toggleMusic() {
    const next = !window.OjolAudio.musicEnabled;
    window.OjolAudio.setMusicEnabled(next);
    btnMusic.classList.toggle('active', next);
    btnBgmModal.classList.toggle('active', next);
    btnBgmModal.textContent = next ? '🎵 Backsound: ON' : '🔇 Backsound: OFF';
  }
  btnMusic.addEventListener('click', toggleMusic);
  btnBgmModal.addEventListener('click', toggleMusic);

  const btnTtsModal = document.getElementById('toggle-tts-btn');
  btnTtsModal.addEventListener('click', () => {
    const next = !window.OjolAudio.ttsEnabled;
    window.OjolAudio.setTtsEnabled(next);
    btnTtsModal.classList.toggle('active', next);
    btnTtsModal.textContent = next ? '📢 Suara Stasiun: ON' : '🔇 Suara Stasiun: OFF';
  });

  // Android Native Lifecycle Hooks
  window.onAppPause = () => window.OjolAudio.setPaused(true);
  window.onAppResume = () => window.OjolAudio.setPaused(false);
  window.onAndroidBack = () => {
    if (!mapModal.classList.contains('hidden')) mapModal.classList.add('hidden');
    else if (!garageModal.classList.contains('hidden')) garageModal.classList.add('hidden');
    else showToast('Tekan tombol Home untuk keluar atau lanjut narik!');
  };

  // Start Game Button (Unlocks Web Audio API cleanly on Android)
  document.getElementById('btn-start-game').addEventListener('click', () => {
    document.getElementById('splash-screen').classList.add('hidden');
    window.OjolAudio.init();
    phys.isRunning = true;
    showToast('🏍️ Selamat narik! Honda BeAT 2026 siap keliling Jabodetabek & Indonesia!');
    window.OjolAudio.announce('Selamat datang di Ojol Vir 3D Nusantara. Hati-hati di jalan.');
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Main Real-Time Game Loop
  const camTargetPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let lastTime = performance.now();
  let hudTick = 0;
  let frames = 0;
  let fpsTimer = 0;
  let currentFps = 60;

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const elapsed = now / 1000;

    frames++;
    fpsTimer += dt;
    if (fpsTimer >= 0.6) {
      currentFps = Math.round(frames / fpsTimer);
      frames = 0;
      fpsTimer = 0;
    }

    if (phys.isRunning) {
      // 1. Realistic Honda BeAT 2026 Physics
      const maxSpeed = 24 + (playerData.engineLevel - 1) * 3.5 + (input.boost ? 7.5 : 0); // up to ~160 km/h boosted
      const accel = 11.5 + playerData.engineLevel * 1.4 + (input.boost ? 5.5 : 0);
      const rainGrip = 1 - world.state.rainLevel * 0.18;

      if (input.gas && playerData.fuel > 0.5) {
        phys.speed += accel * dt;
        playerData.fuel = Math.max(0, playerData.fuel - dt * (input.boost ? 0.32 : 0.12));
      } else if (input.brake) {
        if (phys.speed > 0.5) phys.speed -= 24 * rainGrip * dt;
        else phys.speed -= 6.5 * dt; // reverse push-back
      } else {
        phys.speed *= Math.pow(0.28, dt);
        if (Math.abs(phys.speed) < 0.08) phys.speed = 0;
      }
      phys.speed = Math.max(-5.5, Math.min(maxSpeed, phys.speed));

      // Responsive steering scaled with velocity
      const steerDir = (input.left ? 1 : 0) - (input.right ? 1 : 0);
      phys.steer += (steerDir - phys.steer) * Math.min(1, dt * 10);
      const speedFactor = Math.min(1, Math.abs(phys.speed) / 4.5);
      const turnRate = 2.05 * rainGrip * (phys.speed >= 0 ? 1 : -1);
      phys.heading += phys.steer * turnRate * speedFactor * dt;

      // Move bike & clamp to massive world bounds
      bike.group.position.x += Math.sin(phys.heading) * phys.speed * dt;
      bike.group.position.z += Math.cos(phys.heading) * phys.speed * dt;
      bike.group.position.x = Math.max(-1720, Math.min(1720, bike.group.position.x));
      bike.group.position.z = Math.max(-1720, Math.min(1720, bike.group.position.z));
      bike.group.rotation.y = phys.heading;

      // Building & Traffic Soft Collisions
      for (let i = 0; i < world.colliders.length; i++) {
        const c = world.colliders[i];
        const dx = bike.group.position.x - c.x;
        const dz = bike.group.position.z - c.z;
        const minR = c.r + 1.1;
        if (Math.abs(dx) < minR && Math.abs(dz) < minR) {
          const dist = Math.hypot(dx, dz);
          if (dist < minR && dist > 0.01) {
            bike.group.position.x = c.x + (dx / dist) * minR;
            bike.group.position.z = c.z + (dz / dist) * minR;
            if (Math.abs(phys.speed) > 6) {
              window.OjolAudio.playCrash();
              vibrate(70);
            }
            phys.speed *= -0.25;
          }
        }
      }

      for (let i = 0; i < world.trafficList.length; i++) {
        const tv = world.trafficList[i];
        const dx = bike.group.position.x - tv.group.position.x;
        const dz = bike.group.position.z - tv.group.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 2.6 && dist > 0.01) {
          bike.group.position.x += (dx / dist) * (2.6 - dist);
          bike.group.position.z += (dz / dist) * (2.6 - dist);
          if (Math.abs(phys.speed) > 5) {
            window.OjolAudio.playCrash();
            vibrate(60);
          }
          phys.speed *= 0.2;
        }
      }

      // Realistic leaning into turns & wheel/handlebar animation
      const targetLean = -phys.steer * Math.min(0.36, Math.abs(phys.speed) * 0.016);
      phys.lean += (targetLean - phys.lean) * Math.min(1, dt * 8);
      const targetPitch = (input.gas ? -0.045 : 0) + (input.brake && phys.speed > 1 ? 0.075 : 0);
      phys.pitch += (targetPitch - phys.pitch) * Math.min(1, dt * 8);

      bike.bikeBody.rotation.z = phys.lean;
      bike.bikeBody.rotation.x = phys.pitch;
      bike.frontFork.rotation.y = phys.steer * 0.42;

      const wheelSpin = phys.speed * dt / 0.28;
      bike.frontWheel.rotation.x += wheelSpin;
      bike.rearWheel.rotation.x += wheelSpin;
      bike.brakeLightMat.emissiveIntensity = input.brake ? 2.8 : 0.5;

      // Animate Gojek Driver (Anti-NPC Anti-Kaku!)
      const speedKmh = Math.abs(phys.speed * 3.6);
      window.OjolVehicles.animateDriver(bike.driverRig, dt, elapsed, speedKmh, phys.steer, phys.lean);

      // Update Engine Audio
      window.OjolAudio.updateEngine(speedKmh, input.gas, input.brake);

      // Update Orders
      updateOrders(dt, elapsed);

      // Pit stop check
      currentPitStop = world.getNearestPitStop(bike.group.position.x, bike.group.position.z);
      if (currentPitStop && speedKmh < 18) {
        pitstopPrompt.classList.remove('hidden');
        pitstopBtn.textContent = currentPitStop.type === 'spbu'
          ? `⛽ ${currentPitStop.name} — Isi Bensin (Rp 15.000)`
          : `🍛 ${currentPitStop.name} — Makan Stamina (Rp 10.000)`;
      } else {
        pitstopPrompt.classList.add('hidden');
      }
    }

    // 2. Update World (Weather, Day-Night, Trains, Traffic, Crowded Pedestrians)
    const env = world.update(dt, elapsed, bike.group.position, window.OjolAudio);
    bike.headlightSpot.intensity = (env.isNight || world.state.rainLevel > 0.3) ? 3.8 : 0.0;

    // 3. Smooth Dynamic Camera Follow
    const sinH = Math.sin(phys.heading);
    const cosH = Math.cos(phys.heading);
    if (phys.camMode === 0) {
      const dist = 5.4 + Math.min(1.6, Math.abs(phys.speed) * 0.06);
      camTargetPos.set(bike.group.position.x - sinH * dist, 2.55, bike.group.position.z - cosH * dist);
      camLookAt.set(bike.group.position.x + sinH * 6, 1.35, bike.group.position.z + cosH * 6);
    } else if (phys.camMode === 1) {
      // First-Person Gojek Helmet POV
      camTargetPos.set(bike.group.position.x + sinH * 0.12, 1.56, bike.group.position.z + cosH * 0.12);
      camLookAt.set(bike.group.position.x + sinH * 15, 1.38, bike.group.position.z + cosH * 15);
    } else {
      camTargetPos.set(bike.group.position.x - sinH * 3.8 + cosH * 1.4, 1.55, bike.group.position.z - cosH * 3.8 - sinH * 1.4);
      camLookAt.set(bike.group.position.x + sinH * 4, 1.15, bike.group.position.z + cosH * 4);
    }

    camera.position.lerp(camTargetPos, phys.camMode === 1 ? 0.65 : Math.min(1, dt * 8.5));
    camera.lookAt(camLookAt);

    // 4. Update HUD (Throttled nicely to 10Hz for peak Android FPS)
    hudTick += dt;
    if (hudTick >= 0.1) {
      hudTick = 0;
      const kmh = Math.round(Math.abs(phys.speed * 3.6));
      document.getElementById('hud-speed').textContent = kmh;
      document.getElementById('eco-indicator').classList.toggle('on', kmh > 15 && kmh < 58 && !input.boost);
      document.getElementById('bar-fuel').style.width = `${Math.round(playerData.fuel)}%`;
      document.getElementById('bar-stamina').style.width = `${Math.round(playerData.stamina)}%`;
      document.getElementById('hud-money').textContent = formatRp(playerData.money);
      document.getElementById('hud-trips').textContent = `${playerData.trips} Trip`;
      document.getElementById('hud-rating').textContent = `★ ${playerData.rating.toFixed(1)}`;

      const reg = world.getRegionAt(bike.group.position.x, bike.group.position.z);
      document.getElementById('hud-region').textContent = `${reg.name} • ${reg.spot}`;
      const stInfo = world.getNearestStation(bike.group.position.x, bike.group.position.z);
      document.getElementById('hud-station').textContent = `🚆 ${stInfo.station.name} (${Math.round(stInfo.dist)}m)`;
      document.getElementById('hud-perf').textContent = `${deviceProfile.tier.toUpperCase()} • ${currentFps} FPS`;

      const hh = Math.floor(world.state.timeOfDay % 24).toString().padStart(2, '0');
      const mm = Math.floor((world.state.timeOfDay % 1) * 60).toString().padStart(2, '0');
      const wIcon = world.state.weather === 'storm' ? '⛈️' : (world.state.weather === 'rain' ? '🌧️' : (world.state.weather === 'cloudy' ? '⛅' : (env.isNight ? '🌙' : '☀️')));
      document.getElementById('hud-clock').textContent = `${hh}:${mm} ${wIcon}`;

      drawMinimap();
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(tick);
})();
