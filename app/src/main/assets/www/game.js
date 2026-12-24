(function () {
  // Read Android DeviceOptimizer profile via Java Bridge
  let deviceProfile = { tier: 'ultra', maxDpr: 1.75, shadows: true, shadowSize: 1536, pedestrians: 56, traffic: 26, ramGb: 6, cores: 8, model: 'Android' };
  try {
    if (window.AndroidBridge && window.AndroidBridge.getDeviceProfile) {
      deviceProfile = JSON.parse(window.AndroidBridge.getDeviceProfile());
    }
  } catch (e) {}

  const splashInfo = document.getElementById('splash-device-info');
  if (splashInfo) {
    splashInfo.textContent = `Auto-Optimized: ${deviceProfile.model || 'Android'} • Mode ${deviceProfile.tier.toUpperCase()} (${deviceProfile.ramGb || 6}GB RAM)`;
  }

  // Persistent Player Save State (100% WebView storage-safe)
  const SAVE_KEY = 'ojol_vir_3d_ultra_save_v3';
  let savedObj = {};
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) savedObj = JSON.parse(raw) || {};
  } catch (e) { savedObj = {}; }
  const playerData = Object.assign({
    money: 50000,
    trips: 0,
    rating: 5.0,
    engineLevel: 1,
    bodyColor: 0x16191e,
    fuel: 100,
    stamina: 100
  }, savedObj);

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

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast-banner');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3300);
  }

  // Three.js Ultra HD Renderer Setup (with safe fallback for older Android WebGL GPUs)
  const canvas = document.getElementById('webgl-canvas');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: deviceProfile.tier !== 'lite', powerPreference: 'high-performance' });
  } catch (e1) {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'default' });
    deviceProfile.tier = 'lite';
    deviceProfile.shadows = false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, deviceProfile.maxDpr || 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  window.OjolUltraGFX.setRendererSRGB(renderer);
  if (window.OjolUltraGFX.setMaxAnisotropy && renderer.capabilities && renderer.capabilities.getMaxAnisotropy) {
    window.OjolUltraGFX.setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());
  }
  canvas.classList.add('hd-sharp');
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = deviceProfile.tier === 'ultrahd' ? 1.15 : 1.09;
  renderer.shadowMap.enabled = !!deviceProfile.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();
    showToast('⚠️ Memulihkan grafis 3D...');
  }, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.30, 920);

  // Build Ultra HD World with IBL PMREM Reflections, GLSL Sky Dome & Wet Reflective Puddles
  const world = window.OjolWorld.buildWorld(scene, deviceProfile, renderer);

  // Dynamic 3D Motorcycle Tire Water Splash & Mist System (Active during rain/storm!)
  const tireSplash = window.OjolUltraGFX.createTireSplashSystem(scene);

  // Spawn Player Honda BeAT 2026 + 14-Joint Realistic Gojek Driver near Monas / Jakarta Pusat
  const bike = window.OjolVehicles.createHondaBeat2026(playerData.bodyColor);
  bike.group.position.set(3.8, 0.06, 20);
  scene.add(bike.group);

  // GoFood Thermal Delivery Box (mounted on rear rack only when delivering GoFood!)
  const foodBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.34, 0.36),
    new THREE.MeshPhysicalMaterial({ color: 0x00aa13, roughness: 0.3, clearcoat: 0.7 })
  );
  foodBox.position.set(0, 0.96, -0.58);
  foodBox.visible = false;
  bike.bikeBody.add(foodBox);

  // 3D Floating GPS Arrow above Honda BeAT 2026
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

  let activePassenger = null;
  const departingPassengers = [];

  // Vehicle Physics State
  const phys = {
    speed: 0,
    heading: 0,
    steer: 0,
    lean: 0,
    pitch: 0,
    camMode: 0,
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

  // Ojol Order System: GoRide + GoRide Lintas Kota + GoFood!
  const CUSTOMER_NAMES = [
    'Budi Santoso', 'Siti Rahmawati', 'Dimas Pratama', 'Rina Wijaya',
    'Agus Setiawan', 'Nadia Putri', 'Pak Hendra', 'Kak Nisa',
    'Fajar Nugroho', 'Dewi Lestari', 'Rizky Ramadhan', 'Ibu Kartini'
  ];

  const GOFOOD_MENUS = [
    'Nasi Padang Rendang + Es Teh',
    'Mie Ayam Bakso Jumbo',
    'Ayam Geprek Sambal Matah',
    'Kopi Susu Gula Aren (2 Cup)',
    'Sate Taichan + Lontong',
    'Nasi Goreng Kambing Kebon Sirih'
  ];

  const ORDER_SPOTS = [
    { name: 'Stasiun Gambir', x: 11, z: -60 },
    { name: 'Monas Jakarta Pusat', x: -11, z: -20 },
    { name: 'Bundaran HI Sudirman', x: 11, z: 180 },
    { name: 'Stasiun Manggarai', x: 11, z: 540 },
    { name: 'Blok M Plaza Jaksel', x: -11, z: 620 },
    { name: 'Warteg Bahari Blok M', x: 14, z: 720, isResto: true },
    { name: 'Jl. Margonda Depok', x: 11, z: 1080 },
    { name: 'Stasiun Bogor', x: 11, z: 1580 },
    { name: 'Tugu Kujang Bogor', x: -11, z: 1620 },
    { name: 'BSD City Tangerang', x: -720, z: 371 },
    { name: 'Warteg Nusantara BSD', x: -540, z: 374, isResto: true },
    { name: 'Stasiun Bekasi', x: 720, z: 348 },
    { name: 'Gedung Sate Bandung', x: 1260, z: 1091 },
    { name: 'Tugu Jogja Malioboro', x: 1609, z: -180 },
    { name: 'Jembatan Suramadu Surabaya', x: 1260, z: -1249 },
    { name: 'Pantai Kuta Bali', x: 11, z: -1620 },
    { name: 'Jembatan Ampera Palembang', x: -1260, z: -1069 },
    { name: 'Istana Garuda IKN', x: -1440, z: 1091 }
  ];

  if (world.MINIMARKETS) {
    world.MINIMARKETS.forEach((mm) => {
      ORDER_SPOTS.push({
        name: mm.name,
        x: mm.x + Math.sin(mm.rotY) * 9.5,
        z: mm.z + Math.cos(mm.rotY) * 9.5,
        isResto: true
      });
    });
  }

  const orderState = {
    status: 'idle',
    pendingOrder: null,
    activeOrder: null,
    nextOfferTimer: 4.0,
    boardTimer: 0,
    customWaypoint: null
  };

  function generateOrder() {
    const px = bike.group.position.x;
    const pz = bike.group.position.z;

    const sorted = ORDER_SPOTS.slice().sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz));
    const pickupPool = sorted.slice(0, Math.min(6, sorted.length));
    const pickup = pickupPool[Math.floor(Math.random() * pickupPool.length)];
    const dropPool = ORDER_SPOTS.filter((s) => s.name !== pickup.name);
    const dropoff = dropPool[Math.floor(Math.random() * dropPool.length)];

    const distMeters = Math.hypot(dropoff.x - pickup.x, dropoff.z - pickup.z);
    const distKm = Math.max(0.6, distMeters / 350);
    const isFood = pickup.isResto || Math.random() < 0.28;
    const fare = Math.round(((isFood ? 15000 : 12000) + distKm * 7500) / 1000) * 1000;
    const customer = CUSTOMER_NAMES[Math.floor(Math.random() * CUSTOMER_NAMES.length)];
    const menuItem = isFood ? GOFOOD_MENUS[Math.floor(Math.random() * GOFOOD_MENUS.length)] : null;
    const service = isFood ? 'GOFOOD' : (distKm > 3.5 ? 'GORIDE LINTAS KOTA' : 'GORIDE');

    return { customer, service, isFood, menuItem, pickup, dropoff, distKm: distKm.toFixed(1), fare };
  }

  function showOrderOffer(order) {
    orderState.status = 'offered';
    orderState.pendingOrder = order;

    const badge = document.getElementById('popup-service');
    badge.textContent = order.service;
    badge.style.background = order.isFood ? '#dc2626' : '#00aa13';

    document.getElementById('popup-fare').textContent = formatRp(order.fare);
    document.getElementById('popup-customer').textContent = order.isFood
      ? `Pemesan: ${order.customer} • 🍔 ${order.menuItem}`
      : `Penumpang: ${order.customer} (★ 4.${7 + Math.floor(Math.random() * 3)})`;
    document.getElementById('popup-pickup').textContent = order.isFood ? `Resto ${order.pickup.name}` : order.pickup.name;
    document.getElementById('popup-dropoff').textContent = order.dropoff.name;
    document.getElementById('popup-meta').textContent = `Jarak: ${order.distKm} km • ${order.isFood ? 'Ambil pesanan & antar selagi hangat!' : 'Jemput & antar sampai tujuan aman'}`;
    document.getElementById('order-popup').classList.remove('hidden');

    window.OjolAudio.playOrderPing();
    vibrate(90);
    window.OjolAudio.announce(
      order.isFood
        ? `Orderan GoFood masuk, ambil ${order.menuItem} di ${order.pickup.name}`
        : `Orderan GoRide masuk dari ${order.customer}, jemput di ${order.pickup.name}`
    );
  }

  function spawnPersonAt(x, z, noProps) {
    if (activePassenger && activePassenger.group.parent) {
      activePassenger.group.parent.remove(activePassenger.group);
    }
    activePassenger = window.OjolVehicles.createHumanCharacter({ lightweight: false, noProps: !!noProps });
    activePassenger.group.position.set(x, 0.14, z);
    activePassenger.setHelmet(false);
    scene.add(activePassenger.group);
  }

  function acceptOrder() {
    const o = orderState.pendingOrder;
    if (!o) return;
    orderState.activeOrder = o;
    orderState.pendingOrder = null;
    orderState.status = 'pickup';
    orderState.customWaypoint = null;
    foodBox.visible = false;

    document.getElementById('order-popup').classList.add('hidden');
    showToast(o.isFood ? `🍔 Order GoFood diterima! Ambil di ${o.pickup.name}` : `✅ Order diterima! Jemput ${o.customer} di ${o.pickup.name}`);
    vibrate(50);

    // Spawn realistic waiting human (passenger for GoRide, or merchant handing over food for GoFood)
    spawnPersonAt(o.pickup.x, o.pickup.z, !o.isFood);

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
    orderState.nextOfferTimer = 6.0;
  }

  document.getElementById('btn-accept-order').addEventListener('click', acceptOrder);
  document.getElementById('btn-reject-order').addEventListener('click', rejectOrder);

  function finishOrderReward(o) {
    const tip = Math.random() > 0.45 ? 5000 : 2000;
    const totalEarn = o.fare + tip;
    playerData.money += totalEarn;
    playerData.trips += 1;
    playerData.stamina = Math.max(15, playerData.stamina - 4);
    savePlayer();

    foodBox.visible = false;
    window.OjolAudio.playCash();
    vibrate(140);
    showToast(`🎉 ${o.service} Selesai! +${formatRp(totalEarn)} (Termasuk Tip ${formatRp(tip)} & ★5.0)`);
    window.OjolAudio.announce(`Orderan selesai. Anda menerima ${totalEarn} rupiah. Terima kasih!`);

    orderState.activeOrder = null;
    orderState.status = 'idle';
    orderState.nextOfferTimer = 5.8;
    beaconGroup.visible = false;
    gpsArrowGroup.visible = false;
  }

  function updateOrders(dt, time) {
    const px = bike.group.position.x;
    const pz = bike.group.position.z;
    const speedKmh = Math.abs(phys.speed * 3.6);
    const isRaining = world.state.rainLevel > 0.25;
    const titleEl = document.getElementById('hud-order-title');
    const subEl = document.getElementById('hud-order-sub');
    const distEl = document.getElementById('hud-order-dist');

    // Animate recently dropped-off passengers walking naturally to the sidewalk
    for (let i = departingPassengers.length - 1; i >= 0; i--) {
      const dp = departingPassengers[i];
      dp.timer -= dt;
      const toX = dp.destX - dp.char.group.position.x;
      const toZ = dp.destZ - dp.char.group.position.z;
      const rem = Math.hypot(toX, toZ);
      if (rem > 0.45) {
        const ang = Math.atan2(toX, toZ);
        let diff = ang - dp.char.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        dp.char.group.rotation.y += diff * Math.min(1, dt * 7);
        dp.char.group.position.x += Math.sin(ang) * 1.45 * dt;
        dp.char.group.position.z += Math.cos(ang) * 1.45 * dt;
        window.OjolVehicles.animateHuman(dp.char, time, 'walk', { dt, isRaining });
      } else {
        window.OjolVehicles.animateHuman(dp.char, time, 'idle', { dt, isRaining, lookTarget: bike.group.position });
      }
      if (dp.timer <= 0) {
        if (dp.char.group.parent) dp.char.group.parent.remove(dp.char.group);
        departingPassengers.splice(i, 1);
      }
    }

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
        subEl.textContent = 'GoRide & GoFood aktif di Jabodetabek & Nusantara';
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
      const d = Math.hypot(o.pickup.x - px, o.pickup.z - pz);
      titleEl.textContent = o.isFood ? `Ambil GoFood: ${o.pickup.name}` : `Jemput: ${o.customer}`;
      subEl.textContent = o.isFood ? `Menu: ${o.menuItem}` : `Lokasi: ${o.pickup.name}`;
      distEl.textContent = d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
      pointGpsTo(o.pickup.x, o.pickup.z);

      if (activePassenger) {
        activePassenger.group.lookAt(px, 0.14, pz);
        window.OjolVehicles.animateHuman(activePassenger, time, 'wave', { dt, isRaining, lookTarget: bike.group.position });
      }

      if (d < 9.5 && speedKmh < 10) {
        orderState.status = 'boarding';
        orderState.boardTimer = 1.5;
        showToast(o.isFood ? `🛍️ Mengambil ${o.menuItem} ke tas GoFood...` : `👋 ${o.customer} berjalan naik & memakai helm Gojek...`);
        window.OjolAudio.playPickup();
      }
    } else if (orderState.status === 'boarding') {
      orderState.boardTimer -= dt;
      titleEl.textContent = o.isFood ? 'Memasukkan pesanan ke boks GoFood...' : `${o.customer} naik ke Honda BeAT...`;
      subEl.textContent = o.isFood ? o.menuItem : 'Memakai helm hijau pengaman';
      distEl.textContent = '...';

      if (activePassenger && !o.isFood) {
        const target = new THREE.Vector3();
        bike.pillionAnchor.getWorldPosition(target);
        activePassenger.group.position.lerp(new THREE.Vector3(target.x, 0.14, target.z), Math.min(1, dt * 3.5));
        window.OjolVehicles.animateHuman(activePassenger, time, 'walk', { dt, isRaining, lookTarget: bike.group.position });
      }

      if (orderState.boardTimer <= 0) {
        orderState.status = 'dropoff';
        if (o.isFood) {
          foodBox.visible = true;
          // Spawn waiting customer waving at dropoff location!
          spawnPersonAt(o.dropoff.x, o.dropoff.z, false);
        } else if (activePassenger) {
          scene.remove(activePassenger.group);
          bike.pillionAnchor.add(activePassenger.group);
          activePassenger.group.position.set(0, 0, 0);
          activePassenger.group.rotation.set(0, 0, 0);
          activePassenger.setHelmet(true);
        }

        beaconRing.material.color.setHex(0xffd43b);
        beaconBeam.material.color.setHex(0xffd43b);
        arrowCone.material.color.setHex(0xffd43b);
        beaconGroup.position.set(o.dropoff.x, 0, o.dropoff.z);

        showToast(o.isFood ? `🏍️ Antar ${o.menuItem} ke ${o.customer} (${o.dropoff.name})!` : `🏍️ Gas antar ${o.customer} ke ${o.dropoff.name}!`);
        window.OjolAudio.announce(o.isFood ? `Pesanan sudah diambil. Antar menuju ${o.dropoff.name}` : `Penumpang sudah naik. Silakan antar menuju ${o.dropoff.name}`);
      }
    } else if (orderState.status === 'dropoff') {
      const d = Math.hypot(o.dropoff.x - px, o.dropoff.z - pz);
      titleEl.textContent = `Antar ke: ${o.dropoff.name}`;
      subEl.textContent = o.isFood ? `GoFood: ${o.customer} • ${formatRp(o.fare)}` : `Penumpang: ${o.customer} • ${formatRp(o.fare)}`;
      distEl.textContent = d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
      pointGpsTo(o.dropoff.x, o.dropoff.z);

      if (activePassenger) {
        if (o.isFood) {
          activePassenger.group.lookAt(px, 0.14, pz);
          window.OjolVehicles.animateHuman(activePassenger, time, 'wave', { dt, isRaining, lookTarget: bike.group.position });
        } else {
          // Passenger leans & reacts naturally with motorcycle physics!
          window.OjolVehicles.animateHuman(activePassenger, time, 'sit', {
            dt,
            isRaining,
            bikeLean: phys.lean,
            bikePitch: phys.pitch
          });
        }
      }

      if (d < 10.5 && speedKmh < 12) {
        if (o.isFood) {
          if (activePassenger) {
            departingPassengers.push({
              char: activePassenger,
              destX: activePassenger.group.position.x + 4.5,
              destZ: activePassenger.group.position.z + 3.0,
              timer: 6.5
            });
            activePassenger = null;
          }
          finishOrderReward(o);
        } else if (activePassenger) {
          // Start 3-Phase Realistic Passenger Dismount Animation (Zero Teleport!)
          orderState.status = 'alighting';
          orderState.alightElapsed = 0;
          orderState.helmetRemoved = false;

          const seatWorld = new THREE.Vector3();
          bike.pillionAnchor.getWorldPosition(seatWorld);
          bike.pillionAnchor.remove(activePassenger.group);
          scene.add(activePassenger.group);
          activePassenger.group.position.copy(seatWorld);
          activePassenger.group.rotation.set(0, phys.heading, 0);

          const leftX = Math.cos(phys.heading);
          const leftZ = -Math.sin(phys.heading);
          orderState.alightStart = seatWorld.clone();
          orderState.alightStand = new THREE.Vector3(
            bike.group.position.x + leftX * 1.38,
            0.16,
            bike.group.position.z + leftZ * 1.38
          );

          showToast(`🛵 ${o.customer} melangkah turun & melepas helm Gojek...`);
        }
      }
    } else if (orderState.status === 'alighting') {
      // Gently hold bike steady while passenger steps off safely
      phys.speed *= Math.max(0, 1 - dt * 8.0);
      orderState.alightElapsed += dt;
      const el = orderState.alightElapsed;

      titleEl.textContent = `${o.customer} sedang turun...`;
      subEl.textContent = el < 1.05
        ? 'Melangkah turun dari jok Honda BeAT 2026'
        : (el < 2.15 ? 'Melepas helm hijau & menyerahkan ongkos' : 'Mengucapkan terima kasih');
      distEl.textContent = 'TIBA';

      if (activePassenger) {
        if (el < 1.05) {
          // Phase 1: Right leg swings smoothly over pillion seat to stand beside bike
          const p = el / 1.05;
          const ease = p * p * (3 - 2 * p);
          activePassenger.group.position.lerpVectors(orderState.alightStart, orderState.alightStand, ease);
          activePassenger.group.position.y = orderState.alightStart.y * (1 - ease) + 0.16 * ease;
          window.OjolVehicles.animateHuman(activePassenger, time, 'dismount', { dt, isRaining, progress: p });
        } else if (el < 2.15) {
          // Phase 2: Turn toward driver, raise both hands & take off Gojek helmet
          const p = (el - 1.05) / 1.10;
          activePassenger.group.position.copy(orderState.alightStand);
          const faceDriver = Math.atan2(px - activePassenger.group.position.x, pz - activePassenger.group.position.z);
          let diff = faceDriver - activePassenger.group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          activePassenger.group.rotation.y += diff * Math.min(1, dt * 8.5);

          if (p > 0.56 && !orderState.helmetRemoved) {
            orderState.helmetRemoved = true;
            activePassenger.setHelmet(false);
          }
          window.OjolVehicles.animateHuman(activePassenger, time, 'removeHelmet', {
            dt, isRaining, progress: p, lookTarget: bike.group.position
          });
        } else if (el < 2.95) {
          // Phase 3: Polite nod & friendly thank-you gesture
          const p = (el - 2.15) / 0.80;
          window.OjolVehicles.animateHuman(activePassenger, time, 'thankYou', {
            dt, isRaining, progress: p, lookTarget: bike.group.position
          });
        } else {
          // Phase 4: Passenger walks naturally away toward the sidewalk / destination!
          const leftX = Math.cos(phys.heading);
          const leftZ = -Math.sin(phys.heading);
          departingPassengers.push({
            char: activePassenger,
            destX: orderState.alightStand.x + leftX * 6.8,
            destZ: orderState.alightStand.z + leftZ * 6.8,
            timer: 7.5
          });
          activePassenger = null;
          finishOrderReward(o);
        }
      }
    }
  }

  function pointGpsTo(tx, tz) {
    gpsArrowGroup.visible = true;
    const dx = tx - bike.group.position.x;
    const dz = tz - bike.group.position.z;
    gpsArrowGroup.rotation.y = Math.atan2(dx, dz) - phys.heading;
  }

  // Pit Stop Interaction (SPBU & Warteg)
  let currentPitStop = null;
  const pitstopPrompt = document.getElementById('pitstop-prompt');
  const pitstopBtn = document.getElementById('btn-pitstop-action');

  pitstopBtn.addEventListener('click', () => {
    if (!currentPitStop) return;
    if (playerData.money < 8000) {
      showToast('⚠️ Saldo belum cukup! Selesaikan order dulu.');
      return;
    }
    if (currentPitStop.type === 'spbu') {
      if (playerData.money < 15000) { showToast('⚠️ Saldo belum cukup (butuh Rp 15.000).'); return; }
      playerData.money -= 15000;
      playerData.fuel = 100;
      showToast('⛽ Bensin Honda BeAT 2026 penuh 100%!');
    } else if (currentPitStop.type === 'indomaret' || currentPitStop.type === 'alfamart') {
      playerData.money -= 8000;
      playerData.stamina = 100;
      const storeLabel = currentPitStop.type === 'indomaret' ? 'Indomaret' : 'Alfamart';
      showToast(`🏪 Beli minuman dingin & roti di ${storeLabel}! Stamina 100%!`);
    } else {
      playerData.money -= 10000;
      playerData.stamina = 100;
      showToast('🍛 Makan di Warteg selesai! Stamina 100%!');
    }
    window.OjolAudio.playCash();
    savePlayer();
  });

  // Circular Radar Minimap
  const mapCanvas = document.getElementById('minimap');
  const mapCtx = mapCanvas.getContext('2d');

  function drawMinimap() {
    const w = mapCanvas.width;
    const h = mapCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = 0.14;

    mapCtx.clearRect(0, 0, w, h);
    mapCtx.fillStyle = '#091510';
    mapCtx.fillRect(0, 0, w, h);

    const px = bike.group.position.x;
    const pz = bike.group.position.z;

    mapCtx.save();
    mapCtx.translate(cx, cy);
    mapCtx.rotate(phys.heading);

    mapCtx.strokeStyle = '#334155';
    mapCtx.lineWidth = 3.5;
    world.ROAD_COORDS.forEach((rc) => {
      const rx = (rc - px) * scale;
      const rz = (rc - pz) * scale;
      mapCtx.beginPath(); mapCtx.moveTo(rx, -140); mapCtx.lineTo(rx, 140); mapCtx.stroke();
      mapCtx.beginPath(); mapCtx.moveTo(-140, rz); mapCtx.lineTo(140, rz); mapCtx.stroke();
    });

    mapCtx.strokeStyle = '#f59e0b';
    mapCtx.lineWidth = 2;
    const railX = (32 - px) * scale;
    mapCtx.beginPath(); mapCtx.moveTo(railX, -140); mapCtx.lineTo(railX, 140); mapCtx.stroke();
    const railZ = (328 - pz) * scale;
    mapCtx.beginPath(); mapCtx.moveTo(-140, railZ); mapCtx.lineTo(140, railZ); mapCtx.stroke();

    mapCtx.fillStyle = '#38bdf8';
    if (world.MINIMARKETS) {
      world.MINIMARKETS.forEach((mm) => {
        const mx = (mm.x - px) * scale;
        const mz = (mm.z - pz) * scale;
        if (Math.abs(mx) < 62 && Math.abs(mz) < 62) {
          mapCtx.fillStyle = mm.type === 'indomaret' ? '#3b82f6' : '#ef4444';
          mapCtx.fillRect(mx - 2.5, mz - 2.5, 5, 5);
        }
      });
    }

    world.STATIONS.forEach((st) => {
      mapCtx.fillRect((st.x - px) * scale - 3, (st.z - pz) * scale - 3, 6, 6);
    });

    mapCtx.fillStyle = '#fb923c';
    world.trains.forEach((tr) => {
      mapCtx.beginPath(); mapCtx.arc((tr.mesh.position.x - px) * scale, (tr.mesh.position.z - pz) * scale, 3.5, 0, Math.PI * 2); mapCtx.fill();
    });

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

    mapCtx.fillStyle = '#00ff44';
    mapCtx.beginPath();
    mapCtx.moveTo(cx, cy - 7);
    mapCtx.lineTo(cx - 5, cy + 6);
    mapCtx.lineTo(cx + 5, cy + 6);
    mapCtx.closePath();
    mapCtx.fill();
  }

  // UI Modals & Region Map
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
    if (playerData.money < cost) { showToast('⚠️ Saldo kurang! Tarik penumpang dulu.'); return; }
    playerData.money -= cost;
    playerData.engineLevel += 1;
    savePlayer();
    populateGarage();
    window.OjolAudio.playCash();
    showToast(`🔧 Mesin Honda BeAT 2026 naik ke Lv.${playerData.engineLevel}!`);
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

  // Live 4-Tier Ultra HD Max Graphics Switcher
  const GRAPHICS_CFG = {
    lite:    { dpr: 1.05, shadows: false, shadowSize: 512,  exp: 1.04 },
    high:    { dpr: 1.55, shadows: true,  shadowSize: 1536, exp: 1.10 },
    ultra:   { dpr: 2.0,  shadows: true,  shadowSize: 2048, exp: 1.14 },
    ultrahd: { dpr: 2.35, shadows: true,  shadowSize: 2048, exp: 1.18 }
  };

  document.querySelectorAll('#graphics-presets .preset-btn').forEach((btn) => {
    if (btn.dataset.tier === deviceProfile.tier) btn.classList.add('active');
    btn.addEventListener('click', () => {
      const t = btn.dataset.tier;
      const cfg = GRAPHICS_CFG[t] || GRAPHICS_CFG.ultra;
      deviceProfile.tier = t;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg.dpr));
      renderer.toneMappingExposure = cfg.exp;
      renderer.shadowMap.enabled = cfg.shadows;
      if (world.sunLight) {
        world.sunLight.castShadow = cfg.shadows;
        if (cfg.shadows && world.sunLight.shadow.mapSize.x !== cfg.shadowSize) {
          world.sunLight.shadow.mapSize.set(cfg.shadowSize, cfg.shadowSize);
          if (world.sunLight.shadow.map) { world.sunLight.shadow.map.dispose(); world.sunLight.shadow.map = null; }
        }
      }
      document.querySelectorAll('#graphics-presets .preset-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      showToast(`✨ Grafis diatur ke mode ${t.toUpperCase()}`);
    });
  });

  document.querySelectorAll('#time-presets .preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      world.setTimeOfDay(parseFloat(btn.dataset.hour));
      showToast(`🕒 Waktu diubah ke ${btn.textContent}`);
    });
  });

  document.getElementById('btn-map').addEventListener('click', () => mapModal.classList.remove('hidden'));
  document.getElementById('btn-open-map').addEventListener('click', () => mapModal.classList.remove('hidden'));
  document.getElementById('btn-garage').addEventListener('click', () => { populateGarage(); garageModal.classList.remove('hidden'); });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => document.getElementById(btn.dataset.close).classList.add('hidden'));
  });

  document.getElementById('btn-weather').addEventListener('click', () => {
    const w = world.cycleWeather();
    const labels = {
      sunny: '☀️ Cerah Ultra HD',
      cloudy: '⛅ Berawan',
      rain: '🌧️ Hujan + Percikan Ban & Payung Warga',
      storm: '⛈️ Badai Petir + Genangan Reflektif'
    };
    showToast(`Cuaca: ${labels[w] || w}`);
  });

  document.getElementById('btn-camera').addEventListener('click', () => {
    phys.camMode = (phys.camMode + 1) % 3;
    const names = ['Kamera Belakang (TPS)', 'Kamera Helm Gojek (POV)', 'Kamera Sinematik'];
    showToast(`🎥 ${names[phys.camMode]}`);
  });

  const btnMusic = document.getElementById('btn-music');
  const btnBgmModal = document.getElementById('toggle-bgm-btn');
  const btnPickBgm = document.getElementById('btn-pick-bgm');
  const bgmFileInput = document.getElementById('bgm-file-input');
  const bgmTrackLabel = document.getElementById('bgm-track-label');

  window.OjolAudio.onTrackChange = (name, hasFile) => {
    if (bgmTrackLabel) {
      bgmTrackLabel.textContent = hasFile
        ? `🎵 Diputar: ${name}`
        : '🌿 Ambience Alami (Bukan AI • Pilih MP3 dari HP)';
    }
    btnMusic.classList.toggle('active', hasFile && window.OjolAudio.musicEnabled);
  };

  function toggleMusic() {
    if (!window.OjolAudio.bgmLoaded) {
      showToast('📂 Pilih file lagu MP3 asli dari HP kamu untuk backsound!');
      if (bgmFileInput) bgmFileInput.click();
      return;
    }
    const next = !window.OjolAudio.musicEnabled;
    window.OjolAudio.setMusicEnabled(next);
    btnMusic.classList.toggle('active', next);
    btnBgmModal.classList.toggle('active', next);
    btnBgmModal.textContent = next ? '🎵 Backsound: ON' : '🔇 Backsound: OFF';
  }
  btnMusic.addEventListener('click', toggleMusic);
  btnBgmModal.addEventListener('click', toggleMusic);

  if (btnPickBgm && bgmFileInput) {
    btnPickBgm.addEventListener('click', () => bgmFileInput.click());
    bgmFileInput.addEventListener('change', (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      window.OjolAudio.init();
      window.OjolAudio.loadCustomBacksoundFile(file);
      btnMusic.classList.add('active');
      btnBgmModal.classList.add('active');
      btnBgmModal.textContent = '🎵 Backsound: ON';
      showToast(`🎵 Memutar backsound asli: ${file.name}`);
      bgmFileInput.value = '';
    });
  }

  const btnSharpModal = document.getElementById('toggle-sharpness-btn');
  if (btnSharpModal) {
    let sharpOn = true;
    btnSharpModal.addEventListener('click', () => {
      sharpOn = !sharpOn;
      canvas.classList.toggle('hd-sharp', sharpOn);
      btnSharpModal.classList.toggle('active', sharpOn);
      btnSharpModal.textContent = sharpOn ? '✨ Ketajaman HD: ON' : '✨ Ketajaman HD: OFF';
      showToast(sharpOn ? '✨ Mode Ketajaman HD & Kontras Realistis Aktif!' : 'Mode Warna Standar Aktif');
    });
  }

  const btnTtsModal = document.getElementById('toggle-tts-btn');
  btnTtsModal.addEventListener('click', () => {
    const next = !window.OjolAudio.ttsEnabled;
    window.OjolAudio.setTtsEnabled(next);
    btnTtsModal.classList.toggle('active', next);
    btnTtsModal.textContent = next ? '📢 Suara Stasiun: ON' : '🔇 Suara Stasiun: OFF';
  });

  window.onAppPause = () => window.OjolAudio.setPaused(true);
  window.onAppResume = () => window.OjolAudio.setPaused(false);
  window.onAndroidBack = () => {
    if (!mapModal.classList.contains('hidden')) mapModal.classList.add('hidden');
    else if (!garageModal.classList.contains('hidden')) garageModal.classList.add('hidden');
    else showToast('Tekan tombol Home untuk keluar atau lanjut narik!');
  };

  document.getElementById('btn-start-game').addEventListener('click', () => {
    document.getElementById('splash-screen').classList.add('hidden');
    window.OjolAudio.init();
    phys.isRunning = true;
    showToast('🏍️ Selamat narik! Ojol Vir 3D Ultra HD siap meluncur!');
    window.OjolAudio.announce('Selamat datang di Ojol Vir 3D Ultra HD Nusantara. Hati-hati di jalan.');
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
      const maxSpeed = 24 + (playerData.engineLevel - 1) * 3.5 + (input.boost ? 7.5 : 0);
      const accel = 11.5 + playerData.engineLevel * 1.4 + (input.boost ? 5.5 : 0);
      const rainGrip = 1 - world.state.rainLevel * 0.18;

      if (input.gas && playerData.fuel > 0.5) {
        phys.speed += accel * dt;
        playerData.fuel = Math.max(0, playerData.fuel - dt * (input.boost ? 0.32 : 0.12));
      } else if (input.brake) {
        if (phys.speed > 0.5) phys.speed -= 24 * rainGrip * dt;
        else phys.speed -= 6.5 * dt;
      } else {
        phys.speed *= Math.pow(0.28, dt);
        if (Math.abs(phys.speed) < 0.08) phys.speed = 0;
      }
      phys.speed = Math.max(-5.5, Math.min(maxSpeed, phys.speed));

      const steerDir = (input.left ? 1 : 0) - (input.right ? 1 : 0);
      phys.steer += (steerDir - phys.steer) * Math.min(1, dt * 10);
      const speedFactor = Math.min(1, Math.abs(phys.speed) / 4.5);
      const turnRate = 2.05 * rainGrip * (phys.speed >= 0 ? 1 : -1);
      phys.heading += phys.steer * turnRate * speedFactor * dt;

      bike.group.position.x += Math.sin(phys.heading) * phys.speed * dt;
      bike.group.position.z += Math.cos(phys.heading) * phys.speed * dt;
      bike.group.position.x = Math.max(-1720, Math.min(1720, bike.group.position.x));
      bike.group.position.z = Math.max(-1720, Math.min(1720, bike.group.position.z));
      bike.group.rotation.y = phys.heading;

      // Closed Railway Crossing Gate (Palang Pintu Kereta Api) Physical Stop Barrier for Player!
      if (world.crossings) {
        for (let c = 0; c < world.crossings.length; c++) {
          const cr = world.crossings[c];
          if (!cr.closed) continue;
          if (cr.railAxis === 'z') {
            // KRL N-S crossing an E-W road at x = 32, z = cr.z
            if (Math.abs(bike.group.position.z - cr.z) < 10.5) {
              const dxGate = bike.group.position.x - cr.x;
              if (Math.abs(dxGate) < 11.4 && Math.abs(dxGate) > 7.2) {
                bike.group.position.x = cr.x + (dxGate >= 0 ? 11.45 : -11.45);
                phys.speed *= 0.08;
                if (!phys.lastGateWarn || (elapsed - phys.lastGateWarn) > 3.2) {
                  phys.lastGateWarn = elapsed;
                  showToast('🚧 Palang Pintu Kereta Tertutup! Tunggu KRL melintas...');
                  vibrate(45);
                }
              }
            }
          } else {
            // PT KAI E-W crossing a N-S road at z = 328, x = cr.x
            if (Math.abs(bike.group.position.x - cr.x) < 10.5) {
              const dzGate = bike.group.position.z - cr.z;
              if (Math.abs(dzGate) < 11.4 && Math.abs(dzGate) > 7.2) {
                bike.group.position.z = cr.z + (dzGate >= 0 ? 11.45 : -11.45);
                phys.speed *= 0.08;
                if (!phys.lastGateWarn || (elapsed - phys.lastGateWarn) > 3.2) {
                  phys.lastGateWarn = elapsed;
                  showToast('🚧 Palang Pintu Kereta Tertutup! Tunggu PT KAI melintas...');
                  vibrate(45);
                }
              }
            }
          }
        }
      }

      // Collisions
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
            if (Math.abs(phys.speed) > 6) { window.OjolAudio.playCrash(); vibrate(70); }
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
          if (Math.abs(phys.speed) > 5) { window.OjolAudio.playCrash(); vibrate(60); }
          phys.speed *= 0.2;
        }
      }

      // Motorcycle body lean, pitch, wheel spin & brake glow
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
      bike.brakeLightMat.emissiveIntensity = input.brake ? 3.2 : 0.7;
      if (bike.tailGlow) bike.tailGlow.material.opacity = input.brake ? 0.95 : 0.45;

      // Animate 14-Joint Realistic Gojek Driver (with throttle wrist twist!)
      const speedKmh = Math.abs(phys.speed * 3.6);
      window.OjolVehicles.animateDriver(bike.driverRig, dt, elapsed, speedKmh, phys.steer, phys.lean, input.gas);

      // Update Tire Water Splash Spray when riding in rain!
      tireSplash.update(dt, bike.group.position, phys.heading, phys.speed, world.state.rainLevel, phys.steer);

      window.OjolAudio.updateEngine(speedKmh, input.gas, input.brake);
      updateOrders(dt, elapsed);

      currentPitStop = world.getNearestPitStop(bike.group.position.x, bike.group.position.z);
      if (currentPitStop && speedKmh < 18) {
        pitstopPrompt.classList.remove('hidden');
        pitstopBtn.textContent = currentPitStop.type === 'spbu'
          ? `⛽ ${currentPitStop.name} — Isi Bensin (Rp 15.000)`
          : ((currentPitStop.type === 'indomaret' || currentPitStop.type === 'alfamart')
            ? `🏪 ${currentPitStop.name} — Beli Minum & Snack (Rp 8.000)`
            : `🍛 ${currentPitStop.name} — Makan Stamina (Rp 10.000)`);
      } else {
        pitstopPrompt.classList.add('hidden');
      }
    }

    // Update Ultra HD World
    const env = world.update(dt, elapsed, bike.group.position, window.OjolAudio);
    const lightsOn = env.isNight || world.state.rainLevel > 0.3;
    bike.headlightSpot.intensity = lightsOn ? 4.4 : 0.0;
    if (bike.headGlows) {
      for (let i = 0; i < bike.headGlows.length; i++) {
        bike.headGlows[i].material.opacity = lightsOn ? 0.9 : 0.32;
      }
    }

    // Dynamic Camera Follow + Cinematic Speed FOV
    const sinH = Math.sin(phys.heading);
    const cosH = Math.cos(phys.heading);
    if (phys.camMode === 0) {
      const dist = 5.3 + Math.min(1.6, Math.abs(phys.speed) * 0.06);
      camTargetPos.set(bike.group.position.x - sinH * dist, 2.50, bike.group.position.z - cosH * dist);
      camLookAt.set(bike.group.position.x + sinH * 6, 1.35, bike.group.position.z + cosH * 6);
    } else if (phys.camMode === 1) {
      camTargetPos.set(bike.group.position.x + sinH * 0.12, 1.56, bike.group.position.z + cosH * 0.12);
      camLookAt.set(bike.group.position.x + sinH * 15, 1.38, bike.group.position.z + cosH * 15);
    } else {
      camTargetPos.set(bike.group.position.x - sinH * 3.8 + cosH * 1.4, 1.55, bike.group.position.z - cosH * 3.8 - sinH * 1.4);
      camLookAt.set(bike.group.position.x + sinH * 4, 1.15, bike.group.position.z + cosH * 4);
    }

    camera.position.lerp(camTargetPos, phys.camMode === 1 ? 0.65 : Math.min(1, dt * 8.5));
    camera.lookAt(camLookAt);

    const targetFov = 60 + Math.min(11, Math.abs(phys.speed) * 0.35) + (input.boost ? 4 : 0);
    if (Math.abs(targetFov - camera.fov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
      camera.updateProjectionMatrix();
    }

    // Throttled 10Hz HUD updates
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

  // Signal Splash Screen that 3D Ultra HD Engine is 100% loaded & ready!
  const startBtn = document.getElementById('btn-start-game');
  if (startBtn) {
    startBtn.disabled = false;
    startBtn.textContent = 'MULAI NARIK ULTRA HD';
  }
  if (splashInfo) {
    splashInfo.textContent = `✅ 3D Engine Siap • ${deviceProfile.model || 'Android'} (${deviceProfile.tier.toUpperCase()})`;
  }

  requestAnimationFrame(tick);
})();
