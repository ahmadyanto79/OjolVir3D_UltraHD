(function () {
  function setTexSRGB(tex) {
    if (!tex) return;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    } else if (THREE.sRGBEncoding !== undefined) {
      tex.encoding = THREE.sRGBEncoding;
    }
  }

  function setRendererSRGB(renderer) {
    if (!renderer) return;
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if (THREE.sRGBEncoding !== undefined) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }
  }

  function makeCanvasTex(w, h, drawFn, opts) {
    const o = opts || {};
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    if (!o.linear) setTexSRGB(tex);
    tex.wrapS = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    if (o.repeatX && o.repeatY) tex.repeat.set(o.repeatX, o.repeatY);
    tex.anisotropy = o.anisotropy || 8;
    tex.needsUpdate = true;
    return tex;
  }

  let _pbrCache = null;

  function getUltraPBRTextures() {
    if (_pbrCache) return _pbrCache;

    // 1. ULTRA HD 1024x1024 INDONESIAN ASPHALT (Albedo + Bump + Puddle Roughness Map)
    const asphaltAlbedo = makeCanvasTex(1024, 1024, (ctx, w, h) => {
      ctx.fillStyle = '#1e2126';
      ctx.fillRect(0, 0, w, h);

      // Subtle darker rubber tire-wear tracks in both lanes
      const trackGrad = ctx.createLinearGradient(0, 0, w, 0);
      trackGrad.addColorStop(0.0, 'rgba(0,0,0,0.22)');
      trackGrad.addColorStop(0.18, 'rgba(10,12,15,0.34)');
      trackGrad.addColorStop(0.32, 'rgba(35,38,44,0.0)');
      trackGrad.addColorStop(0.5, 'rgba(0,0,0,0.08)');
      trackGrad.addColorStop(0.68, 'rgba(35,38,44,0.0)');
      trackGrad.addColorStop(0.82, 'rgba(10,12,15,0.34)');
      trackGrad.addColorStop(1.0, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = trackGrad;
      ctx.fillRect(0, 0, w, h);

      // Fine mineral aggregate stone noise
      for (let i = 0; i < 24000; i++) {
        const v = 22 + Math.floor(Math.random() * 38);
        ctx.fillStyle = `rgb(${v},${v},${v + 3})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      // Subtle weathered tar micro-cracks
      ctx.strokeStyle = 'rgba(10,10,12,0.45)';
      ctx.lineWidth = 1.5;
      for (let c = 0; c < 14; c++) {
        let cx = Math.random() * w;
        let cy = Math.random() * h;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        for (let s = 0; s < 6; s++) {
          cx += (Math.random() - 0.5) * 44;
          cy += Math.random() * 36;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }

      // Crisp white edge shoulder lines
      ctx.fillStyle = '#edf2f7';
      ctx.fillRect(28, 0, 18, h);
      ctx.fillRect(w - 46, 0, 18, h);

      // Authentic Indonesian double-accent yellow dashed center markings
      ctx.fillStyle = '#facc15';
      for (let y = 24; y < h; y += 170) {
        ctx.fillRect(w / 2 - 10, y, 20, 96);
      }
    });

    const asphaltBump = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 26000; i++) {
        const v = 60 + Math.floor(Math.random() * 140);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
    }, { linear: true });

    const asphaltRoughness = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#cfcfcf';
      ctx.fillRect(0, 0, w, h);
      // Organic wet puddle patches (darker = glossier mirror reflection when rain hits!)
      for (let p = 0; p < 18; p++) {
        const px = Math.random() * w;
        const py = Math.random() * h;
        const rad = 26 + Math.random() * 72;
        const g = ctx.createRadialGradient(px, py, 4, px, py, rad);
        g.addColorStop(0, 'rgba(28,28,28,0.88)');
        g.addColorStop(0.7, 'rgba(70,70,70,0.45)');
        g.addColorStop(1, 'rgba(205,205,205,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }, { linear: true });

    // 2. INDONESIAN SIDEWALK & KANSTIN (Red-White / Black-White Curb + Tactile Yellow)
    const sidewalkAlbedo = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#9aa1a8';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 6000; i++) {
        const v = 135 + Math.floor(Math.random() * 34);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      ctx.strokeStyle = '#6c757d';
      ctx.lineWidth = 4;
      for (let x = 0; x <= w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y <= h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      // Yellow tactile guiding tiles
      ctx.fillStyle = '#eab308';
      ctx.fillRect(w * 0.44, 0, w * 0.14, h);
      ctx.fillStyle = '#ca8a04';
      for (let y = 8; y < h; y += 16) {
        ctx.fillRect(w * 0.46, y, w * 0.03, 10);
        ctx.fillRect(w * 0.52, y, w * 0.03, 10);
      }
      // Black & white Indonesian curb strip (kanstin) along road edges
      for (let y = 0; y < h; y += 128) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, y, 22, 64);
        ctx.fillRect(w - 22, y, 22, 64);
        ctx.fillStyle = '#18181b';
        ctx.fillRect(0, y + 64, 22, 64);
        ctx.fillRect(w - 22, y + 64, 22, 64);
      }
    });

    const sidewalkBump = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#999999';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#303030';
      ctx.lineWidth = 3;
      for (let x = 0; x <= w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y <= h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    }, { linear: true });

    // 3. TROPICAL GRASS & TERRAIN
    const grassAlbedo = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#26532c';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 16000; i++) {
        const g = 65 + Math.floor(Math.random() * 68);
        const r = 24 + Math.floor(Math.random() * 34);
        const b = 22 + Math.floor(Math.random() * 24);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 3, 5);
      }
    }, { repeatX: 75, repeatY: 75 });

    const grassBump = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 12000; i++) {
        const v = 50 + Math.floor(Math.random() * 160);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 3);
      }
    }, { linear: true, repeatX: 75, repeatY: 75 });

    // 4. ULTRA HD SKYSCRAPER CURTAIN WALL (Albedo + Roughness + Night Emissive Map)
    const winGrid = [];
    for (let r = 0; r < 16; r++) {
      winGrid[r] = [];
      for (let c = 0; c < 8; c++) {
        winGrid[r][c] = Math.random();
      }
    }

    const buildingGlass = makeCanvasTex(512, 1024, (ctx, w, h) => {
      ctx.fillStyle = '#182433';
      ctx.fillRect(0, 0, w, h);
      const cw = w / 8;
      const ch = h / 16;
      for (let r = 0; r < 16; r++) {
        // Horizontal architectural floor slab
        ctx.fillStyle = '#2d3b4e';
        ctx.fillRect(0, r * ch, w, 10);
        for (let c = 0; c < 8; c++) {
          const rnd = winGrid[r][c];
          const gx = c * cw + 6;
          const gy = r * ch + 12;
          const gw = cw - 12;
          const gh = ch - 16;
          const grad = ctx.createLinearGradient(gx, gy, gx, gy + gh);
          if (rnd > 0.55) {
            grad.addColorStop(0, '#5fb0db');
            grad.addColorStop(0.5, '#3b7ea3');
            grad.addColorStop(1, '#1d3e56');
          } else {
            grad.addColorStop(0, '#2a4760');
            grad.addColorStop(1, '#132230');
          }
          ctx.fillStyle = grad;
          ctx.fillRect(gx, gy, gw, gh);
        }
      }
    });

    const buildingGlassEmissive = makeCanvasTex(512, 1024, (ctx, w, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      const cw = w / 8;
      const ch = h / 16;
      for (let r = 0; r < 16; r++) {
        for (let c = 0; c < 8; c++) {
          const rnd = winGrid[r][c];
          if (rnd > 0.42) {
            ctx.fillStyle = rnd > 0.78 ? '#ffd98e' : (rnd > 0.6 ? '#b8e6ff' : '#ffe8b8');
            ctx.fillRect(c * cw + 8, r * ch + 14, cw - 16, ch - 20);
          }
        }
      }
    });

    const buildingGlassRough = makeCanvasTex(256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#c8c8c8'; // matte concrete frame
      ctx.fillRect(0, 0, w, h);
      const cw = w / 8;
      const ch = h / 16;
      ctx.fillStyle = '#181818'; // glossy mirror glass panes
      for (let r = 0; r < 16; r++) {
        for (let c = 0; c < 8; c++) {
          ctx.fillRect(c * cw + 3, r * ch + 6, cw - 6, ch - 8);
        }
      }
    }, { linear: true });

    // 5. INDONESIAN RUKO / APARTMENT FACADE (Albedo + Night Emissive)
    const rukoGrid = [];
    for (let r = 0; r < 6; r++) {
      rukoGrid[r] = [];
      for (let c = 0; c < 6; c++) rukoGrid[r][c] = Math.random();
    }

    const buildingWarm = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#dcd0c0';
      ctx.fillRect(0, 0, w, h);
      // Subtle plaster texture
      for (let i = 0; i < 4000; i++) {
        const v = 195 + Math.floor(Math.random() * 28);
        ctx.fillStyle = `rgb(${v},${v - 8},${v - 16})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
      }
      const cw = w / 6;
      const ch = h / 6;
      for (let r = 0; r < 6; r++) {
        ctx.fillStyle = '#b4a594';
        ctx.fillRect(0, r * ch + ch - 8, w, 8);
        for (let c = 0; c < 6; c++) {
          ctx.fillStyle = '#253545';
          ctx.fillRect(c * cw + 14, r * ch + 14, cw - 28, ch - 30);
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 3;
          ctx.strokeRect(c * cw + 14, r * ch + 14, cw - 28, ch - 30);
        }
      }
    });

    const buildingWarmEmissive = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      const cw = w / 6;
      const ch = h / 6;
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          if (rukoGrid[r][c] > 0.45) {
            ctx.fillStyle = '#ffcf7d';
            ctx.fillRect(c * cw + 8, r * ch + 8, cw - 16, ch - 16);
          }
        }
      }
    });

    // 6. ULTRA HD KRL COMMUTER & PT KAI LIVERIES + NIGHT WINDOW EMISSIVE
    const krlSide = makeCanvasTex(1024, 256, (ctx, w, h) => {
      const metalGrad = ctx.createLinearGradient(0, 0, 0, h);
      metalGrad.addColorStop(0, '#f1f5f9');
      metalGrad.addColorStop(0.5, '#cbd5e1');
      metalGrad.addColorStop(1, '#94a3b8');
      ctx.fillStyle = metalGrad;
      ctx.fillRect(0, 0, w, h);

      // Authentic KAI Commuter Red & Yellow Livery Stripes
      ctx.fillStyle = '#c81018';
      ctx.fillRect(0, h * 0.62, w, h * 0.22);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, h * 0.54, w, h * 0.08);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(0, h * 0.84, w, h * 0.06);

      // Panoramic dark tinted windows
      for (let x = 28; x < w - 36; x += 124) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x, 42, 88, 76);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, 42, 88, 76);
      }
      // Sliding automatic doors
      [204, 520, 824].forEach((dx) => {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(dx, 28, 56, h - 40);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(dx + 8, 44, 18, 72);
        ctx.fillRect(dx + 30, 44, 18, 72);
      });
    });

    const kaiSide = makeCanvasTex(1024, 256, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.6, '#e2e8f0');
      grad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // PT KAI Eksekutif Orange & Navy Livery
      ctx.fillStyle = '#f97316';
      ctx.fillRect(0, h * 0.65, w, h * 0.14);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(0, h * 0.79, w, h * 0.14);
      for (let x = 36; x < w - 48; x += 108) {
        ctx.fillStyle = '#142136';
        ctx.fillRect(x, 42, 74, 72);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, 42, 74, 72);
      }
    });

    const trainWindowEmissive = makeCanvasTex(512, 128, (ctx, w, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffe5a3';
      for (let x = 16; x < w - 20; x += 62) {
        ctx.fillRect(x + 2, 22, 40, 34);
      }
    });

    // 7. ULTRA HD 512x512 GOJEK JACKET + FABRIC STITCHING BUMP + LICENSE PLATE
    const gojekJacket = makeCanvasTex(512, 512, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#00b532');
      grad.addColorStop(0.6, '#009628');
      grad.addColorStop(1, '#007a20');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle nylon cordura weave noise
      for (let i = 0; i < 6500; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }

      // Black ballistic shoulder yoke & lower hem
      ctx.fillStyle = '#121614';
      ctx.fillRect(0, 0, w, 122);
      ctx.fillRect(0, h - 72, w, 72);

      // High-visibility silver reflective safety piping
      ctx.fillStyle = '#ecfdf5';
      ctx.fillRect(0, 126, w, 24);
      ctx.fillStyle = '#bbf7d0';
      ctx.fillRect(0, 154, w, 8);

      // Center jacket seam & zipper detail
      ctx.fillStyle = '#0b0f0d';
      ctx.fillRect(w / 2 - 4, 0, 8, h);

      // Iconic crisp white Ojol circular emblem on back
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(w / 2, 304, 72, Math.PI * 0.82, Math.PI * 2.18);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w / 2, 304, 24, 0, Math.PI * 2);
      ctx.fill();
    });

    const jacketBump = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? '#969696' : '#6c6c6c';
        ctx.fillRect(0, y, w, 2);
      }
    }, { linear: true });

    const plateTex = makeCanvasTex(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 48px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('B 2026 VIR', w / 2, 72);
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('08 • 31', w / 2, 108);
    }, { clamp: true });

    // 8. ADDITIVE SOFT BLOOM GLOW SPRITE TEXTURE
    const glowSprite = makeCanvasTex(128, 128, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
      g.addColorStop(0.25, 'rgba(255,255,255,0.65)');
      g.addColorStop(0.55, 'rgba(255,255,255,0.18)');
      g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }, { clamp: true });

    // 9. V4 ULTRA REALISTIC PBR TEXTURES (Anti-8-bit & Anti-Blur)
    // Sharp sidewalk UV tiling per ~5.6m segment (matches rotated E-W & N-S sidewalk segments)
    sidewalkAlbedo.repeat.set(1, 58);
    sidewalkBump.repeat.set(1, 58);

    // 9a. Fine Veined Italian/Indonesian Marble (Monas, Gedung Sate, Tugu, Plazas)
    const marbleAlbedo = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#f2f4f7';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 4000; i++) {
        const v = 232 + Math.floor(Math.random() * 18);
        ctx.fillStyle = `rgb(${v},${v},${v - 2})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      for (let i = 0; i < 42; i++) {
        ctx.strokeStyle = `rgba(148,163,184,${0.08 + Math.random() * 0.14})`;
        ctx.lineWidth = 1 + Math.random() * 2.2;
        ctx.beginPath();
        let x = Math.random() * w, y = 0;
        ctx.moveTo(x, y);
        for (let s = 0; s < 8; s++) {
          x += (Math.random() - 0.5) * 58;
          y += h / 8;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(100,116,139,0.24)';
      ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      for (let x = 0; x < w; x += 128) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    }, { repeatX: 2, repeatY: 6 });

    const marbleBump = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#929292';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#404040';
      ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      for (let x = 0; x < w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    }, { linear: true, repeatX: 2, repeatY: 6 });

    // 9b. Indonesian Clay Roof Tiles (Genteng Tanah Liat + Bump)
    const roofTileAlbedo = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#8b3419';
      ctx.fillRect(0, 0, w, h);
      const rows = 14, cols = 10;
      const rw = w / cols, rh = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * rw, y = r * rh;
          const shade = (Math.random() - 0.5) * 20;
          const g = ctx.createLinearGradient(x, y, x + rw, y + rh);
          g.addColorStop(0, `rgb(${Math.round(170 + shade)},${Math.round(74 + shade * 0.5)},${Math.round(38 + shade * 0.3)})`);
          g.addColorStop(0.55, `rgb(${Math.round(134 + shade)},${Math.round(50 + shade * 0.4)},${Math.round(24 + shade * 0.2)})`);
          g.addColorStop(1, '#581e0e');
          ctx.fillStyle = g;
          ctx.fillRect(x + 1, y + 1, rw - 2, rh - 2);
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(x, y + rh - 3, rw, 3);
        }
      }
    }, { repeatX: 3, repeatY: 3 });

    const roofTileBump = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#707070';
      ctx.fillRect(0, 0, w, h);
      const rows = 14, cols = 10;
      const rw = w / cols, rh = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const g = ctx.createLinearGradient(c * rw, 0, (c + 1) * rw, 0);
          g.addColorStop(0, '#2e2e2e');
          g.addColorStop(0.5, '#eaeaea');
          g.addColorStop(1, '#2e2e2e');
          ctx.fillStyle = g;
          ctx.fillRect(c * rw, r * rh, rw, rh - 2);
        }
      }
    }, { linear: true, repeatX: 3, repeatY: 3 });

    // 9c. Realistic Indonesian House / Tropical Plaster Wall (Windows, Roster, Plinth)
    const houseWall = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#ebe4d8';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 6000; i++) {
        const v = 216 + Math.floor(Math.random() * 24);
        ctx.fillStyle = `rgb(${v},${v - 5},${v - 13})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      // Natural stone lower plinth
      ctx.fillStyle = '#7c7b77';
      ctx.fillRect(0, h - 72, w, 72);
      ctx.strokeStyle = '#5c5b58';
      ctx.lineWidth = 2;
      for (let y = h - 72; y < h; y += 24) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      // Subtle floor molding line
      ctx.fillStyle = '#d1c7b7';
      ctx.fillRect(0, h * 0.48, w, 12);

      // 2 realistic glass windows per floor with wooden frames & curtains
      [76, 306].forEach((wx) => {
        [62, 286].forEach((wy) => {
          ctx.fillStyle = '#5c3a21';
          ctx.fillRect(wx - 6, wy - 6, 132, 138);
          const wg = ctx.createLinearGradient(wx, wy, wx, wy + 126);
          wg.addColorStop(0, '#38546e');
          wg.addColorStop(0.5, '#1e3246');
          wg.addColorStop(1, '#13202d');
          ctx.fillStyle = wg;
          ctx.fillRect(wx, wy, 120, 126);
          // Window mullions & glass specular sheen
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.beginPath();
          ctx.moveTo(wx + 8, wy + 8); ctx.lineTo(wx + 55, wy + 8); ctx.lineTo(wx + 14, wy + 90);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#5c3a21';
          ctx.fillRect(wx + 57, wy, 6, 126);
          ctx.fillRect(wx, wy + 30, 120, 5);
        });
      });
    });

    const houseWallEmissive = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffd78c';
      [38, 153].forEach((wx) => {
        [31, 143].forEach((wy) => {
          ctx.fillRect(wx + 2, wy + 2, 56, 58);
        });
      });
    });

    // 9d. Tropical Tree Bark (Albedo + Bump)
    const barkAlbedo = makeCanvasTex(256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#4a3525';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 480; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const v = 40 + Math.floor(Math.random() * 44);
        ctx.fillStyle = `rgb(${v + 26},${v + 11},${v - 4})`;
        ctx.fillRect(x, y, 2 + Math.random() * 5, 16 + Math.random() * 48);
      }
    }, { repeatX: 1, repeatY: 2 });

    const barkBump = makeCanvasTex(256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 460; i++) {
        const v = 35 + Math.floor(Math.random() * 185);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 3, 20 + Math.random() * 44);
      }
    }, { linear: true, repeatX: 1, repeatY: 2 });

    // 9e. Organic Tropical Foliage Texture (Crisp layered leaves, zero 8-bit blocks)
    const foliageAlbedo = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#1b4320';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1100; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const ang = Math.random() * Math.PI * 2;
        const rx = 9 + Math.random() * 14;
        const ry = 3.5 + Math.random() * 5.5;
        const g = 72 + Math.floor(Math.random() * 94);
        const r = 22 + Math.floor(Math.random() * 44);
        const b = 18 + Math.floor(Math.random() * 26);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });

    // 9f. Realistic Jakarta Intersection Asphalt (Zebra Crossings + Stop Lines + Yellow Box)
    const intersectionAlbedo = makeCanvasTex(1024, 1024, (ctx, w, h) => {
      ctx.fillStyle = '#1e2126';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 18000; i++) {
        const v = 24 + Math.floor(Math.random() * 34);
        ctx.fillStyle = `rgb(${v},${v},${v + 3})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      // Yellow Box Junction
      ctx.strokeStyle = 'rgba(250,204,21,0.72)';
      ctx.lineWidth = 10;
      ctx.strokeRect(268, 268, 488, 488);
      ctx.beginPath();
      ctx.moveTo(268, 268); ctx.lineTo(756, 756);
      ctx.moveTo(756, 268); ctx.lineTo(268, 756);
      ctx.stroke();

      // Crisp 4-way Zebra Crossings
      ctx.fillStyle = '#edf2f7';
      for (let i = 0; i < 9; i++) {
        const p = 192 + i * 74;
        ctx.fillRect(p, 48, 38, 126);
        ctx.fillRect(p, h - 174, 38, 126);
        ctx.fillRect(48, p, 126, 38);
        ctx.fillRect(w - 174, p, 126, 38);
      }
      // Stop bars
      ctx.fillRect(184, 18, 656, 14);
      ctx.fillRect(184, h - 32, 656, 14);
      ctx.fillRect(18, 184, 14, 656);
      ctx.fillRect(w - 32, 184, 14, 656);
    }, { clamp: true });

    _pbrCache = {
      asphalt: asphaltAlbedo,
      asphaltBump,
      asphaltRoughness,
      sidewalk: sidewalkAlbedo,
      sidewalkBump,
      grass: grassAlbedo,
      grassBump,
      buildingGlass,
      buildingGlassEmissive,
      buildingGlassRough,
      buildingWarm,
      buildingWarmEmissive,
      houseWall,
      houseWallEmissive,
      marble: marbleAlbedo,
      marbleBump,
      roofTile: roofTileAlbedo,
      roofTileBump,
      bark: barkAlbedo,
      barkBump,
      foliage: foliageAlbedo,
      intersection: intersectionAlbedo,
      krlSide,
      kaiSide,
      trainWindowEmissive,
      gojekJacket,
      jacketBump,
      plateTex,
      glowSprite
    };
    return _pbrCache;
  }

  function createGlowSprite(colorHex, size, opacity) {
    const tex = getUltraPBRTextures().glowSprite;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: colorHex,
      transparent: true,
      opacity: opacity !== undefined ? opacity : 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(size, size, 1);
    return sp;
  }

  // Dynamic Procedural IBL Environment Map for Photorealistic Reflections (PMREM)
  function createIBLManager(renderer, scene) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();

    const envMaps = {};

    function bakePreset(key, topHex, horizonHex, groundHex, sunHex, sunY) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d');

      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, topHex);
      grad.addColorStop(0.46, horizonHex);
      grad.addColorStop(0.51, groundHex);
      grad.addColorStop(1.0, '#0a0f12');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);

      // Sun / Moon bright specular lobe for realistic car-paint & visor highlights
      const sg = ctx.createRadialGradient(256, sunY, 4, 256, sunY, 64);
      sg.addColorStop(0.0, sunHex);
      sg.addColorStop(0.35, sunHex + '88');
      sg.addColorStop(1.0, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, 512, 256);

      // City skyline neon bounce at horizon for night reflections
      if (key === 'night') {
        for (let i = 0; i < 48; i++) {
          ctx.fillStyle = i % 3 === 0 ? '#ffd16688' : (i % 2 === 0 ? '#38bdf877' : '#22c55e66');
          ctx.fillRect(i * 11, 118 + (i % 5) * 2, 6, 12);
        }
      }

      const eqTex = new THREE.CanvasTexture(c);
      setTexSRGB(eqTex);
      eqTex.mapping = THREE.EquirectangularReflectionMapping;
      const rt = pmrem.fromEquirectangular(eqTex);
      eqTex.dispose();
      envMaps[key] = rt.texture;
    }

    bakePreset('day', '#1d6fd6', '#b8e3ff', '#3a4a3f', '#ffffff', 68);
    bakePreset('sunset', '#2b2d5c', '#ff9b54', '#2c2528', '#ffe08a', 106);
    bakePreset('night', '#040814', '#16243b', '#0b1016', '#93c5fd', 56);
    bakePreset('storm', '#2b3645', '#64748b', '#1e252b', '#cbd5e1', 84);

    let activeKey = '';
    function setPreset(key) {
      if (activeKey === key || !envMaps[key]) return;
      activeKey = key;
      scene.environment = envMaps[key];
    }

      setPreset('day');
      return { setPreset };
    } catch (e) {
      return { setPreset: function () {} };
    }
  }

  // Custom GLSL Physically-Inspired Atmospheric Sky Dome + Sun Halo + Twinkling Stars
  function createSkyDome(scene) {
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(0x1665c0) },
        uHorizonColor: { value: new THREE.Color(0x9bd7ff) },
        uBottomColor: { value: new THREE.Color(0x3a4d3f) },
        uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
        uSunColor: { value: new THREE.Color(0xfff5d6) },
        uNightAmount: { value: 0.0 },
        uTime: { value: 0.0 }
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uBottomColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uNightAmount;
        uniform float uTime;
        varying vec3 vWorldDir;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = dir.y;
          vec3 col = h >= 0.0
            ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.52))
            : mix(uHorizonColor, uBottomColor, clamp(-h * 3.5, 0.0, 1.0));

          // Mie atmospheric sun glow + crisp solar disc
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sunDot, 10.0) * 0.38 * (1.0 - uNightAmount * 0.85);
          col += uSunColor * pow(sunDot, 220.0) * 1.45 * (1.0 - uNightAmount * 0.9);

          // Starfield at night
          if (uNightAmount > 0.05 && h > 0.06) {
            vec3 starCell = floor(dir * 165.0);
            float n = hash(starCell);
            if (n > 0.992) {
              float twinkle = 0.65 + 0.35 * sin(uTime * 3.0 + n * 100.0);
              col += vec3(0.9, 0.95, 1.0) * uNightAmount * twinkle * smoothstep(0.06, 0.32, h);
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    const dome = new THREE.Mesh(new THREE.SphereGeometry(560, 32, 20), skyMat);
    scene.add(dome);

    // Volumetric 3D Fluffy Nusantara Cloud Layer
    const cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.78
    });
    const clouds = [];
    for (let i = 0; i < 24; i++) {
      const cg = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(14 + (p % 2) * 7, 1), cloudMat);
        puff.scale.set(1.8, 0.55, 1.2);
        puff.position.set((p - 1) * 15, (p % 2) * 3, (p % 3 - 1) * 7);
        cg.add(puff);
      }
      cg.position.set((Math.random() - 0.5) * 760, 125 + Math.random() * 45, (Math.random() - 0.5) * 760);
      cloudGroup.add(cg);
      clouds.push(cg);
    }
    scene.add(cloudGroup);

    return {
      dome,
      skyMat,
      cloudGroup,
      cloudMat,
      update(playerPos, sunDir, topHex, horizonHex, sunHex, nightAmount, rainLevel, dt, time) {
        dome.position.copy(playerPos);
        skyMat.uniforms.uTopColor.value.setHex(topHex);
        skyMat.uniforms.uHorizonColor.value.setHex(horizonHex);
        skyMat.uniforms.uSunColor.value.setHex(sunHex);
        skyMat.uniforms.uSunDir.value.copy(sunDir).normalize();
        skyMat.uniforms.uNightAmount.value = nightAmount;
        skyMat.uniforms.uTime.value = time;

        // Drift clouds smoothly around player
        cloudGroup.position.set(playerPos.x, 0, playerPos.z);
        cloudMat.color.setHex(rainLevel > 0.2 ? 0x526173 : (nightAmount > 0.5 ? 0x1e293b : 0xffffff));
        cloudMat.opacity = 0.65 + rainLevel * 0.28;
        for (let i = 0; i < clouds.length; i++) {
          clouds[i].position.x += dt * (4.5 + (i % 3) * 1.4);
          if (clouds[i].position.x > 380) clouds[i].position.x = -380;
        }
      }
    };
  }


  // Dynamic 3D Motorcycle Tire Water Splash & Road Mist System (Active when raining!)
  function createTireSplashSystem(scene) {
    const COUNT = 260;
    const positions = new Float32Array(COUNT * 3);
    const velocities = new Float32Array(COUNT * 3);
    const ages = new Float32Array(COUNT);
    const maxAges = new Float32Array(COUNT);

    for (let i = 0; i < COUNT; i++) {
      ages[i] = 99;
      maxAges[i] = 0.5;
      positions[i * 3 + 1] = -20;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const tex = getUltraPBRTextures().glowSprite;
    const mat = new THREE.PointsMaterial({
      map: tex,
      color: 0xdcf4ff,
      size: 0.34,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.NormalBlending
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    scene.add(points);

    let cursor = 0;

    function emitDrop(x, y, z, vx, vy, vz, life) {
      const idx = cursor;
      cursor = (cursor + 1) % COUNT;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      velocities[idx * 3] = vx;
      velocities[idx * 3 + 1] = vy;
      velocities[idx * 3 + 2] = vz;
      ages[idx] = 0;
      maxAges[idx] = life;
    }

    function update(dt, bikePos, heading, speedMs, rainLevel, steer) {
      const absSpeed = Math.abs(speedMs);
      const sinH = Math.sin(heading);
      const cosH = Math.cos(heading);
      const rightX = cosH;
      const rightZ = -sinH;

      // Emit water spray rooster-tail from rear & front Honda BeAT 2026 tires when riding on wet asphalt
      if (rainLevel > 0.12 && absSpeed > 2.2) {
        const emitCount = Math.min(10, Math.floor(absSpeed * 0.45 * (0.4 + rainLevel)));
        for (let e = 0; e < emitCount; e++) {
          const isRear = e % 3 !== 0;
          const zOff = isRear ? -0.68 : 0.66;
          const sx = bikePos.x + sinH * zOff + (Math.random() - 0.5) * 0.14;
          const sz = bikePos.z + cosH * zOff + (Math.random() - 0.5) * 0.14;
          const sideSpray = (Math.random() - 0.5) * (isRear ? 2.4 : 3.2) - steer * 1.4;
          const backSpeed = isRear ? -absSpeed * (0.38 + Math.random() * 0.32) : -absSpeed * 0.15;
          const vx = sinH * backSpeed + rightX * sideSpray;
          const vz = cosH * backSpeed + rightZ * sideSpray;
          const vy = (isRear ? 1.4 : 0.85) + Math.random() * (absSpeed * 0.11);
          emitDrop(sx, 0.12, sz, vx, vy, vz, 0.28 + Math.random() * 0.28);
        }
      }

      let activeAny = false;
      for (let i = 0; i < COUNT; i++) {
        if (ages[i] < maxAges[i]) {
          activeAny = true;
          ages[i] += dt;
          positions[i * 3] += velocities[i * 3] * dt;
          positions[i * 3 + 1] += velocities[i * 3 + 1] * dt;
          positions[i * 3 + 2] += velocities[i * 3 + 2] * dt;
          velocities[i * 3 + 1] -= 9.8 * dt;
          if (positions[i * 3 + 1] < 0.05) {
            positions[i * 3 + 1] = 0.05;
            velocities[i * 3 + 1] *= -0.18;
          }
        } else if (positions[i * 3 + 1] > -10) {
          positions[i * 3 + 1] = -20;
        }
      }
      points.visible = activeAny;
      if (activeAny) {
        geo.attributes.position.needsUpdate = true;
        mat.opacity = 0.35 + rainLevel * 0.4;
      }
    }

    return { update };
  }

  // Mirror-Like Wet Puddles Reflecting Sky & City Building Lights on Asphalt During Rain
  function createWetPuddleReflections(scene, roadCoords) {
    const group = new THREE.Group();
    const puddleMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d1b2a,
      roughness: 0.03,
      metalness: 0.88,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.6,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });

    // Organic puddle geometry (irregular oval)
    const shape = new THREE.Shape();
    shape.moveTo(-2.2, 0);
    shape.bezierCurveTo(-2.4, 1.5, -0.4, 2.3, 1.4, 1.8);
    shape.bezierCurveTo(2.9, 1.3, 2.8, -1.1, 1.1, -1.9);
    shape.bezierCurveTo(-0.7, -2.4, -2.0, -1.5, -2.2, 0);
    const puddleGeo = new THREE.ShapeGeometry(shape, 10);

    const puddles = [];
    for (let i = 0; i < 32; i++) {
      const m = new THREE.Mesh(puddleGeo, puddleMat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = Math.random() * Math.PI * 2;
      const sx = 0.75 + Math.random() * 1.15;
      const sz = 0.85 + Math.random() * 1.6;
      m.scale.set(sx, sz, 1);
      m.position.set(0, 0.092, -9999);
      group.add(m);
      puddles.push(m);
    }
    scene.add(group);

    function update(playerPos, rainLevel, isNight) {
      const targetOp = rainLevel > 0.08 ? Math.min(0.76, rainLevel * 0.78) : 0.0;
      puddleMat.opacity = targetOp;
      group.visible = targetOp > 0.02;
      if (!group.visible) return;

      // Reflect bright sky or warm city building neon glow at night
      puddleMat.color.setHex(isNight ? 0x1e2c42 : 0x3b5978);
      puddleMat.envMapIntensity = isNight ? 2.9 : 2.3;

      const nearestX = roadCoords.reduce((a, b) => Math.abs(b - playerPos.x) < Math.abs(a - playerPos.x) ? b : a);
      for (let i = 0; i < puddles.length; i++) {
        const p = puddles[i];
        const dist = Math.hypot(p.position.x - playerPos.x, p.position.z - playerPos.z);
        if (dist > 140) {
          p.position.x = nearestX + (Math.random() - 0.5) * 11.0;
          p.position.z = playerPos.z + (Math.random() - 0.5) * 210;
        }
      }
    }

    return { update };
  }

  window.OjolUltraGFX = {
    setTexSRGB,
    setRendererSRGB,
    getUltraPBRTextures,
    createGlowSprite,
    createIBLManager,
    createSkyDome,
    createTireSplashSystem,
    createWetPuddleReflections
  };
})();
