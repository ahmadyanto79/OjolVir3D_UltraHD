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
      glowSprite,
      // 10. V5 Realistic Cloud Puff & Continuous Elevated Highway PBR Textures
      cloudPuff: makeCanvasTex(512, 512, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        // Multi-lobe soft sunlit cumulus puff (bright top, softly shaded base)
        const lobes = [
          [256, 250, 145, 1.0],
          [170, 275, 112, 0.92],
          [346, 278, 116, 0.90],
          [215, 208, 108, 0.96],
          [302, 212, 102, 0.95],
          [124, 305, 82, 0.78],
          [390, 306, 84, 0.76]
        ];
        lobes.forEach(([cx, cy, r, alpha]) => {
          const g = ctx.createRadialGradient(cx, cy - r * 0.22, r * 0.12, cx, cy, r);
          g.addColorStop(0.0, `rgba(255,255,255,${alpha})`);
          g.addColorStop(0.52, `rgba(244,248,255,${alpha * 0.82})`);
          g.addColorStop(0.80, `rgba(218,229,244,${alpha * 0.36})`);
          g.addColorStop(1.0, 'rgba(210,222,240,0.0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        });
        // Subtle cool underside shading for genuine volumetric depth
        const baseShade = ctx.createLinearGradient(0, 260, 0, 405);
        baseShade.addColorStop(0, 'rgba(130,150,180,0.0)');
        baseShade.addColorStop(1, 'rgba(120,142,175,0.22)');
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = baseShade;
        ctx.fillRect(0, 255, w, 160);
        ctx.globalCompositeOperation = 'source-over';
      }, { clamp: true }),
      flyoverConcrete: makeCanvasTex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#c4c9cf';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) {
          const v = 168 + Math.floor(Math.random() * 44);
          ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        // Subtle rain weathering streaks & precast panel seams
        ctx.strokeStyle = 'rgba(71,85,105,0.35)';
        ctx.lineWidth = 3;
        for (let x = 0; x <= w; x += 128) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
        for (let y = 0; y <= h; y += 128) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
        for (let s = 0; s < 24; s++) {
          const sx = Math.random() * w;
          const sg = ctx.createLinearGradient(sx, 0, sx, 110 + Math.random() * 140);
          sg.addColorStop(0, 'rgba(70,76,84,0.20)');
          sg.addColorStop(1, 'rgba(70,76,84,0.0)');
          ctx.fillStyle = sg;
          ctx.fillRect(sx, 0, 5 + Math.random() * 10, 240);
        }
      }, { repeatX: 2, repeatY: 48 }),
      flyoverConcreteBump: makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 5000; i++) {
          const v = 90 + Math.floor(Math.random() * 75);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        ctx.strokeStyle = '#383838';
        ctx.lineWidth = 2;
        for (let x = 0; x <= w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      }, { linear: true, repeatX: 2, repeatY: 48 }),
      flyoverAsphalt: makeCanvasTex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#20242a';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 10000; i++) {
          const v = 24 + Math.floor(Math.random() * 34);
          ctx.fillStyle = `rgb(${v},${v},${v + 3})`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        // Crisp Indonesian Toll Road Shoulder Yellow Lines + Dashed White Lane Dividers + Solid Center Double Yellow
        ctx.fillStyle = '#facc15';
        ctx.fillRect(14, 0, 10, h);
        ctx.fillRect(w - 24, 0, 10, h);
        ctx.fillRect(w / 2 - 9, 0, 6, h);
        ctx.fillRect(w / 2 + 3, 0, 6, h);
        ctx.fillStyle = '#f1f5f9';
        for (let y = 16; y < h; y += 96) {
          ctx.fillRect(w * 0.25 - 4, y, 8, 52);
          ctx.fillRect(w * 0.75 - 4, y, 8, 52);
        }
      }, { repeatX: 1, repeatY: 165 })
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
    const pbr = getUltraPBRTextures();

    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(0x0f52ba) },
        uMidColor: { value: new THREE.Color(0x4fa3e3) },
        uHorizonColor: { value: new THREE.Color(0xc2e6ff) },
        uBottomColor: { value: new THREE.Color(0x3a4d3f) },
        uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
        uSunColor: { value: new THREE.Color(0xfff5d6) },
        uNightAmount: { value: 0.0 },
        uRainLevel: { value: 0.0 },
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
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uBottomColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uNightAmount;
        uniform float uRainLevel;
        uniform float uTime;
        varying vec3 vWorldDir;

        float hash2(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash2(i + vec2(0.0, 0.0)), hash2(i + vec2(1.0, 0.0)), u.x),
            mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.52;
          for (int i = 0; i < 4; i++) {
            v += a * noise2(p);
            p = p * 2.08 + vec2(13.1, 7.4);
            a *= 0.5;
          }
          return v;
        }

        float hash3(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = dir.y;
          vec3 col;
          if (h >= 0.0) {
            float t1 = smoothstep(0.0, 0.28, h);
            float t2 = smoothstep(0.22, 0.88, h);
            col = mix(uHorizonColor, uMidColor, t1);
            col = mix(col, uTopColor, t2);
          } else {
            col = mix(uHorizonColor, uBottomColor, clamp(-h * 3.5, 0.0, 1.0));
          }

          vec3 sDir = normalize(uSunDir);
          float sunDot = max(dot(dir, sDir), 0.0);
          float sunVis = (1.0 - uNightAmount * 0.95) * (1.0 - uRainLevel * 0.65);

          // Realistic Rayleigh + Mie solar scattering halo around the sun
          col += uSunColor * pow(sunDot, 4.0) * 0.22 * sunVis;
          col += uSunColor * pow(sunDot, 22.0) * 0.42 * sunVis;
          col += vec3(1.0, 0.98, 0.90) * pow(sunDot, 360.0) * 1.8 * sunVis;

          // Procedural high-altitude drifting Cirrus & Stratocumulus sky clouds
          if (h > 0.03) {
            vec2 skyUV = (dir.xz / (h + 0.24)) * 1.45;
            vec2 drift = vec2(uTime * 0.008, uTime * 0.003);
            float c1 = fbm(skyUV + drift);
            float c2 = fbm(skyUV * 2.1 - drift * 1.4);
            float cloudMask = smoothstep(0.46 - uRainLevel * 0.16, 0.78, c1 * 0.68 + c2 * 0.32);
            cloudMask *= smoothstep(0.03, 0.18, h) * (1.0 - smoothstep(0.85, 1.0, h) * 0.35);

            vec3 dayCloud = mix(vec3(0.95, 0.97, 1.0), uSunColor, pow(sunDot, 3.0) * 0.48);
            vec3 stormCloud = vec3(0.28, 0.33, 0.40);
            vec3 nightCloud = vec3(0.09, 0.14, 0.24);
            vec3 cloudCol = mix(dayCloud, stormCloud, uRainLevel);
            cloudCol = mix(cloudCol, nightCloud, uNightAmount);
            col = mix(col, cloudCol, cloudMask * (0.58 + uRainLevel * 0.32));
          }

          // Twinkling tropical night starfield
          if (uNightAmount > 0.05 && h > 0.06) {
            vec3 starCell = floor(dir * 185.0);
            float n = hash3(starCell);
            if (n > 0.992) {
              float twinkle = 0.6 + 0.4 * sin(uTime * 2.8 + n * 100.0);
              col += vec3(0.92, 0.96, 1.0) * uNightAmount * (1.0 - uRainLevel * 0.85) * twinkle * smoothstep(0.06, 0.30, h);
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    const dome = new THREE.Mesh(new THREE.SphereGeometry(620, 36, 24), skyMat);
    scene.add(dome);

    // Real Visible 3D Sun (Solar Core + Intense Corona + Warm Golden Atmospheric Halo)
    const sunGroup = new THREE.Group();
    const sunDiscMat = new THREE.MeshBasicMaterial({ color: 0xfffce8, fog: false });
    const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(18, 24, 24), sunDiscMat);
    const sunCorona = createGlowSprite(0xfff1b0, 96, 0.95);
    sunCorona.material.fog = false;
    const sunHalo = createGlowSprite(0xffc966, 230, 0.52);
    sunHalo.material.fog = false;
    const sunFlare = createGlowSprite(0xffe79e, 340, 0.22);
    sunFlare.material.fog = false;
    sunGroup.add(sunDisc, sunCorona, sunHalo, sunFlare);
    scene.add(sunGroup);

    // Real Visible 3D Full Moon at Night
    const moonGroup = new THREE.Group();
    const moonDiscMat = new THREE.MeshBasicMaterial({ color: 0xe6f0ff, fog: false });
    const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(12, 20, 20), moonDiscMat);
    const moonHalo = createGlowSprite(0x93c5fd, 72, 0.42);
    moonHalo.material.fog = false;
    moonGroup.add(moonDisc, moonHalo);
    moonGroup.visible = false;
    scene.add(moonGroup);

    // Realistic Multi-Layered Volumetric-Style Cumulus Cloud Deck (Zero Low-Poly Blobs!)
    const cloudGroup = new THREE.Group();
    const cloudSprites = [];
    const cloudMatLower = new THREE.SpriteMaterial({
      map: pbr.cloudPuff,
      color: 0xffffff,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      fog: true
    });
    const cloudMatUpper = new THREE.SpriteMaterial({
      map: pbr.cloudPuff,
      color: 0xf8fbff,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      fog: true
    });

    for (let i = 0; i < 38; i++) {
      const isUpper = i >= 24;
      const cg = new THREE.Group();
      const mat = isUpper ? cloudMatUpper : cloudMatLower;
      const puffCount = isUpper ? 2 : 3;
      for (let p = 0; p < puffCount; p++) {
        const sp = new THREE.Sprite(mat);
        const w = (isUpper ? 110 : 88) + ((i * 19 + p * 23) % 55);
        const h = w * (0.44 + (p % 2) * 0.08);
        sp.scale.set(w, h, 1);
        sp.position.set((p - 1) * (w * 0.34), (p % 2) * 5.5, (p - 1) * 14);
        cg.add(sp);
      }
      cg.position.set(
        (Math.random() - 0.5) * 860,
        isUpper ? (175 + Math.random() * 40) : (115 + Math.random() * 42),
        (Math.random() - 0.5) * 860
      );
      cg.userData.speed = (isUpper ? 2.4 : 4.2) + (i % 4) * 1.1;
      cloudGroup.add(cg);
      cloudSprites.push(cg);
    }
    scene.add(cloudGroup);

    const _tmpColor = new THREE.Color();

    return {
      dome,
      skyMat,
      sunGroup,
      moonGroup,
      cloudGroup,
      update(playerPos, sunDir, topHex, horizonHex, sunHex, nightAmount, rainLevel, dt, time) {
        dome.position.copy(playerPos);
        skyMat.uniforms.uTopColor.value.setHex(topHex);
        skyMat.uniforms.uHorizonColor.value.setHex(horizonHex);
        // Smooth mid-sky blend between horizon & zenith
        _tmpColor.setHex(topHex).lerp(new THREE.Color(horizonHex), 0.45);
        skyMat.uniforms.uMidColor.value.copy(_tmpColor);
        skyMat.uniforms.uSunColor.value.setHex(sunHex);
        skyMat.uniforms.uSunDir.value.copy(sunDir).normalize();
        skyMat.uniforms.uNightAmount.value = nightAmount;
        skyMat.uniforms.uRainLevel.value = rainLevel;
        skyMat.uniforms.uTime.value = time;

        // Position Real 3D Sun along sunDir (clearly visible above horizon!)
        const sunElevatedY = Math.max(-0.08, sunDir.y);
        const showSun = nightAmount < 0.85 && sunElevatedY > -0.02;
        sunGroup.visible = showSun;
        if (showSun) {
          sunGroup.position.set(
            playerPos.x + sunDir.x * 490,
            playerPos.y + Math.max(18, sunDir.y * 490),
            playerPos.z + sunDir.z * 490
          );
          const sunVisibility = Math.max(0.08, (1 - nightAmount) * (1 - rainLevel * 0.72));
          sunDiscMat.color.setHex(sunHex).lerp(new THREE.Color(0xffffff), 0.55);
          sunCorona.material.color.setHex(sunHex);
          sunCorona.material.opacity = 0.92 * sunVisibility;
          sunHalo.material.color.setHex(sunHex);
          sunHalo.material.opacity = 0.54 * sunVisibility;
          sunFlare.material.color.setHex(sunHex);
          sunFlare.material.opacity = 0.24 * sunVisibility;
          // Gentle organic corona breathing shimmer
          const pulse = 1 + Math.sin(time * 1.8) * 0.04;
          sunHalo.scale.set(230 * pulse, 230 * pulse, 1);
        }

        // Position Real 3D Full Moon opposite the sun at night
        const showMoon = nightAmount > 0.15;
        moonGroup.visible = showMoon;
        if (showMoon) {
          moonGroup.position.set(
            playerPos.x - sunDir.x * 470,
            playerPos.y + Math.max(135, Math.abs(sunDir.y) * 320 + 115),
            playerPos.z - sunDir.z * 470
          );
          moonHalo.material.opacity = 0.45 * nightAmount * (1 - rainLevel * 0.7);
        }

        // Drift realistic multi-layer cumulus clouds smoothly across the sky
        cloudGroup.position.set(playerPos.x, 0, playerPos.z);
        if (rainLevel > 0.2) {
          cloudMatLower.color.setHex(0x4b5869);
          cloudMatUpper.color.setHex(0x64748b);
        } else if (nightAmount > 0.5) {
          cloudMatLower.color.setHex(0x1f2d42);
          cloudMatUpper.color.setHex(0x2d405e);
        } else {
          // Catch warm sunrise/sunset tint from horizon color!
          cloudMatLower.color.setHex(0xffffff).lerp(new THREE.Color(horizonHex), 0.26);
          cloudMatUpper.color.setHex(0xffffff).lerp(new THREE.Color(sunHex), 0.22);
        }
        cloudMatLower.opacity = Math.min(0.95, 0.78 + rainLevel * 0.18);
        cloudMatUpper.opacity = Math.min(0.88, 0.56 + rainLevel * 0.24);

        const windBoost = 1 + rainLevel * 1.65;
        for (let i = 0; i < cloudSprites.length; i++) {
          const c = cloudSprites[i];
          c.position.x += dt * c.userData.speed * windBoost;
          c.position.z += dt * c.userData.speed * 0.25 * windBoost;
          if (c.position.x > 430) c.position.x = -430;
          if (c.position.z > 430) c.position.z = -430;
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
