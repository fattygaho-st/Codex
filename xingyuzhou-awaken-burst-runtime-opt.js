(function () {
  const textureCache = new Map();

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function smootherstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function getCanvasTexture(THREE, key, draw, width, height) {
    const cached = textureCache.get(key);
    if (cached) return cached;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    draw(ctx, width, height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    textureCache.set(key, texture);
    return texture;
  }

  function getSoftDotTexture(THREE) {
    return getCanvasTexture(
      THREE,
      "burst-soft-dot",
      (ctx, width, height) => {
        const gradient = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          width * 0.04,
          width * 0.5,
          height * 0.5,
          width * 0.5
        );
        gradient.addColorStop(0, "rgba(255,255,255,1)");
        gradient.addColorStop(0.32, "rgba(255,255,255,0.98)");
        gradient.addColorStop(0.62, "rgba(170,235,255,0.46)");
        gradient.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
      },
      128,
      128
    );
  }

  function getBeamTexture(THREE) {
    return getCanvasTexture(
      THREE,
      "burst-beam",
      (ctx, width, height) => {
        const gradient = ctx.createLinearGradient(width * 0.5, 0, width * 0.5, height);
        gradient.addColorStop(0, "rgba(255,255,255,0)");
        gradient.addColorStop(0.16, "rgba(255,255,255,0.14)");
        gradient.addColorStop(0.5, "rgba(255,255,255,0.95)");
        gradient.addColorStop(0.84, "rgba(180,240,255,0.18)");
        gradient.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
      },
      64,
      512
    );
  }

  function getHaloTexture(THREE) {
    return getCanvasTexture(
      THREE,
      "burst-halo",
      (ctx, width, height) => {
        const gradient = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          width * 0.14,
          width * 0.5,
          height * 0.5,
          width * 0.5
        );
        gradient.addColorStop(0, "rgba(255,255,255,0.9)");
        gradient.addColorStop(0.18, "rgba(255,245,255,0.86)");
        gradient.addColorStop(0.48, "rgba(130,228,255,0.34)");
        gradient.addColorStop(0.72, "rgba(212,144,255,0.16)");
        gradient.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
      },
      256,
      256
    );
  }

  function buildBasis(THREE, direction) {
    const dir = direction.clone().normalize();
    const up = Math.abs(dir.y) > 0.78 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const tangent = new THREE.Vector3().crossVectors(up, dir).normalize();
    const bitangent = new THREE.Vector3().crossVectors(dir, tangent).normalize();
    return { dir, tangent, bitangent };
  }

  function buildBurstPalette(THREE, baseColor) {
    return {
      center: baseColor.clone().lerp(new THREE.Color(0xffffff), 0.28),
      mid: baseColor.clone().lerp(new THREE.Color(0xffc6f4), 0.22),
      outer: baseColor.clone().lerp(new THREE.Color(0xbc9dff), 0.18)
    };
  }

  function createParticleLayer(THREE, planet, color, config) {
    const count = Math.max(120, Math.round(config.count));
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const direction = new Float32Array(count * 3);
    const tangent = new Float32Array(count * 3);
    const bitangent = new Float32Array(count * 3);
    const baseRadius = new Float32Array(count);
    const travel = new Float32Array(count);
    const swirl = new Float32Array(count);
    const lift = new Float32Array(count);
    const drift = new Float32Array(count);
    const delay = new Float32Array(count);
    const twist = new Float32Array(count);
    const family = new Float32Array(count);
    const twinkle = new Float32Array(count);
    const alpha = new Float32Array(count);
    const prevPositions = new Float32Array(count * 3);
    const enableTrails = config.enableTrails !== false;

    for (let i = 0; i < count; i++) {
      const stride = i * 3;
      const theta = Math.random() * Math.PI * 2;
      const phiCenter = config.phiCenter ?? Math.PI * 0.5;
      const phiSpread = config.phiSpread ?? Math.PI * 0.42;
      const phi = clamp(phiCenter + (Math.random() - 0.5) * phiSpread, 0.08, Math.PI - 0.08);
      const directionYScale = config.directionYScale ?? 0.34;
      const baseDirection = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi) * directionYScale,
        Math.sin(phi) * Math.sin(theta)
      ).normalize();
      const basis = buildBasis(THREE, baseDirection);
      const startRadius = planet.userData.size * (config.startRadiusMin + Math.random() * config.startRadiusSpan);

      positions[stride] = basis.dir.x * startRadius;
      positions[stride + 1] = basis.dir.y * startRadius;
      positions[stride + 2] = basis.dir.z * startRadius;
      prevPositions[stride] = positions[stride];
      prevPositions[stride + 1] = positions[stride + 1];
      prevPositions[stride + 2] = positions[stride + 2];

      direction[stride] = basis.dir.x;
      direction[stride + 1] = basis.dir.y;
      direction[stride + 2] = basis.dir.z;
      tangent[stride] = basis.tangent.x;
      tangent[stride + 1] = basis.tangent.y;
      tangent[stride + 2] = basis.tangent.z;
      bitangent[stride] = basis.bitangent.x;
      bitangent[stride + 1] = basis.bitangent.y;
      bitangent[stride + 2] = basis.bitangent.z;

      const shade = config.shadeMin + Math.random() * config.shadeSpan;
      colors[stride] = Math.min(1, color.r * shade);
      colors[stride + 1] = Math.min(1, color.g * shade);
      colors[stride + 2] = Math.min(1, color.b * shade);

      baseRadius[i] = startRadius;
      travel[i] = planet.userData.size * (config.travelMin + Math.random() * config.travelSpan);
      swirl[i] = config.swirlMin + Math.random() * config.swirlSpan;
      lift[i] = config.liftMin + Math.random() * config.liftSpan;
      drift[i] = (Math.random() - 0.5) * config.driftSpan;
      delay[i] = Math.random() * config.delayMax;
      twist[i] = (Math.random() - 0.5) * Math.PI * 2;
      family[i] = Math.floor(Math.random() * 3);
      twinkle[i] = Math.random() * Math.PI * 2;
      alpha[i] = config.alphaMin + Math.random() * config.alphaSpan;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const points = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: 0xffffff,
        size: config.pointSize,
        map: getSoftDotTexture(THREE),
        alphaMap: getSoftDotTexture(THREE),
        transparent: true,
        opacity: config.opacity,
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        depthTest: config.depthTest ?? true,
        depthWrite: false,
        sizeAttenuation: true
      })
    );
    points.renderOrder = config.renderOrder ?? 6;

    let trails = null;
    if (enableTrails) {
      const trailGeometry = new THREE.BufferGeometry();
      const trailPositions = new Float32Array(count * 2 * 3);
      const trailColors = new Float32Array(count * 2 * 3);
      trailGeometry.setAttribute("position", new THREE.BufferAttribute(trailPositions, 3));
      trailGeometry.setAttribute("color", new THREE.BufferAttribute(trailColors, 3));
      const trailMaterial = new THREE.LineBasicMaterial({
        transparent: true,
        opacity: config.trailOpacity,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        depthWrite: false
      });
      trails = new THREE.LineSegments(trailGeometry, trailMaterial);
      trails.renderOrder = 5;
    }

    return {
      points,
      trails,
      config,
      state: {
        count,
        prevPositions,
        direction,
        tangent,
        bitangent,
        baseRadius,
        travel,
        swirl,
        lift,
        drift,
        delay,
        twist,
        family,
        twinkle,
        alpha,
        enableTrails
      }
    };
  }

  function createRingParticleLayer(THREE, planet, color, config) {
    const count = Math.max(240, Math.round(config.count));
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const baseAngle = new Float32Array(count);
    const ringRadius = new Float32Array(count);
    const radiusJitter = new Float32Array(count);
    const verticalOffset = new Float32Array(count);
    const drift = new Float32Array(count);
    const twinkle = new Float32Array(count);
    const delay = new Float32Array(count);
    const prevPositions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const stride = i * 3;
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * config.angleJitter;
      const radius = planet.userData.size * (config.radiusMin + Math.random() * config.radiusSpan);
      const offset = (Math.random() - 0.5) * config.radiusJitter;
      const y = (Math.random() - 0.5) * planet.userData.size * config.verticalJitter;
      const shade = config.shadeMin + Math.random() * config.shadeSpan;

      const x = Math.cos(angle) * radius * config.ellipseX;
      const z = Math.sin(angle) * radius * config.ellipseY;
      positions[stride] = x;
      positions[stride + 1] = y;
      positions[stride + 2] = z;
      prevPositions[stride] = x;
      prevPositions[stride + 1] = y;
      prevPositions[stride + 2] = z;

      colors[stride] = Math.min(1, color.r * shade);
      colors[stride + 1] = Math.min(1, color.g * shade);
      colors[stride + 2] = Math.min(1, color.b * shade);

      baseAngle[i] = angle;
      ringRadius[i] = radius;
      radiusJitter[i] = offset;
      verticalOffset[i] = y;
      drift[i] = (Math.random() - 0.5) * config.driftSpan;
      twinkle[i] = Math.random() * Math.PI * 2;
      delay[i] = Math.random() * config.delayMax;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const points = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: 0xffffff,
        size: config.pointSize,
        map: getSoftDotTexture(THREE),
        alphaMap: getSoftDotTexture(THREE),
        transparent: true,
        opacity: config.opacity,
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true
      })
    );
    points.renderOrder = 6;

    return {
      points,
      config,
      state: {
        count,
        baseAngle,
        ringRadius,
        radiusJitter,
        verticalOffset,
        drift,
        twinkle,
        delay,
        prevPositions
      }
    };
  }

  function createBeamPlane(THREE, width, height, color) {
    const material = new THREE.MeshBasicMaterial({
      map: getBeamTexture(THREE),
      color,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height, 1, 1), material);
    mesh.renderOrder = 7;
    return mesh;
  }

  function createBurstSystem(options) {
    const {
      THREE,
      planet,
      color,
      getBurstParticleCount,
      getStableOrbitTilt,
      pointTexture
    } = options;

    const burstGroup = new THREE.Group();
    const stableTilt = getStableOrbitTilt(planet);
    burstGroup.rotation.x = stableTilt.x;
    burstGroup.rotation.y = stableTilt.y;
    burstGroup.rotation.z = stableTilt.z;

    const palette = buildBurstPalette(THREE, color);
    const layers = [
      createParticleLayer(THREE, planet, palette.center, {
        count: getBurstParticleCount(16800),
        pointSize: Math.max(planet.userData.size * 0.006, 0.2),
        opacity: 0.14,
        trailOpacity: 0,
        startRadiusMin: 0.02,
        startRadiusSpan: 0.08,
        travelMin: 0.42,
        travelSpan: 0.46,
        swirlMin: 0.1,
        swirlSpan: 0.08,
        liftMin: 0.004,
        liftSpan: 0.02,
        driftSpan: 0.012,
        delayMax: 0.018,
        shadeMin: 0.9,
        shadeSpan: 0.08,
        alphaMin: 0.08,
        alphaSpan: 0.04,
        phiSpread: Math.PI * 0.94,
        directionYScale: 0.88,
        spreadScale: 0.12,
        lingerAlpha: 1.14,
        enableTrails: false,
        depthTest: false,
        renderOrder: 9,
        chargeOnly: true,
        startAt: 0.01
      }),
      createParticleLayer(THREE, planet, palette.center, {
        count: getBurstParticleCount(22800),
        pointSize: Math.max(planet.userData.size * 0.026, 1.04),
        opacity: 1.22,
        trailOpacity: 0,
        startRadiusMin: 0.14,
        startRadiusSpan: 0.05,
        travelMin: 1.7,
        travelSpan: 1.1,
        swirlMin: 0.76,
        swirlSpan: 0.42,
        liftMin: 0.02,
        liftSpan: 0.08,
        driftSpan: 0.05,
        delayMax: 0.03,
        shadeMin: 0.9,
        shadeSpan: 0.1,
        alphaMin: 0.8,
        alphaSpan: 0.16,
        phiSpread: Math.PI * 0.18,
        directionYScale: 0.12,
        enableTrails: false,
        startAt: 0.03
      }),
      createParticleLayer(THREE, planet, palette.mid, {
        count: getBurstParticleCount(36400),
        pointSize: Math.max(planet.userData.size * 0.022, 0.9),
        opacity: 0.98,
        trailOpacity: 0,
        startRadiusMin: 0.24,
        startRadiusSpan: 0.1,
        travelMin: 3.1,
        travelSpan: 2.2,
        swirlMin: 0.52,
        swirlSpan: 0.34,
        liftMin: 0.04,
        liftSpan: 0.12,
        driftSpan: 0.06,
        delayMax: 0.06,
        shadeMin: 0.7,
        shadeSpan: 0.2,
        alphaMin: 0.48,
        alphaSpan: 0.22,
        phiSpread: Math.PI * 0.22,
        directionYScale: 0.16,
        enableTrails: false,
        startAt: 0.07
      }),
      createParticleLayer(THREE, planet, palette.center, {
        count: getBurstParticleCount(22000),
        pointSize: Math.max(planet.userData.size * 0.0088, 0.3),
        opacity: 0.4,
        trailOpacity: 0.004,
        startRadiusMin: 0.92,
        startRadiusSpan: 0.12,
        travelMin: 2.2,
        travelSpan: 1.6,
        swirlMin: 0.24,
        swirlSpan: 0.16,
        liftMin: 0.02,
        liftSpan: 0.05,
        driftSpan: 0.04,
        delayMax: 0.08,
        shadeMin: 0.7,
        shadeSpan: 0.12,
        alphaMin: 0.2,
        alphaSpan: 0.14,
        phiSpread: Math.PI * 0.4,
        directionYScale: 0.24,
        spreadScale: 0.26,
        lingerAlpha: 1.42,
        enableTrails: false,
        postBurstSizeScale: 1.06,
        postBurstOpacityScale: 1.08,
        startAt: 0.16
      }),
      createParticleLayer(THREE, planet, palette.outer, {
        count: getBurstParticleCount(18000),
        pointSize: Math.max(planet.userData.size * 0.013, 0.48),
        opacity: 0.46,
        trailOpacity: 0.012,
        startRadiusMin: 0.72,
        startRadiusSpan: 0.2,
        travelMin: 5.4,
        travelSpan: 3.8,
        swirlMin: 0.24,
        swirlSpan: 0.16,
        liftMin: 0.06,
        liftSpan: 0.1,
        driftSpan: 0.08,
        delayMax: 0.09,
        shadeMin: 0.46,
        shadeSpan: 0.16,
        alphaMin: 0.24,
        alphaSpan: 0.16,
        phiSpread: Math.PI * 0.46,
        directionYScale: 0.28,
        postBurstSizeScale: 1.18,
        postBurstOpacityScale: 1.16,
        startAt: 0.22
      }),
      createParticleLayer(THREE, planet, palette.outer, {
        count: getBurstParticleCount(26000),
        pointSize: Math.max(planet.userData.size * 0.0116, 0.4),
        opacity: 0.3,
        trailOpacity: 0.004,
        startRadiusMin: 0.9,
        startRadiusSpan: 0.24,
        travelMin: 8.4,
        travelSpan: 6.4,
        swirlMin: 0.08,
        swirlSpan: 0.06,
        liftMin: 0.02,
        liftSpan: 0.04,
        driftSpan: 0.04,
        delayMax: 0.12,
        shadeMin: 0.42,
        shadeSpan: 0.12,
        alphaMin: 0.16,
        alphaSpan: 0.12,
        phiSpread: Math.PI * 0.58,
        directionYScale: 0.24,
        enableTrails: false,
        postBurstSizeScale: 1.24,
        postBurstOpacityScale: 1.2,
        startAt: 0.29
      }),
      createParticleLayer(THREE, planet, palette.outer, {
        count: getBurstParticleCount(34000),
        pointSize: Math.max(planet.userData.size * 0.0092, 0.3),
        opacity: 0.24,
        trailOpacity: 0.001,
        startRadiusMin: 1.08,
        startRadiusSpan: 0.34,
        travelMin: 15.4,
        travelSpan: 13.6,
        swirlMin: 0.04,
        swirlSpan: 0.03,
        liftMin: 0.08,
        liftSpan: 0.08,
        driftSpan: 0.08,
        delayMax: 0.16,
        shadeMin: 0.38,
        shadeSpan: 0.1,
        alphaMin: 0.1,
        alphaSpan: 0.08,
        phiSpread: Math.PI * 0.78,
        directionYScale: 0.56,
        enableTrails: false,
        postBurstSizeScale: 1.3,
        postBurstOpacityScale: 1.14,
        startAt: 0.37
      }),
      createParticleLayer(THREE, planet, palette.outer, {
        count: getBurstParticleCount(42000),
        pointSize: Math.max(planet.userData.size * 0.0076, 0.24),
        opacity: 0.16,
        trailOpacity: 0,
        startRadiusMin: 1.2,
        startRadiusSpan: 0.42,
        travelMin: 18.4,
        travelSpan: 18.2,
        swirlMin: 0.02,
        swirlSpan: 0.02,
        liftMin: 0.12,
        liftSpan: 0.12,
        driftSpan: 0.1,
        delayMax: 0.2,
        shadeMin: 0.36,
        shadeSpan: 0.08,
        alphaMin: 0.08,
        alphaSpan: 0.06,
        phiSpread: Math.PI * 1.02,
        directionYScale: 0.92,
        enableTrails: false,
        postBurstSizeScale: 1.38,
        postBurstOpacityScale: 1.08,
        startAt: 0.45
      })
    ];

    const ringLayers = [
      createRingParticleLayer(THREE, planet, palette.center, {
        count: getBurstParticleCount(6200),
        pointSize: Math.max(planet.userData.size * 0.014, 0.5),
        opacity: 0.3,
        radiusMin: 1.48,
        radiusSpan: 0.26,
        radiusJitter: planet.userData.size * 0.22,
        verticalJitter: 0.03,
        driftSpan: planet.userData.size * 0.12,
        delayMax: 0.03,
        shadeMin: 0.84,
        shadeSpan: 0.1,
        ellipseX: 1.06,
        ellipseY: 0.8,
        angleJitter: 0.18,
        postBurstSizeScale: 1.02,
        postBurstOpacityScale: 0.34,
        appearStart: 0,
        appearEnd: 0.24
      }),
      createRingParticleLayer(THREE, planet, palette.mid, {
        count: getBurstParticleCount(9000),
        pointSize: Math.max(planet.userData.size * 0.0128, 0.44),
        opacity: 0.2,
        radiusMin: 1.88,
        radiusSpan: 0.42,
        radiusJitter: planet.userData.size * 0.32,
        verticalJitter: 0.05,
        driftSpan: planet.userData.size * 0.18,
        delayMax: 0.05,
        shadeMin: 0.68,
        shadeSpan: 0.14,
        ellipseX: 1.12,
        ellipseY: 0.84,
        angleJitter: 0.22,
        postBurstSizeScale: 1.04,
        postBurstOpacityScale: 0.26,
        appearStart: 0.01,
        appearEnd: 0.27
      }),
      createRingParticleLayer(THREE, planet, palette.outer, {
        count: getBurstParticleCount(12000),
        pointSize: Math.max(planet.userData.size * 0.0112, 0.38),
        opacity: 0.11,
        radiusMin: 2.3,
        radiusSpan: 1.12,
        radiusJitter: planet.userData.size * 0.74,
        verticalJitter: 0.1,
        driftSpan: planet.userData.size * 0.3,
        delayMax: 0.08,
        shadeMin: 0.46,
        shadeSpan: 0.14,
        ellipseX: 1.18,
        ellipseY: 0.88,
        angleJitter: 0.26,
        postBurstSizeScale: 1.02,
        postBurstOpacityScale: 0.18,
        appearStart: 0.02,
        appearEnd: 0.3
      }),
      createRingParticleLayer(THREE, planet, palette.outer, {
        count: getBurstParticleCount(14000),
        pointSize: Math.max(planet.userData.size * 0.0092, 0.3),
        opacity: 0.08,
        radiusMin: 2.9,
        radiusSpan: 1.6,
        radiusJitter: planet.userData.size * 1.1,
        verticalJitter: 0.14,
        driftSpan: planet.userData.size * 0.38,
        delayMax: 0.1,
        shadeMin: 0.4,
        shadeSpan: 0.12,
        ellipseX: 1.24,
        ellipseY: 0.9,
        angleJitter: 0.34,
        postBurstSizeScale: 1,
        postBurstOpacityScale: 0.12,
        appearStart: 0.04,
        appearEnd: 0.34
      })
    ];

    layers.forEach((layer) => {
      if (pointTexture) {
        layer.points.material.map = pointTexture;
        layer.points.material.alphaMap = pointTexture;
      }
      if (layer.trails) {
        burstGroup.add(layer.trails);
      }
      burstGroup.add(layer.points);
    });
    ringLayers.forEach((layer) => {
      if (pointTexture) {
        layer.points.material.map = pointTexture;
        layer.points.material.alphaMap = pointTexture;
      }
      burstGroup.add(layer.points);
    });

    const coreGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getHaloTexture(THREE),
        color: palette.center,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const coreGlowScale = Math.max(planet.userData.size * 1.82, 28);
    coreGlow.scale.set(coreGlowScale, coreGlowScale, 1);
    coreGlow.renderOrder = 8;

    const innerCoreGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getHaloTexture(THREE),
        color: palette.center.clone().lerp(new THREE.Color(0xffffff), 0.34),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthTest: false,
        depthWrite: false
      })
    );
    const innerCoreGlowScale = Math.max(planet.userData.size * 0.92, 16);
    innerCoreGlow.scale.set(innerCoreGlowScale, innerCoreGlowScale, 1);
    innerCoreGlow.renderOrder = 9;

    const innerCorePulse = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getHaloTexture(THREE),
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthTest: false,
        depthWrite: false
      })
    );
    const innerCorePulseScale = Math.max(planet.userData.size * 0.48, 9);
    innerCorePulse.scale.set(innerCorePulseScale, innerCorePulseScale, 1);
    innerCorePulse.renderOrder = 10;

    const flashSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getHaloTexture(THREE),
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const flashScale = Math.max(planet.userData.size * 1.4, 20);
    flashSprite.scale.set(flashScale, flashScale, 1);
    flashSprite.renderOrder = 8;

    const ambientGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getHaloTexture(THREE),
        color: new THREE.Color(0xffffff),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const ambientGlowScale = Math.max(planet.userData.size * 4.4, 76);
    ambientGlow.scale.set(ambientGlowScale, ambientGlowScale, 1);
    ambientGlow.renderOrder = 6;
    burstGroup.add(innerCoreGlow);
    burstGroup.add(innerCorePulse);
    burstGroup.add(coreGlow);
    burstGroup.add(ambientGlow);
    burstGroup.add(flashSprite);

    return {
      group: burstGroup,
      layers,
      ringLayers,
      innerCoreGlow,
      innerCorePulse,
      coreGlow,
      ambientGlow,
      flashSprite,
      settledLayerOpacity: [0.18, 0.12, 0.06, 0.03],
      basePlanetPosition: planet.position.clone(),
      basePlanetScale: planet.scale.clone(),
      tiltX: stableTilt.x,
      tiltY: stableTilt.y,
      tiltZ: stableTilt.z
    };
  }

  function updateLayer(layer, fullProgress, burstProgress, chargeCut, spreadBoost, planetSize) {
    const {
      count,
      prevPositions,
      direction,
      tangent,
      bitangent,
      baseRadius,
      travel,
      swirl,
      lift,
      drift,
      delay,
      twist,
      family,
      twinkle,
      alpha
    } = layer.state;
    const positions = layer.points.geometry.getAttribute("position");
    const trailPositions = layer.trails?.geometry?.getAttribute("position");
    const trailColors = layer.trails?.geometry?.getAttribute("color");
    const fadeOut = 1 - smoothstep(0.985, 1, fullProgress);
    const layerPulse = 0.97 + Math.sin(fullProgress * Math.PI * 1.6) * 0.024;
    const visibleStart = layer.config.startAt ?? 0;
    if (fullProgress < visibleStart) {
      layer.points.material.opacity = 0;
      if (layer.trails) layer.trails.material.opacity = 0;
      return;
    }
    const layerAppear = smootherstep(visibleStart, Math.min(0.42, Math.max(visibleStart + 0.16, chargeCut + 0.16)), fullProgress);
    const transitionMix = smootherstep(chargeCut * 0.54, chargeCut + 0.22, fullProgress);

    for (let i = 0; i < count; i++) {
      const stride = i * 3;
      const lineStride = i * 6;
      const chargeProgress = clamp(fullProgress / Math.max(0.001, chargeCut), 0, 1);
      const burstWindow = Math.max(0.001, 1 - chargeCut - delay[i]);
      const localProgress = clamp((fullProgress - chargeCut - delay[i]) / burstWindow, 0, 1);
      const eased = easeOutCubic(localProgress);
      const outward = easeOutQuart(localProgress);
      const chargeEase = smoothstep(0, 1, chargeProgress);
      const gatherRadius =
        baseRadius[i] *
        (0.96 + family[i] * 0.06 + Math.sin(twinkle[i] + fullProgress * Math.PI * 1.8) * 0.018);
      const gatherSpin = twist[i] + chargeEase * (0.26 + family[i] * 0.06);
      const gatherSwirlRadius =
        planetSize *
        (0.022 + family[i] * 0.01) *
        (0.28 + chargeEase * 0.42 + Math.sin(twinkle[i] + fullProgress * Math.PI) * 0.05);
      const gatherDrift = Math.sin(twinkle[i] * 1.3 + fullProgress * Math.PI * 1.6) * planetSize * (0.008 + family[i] * 0.005);
      const chargeSpiralX = Math.cos(gatherSpin) * gatherSwirlRadius + gatherDrift;
      const chargeSpiralY = Math.sin(gatherSpin * 0.5 + twinkle[i]) * gatherSwirlRadius * 0.22;
      const chargeX =
        direction[stride] * gatherRadius +
        tangent[stride] * chargeSpiralX +
        bitangent[stride] * chargeSpiralY;
      const chargeY =
        direction[stride + 1] * gatherRadius +
        tangent[stride + 1] * chargeSpiralX +
        bitangent[stride + 1] * chargeSpiralY;
      const chargeZ =
        direction[stride + 2] * gatherRadius +
        tangent[stride + 2] * chargeSpiralX +
        bitangent[stride + 2] * chargeSpiralY;

      const spin = twist[i] + outward * (swirl[i] + family[i] * 0.22) * Math.PI * 2;
      const swirlRadius = travel[i] * (0.08 + family[i] * 0.03) * (1 - outward * 0.14);
      const arcLift = Math.sin(localProgress * Math.PI) * lift[i] * travel[i] * 0.44;
      const spreadScale = layer.config.spreadScale ?? 1;
      const radial = baseRadius[i] + travel[i] * outward * spreadBoost * spreadScale;
      const spiralX = Math.cos(spin) * swirlRadius;
      const spiralY = Math.sin(spin * 0.42 + twinkle[i]) * swirlRadius * 0.32;
      const sideDrift = drift[i] * travel[i] * (1 - eased * 0.16);
      const burstX =
        direction[stride] * radial +
        tangent[stride] * (spiralX + sideDrift) +
        bitangent[stride] * (spiralY + arcLift);
      const burstY =
        direction[stride + 1] * radial +
        tangent[stride + 1] * (spiralX + sideDrift) +
        bitangent[stride + 1] * (spiralY + arcLift);
      const burstZ =
        direction[stride + 2] * radial +
        tangent[stride + 2] * (spiralX + sideDrift) +
        bitangent[stride + 2] * (spiralY + arcLift);

      const posX = chargeX + (burstX - chargeX) * transitionMix;
      const posY = chargeY + (burstY - chargeY) * transitionMix;
      const posZ = chargeZ + (burstZ - chargeZ) * transitionMix;

      const prevX = prevPositions[stride];
      const prevY = prevPositions[stride + 1];
      const prevZ = prevPositions[stride + 2];

      positions.array[stride] = posX;
      positions.array[stride + 1] = posY;
      positions.array[stride + 2] = posZ;
      prevPositions[stride] = posX;
      prevPositions[stride + 1] = posY;
      prevPositions[stride + 2] = posZ;

      const tailMix =
        0.04 * (1 - transitionMix) +
        (0.1 + (1 - localProgress) * 0.24 + family[i] * 0.04) * transitionMix;
      const tailX = posX + (prevX - posX) * (0.7 + tailMix * 1.1);
      const tailY = posY + (prevY - posY) * (0.7 + tailMix * 1.1);
      const tailZ = posZ + (prevZ - posZ) * (0.7 + tailMix * 1.1);

      if (trailPositions && trailColors) {
        trailPositions.array[lineStride] = posX;
        trailPositions.array[lineStride + 1] = posY;
        trailPositions.array[lineStride + 2] = posZ;
        trailPositions.array[lineStride + 3] = tailX;
        trailPositions.array[lineStride + 4] = tailY;
        trailPositions.array[lineStride + 5] = tailZ;

        const chargeAlphaBoost = (0.2 + chargeProgress * 0.8) * (1 - transitionMix) + transitionMix;
        const headAlpha = alpha[i] * fadeOut * chargeAlphaBoost;
        const tailAlpha = headAlpha * (0.012 * (1 - transitionMix) + 0.04 * transitionMix);
        trailColors.array[lineStride] = headAlpha;
        trailColors.array[lineStride + 1] = headAlpha;
        trailColors.array[lineStride + 2] = headAlpha;
        trailColors.array[lineStride + 3] = tailAlpha;
        trailColors.array[lineStride + 4] = tailAlpha;
        trailColors.array[lineStride + 5] = tailAlpha;
      }
    }

    positions.needsUpdate = true;
    if (trailPositions && trailColors) {
      trailPositions.needsUpdate = true;
      trailColors.needsUpdate = true;
    }

    const chargeGlow = (0.72 + clamp(fullProgress / Math.max(0.001, chargeCut), 0, 1) * 0.38) * (1 - transitionMix) + transitionMix;
    const lingerAlpha =
      layer.config.lingerAlpha
        ? 1 + (layer.config.lingerAlpha - 1) * smootherstep(0.26, 0.72, fullProgress) * (1 - smootherstep(0.82, 1, fullProgress))
        : 1;
    const phaseOpacity = layer.config.chargeOnly
      ? smootherstep(visibleStart, chargeCut * 0.78, fullProgress) * (1 - smootherstep(chargeCut * 0.88, chargeCut + 0.18, fullProgress))
      : 1;
    const postBurstOpacityMix = smootherstep(chargeCut * 0.96, 1, fullProgress);
    const postBurstOpacityScale = layer.config.postBurstOpacityScale ?? 1;
    const opacityScale = 1 + (postBurstOpacityScale - 1) * postBurstOpacityMix;
    layer.points.material.opacity = layer.config.opacity * fadeOut * layerPulse * chargeGlow * layerAppear * lingerAlpha * phaseOpacity * opacityScale;
    const postBurstSizeMix = smootherstep(chargeCut * 0.96, 1, fullProgress);
    const postBurstSizeScale = layer.config.postBurstSizeScale ?? 1;
    layer.points.material.size = layer.config.pointSize * (1 + (postBurstSizeScale - 1) * postBurstSizeMix);
    if (layer.trails) {
      layer.trails.material.opacity = layer.config.trailOpacity * fadeOut * (0.4 * (1 - transitionMix) + transitionMix);
    }
    layer.points.scale.setScalar(1 + fullProgress * 0.02);
    if (layer.trails) {
      layer.trails.scale.setScalar(1 + fullProgress * 0.012);
    }
    layer.points.position.z = Math.sin(fullProgress * Math.PI * 2.4) * planetSize * 0.006;
  }

  function updateRingLayer(layer, fullProgress, burstProgress, chargeCut, spreadBoost, planetSize) {
    const { count, baseAngle, ringRadius, radiusJitter, verticalOffset, drift, twinkle, delay, prevPositions } = layer.state;
    const positions = layer.points.geometry.getAttribute("position");
    const ease = smoothstep(0, 1, fullProgress);
    const fadeOut = 1 - smoothstep(0.988, 1, fullProgress);
    const appear = smootherstep(layer.config.appearStart ?? 0, layer.config.appearEnd ?? (chargeCut + 0.22), fullProgress);
    const transitionMix = smootherstep(chargeCut * 0.52, chargeCut + 0.22, fullProgress);
    const ringFade = 1 - smootherstep(chargeCut * 0.78, chargeCut + 0.1, fullProgress);

    for (let i = 0; i < count; i++) {
      const stride = i * 3;
      const chargeProgress = clamp(fullProgress / Math.max(0.001, chargeCut), 0, 1);
      const burstWindow = Math.max(0.001, 1 - chargeCut - delay[i]);
      const localProgress = clamp((fullProgress - chargeCut - delay[i]) / burstWindow, 0, 1);
      const eased = easeOutCubic(localProgress);
      const outward = easeOutQuart(localProgress);
      const chargeEase = smoothstep(0, 1, chargeProgress);
      const chargeAngle =
        baseAngle[i] +
        chargeEase * (0.1 + (i % 5) * 0.006) +
        Math.sin(twinkle[i] + fullProgress * Math.PI * 1.2) * 0.02;
      const chargeRadius =
        ringRadius[i] +
        planetSize * 0.06 * appear +
        radiusJitter[i] * (0.12 + chargeEase * 0.08) * Math.sin(twinkle[i] + fullProgress * Math.PI * 1.5);
      const chargeX = Math.cos(chargeAngle) * chargeRadius * layer.config.ellipseX + drift[i] * 0.08 * chargeEase;
      const chargeY =
        verticalOffset[i] * (1 - chargeEase * 0.1) +
        Math.sin(chargeAngle * 2 + twinkle[i]) * planetSize * 0.013 +
        Math.cos(fullProgress * Math.PI * 1.4 + twinkle[i]) * planetSize * 0.008;
      const chargeZ = Math.sin(chargeAngle) * chargeRadius * layer.config.ellipseY;

      const burstAngle =
        baseAngle[i] +
        outward * (0.42 + (i % 5) * 0.022) +
        Math.sin(twinkle[i] + fullProgress * Math.PI * 1.5) * 0.03;
      const burstRadius =
        ringRadius[i] +
        radiusJitter[i] * 0.6 +
        planetSize * spreadBoost * (1.9 + (i % 7) * 0.18) * outward +
        Math.sin(twinkle[i] + fullProgress * Math.PI * 2.2) * planetSize * 0.024;
      const burstEllipseX = THREE.MathUtils.lerp(layer.config.ellipseX, 1, transitionMix);
      const burstEllipseY = THREE.MathUtils.lerp(layer.config.ellipseY, 1, transitionMix);
      const burstX = Math.cos(burstAngle) * burstRadius * burstEllipseX + drift[i] * outward;
      const burstY =
        verticalOffset[i] +
        Math.sin(burstAngle * 2 + twinkle[i]) * planetSize * 0.04 * (1 - outward * 0.12) +
        Math.cos(twinkle[i] + fullProgress * Math.PI) * planetSize * 0.012 +
        (Math.sin(twinkle[i] * 1.3 + fullProgress * Math.PI * 1.8) * planetSize * 0.06 * transitionMix);
      const burstZ = Math.sin(burstAngle) * burstRadius * burstEllipseY;
      const x = chargeX + (burstX - chargeX) * transitionMix;
      const y = chargeY + (burstY - chargeY) * transitionMix;
      const z = chargeZ + (burstZ - chargeZ) * transitionMix;
      positions.array[stride] = x;
      positions.array[stride + 1] = y;
      positions.array[stride + 2] = z;
      prevPositions[stride] = x;
      prevPositions[stride + 1] = y;
      prevPositions[stride + 2] = z;
    }

    positions.needsUpdate = true;
    const chargeGlow = (0.78 + clamp(fullProgress / Math.max(0.001, chargeCut), 0, 1) * 0.32) * (1 - transitionMix) + transitionMix;
    const postBurstOpacityMix = smootherstep(chargeCut * 0.96, 1, fullProgress);
    const postBurstOpacityScale = layer.config.postBurstOpacityScale ?? 1;
    const opacityScale = 1 + (postBurstOpacityScale - 1) * postBurstOpacityMix;
    layer.points.material.opacity = layer.config.opacity * fadeOut * appear * (0.94 + Math.sin(ease * Math.PI * 1.8) * 0.03) * chargeGlow * opacityScale * ringFade;
    const postBurstSizeMix = smootherstep(chargeCut * 0.96, 1, fullProgress);
    const postBurstSizeScale = layer.config.postBurstSizeScale ?? 1;
    layer.points.material.size = layer.config.pointSize * (1 + (postBurstSizeScale - 1) * postBurstSizeMix);
  }

  function syncMarquee(options) {
    const { videoEl, marqueeEl, progress, transitionAt } = options;
    if (marqueeEl) {
      const pulse = 1 + Math.sin(progress * Math.PI * 2) * 0.012 + smoothstep(0, transitionAt, progress) * 0.018;
      marqueeEl.style.transform = `translateZ(0) scale(${pulse.toFixed(4)})`;
      marqueeEl.style.filter = `brightness(${(1.04 + smoothstep(0, transitionAt, progress) * 0.18).toFixed(3)}) saturate(${(1.02 + smoothstep(0, transitionAt, progress) * 0.3).toFixed(3)})`;
      marqueeEl.style.boxShadow = `0 0 ${Math.round(18 + progress * 26)}px rgba(114, 232, 255, ${(0.08 + progress * 0.16).toFixed(3)})`;
    }

    if (videoEl && !videoEl.paused) {
      const speedBoost = 1.04 + smoothstep(0.14, transitionAt * 0.94, progress) * 0.28;
      videoEl.playbackRate = clamp(speedBoost, 1.04, 1.32);
    }
  }

  function resetMarqueeSync(videoEl, marqueeEl) {
    if (videoEl) {
      videoEl.playbackRate = 1;
    }
    if (marqueeEl) {
      marqueeEl.style.transform = "";
      marqueeEl.style.filter = "";
      marqueeEl.style.boxShadow = "";
    }
  }

  function updateBurstSystem(options) {
    const {
      THREE,
      burst,
      progress,
      spread,
      transitionAt,
      videoEl,
      marqueeEl
    } = options;

    const chargeCut = 0.31;
    const introPulse = smootherstep(0, chargeCut, progress);
    const burstProgress = smootherstep(chargeCut * 0.94, 1, progress);
    const climaxPulse = Math.sin(smootherstep(chargeCut, transitionAt, progress) * Math.PI);
    const outroFade = 1 - smootherstep(Math.min(0.86, transitionAt + 0.02), 1, progress);
    const spreadBoost = 1.72 + spread * 1.28;
    const planetSize = burst.planet.userData.size;
    const centerRise = smootherstep(0.01, chargeCut * 0.88, progress);
    const centerFade = 1 - smootherstep(chargeCut * 0.98, chargeCut + 0.22, progress);

    burst.layers.forEach((layer) => {
      updateLayer(layer, progress, burstProgress, chargeCut, spreadBoost, planetSize);
    });
    burst.ringLayers.forEach((layer) => {
      updateRingLayer(layer, progress, burstProgress, chargeCut, spreadBoost * 1.72, planetSize);
    });

    const innerGlowScale = Math.max(planetSize * 0.92, 16) * (0.84 + centerRise * 0.38);
    burst.innerCoreGlow.material.opacity = (0.028 + centerRise * 0.22 + climaxPulse * 0.018) * centerFade * outroFade;
    burst.innerCoreGlow.scale.set(innerGlowScale * (0.96 + centerRise * 0.08), innerGlowScale * (0.96 + centerRise * 0.08), 1);

    const innerPulseScale = Math.max(planetSize * 0.48, 9) * (0.86 + centerRise * 0.3);
    burst.innerCorePulse.material.opacity =
      (0.008 + smootherstep(chargeCut * 0.42, chargeCut * 0.98, progress) * 0.16) *
      (1 - smootherstep(chargeCut + 0.04, chargeCut + 0.22, progress)) *
      outroFade;
    burst.innerCorePulse.scale.set(innerPulseScale, innerPulseScale, 1);

    burst.coreGlow.material.opacity = (0.08 + introPulse * 0.26 + climaxPulse * 0.14 + burstProgress * 0.06) * outroFade;
    const coreGlowScale = Math.max(planetSize * 1.32, 20) * (1 + introPulse * 0.24 + climaxPulse * 0.12 + burstProgress * 0.02);
    burst.coreGlow.scale.set(coreGlowScale, coreGlowScale, 1);

    const flashScale = Math.max(planetSize * 1.18, 16) * (1 + introPulse * 0.72 + burstProgress * 0.08);
    const burstFlash = smoothstep(chargeCut * 0.94, chargeCut + 0.12, progress);
    burst.flashSprite.material.opacity = (0.025 + burstFlash * 0.34 + climaxPulse * 0.16 + burstProgress * 0.03) * outroFade;
    burst.flashSprite.scale.set(flashScale, flashScale, 1);

    const ambientGlowScale = Math.max(planetSize * 3.3, 58) * (1 + introPulse * 0.08 + burstProgress * 0.02 + Math.sin(progress * Math.PI * 1.4) * 0.01);
    burst.ambientGlow.material.opacity = (0.0008 + introPulse * 0.003 + climaxPulse * 0.002 + burstProgress * 0.0015) * outroFade;
    burst.ambientGlow.scale.set(ambientGlowScale, ambientGlowScale, 1);

    burst.group.rotation.x = burst.tiltX + Math.sin(progress * Math.PI * 1.1) * 0.03;
    burst.group.rotation.y = burst.tiltY + progress * 0.36;
    burst.group.rotation.z = burst.tiltZ + Math.sin(progress * Math.PI * 0.9) * 0.024;

    if (burst.basePlanetPosition) {
      const chargeShake = smoothstep(0.02, chargeCut * 0.96, progress);
      const shakeFade = 1 - smoothstep(chargeCut + 0.3, chargeCut + 0.64, progress);
      const burstShock = smoothstep(chargeCut * 0.96, chargeCut + 0.04, progress) * (1 - smoothstep(chargeCut + 0.04, chargeCut + 0.24, progress));
      const shakeStrength = planetSize * ((0.024 + chargeShake * 0.058) * shakeFade + burstShock * 0.11);
      burst.planet.position.set(
        burst.basePlanetPosition.x + Math.sin(progress * Math.PI * 30) * shakeStrength,
        burst.basePlanetPosition.y + Math.sin(progress * Math.PI * 42 + 0.8) * shakeStrength * 0.8,
        burst.basePlanetPosition.z + Math.sin(progress * Math.PI * 24 + 1.4) * shakeStrength * 0.5
      );
    }

    if (burst.basePlanetScale) {
      const pulseFade = 1 - smoothstep(chargeCut * 0.72, chargeCut + 0.22, progress);
      const pulse = 1 + Math.sin(progress * Math.PI * 12) * 0.042 * pulseFade;
      const preBurstSwell = smoothstep(chargeCut * 0.46, chargeCut * 0.98, progress) * 0.054;
      const postBurstBump = smoothstep(chargeCut * 0.97, chargeCut + 0.09, progress) * (1 - smoothstep(chargeCut + 0.09, chargeCut + 0.28, progress)) * 0.11;
      burst.planet.scale.copy(burst.basePlanetScale).multiplyScalar(pulse + preBurstSwell + postBurstBump);
    }

    syncMarquee({
      videoEl,
      marqueeEl,
      progress,
      transitionAt
    });
  }

  function finalizeBurstSystem(burst, applyIdleState) {
    if (!burst) return;
    if (burst.planet && burst.basePlanetPosition) {
      burst.planet.position.copy(burst.basePlanetPosition);
    }
    if (burst.planet && burst.basePlanetScale) {
      burst.planet.scale.copy(burst.basePlanetScale);
    }
    if (burst.group?.parent) {
      burst.group.parent.remove(burst.group);
    }
    if (typeof applyIdleState === "function" && burst.planet) {
      applyIdleState(burst.planet);
    }
  }

  window.XingyuzhouBurstRuntime = {
    createBurstSystem,
    updateBurstSystem,
    finalizeBurstSystem,
    resetMarqueeSync
  };
})();
