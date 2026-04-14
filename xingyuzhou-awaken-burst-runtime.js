(function () {
  const textureCache = new Map();

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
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
      center: baseColor.clone().lerp(new THREE.Color(0xffffff), 0.44),
      mid: baseColor.clone().lerp(new THREE.Color(0xffb6ff), 0.28),
      outer: baseColor.clone().lerp(new THREE.Color(0xb18cff), 0.22)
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

    for (let i = 0; i < count; i++) {
      const stride = i * 3;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(clamp(1 - Math.random() * 1.56, -1, 1));
      const baseDirection = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi) * 0.78,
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
        depthWrite: false,
        sizeAttenuation: true
      })
    );
    points.renderOrder = 6;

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
    const trails = new THREE.LineSegments(trailGeometry, trailMaterial);
    trails.renderOrder = 5;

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
        alpha
      }
    };
  }

  function createPulseRing(THREE, radius, color, opacity) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.82, radius, 96),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    mesh.rotation.x = Math.PI * 0.5;
    mesh.renderOrder = 7;
    return mesh;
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
        count: getBurstParticleCount(1200),
        pointSize: Math.max(planet.userData.size * 0.038, 1.55),
        opacity: 0.94,
        trailOpacity: 0.26,
        startRadiusMin: 0.18,
        startRadiusSpan: 0.08,
        travelMin: 0.92,
        travelSpan: 0.72,
        swirlMin: 2.2,
        swirlSpan: 2.4,
        liftMin: 0.08,
        liftSpan: 0.24,
        driftSpan: 0.22,
        delayMax: 0.12,
        shadeMin: 0.92,
        shadeSpan: 0.12,
        alphaMin: 0.84,
        alphaSpan: 0.16
      }),
      createParticleLayer(THREE, planet, palette.mid, {
        count: getBurstParticleCount(1700),
        pointSize: Math.max(planet.userData.size * 0.028, 1.15),
        opacity: 0.66,
        trailOpacity: 0.18,
        startRadiusMin: 0.34,
        startRadiusSpan: 0.12,
        travelMin: 1.28,
        travelSpan: 1.12,
        swirlMin: 1.6,
        swirlSpan: 1.8,
        liftMin: 0.18,
        liftSpan: 0.34,
        driftSpan: 0.34,
        delayMax: 0.22,
        shadeMin: 0.72,
        shadeSpan: 0.2,
        alphaMin: 0.54,
        alphaSpan: 0.24
      }),
      createParticleLayer(THREE, planet, palette.outer, {
        count: getBurstParticleCount(980),
        pointSize: Math.max(planet.userData.size * 0.022, 0.96),
        opacity: 0.34,
        trailOpacity: 0.12,
        startRadiusMin: 0.58,
        startRadiusSpan: 0.18,
        travelMin: 1.9,
        travelSpan: 1.5,
        swirlMin: 0.9,
        swirlSpan: 1.1,
        liftMin: 0.28,
        liftSpan: 0.42,
        driftSpan: 0.48,
        delayMax: 0.34,
        shadeMin: 0.5,
        shadeSpan: 0.22,
        alphaMin: 0.28,
        alphaSpan: 0.2
      })
    ];

    layers.forEach((layer) => {
      if (pointTexture) {
        layer.points.material.map = pointTexture;
        layer.points.material.alphaMap = pointTexture;
      }
      burstGroup.add(layer.trails);
      burstGroup.add(layer.points);
    });

    const coreGlow = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(planet.userData.size * 0.3, 6), 24, 24),
      new THREE.MeshBasicMaterial({
        color: palette.center,
        transparent: true,
        opacity: 0.04,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    coreGlow.renderOrder = 8;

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

    const haloSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getHaloTexture(THREE),
        color: palette.mid,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const haloScale = Math.max(planet.userData.size * 2.8, 38);
    haloSprite.scale.set(haloScale, haloScale, 1);
    haloSprite.renderOrder = 7;

    const beamGroup = new THREE.Group();
    const beamA = createBeamPlane(THREE, Math.max(planet.userData.size * 0.3, 6), Math.max(planet.userData.size * 4.4, 56), palette.center);
    const beamB = createBeamPlane(THREE, Math.max(planet.userData.size * 0.22, 5), Math.max(planet.userData.size * 3.6, 44), palette.mid);
    const beamC = createBeamPlane(THREE, Math.max(planet.userData.size * 0.18, 4), Math.max(planet.userData.size * 3.1, 36), palette.outer);
    beamA.rotation.z = Math.PI / 4;
    beamB.rotation.z = -Math.PI / 5;
    beamC.rotation.z = Math.PI / 2;
    beamGroup.add(beamA, beamB, beamC);

    const pulseRings = [
      createPulseRing(THREE, Math.max(planet.userData.size * 2.1, 20), palette.center, 0),
      createPulseRing(THREE, Math.max(planet.userData.size * 2.65, 24), palette.mid, 0),
      createPulseRing(THREE, Math.max(planet.userData.size * 3.15, 28), palette.outer, 0)
    ];
    pulseRings.forEach((ring) => burstGroup.add(ring));

    burstGroup.add(coreGlow);
    burstGroup.add(haloSprite);
    burstGroup.add(flashSprite);
    burstGroup.add(beamGroup);

    return {
      group: burstGroup,
      layers,
      coreGlow,
      haloSprite,
      flashSprite,
      beamGroup,
      pulseRings,
      settledLayerOpacity: [0.16, 0.1, 0.04],
      tiltX: stableTilt.x,
      tiltY: stableTilt.y,
      tiltZ: stableTilt.z
    };
  }

  function updateLayer(layer, progress, spreadBoost, planetSize) {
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
    const trailPositions = layer.trails.geometry.getAttribute("position");
    const trailColors = layer.trails.geometry.getAttribute("color");
    const layerProgressStart = layer.config.delayMax * 0.6;
    const layerProgress = smoothstep(layerProgressStart, 1, progress);
    const fadeOut = 1 - smoothstep(0.74, 1, progress);
    const layerPulse = 0.92 + Math.sin(progress * Math.PI * 2.6) * 0.08;

    for (let i = 0; i < count; i++) {
      const stride = i * 3;
      const lineStride = i * 6;
      const localProgress = clamp((progress - delay[i]) / Math.max(0.001, 1 - delay[i]), 0, 1);
      const eased = easeOutCubic(localProgress);
      const settle = smoothstep(0.68, 1, localProgress);
      const spin = twist[i] + eased * (swirl[i] + family[i] * 0.68) * Math.PI * 2;
      const swirlRadius = travel[i] * (0.34 + family[i] * 0.12) * (1 - eased * 0.58);
      const arcLift = Math.sin(localProgress * Math.PI) * lift[i] * travel[i];
      const radial = baseRadius[i] + travel[i] * eased * spreadBoost * (1 - settle * 0.16);
      const spiralX = Math.cos(spin) * swirlRadius;
      const spiralY = Math.sin(spin * 0.7 + twinkle[i]) * swirlRadius * 0.58;
      const sideDrift = drift[i] * travel[i] * (1 - eased * 0.42);
      const posX =
        direction[stride] * radial +
        tangent[stride] * (spiralX + sideDrift) +
        bitangent[stride] * (spiralY + arcLift);
      const posY =
        direction[stride + 1] * radial +
        tangent[stride + 1] * (spiralX + sideDrift) +
        bitangent[stride + 1] * (spiralY + arcLift);
      const posZ =
        direction[stride + 2] * radial +
        tangent[stride + 2] * (spiralX + sideDrift) +
        bitangent[stride + 2] * (spiralY + arcLift);

      const prevX = prevPositions[stride];
      const prevY = prevPositions[stride + 1];
      const prevZ = prevPositions[stride + 2];

      positions.array[stride] = posX;
      positions.array[stride + 1] = posY;
      positions.array[stride + 2] = posZ;
      prevPositions[stride] = posX;
      prevPositions[stride + 1] = posY;
      prevPositions[stride + 2] = posZ;

      const tailMix = 0.18 + (1 - localProgress) * 0.56 + family[i] * 0.08;
      const tailX = posX + (prevX - posX) * (1.2 + tailMix * 2.2);
      const tailY = posY + (prevY - posY) * (1.2 + tailMix * 2.2);
      const tailZ = posZ + (prevZ - posZ) * (1.2 + tailMix * 2.2);

      trailPositions.array[lineStride] = posX;
      trailPositions.array[lineStride + 1] = posY;
      trailPositions.array[lineStride + 2] = posZ;
      trailPositions.array[lineStride + 3] = tailX;
      trailPositions.array[lineStride + 4] = tailY;
      trailPositions.array[lineStride + 5] = tailZ;

      const headAlpha = alpha[i] * fadeOut;
      const tailAlpha = headAlpha * 0.08;
      trailColors.array[lineStride] = headAlpha;
      trailColors.array[lineStride + 1] = headAlpha;
      trailColors.array[lineStride + 2] = headAlpha;
      trailColors.array[lineStride + 3] = tailAlpha;
      trailColors.array[lineStride + 4] = tailAlpha;
      trailColors.array[lineStride + 5] = tailAlpha;
    }

    positions.needsUpdate = true;
    trailPositions.needsUpdate = true;
    trailColors.needsUpdate = true;

    layer.points.material.opacity = layer.config.opacity * fadeOut * layerPulse;
    layer.trails.material.opacity = layer.config.trailOpacity * fadeOut;
    layer.points.scale.setScalar(1 + layerProgress * 0.04);
    layer.trails.scale.setScalar(1 + layerProgress * 0.02);
    layer.points.position.z = Math.sin(progress * Math.PI * 3.4) * planetSize * 0.012;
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
      const speedBoost = 1.18 + (1 - smoothstep(0, transitionAt, progress)) * 0.56;
      videoEl.playbackRate = clamp(speedBoost, 1, 1.8);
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

    const introPulse = smoothstep(0, 0.18, progress);
    const climaxPulse = Math.sin(smoothstep(0.04, transitionAt, progress) * Math.PI);
    const outroFade = 1 - smoothstep(Math.min(0.86, transitionAt + 0.02), 1, progress);
    const spreadBoost = 0.82 + spread * 0.42;
    const planetSize = burst.planet.userData.size;

    burst.layers.forEach((layer) => {
      updateLayer(layer, progress, spreadBoost, planetSize);
    });

    burst.coreGlow.material.opacity = (0.03 + introPulse * 0.09 + climaxPulse * 0.08) * outroFade;
    burst.coreGlow.scale.setScalar(1 + introPulse * 1.2 + climaxPulse * 1.4);

    const flashScale = Math.max(planetSize * 1.4, 20) * (1 + introPulse * 0.9);
    burst.flashSprite.material.opacity = (0.04 + climaxPulse * 0.34) * outroFade;
    burst.flashSprite.scale.set(flashScale, flashScale, 1);

    const haloScale = Math.max(planetSize * 2.8, 38) * (1 + introPulse * 0.38 + Math.sin(progress * Math.PI * 3.2) * 0.04);
    burst.haloSprite.material.opacity = (0.03 + introPulse * 0.16 + climaxPulse * 0.14) * outroFade;
    burst.haloSprite.scale.set(haloScale, haloScale, 1);

    burst.beamGroup.children.forEach((beam, index) => {
      const beamPulse = (0.02 + introPulse * 0.14 + Math.sin(progress * Math.PI * (2.1 + index * 0.3)) * 0.04) * outroFade;
      beam.material.opacity = Math.max(0, beamPulse);
      beam.scale.y = 1 + introPulse * 0.26 + index * 0.06;
      beam.rotation.y = progress * (0.36 + index * 0.12);
    });

    burst.pulseRings.forEach((ring, index) => {
      const ringProgress = clamp(progress * 1.08 - index * 0.08, 0, 1);
      ring.material.opacity = (0.02 + Math.sin(ringProgress * Math.PI) * (0.24 - index * 0.06)) * outroFade;
      const ringScale = 1 + ringProgress * (0.22 + index * 0.1);
      ring.scale.setScalar(ringScale);
    });

    burst.group.rotation.x = burst.tiltX + Math.sin(progress * Math.PI * 1.4) * 0.08;
    burst.group.rotation.y = burst.tiltY + progress * 0.74;
    burst.group.rotation.z = burst.tiltZ + Math.sin(progress * Math.PI * 1.1) * 0.06;

    syncMarquee({
      videoEl,
      marqueeEl,
      progress,
      transitionAt
    });
  }

  function finalizeBurstSystem(burst, applyIdleState) {
    if (!burst) return;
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
