import {
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  HemisphereLight,
  Group,
  ImageBitmapLoader,
  type Material,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** How far the canvas extends beyond the frame the cube is fitted to. */
const OVERSCAN = 1.3;
const QUARTER = Math.PI / 2;
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const BLUE = "#00aeef";
const INK = "#24272a";
/** Half the width of a tile on a block's side, and the radius of its corners. */
const TILE = 0.463;
const TILE_CORNER = 0.05;
const mod = (n: number, m: number) => ((n % m) + m) % m;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
/** Lets the page breathe between two pieces of heavy work. */
const pause = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
const easeOut = (t: number) => 1 - (1 - t) ** 4;

interface Options {
  canvas: HTMLCanvasElement;
  /** Where the pointer is followed; the cube can be dragged anywhere inside it. */
  area: HTMLElement;
  /** One square image per experience. */
  images: string[];
  /** No idle motion, no transitions. */
  still: boolean;
  /** The visitor has turned the cube to another experience by hand. */
  onSelect: (index: number) => void;
}

export interface Cube {
  show: (index: number) => void;
  setPaused: (paused: boolean) => void;
  dispose: () => void;
}

interface Block {
  mesh: Mesh;
  /** Place in the cube: -1, 0 or 1 on each axis. */
  home: Vector3;
  lift: number;
  delay: number;
  scatter: Vector3;
  spin: Vector3;
}

/**
 * A cube of 26 blocks. Each side carries one experience, cut into nine tiles; the
 * three layers turn one after another to bring the next side forward.
 */
export async function createCube({ canvas, area, images, still, onSelect }: Options): Promise<Cube> {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = NeutralToneMapping;
  // Asking for errors would stall the page until every shader is built.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  await pause();

  const scene = new Scene();
  // Painted with lights alone: an environment map costs a phone half a second to prepare.
  scene.add(new HemisphereLight("#ffffff", "#c3ccd2", 2.1));
  const key = new DirectionalLight("#fffaf2", 2.1);
  key.position.set(-3.5, 3.4, 7);
  const rim = new DirectionalLight(BLUE, 1.6);
  rim.position.set(6, 1, -3);
  const fill = new DirectionalLight("#ffffff", 0.9);
  fill.position.set(5, 5, 6);
  scene.add(key, rim, fill);

  await pause();

  const camera = new PerspectiveCamera(26, 1, 4, 60);

  // ---- Materials -------------------------------------------------------------

  // Decoded off the main thread, the right way up.
  const loader = new ImageBitmapLoader().setOptions({ imageOrientation: "flipY" });
  const load = async (src: string) => {
    const texture = new Texture(await loader.loadAsync(src));
    texture.flipY = false;
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    await pause();
    renderer.initTexture(texture);
    return texture;
  };
  // No clear coat: with no surroundings to reflect, it turns the edges of the blocks black.
  const satin = { roughness: 0.5 };
  const gloss = { roughness: 0.3 };
  const ink = new MeshStandardMaterial({ color: INK, ...gloss });
  // Deeper than the brand values: the lights bring them back up.
  const blue = new MeshStandardMaterial({ color: "#009fe3", ...satin });
  const green = new MeshStandardMaterial({ color: "#79b82b", ...satin });
  /** The inner sides, top and bottom of every block: one colour each. */
  const plain = new MeshStandardMaterial({ vertexColors: true, ...satin });
  const sides = [0, 1, 2, 3].map(
    () =>
      new MeshStandardMaterial({
        color: "#b9c0c4",
        ...satin,
      }),
  );
  // Each side of a block is a rounded tile in a white frame. The frame is painted by the
  // shader: tiles laid over the blocks shimmer along their edges on a phone's screen.
  const frameColor = new Color("#eef1f2").toArray().map((n) => n.toFixed(4));
  const paintFrame: Material["onBeforeCompile"] = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 spot;\nvarying vec2 vSpot;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = spot;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vSpot;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec2 corner = abs(vSpot) - ${(TILE - TILE_CORNER).toFixed(4)};
        float beyond = length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - ${TILE_CORNER.toFixed(4)};
        float tile = clamp(0.5 - beyond / max(fwidth(beyond), 0.0001), 0.0, 1.0);
        diffuseColor.rgb = mix(vec3(${frameColor.join(", ")}), diffuseColor.rgb, tile);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= tile;",
      );
  };
  for (const material of [plain, ...sides]) material.onBeforeCompile = paintFrame;
  const dress = (side: number, texture: Texture) => {
    const material = sides[side];
    material.map = texture;
    // A little of the picture's own light, so it stays true on the shaded sides.
    material.emissiveMap = texture;
    material.emissive = new Color("#ffffff");
    material.emissiveIntensity = 0.24;
    material.color.set("#ffffff");
    material.needsUpdate = true;
  };

  // ---- Geometry --------------------------------------------------------------

  const box = new RoundedBoxGeometry(0.985, 0.985, 0.985, 4, 0.055);
  /** The four upright sides, and the way right is for someone looking at each. */
  const upright = [0, 1, 2, 3].map((side) => ({
    normal: new Vector3(0, 0, 1).applyAxisAngle(Y, side * QUARTER).round(),
    right: new Vector3(1, 0, 0).applyAxisAngle(Y, side * QUARTER).round(),
  }));
  const greenTile = green.color.toArray();
  const blueTile = blue.color.toArray();
  /** One block: its plain sides, followed by those showing a ninth of a picture. */
  const buildBlock = (home: Vector3) => {
    const from = box.attributes;
    const perSide = from.position.count / 6;
    const faces = [X, X, Y, Y, Z, Z].map((axis, i) => {
      const normal = axis.clone().multiplyScalar(i % 2 ? -1 : 1);
      const side = upright.findIndex((u) => u.normal.equals(normal));
      return { start: i * perSide, normal, side, picture: side >= 0 && home.dot(normal) === 1 };
    });
    faces.sort((a, b) => Number(a.picture) - Number(b.picture));

    const position: number[] = [];
    const normals: number[] = [];
    const spot: number[] = [];
    const uv: number[] = [];
    const color: number[] = [];
    const at = new Vector3();
    const geometry = new BufferGeometry();
    const materials: Material[] = [plain];
    let plainCount = 0;
    for (const { start, side, picture } of faces) {
      const right = side < 0 ? X : upright[side].right;
      const up = side < 0 ? Z : Y;
      if (picture) {
        geometry.addGroup(position.length / 3, perSide, materials.length);
        materials.push(sides[side]);
      } else plainCount += perSide;
      for (let i = start; i < start + perSide; i++) {
        at.fromBufferAttribute(from.position, i);
        const x = at.dot(right);
        const y = at.dot(up);
        position.push(at.x, at.y, at.z);
        normals.push(from.normal.getX(i), from.normal.getY(i), from.normal.getZ(i));
        spot.push(x, y);
        uv.push((home.dot(right) + x + 1.5) / 3, (home.y + y + 1.5) / 3);
        color.push(...(side < 0 ? blueTile : greenTile));
      }
    }
    geometry.addGroup(0, plainCount, 0);
    geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
    geometry.setAttribute("spot", new Float32BufferAttribute(spot, 2));
    geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    geometry.setAttribute("color", new Float32BufferAttribute(color, 3));
    return new Mesh(geometry, materials);
  };

  // ---- The cube --------------------------------------------------------------

  const pose = new Group();
  scene.add(pose);
  const blocks: Block[] = [];
  const bodies: Mesh[] = [];
  // Seeded, so the opening looks the same on every visit.
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        if (!x && !y && !z) continue;
        const home = new Vector3(x, y, z);
        const mesh = buildBlock(home);
        bodies.push(mesh);
        pose.add(mesh);
        blocks.push({
          mesh,
          home,
          lift: 0,
          delay: random() * 0.55,
          scatter: new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(8),
          spin: new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(9),
        });
      }

  // Loose blocks keeping the cube company.
  const loose = (
    [
      [-2.55, 1.55, 0.6, 0.2, green],
      [2.45, 1.75, -0.8, 0.28, ink],
      [-2.2, -1.95, 0.9, 0.26, blue],
      [2.35, -1.7, 1.2, 0.15, green],
      [-2.75, -0.35, -1.2, 0.13, ink],
      [-0.9, 2.3, -1.2, 0.14, blue],
    ] as const
  ).map(([x, y, z, size, material], i) => {
    const mesh = new Mesh(box, material);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(size);
    mesh.rotation.set(i * 1.3, i * 2.1, i);
    scene.add(mesh);
    return { mesh, at: mesh.position.clone(), size, phase: i * 1.7 };
  });

  // Soft shadow on an unseen floor.
  const shade = document.createElement("canvas");
  shade.width = shade.height = 128;
  const brush = shade.getContext("2d");
  if (brush) {
    const fade = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, "rgb(30 40 46 / 0.5)");
    fade.addColorStop(0.45, "rgb(30 40 46 / 0.2)");
    fade.addColorStop(1, "rgb(30 40 46 / 0)");
    brush.fillStyle = fade;
    brush.fillRect(0, 0, 128, 128);
  }
  const shadowTexture = new CanvasTexture(shade);
  const shadow = new Mesh(
    new PlaneGeometry(4.4, 0.7),
    new MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, toneMapped: false }),
  );
  shadow.position.set(0, -2.5, -0.5);
  scene.add(shadow);

  // ---- State -----------------------------------------------------------------

  /** Turn of the bottom, middle and top layers. */
  const yaw = [0, 0, 0];
  const speed = [0, 0, 0];
  /** When each layer may start moving: top first, bottom last. */
  const release = [0, 0, 0];
  let target = 0;
  let clock = 0;
  let idle = 0;
  let open = 0;
  let paused = false;
  let shown = 0;
  let onScreen = true;
  let ready = false;
  const entryOn = [0, 1, 2, 3].map((side) => side % images.length);
  const sideNow = () => mod(-Math.round(target / QUARTER), 4);

  const look = new Vector2();
  const lookEased = new Vector2();
  const pointer = new Vector2(9, 9);
  let hit: Vector3 | null = null;
  let pointing = false;
  let drag: { id: number; x: number; from: number; moved: boolean } | null = null;
  let dragYaw = 0;

  /** A single slice turning right round, for the pleasure of it. */
  let twist: {
    axis: Vector3;
    members: Set<Block>;
    progress: number;
    direction: number;
    rush: boolean;
  } | null = null;
  let nextTwist = 5.4;
  let twists = 0;

  const textures: (Texture | undefined)[] = [];
  const place = (side: number, index: number) => {
    entryOn[side] = index;
    const texture = textures[index];
    if (texture) dress(side, texture);
  };
  const fetchTexture = async (index: number) => {
    try {
      textures[index] = await load(images[index]);
    } catch {
      return; // That side stays plain.
    }
    entryOn.forEach((entry, side) => entry === index && place(side, index));
    invalidate();
  };

  const turnTo = (angle: number) => {
    target = angle;
    // A slice in mid-turn has to be out of the way first.
    const wait = twist ? (1 - twist.progress) * 0.32 : 0;
    if (twist) twist.rush = true;
    release[2] = clock + wait;
    release[1] = clock + wait + 0.17;
    release[0] = clock + wait + 0.34;
    nextTwist = clock + 4;
  };

  // ---- Frame -----------------------------------------------------------------

  const raycaster = new Raycaster();
  const turn = new Quaternion();
  const twistTurn = new Quaternion();
  const world = new Vector3();
  let frame = 0;
  let last = 0;

  function update(dt: number) {
    clock += dt;
    if (!paused) idle += dt;

    let motion = 0;
    for (let i = 0; i < 3; i++) {
      if (still) {
        yaw[i] = target;
        continue;
      }
      if (clock < release[i]) continue;
      // A light spring: it arrives with the click of a well-made mechanism.
      speed[i] += ((target - yaw[i]) * 30 - speed[i] * 8.2) * dt;
      yaw[i] += speed[i] * dt;
      motion += Math.abs(speed[i]);
    }
    const settled = !still && motion < 0.02 && clock > release[0] + 0.3;

    const introDone = clock > 2.6;
    if (!twist && settled && introDone && !paused && !drag && !hit && clock > nextTwist) {
      const axis = twists % 2 ? Z : X;
      const slice = twists % 4 < 2 ? 1 : -1;
      const members = new Set(
        blocks.filter((b) => Math.round(world.copy(b.home).applyAxisAngle(Y, yaw[0]).dot(axis)) === slice),
      );
      twist = { axis, members, progress: 0, direction: slice, rush: false };
      twists++;
    }
    let twistAngle = 0;
    if (twist) {
      twist.progress += (dt / 1.9) * (twist.rush ? 6 : 1);
      if (twist.progress >= 1) {
        twist = null;
        nextTwist = clock + 4.5;
      } else twistAngle = easeInOut(twist.progress) * Math.PI * 2 * twist.direction;
    }

    const wish = Math.min(0.04, motion * 0.022) + (twist ? 0.04 : 0);
    open = still ? 0 : MathUtils.damp(open, wish, 5, dt);

    lookEased.x = MathUtils.damp(lookEased.x, look.x, 4, dt);
    lookEased.y = MathUtils.damp(lookEased.y, look.y, 4, dt);
    const arrive = still ? 1 : easeOut(MathUtils.clamp(clock / 2.4, 0, 1));
    pose.rotation.set(
      0.4 + lookEased.y * 0.14,
      -0.56 + lookEased.x * 0.24 + dragYaw + (1 - arrive) * 2.6,
      Math.sin(idle * 0.6) * 0.02,
    );
    pose.position.y = Math.sin(idle * 0.95) * 0.07 + 0.12;

    // Which block is under the pointer?
    if (pointing) {
      pointing = false;
      raycaster.setFromCamera(pointer, camera);
      const [first] = raycaster.intersectObjects(bodies, false);
      hit = first ? first.point.clone() : null;
      area.style.cursor = drag ? "grabbing" : hit ? "grab" : "";
    }

    for (const b of blocks) {
      const layer = b.home.y + 1;
      turn.setFromAxisAngle(Y, yaw[layer]);
      const g = b.mesh;
      const reach =
        hit && !drag ? Math.exp(-(g.getWorldPosition(world).distanceToSquared(hit) / 0.85)) * 0.2 : 0;
      b.lift = still ? 0 : MathUtils.damp(b.lift, reach, 8, dt);
      g.position
        .copy(b.home)
        .multiplyScalar(1 + open + b.lift)
        .applyQuaternion(turn);
      g.quaternion.copy(turn);
      if (twist?.members.has(b)) {
        twistTurn.setFromAxisAngle(twist.axis, twistAngle);
        g.position.applyQuaternion(twistTurn);
        g.quaternion.premultiply(twistTurn);
      }
      // The opening: blocks fly in from all around and find their places.
      const t = still ? 1 : easeOut(MathUtils.clamp((clock - b.delay) / 1.7, 0, 1));
      if (t < 1) {
        g.position.addScaledVector(b.scatter, 1 - t);
        g.rotation.set(
          g.rotation.x + b.spin.x * (1 - t),
          g.rotation.y + b.spin.y * (1 - t),
          g.rotation.z + b.spin.z * (1 - t),
        );
      }
      // Small while far out, so none is seen crossing the edge of the canvas.
      g.scale.setScalar(Math.max(0.001, MathUtils.smoothstep(t, 0.25, 0.9)));
    }

    for (const l of loose) {
      const t = still ? 1 : easeOut(MathUtils.clamp((clock - 1.3 - l.phase * 0.06) / 1.4, 0, 1));
      const depth = 0.1 + l.size * 0.9;
      l.mesh.position.set(
        l.at.x * (1 + open * 0.8) - lookEased.x * depth,
        l.at.y * (1 + open * 0.5) + Math.sin(idle * 0.8 + l.phase) * 0.12 + lookEased.y * depth,
        l.at.z,
      );
      if (!paused && !still) {
        l.mesh.rotation.x += dt * 0.22;
        l.mesh.rotation.y += dt * 0.3;
      }
      l.mesh.scale.setScalar(Math.max(0.001, l.size * t));
    }
    shadow.material.opacity = arrive * (0.9 - Math.sin(idle * 0.95) * 0.1);
  }

  function tick(now: number) {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    update(dt);
    renderer.render(scene, camera);
    if (!still && onScreen && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function invalidate() {
    if (!frame && ready) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  // ---- Listening -------------------------------------------------------------

  const control = new AbortController();
  const { signal } = control;

  let width = 0;
  let height = 0;
  const fit = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    // Sharp, within what a modest graphics chip can fill sixty times a second.
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio, 1.4), 2, Math.sqrt(2.6e6 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // The canvas reaches past its frame (see HeroCube), so nothing is cut off in flight.
    const distance = (2.62 * OVERSCAN) / Math.sin(MathUtils.degToRad(camera.fov / 2));
    camera.position.z = distance / Math.min(1, camera.aspect);
    // Close round the cube: some phones have little depth precision to share out.
    camera.near = camera.position.z - 9;
    camera.far = camera.position.z + 9;
    camera.updateProjectionMatrix();
    // Resizing wipes the canvas, so it is painted again before anyone sees it.
    update(0);
    renderer.render(scene, camera);
    invalidate();
  };
  const resize = new ResizeObserver(fit);
  const watch = new IntersectionObserver(
    (entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      if (onScreen) invalidate();
    },
    { rootMargin: "25%" },
  );
  document.addEventListener("visibilitychange", () => !document.hidden && invalidate(), { signal });

  const aim = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    pointing = true;
  };
  const onControl = (e: Event) => e.target instanceof Element && !!e.target.closest("a, button");

  area.addEventListener(
    "pointermove",
    (e) => {
      if (drag?.id === e.pointerId) {
        const dx = e.clientX - drag.x;
        if (Math.abs(dx) > 4) drag.moved = true;
        dragYaw = (dx / canvas.clientHeight) * 2.8;
        if (still) invalidate();
        return;
      }
      if (e.pointerType !== "mouse" || still) return;
      look.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      if (onControl(e)) {
        hit = null;
        area.style.cursor = "";
      } else aim(e);
    },
    { signal },
  );
  area.addEventListener(
    "pointerleave",
    () => {
      hit = null;
      area.style.cursor = "";
    },
    { signal },
  );
  area.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || onControl(e)) return;
      aim(e);
      raycaster.setFromCamera(pointer, camera);
      pointing = false;
      if (!raycaster.intersectObjects(bodies, false).length) return;
      if (e.pointerType === "mouse") e.preventDefault();
      if (twist) twist.rush = true;
      drag = { id: e.pointerId, x: e.clientX, from: target, moved: false };
      area.setPointerCapture(e.pointerId);
      area.style.cursor = "grabbing";
    },
    { signal },
  );
  const drop = (e: PointerEvent) => {
    if (drag?.id !== e.pointerId) return;
    const { moved } = drag;
    drag = null;
    area.style.cursor = "";
    hit = null;
    // Hand the turn over to the layers, which then settle on the nearest side.
    for (let i = 0; i < 3; i++) yaw[i] += dragYaw;
    const steps =
      dragYaw > 0.35
        ? Math.ceil((dragYaw - 0.35) / QUARTER)
        : dragYaw < -0.35
          ? -Math.ceil((-dragYaw - 0.35) / QUARTER)
          : 0;
    dragYaw = 0;
    if (!moved) return;
    turnTo(target + steps * QUARTER);
    shown = entryOn[sideNow()];
    onSelect(shown);
    invalidate();
  };
  area.addEventListener("pointerup", drop, { signal });
  area.addEventListener("pointercancel", drop, { signal });

  // The two sides on view first; the rest can follow.
  await Promise.all([0, 1].filter((i) => i < images.length).map(fetchTexture));
  await pause();
  await renderer.compileAsync(scene, camera);
  ready = true;
  fit();
  resize.observe(canvas);
  watch.observe(canvas);
  images.forEach((_, i) => i > 1 && void fetchTexture(i));

  return {
    show(index) {
      if (index === shown) return;
      shown = index;
      const here = sideNow();
      // Nearest side already showing it; otherwise it takes the next side round.
      const step = [1, -1, 2].find((s) => entryOn[mod(here + s, 4)] === index);
      if (step === undefined) place(mod(here + 1, 4), index);
      turnTo(target - (step ?? 1) * QUARTER);
      invalidate();
    },
    setPaused(value) {
      paused = value;
    },
    dispose() {
      control.abort();
      resize.disconnect();
      watch.disconnect();
      cancelAnimationFrame(frame);
      area.style.cursor = "";
      textures.forEach((t) => t?.dispose());
      shadowTexture.dispose();
      [box, ...bodies.map((mesh) => mesh.geometry)].forEach((g) => g.dispose());
      [plain, ink, blue, green, ...sides].forEach((material) => material.dispose());
      renderer.dispose();
    },
  };
}
