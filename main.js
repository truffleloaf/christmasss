import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// Palette and picker order. Keep existing indices stable for shared cards.
const red = 0xd94349,
  cream = 0xfff3dc,
  pink = 0xff969e,
  gold = 0xffc344,
  mint = 0x80bfae;
const brown = 0x442521,
  biscuit = 0xc97a39,
  white = 0xfffaf0;
const fir = [0x51866b, 0x629879, 0x78a987];
// Keep IDs stable when reordering or removing entries. Use short letters/digits.
// cup is [right, up] in scene units, relative to the lower chest. Try steps of 0.05.
// mouth is the sip height as a fraction of the visible artwork, measured from the feet.
// Supply transparent, losslessly compressed PNGs. Only the active image goes to the GPU.
const animals = [
  { id: '01', image: './public/animals/animal-01.png', cup: [0.1, 0.01], mouth: 0.46 },
  { id: '02', image: './public/animals/animal-02.png', cup: [0.05, 0.06], mouth: 0.54 },
  { id: '03', image: './public/animals/animal-03.png', cup: [0.04, 0.05], mouth: 0.53 },
  { id: '04', image: './public/animals/animal-04.png', cup: [0.02, 0.12], mouth: 0.54 },
  { id: '05', image: './public/animals/animal-05.png', cup: [-0.04, -0.05], mouth: 0.51 },
  { id: '06', image: './public/animals/animal-06.png', cup: [0, 0.01], mouth: 0.53 },
  { id: '07', image: './public/animals/animal-07.png', cup: [0.03, 0.02], mouth: 0.46 },
  { id: '08', image: './public/animals/animal-08.png', cup: [0.03, -0.08], mouth: 0.42 },
  { id: '09', image: './public/animals/animal-09.png', cup: [0, 0.06], mouth: 0.53 },
  { id: '10', image: './public/animals/animal-10.png', cup: [0, 0.01], mouth: 0.49 },
  { id: '11', image: './public/animals/animal-11.png', cup: [0, -0.17], mouth: 0.41 },
  { id: '12', image: './public/animals/animal-12.png', cup: [0, 0.07], mouth: 0.47 },
  { id: '13', image: './public/animals/animal-13.png', cup: [0, 0.03], mouth: 0.51 },
  { id: '14', image: './public/animals/animal-14.png', cup: [0, 0.04], mouth: 0.5 },
  { id: '15', image: './public/animals/animal-15.png', cup: [0, 0.14], mouth: 0.57 },
  { id: '16', image: './public/animals/animal-16.png', cup: [0.12, 0], mouth: 0.48 },
  { id: '17', image: './public/animals/animal-17.png', cup: [-0.01, -0.13], mouth: 0.35 },
  { id: '18', image: './public/animals/animal-18.png', cup: [0.02, -0.02], mouth: 0.49 },
  { id: '19', image: './public/animals/animal-19.png', cup: [0, 0.12], mouth: 0.58 },
  { id: '20', image: './public/animals/animal-20.png', cup: [-0.03, -0.15], mouth: 0.43 },
];
const flavors = [
  ['Coffee', 0x75402c],
  ['Mint', 0xa2edcb],
  ['Caramel', 0xe7a341],
  ['Strawberry', 0xff91ad],
  ['Matcha', 0x88ae43],
];
const ornaments = [
  ['Cherry bauble', red],
  ['Blush bauble', 0xff99b3],
  ['Blue bauble', 0x92c9ec],
  ['Gold drop', gold],
  ['Pink bow', 0xef8293],
];
const cookies = ['Gingerbread friend', 'Star cookie', 'Candy cane', 'Heart cookie'];
const stars = [
  ['Golden star', gold, 5],
  ['Blush star', pink, 5],
  ['Snow star', white, 6],
  ['Golden sparkle', gold, 4],
];
const toppings = ['Marshmallows', 'Whipped cream', 'Candy cane stirrer', 'Cinnamon', 'Cookie on saucer'];
// Each slot is [tier, angle around the tree]. Each decoration ID includes its color.
const slots = [
  [1, 0],
  [0, -0.54],
  [2, 0.38],
  [0, 0.45],
  [1, -0.72],
  [1, 0.72],
  [0, 0],
  [2, -0.38],
  [0, -1],
  [0, 1],
];
const fresh = () => ({
  animal: animals[Math.floor(Math.random() * animals.length)]?.id,
  star: 0,
  drink: 0,
  bits: 0,
  items: slots.map(() => 0),
});

// v2 stores a stable artwork ID, then topper, flavor, topping bits and ten slots.
// Old procedural characters have no exact artwork equivalent. Open those links as new scenes.
function encodeCard(d) {
  return '#card=2.' + d.animal + '.' + d.star + d.drink + d.bits.toString(32) + d.items.join('');
}
function decodeCard(hash) {
  const match = /^#card=2\.([a-zA-Z0-9-]{1,32})\.([0-3][0-4][0-9a-v][0-9]{10})$/.exec(hash);
  if (!match || !animals.some((a) => a.id === match[1])) return null;
  const [, animal, s] = match;
  return {
    animal,
    star: +s[0],
    drink: +s[1],
    bits: parseInt(s[2], 32),
    items: [...s.slice(3)].map(Number),
  };
}
const incoming = decodeCard(location.hash);
let design = incoming || fresh(),
  mode = incoming ? 'received' : 'home',
  changed = false,
  tab = 0;
const $ = (s) => document.querySelector(s),
  canvas = $('canvas'),
  stage = $('#stage');
canvas.setAttribute('aria-label', 'Christmas tree and coffee');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 50);
const key = new T.DirectionalLight(0xffeed9, 2.05);
key.position.set(-4, 7, 4);
key.castShadow = true;
Object.assign(key.shadow.camera, { left: -4, right: 4, top: 5, bottom: -3, near: 0.1, far: 19 });
key.shadow.camera.updateProjectionMatrix();
key.shadow.mapSize.set(1024, 1024);
key.shadow.bias = -0.00035;
key.shadow.normalBias = 0.015;
key.shadow.radius = 4;
const rim = new T.DirectionalLight(0xffe4c6, 1.6);
rim.position.set(3, 4, -3);
scene.add(key, rim, new T.HemisphereLight(0xfff7ef, 0xffe3cf, 1.48));
const PI = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  clamp = T.MathUtils.clamp;
const sphere = new T.SphereGeometry(1, 36, 24),
  small = new T.SphereGeometry(1, 16, 12),
  mats = new Map();
function add(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
const group = (p, ...xyz) => add(p, new T.Group(), ...xyz);
function felt(color) {
  if (mats.has(color)) return mats.get(color);
  const m = new T.MeshStandardMaterial({ color, roughness: 1 });
  // Fine wool grain and a pale grazing edge, with no image textures.
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 seed = fract(gl_FragCoord.xyx * .1031);
      seed += dot(seed,seed.yzx+33.33);
      float grain = fract((seed.x+seed.y)*seed.z);
      float fuzz = pow(1.0-abs(dot(normal,normalize(vViewPosition))),3.0);
      outgoingLight = outgoingLight*(.86+.28*grain)+fuzz*(diffuseColor.rgb*.28+.045);
      #include <opaque_fragment>`,
    );
  };
  mats.set(color, m);
  return m;
}
function mesh(p, geo, c, ...xyz) {
  const o = add(p, new T.Mesh(geo, c.isMaterial ? c : felt(c)), ...xyz);
  o.castShadow = o.receiveShadow = true;
  return o;
}
function ball(p, c, x, y, z, a, b = a, d = a) {
  const o = mesh(p, Math.max(a, b, d) < 0.15 ? small : sphere, c, x, y, z);
  o.scale.set(a, b, d);
  return o;
}
function line(p, c, r, points) {
  const curve = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
  return mesh(p, new T.TubeGeometry(curve, Math.max(14, points.length * 3), r, 8), c);
}
// A light dusting of fibers breaks up the silhouettes of the larger stuffed pieces.
function wool(o, n = 3000) {
  const g = o.geometry,
    pos = g.attributes.position,
    idx = g.index,
    pts = [];
  const a = new T.Vector3(),
    b = a.clone(),
    c = a.clone(),
    s = o.scale;
  for (let i = 0; i < n; i++) {
    const j = 3 * Math.floor((Math.random() * idx.count) / 3);
    a.fromBufferAttribute(pos, idx.getX(j));
    b.fromBufferAttribute(pos, idx.getX(j + 1));
    c.fromBufferAttribute(pos, idx.getX(j + 2));
    const u = Math.sqrt(Math.random()),
      v = Math.random();
    a.multiplyScalar(1 - u)
      .addScaledVector(b, u * (1 - v))
      .addScaledVector(c, u * v);
    const end = a
      .clone()
      .multiply(s)
      .normalize()
      .multiplyScalar(0.008 + 0.014 * Math.random())
      .divide(s)
      .add(a);
    pts.push(a, end);
  }
  const fibers = new T.LineSegments(
    new T.BufferGeometry().setFromPoints(pts),
    new T.LineBasicMaterial({
      color: o.material.color,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  o.add(fibers);
  return o;
}
// Rounded, beveled felt cutouts for stars, hearts and cookies.
function cut(p, c, points, depth, bevel, x = 0, y = 0, z = 0) {
  const path = new T.Shape(),
    mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  path.moveTo(...mid(points.at(-1), points[0]));
  points.forEach((v, i) => {
    const prev = points[(i + points.length - 1) % points.length],
      next = points[(i + 1) % points.length];
    path.lineTo(...v.map((a, k) => a * 0.76 + prev[k] * 0.24));
    path.quadraticCurveTo(...v, ...v.map((a, k) => a * 0.76 + next[k] * 0.24));
  });
  path.closePath();
  const geo = new T.ExtrudeGeometry(path, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 5,
    curveSegments: 5,
  });
  geo.translate(0, 0, -depth / 2);
  return mesh(p, geo, c, x, y, z);
}
function star(p, c, n, r) {
  return cut(
    p,
    c,
    Array.from({ length: n * 2 }, (_, i) => {
      const a = (i * PI) / n,
        d = r * (i % 2 ? 0.46 : 1);
      return [sin(a) * d, cos(a) * d];
    }),
    r * 0.21,
    r * 0.14,
  );
}
function heart(p, c, r, x, y, z) {
  return cut(
    p,
    c,
    [
      [0, -1],
      [-0.87, -0.12],
      [-0.9, 0.53],
      [-0.5, 0.8],
      [0, 0.45],
      [0.5, 0.8],
      [0.9, 0.53],
      [0.87, -0.12],
    ].map((q) => q.map((k) => k * r)),
    r * 0.14,
    r * 0.09,
    x,
    y,
    z,
  );
}
function bow(p, c) {
  for (const side of [-1, 1]) {
    ball(p, c, side * 0.096, 0.02, 0, 0.098, 0.083, 0.052).rotation.z = side * 0.38;
    ball(p, c, side * 0.06, -0.083, 0, 0.041, 0.1, 0.026).rotation.z = side * 0.5;
  }
  ball(p, c, 0, 0, 0.04, 0.055);
}
function cane(p) {
  const pts = [
    [0, -0.17, 0],
    [0, 0.1, 0],
    [0.025, 0.15, 0],
    [0.077, 0.16, 0],
    [0.12, 0.125, 0],
    [0.12, 0.092, 0],
  ];
  line(p, white, 0.034, pts);
  for (let i = 0; i < 4; i++)
    line(p, red, 0.035, [
      [0, -0.15 + i * 0.071, 0],
      [0, -0.12 + i * 0.071, 0],
    ]);
  line(p, red, 0.035, pts.slice(2, 4));
  line(p, red, 0.035, pts.slice(4));
  ball(p, white, 0, -0.17, 0, 0.034);
  ball(p, red, 0.12, 0.092, 0, 0.034);
}
function decoration(p, id) {
  const g = group(p),
    c = ornaments[id - 1]?.[1];
  if (id <= 4) {
    ball(g, gold, 0, 0.136, 0, 0.047, 0.046, 0.044);
    ball(g, c, 0, 0, 0, id === 4 ? 0.103 : 0.14, id === 4 ? 0.17 : 0.14, 0.135);
    ball(g, cream, -0.045, 0.056, 0.117, 0.018);
  } else if (id === 5) bow(g, c);
  else if (id === 6) {
    ball(g, biscuit, 0, 0.096, 0, 0.083, 0.084, 0.043);
    ball(g, biscuit, 0, -0.035, 0, 0.072, 0.098, 0.04);
    for (const s of [-1, 1]) {
      ball(g, biscuit, s * 0.089, 0.006, 0, 0.079, 0.039, 0.035).rotation.z = s * 0.19;
      ball(g, biscuit, s * 0.055, -0.117, 0, 0.043, 0.075, 0.038).rotation.z = s * 0.5;
      ball(g, brown, s * 0.028, 0.109, 0.042, 0.01);
      ball(g, cream, s * 0.121, 0.012, 0.032, 0.009, 0.031, 0.007);
    }
    line(g, cream, 0.007, [
      [-0.026, 0.081, 0.043],
      [0, 0.066, 0.044],
      [0.026, 0.081, 0.043],
    ]);
    for (const y of [0, -0.054]) ball(g, red, 0, y, 0.04, 0.016);
  } else if (id === 7) {
    star(g, biscuit, 5, 0.185);
    star(g, cream, 5, 0.127).position.z = 0.038;
  } else if (id === 8) {
    cane(g);
    g.rotation.z = 0.32;
  } else {
    heart(g, biscuit, 0.165, 0, 0, 0);
    heart(g, pink, 0.132, 0, 0, 0.031);
  }
  return g;
}
function topper(p, id) {
  const g = group(p),
    [, c, n] = stars[id];
  star(g, c, n, 0.38);
  if (id === 1 || id === 2) star(g, id === 1 ? cream : gold, n, 0.19).position.z = 0.095;
  return g;
}

// Soft contact shadows, glows and snow all reuse a radial texture.
function radial(stops) {
  const el = document.createElement('canvas');
  el.width = el.height = 128;
  const ctx = el.getContext('2d'),
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, alpha] of stops) gradient.addColorStop(at, 'rgba(255,255,255,' + alpha + ')');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(el);
}
const mist = radial([
    [0, 1],
    [0.32, 0.61],
    [0.7, 0.12],
    [1, 0],
  ]),
  dot = radial([
    [0, 1],
    [0.42, 0.95],
    [1, 0],
  ]);
function glow(p, c, x, y, z, size, opacity) {
  const o = add(
    p,
    new T.Sprite(
      new T.SpriteMaterial({ map: mist, color: c, opacity, transparent: true, depthWrite: false }),
    ),
    x,
    y,
    z,
  );
  o.scale.setScalar(size);
  return o;
}
function shadow(p, w, d, opacity) {
  const o = add(
    p,
    new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({
        map: mist,
        color: 0x865731,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    ),
    0,
    0,
    0,
  );
  o.rotation.x = -PI / 2;
}
const tree = group(scene),
  friend = group(scene),
  pine = group(tree),
  body = group(friend);
shadow(tree, 4.6, 3.5, 0.24);
shadow(tree, 1.8, 1.7, 0.39);
shadow(friend, 3.6, 2.8, 0.3);
shadow(friend, 2.45, 1.8, 0.4);
const trunk = [
  [0, 0],
  [0.23, 0],
  [0.31, 0.028],
  [0.34, 0.09],
  [0.34, 0.62],
  [0, 0.62],
];
wool(
  mesh(
    pine,
    new T.LatheGeometry(
      trunk.map((v) => new T.Vector2(...v)),
      40,
    ),
    0xb77e51,
  ),
);
const tiers = [
  [0.48, 1.48, 1.49],
  [1.3, 1.17, 1.4],
  [2.07, 0.85, 1.32],
];
// Rounded skirts with gently scalloped hems. The same profile positions the lights.
const profile = [
  [0, 0.02],
  [0.74, 0.02],
  [0.93, 0.055],
  [1, 0.14],
  [0.99, 0.22],
  [0.86, 0.39],
  [0.61, 0.62],
  [0.34, 0.88],
  [0.14, 1],
  [0, 1.01],
];
function surface(i, a, h, extra = 0) {
  const [base, r, height] = tiers[i];
  const k = profile.findIndex((v) => v[1] >= h),
    [r0, h0] = profile[k - 1],
    [r1, h1] = profile[k];
  const radius = r * (r0 + ((r1 - r0) * (h - h0)) / (h1 - h0)) + extra;
  return [sin(a) * radius, base + h * height + 0.047 * cos(7 * a + 1.2 * i) * (1 - h), cos(a) * radius];
}
const lights = [];
const bulb = new T.MeshBasicMaterial({ color: 0xffefac });
tiers.forEach(([base, r, height], i) => {
  const curve = new T.SplineCurve(profile.map(([x, y]) => new T.Vector2(x * r, y * height)));
  const geo = new T.LatheGeometry(curve.getPoints(54), 100),
    pos = geo.attributes.position;
  for (let j = 0; j < pos.count; j++) {
    const a = Math.atan2(pos.getX(j), pos.getZ(j)),
      h = pos.getY(j) / height;
    pos.setY(j, h * height + 0.047 * cos(7 * a + 1.2 * i) * (1 - h));
  }
  geo.computeVertexNormals();
  wool(mesh(pine, geo, fir[i], 0, base, 0), 9000);
  const strand = (a, offset) => surface(i, a, 0.47 - 0.071 * cos(3 * a + i * 1.9), offset);
  line(
    pine,
    0xd7aa63,
    0.012,
    Array.from({ length: 81 }, (_, j) => strand((j * PI) / 40, 0.017)),
  );
  const count = 24 - i * 5;
  for (let j = 0; j < count; j++) {
    const a = ((j + 0.25) * 2 * PI) / count;
    ball(pine, bulb, ...strand(a, 0.041), 0.047);
    lights.push(glow(pine, 0xffd25a, ...strand(a, 0.092), 0.33, 0.44));
  }
});
const crown = group(pine, 0, 3.63, 0.18),
  halo = glow(crown, 0xffcb55, 0, 0, -0.14, 1.65, 0.4);
const glint = star(crown, white, 4, 0.078);
glint.position.set(0.21, 0.135, 0.13);
let topStar;
const placed = [];
function remove(o) {
  if (!o) return;
  o.removeFromParent();
  o.traverse((m) => {
    if (m.geometry && m.geometry !== sphere && m.geometry !== small && !m.isSprite) m.geometry.dispose();
  });
}
const pops = new Map();
function pop(o) {
  if (!reduce) {
    o.scale.setScalar(0.01);
    pops.set(o, performance.now());
  }
}
function setStar(animate = false) {
  remove(topStar);
  topStar = topper(crown, design.star);
  if (animate) pop(topStar);
}
function setSlot(j, animate = false) {
  remove(placed[j]);
  placed[j] = null;
  if (!design.items[j]) return;
  const [i, a] = slots[j],
    o = (placed[j] = decoration(pine, design.items[j]));
  o.position.set(...surface(i, a, 0.241, 0.073));
  o.rotation.y = a * 0.79;
  o.userData.slot = j;
  if (animate) pop(o);
}
setStar();
slots.forEach((_, j) => setSlot(j));

// The saucer travels with the cup during a sip.
function topping(p, id) {
  const g = group(p);
  if (id === 0) {
    for (const [x, y, z] of [
      [-0.15, 0.04, 0.05],
      [-0.08, 0.046, 0.155],
      [-0.19, 0.05, -0.075],
    ])
      mesh(g, new T.CapsuleGeometry(0.05, 0.041, 5, 12), white, x, y, z).rotation.z = x * 3;
  } else if (id === 1) {
    const swirl = Array.from({ length: 65 }, (_, i) => {
      const t = i / 64,
        a = t * PI * 5,
        r = 0.111 * (1 - t);
      return [cos(a) * r, 0.042 + 0.17 * t, sin(a) * r];
    });
    line(g, cream, 0.056, swirl);
    ball(g, cream, 0, 0.21, 0, 0.055);
  } else if (id === 2) {
    const stick = group(g, 0.18, 0.146, -0.055);
    cane(stick);
    stick.rotation.z = -0.32;
  } else if (id === 3) {
    for (let j = 0; j < 34; j++) {
      const a = j * 2.4,
        r = 0.2 * Math.sqrt((j + 0.5) / 34);
      ball(g, biscuit, cos(a) * r, 0.012, sin(a) * r, 0.012, 0.008, 0.015);
    }
  } else {
    ball(g, biscuit, 0.34, -0.405, 0.21, 0.155, 0.045, 0.144);
    for (let i = 0; i < 6; i++)
      ball(g, brown, 0.34 + 0.09 * sin(i * 4), -0.365, 0.21 + 0.082 * cos(i * 4), 0.017);
  }
  return g;
}
// The plane pivots at the feet. Its unlit sRGB texture preserves the original colors.
// The cup stays separate, so swapping a character never resets the drink.
const portrait = group(body);
const artMaterial = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
const art = add(portrait, new T.Mesh(new T.PlaneGeometry(1, 1), artMaterial));
portrait.visible = false;
art.renderOrder = 1;
const tray = group(body);
tray.scale.setScalar(1.15);
const missing = new Set(),
  images = new Map();
let active = null,
  switching = false,
  swapStart = 0,
  pending = null;

// Decode just the selected image and its two neighbors. Browser caching handles revisits.
function loadImage(animal) {
  if (missing.has(animal.id)) return Promise.resolve(null);
  if (!images.has(animal.id)) {
    const img = new Image();
    img.decoding = 'async';
    img.src = animal.image;
    images.set(
      animal.id,
      img
        .decode()
        .then(() => img)
        .catch(() => {
          missing.add(animal.id);
          return null;
        }),
    );
  }
  return images.get(animal.id);
}
function neighbor(step) {
  const i = animals.indexOf(active);
  for (let n = 1; n < animals.length; n++) {
    const a = animals[(i + step * n + animals.length) % animals.length];
    if (!missing.has(a.id)) return a;
  }
}
function preload() {
  const keep = [active];
  if (mode === 'coffee' && active) {
    for (const step of [-1, 1]) {
      const a = neighbor(step);
      if (a) {
        keep.push(a);
        loadImage(a);
      }
    }
  }
  for (const id of images.keys()) if (!keep.some((a) => a?.id === id)) images.delete(id);
}

// Measure transparent margins at thumbnail size. Only the plane placement changes.
// The source PNG itself is never cropped, recolored or redrawn.
function bounds(img) {
  const probe = document.createElement('canvas');
  probe.width = probe.height = 128;
  const ctx = probe.getContext('2d');
  ctx.drawImage(img, 0, 0, 128, 128);
  const pixels = ctx.getImageData(0, 0, 128, 128).data;
  let left = 128,
    right = 0,
    top = 128,
    bottom = 0;
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      if (pixels[(y * 128 + x) * 4 + 3] < 12) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  return right > left ? { left, right, top, bottom, pixels } : null;
}
// A faint cream fringe follows the PNG alpha, leaving opaque artwork untouched.
artMaterial.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    `
    vec4 ink=texture2D(map,vMapUv);
    vec2 d=vec2(.003,0.);
    float edge=(texture2D(map,vMapUv+d.xy).a+texture2D(map,vMapUv-d.xy).a+
                texture2D(map,vMapUv+d.yx).a+texture2D(map,vMapUv-d.yx).a)*.065*(1.-ink.a);
    diffuseColor=vec4((ink.rgb*ink.a+vec3(1.,.9,.78)*edge)/max(.00001,ink.a+edge),ink.a+edge);
  `,
  );
};
function showAnimal({ animal, img, box }) {
  const { left, right, top, bottom } = box;
  const aspect = img.naturalWidth / img.naturalHeight;
  const scale = Math.min(2.48 / ((right - left) * aspect), 3.16 / (bottom - top));
  const height = (bottom - top) * scale;
  art.scale.set(128 * aspect * scale, 128 * scale, 1);
  art.position.set((64 - (left + right) / 2) * aspect * scale, (bottom - 64) * scale, 0);
  artMaterial.map?.dispose();
  artMaterial.map = new T.Texture(img);
  artMaterial.map.colorSpace = T.SRGBColorSpace;
  artMaterial.map.needsUpdate = true;
  artMaterial.needsUpdate = true;
  art.userData.pixels = box.pixels;
  active = animal;
  design.animal = animal.id;
  tray.userData.height = height;
  portrait.visible = true;
  canvas.setAttribute('aria-label', 'Christmas tree and character ' + animal.id + ' with coffee');
  preload();
}
async function selectAnimal(step = 0) {
  if (switching) return;
  switching = true;
  let animal = step ? neighbor(step) : animals.find((a) => a.id === design.animal);
  while (animal) {
    const img = await loadImage(animal);
    const box = img && bounds(img);
    if (box) {
      const next = { animal, img, box };
      if (step && !reduce) {
        pending = next;
        swapStart = now();
        return; // animate() exchanges textures at the smallest point of the pop.
      }
      showAnimal(next);
      if (step) changed = true;
      break;
    }
    missing.add(animal.id);
    if (mode === 'received') {
      // Never substitute a different character in someone's postcard.
      history.replaceState(null, '', location.pathname + location.search);
      design = fresh();
      setStar();
      slots.forEach((_, j) => setSlot(j));
      extras.forEach((o) => (o.visible = false));
      enter('home');
    }
    const available = animals.filter((a) => !missing.has(a.id));
    animal = step ? neighbor(step) : available[Math.floor(Math.random() * available.length)];
  }
  switching = false;
  buildUI();
}
ball(tray, cream, 0, -0.485, 0, 0.563, 0.052, 0.477);
const cupProfile = [
  [0, -0.448],
  [0.184, -0.448],
  [0.29, -0.376],
  [0.35, -0.14],
  [0.353, 0],
  [0.337, 0.025],
  [0.31, 0],
  [0.305, -0.09],
  [0, -0.09],
];
mesh(
  tray,
  new T.LatheGeometry(
    cupProfile.map((v) => new T.Vector2(...v)),
    48,
  ),
  mint,
);
mesh(tray, new T.TorusGeometry(0.134, 0.042, 12, 32), mint, 0.352, -0.161, 0.082);
heart(tray, cream, 0.105, 0, -0.208, 0.333);
const liquid = new T.MeshStandardMaterial({ color: flavors[design.drink][1], roughness: 0.55 });
ball(tray, liquid, 0, -0.018, 0, 0.312, 0.022, 0.312);
const extras = toppings.map((_, i) => topping(tray, i));
extras.forEach((o, i) => (o.visible = !!(design.bits & (1 << i))));
const steam = [-1, 1].map((s) => {
  const m = new T.MeshBasicMaterial({
    color: white,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  });
  return line(tray, m, 0.013, [
    [0, 0, 0],
    [s * 0.029, 0.077, 0],
    [-s * 0.012, 0.166, 0],
    [0, 0.238, 0],
  ]);
});
steam.forEach((o) => (o.renderOrder = 2));
const hints = [tree, friend].map((p, i) => {
  const g = group(p, i ? 1.15 : -1.26, i ? 2.38 : 2.73, 0.4);
  glow(g, 0xffca54, 0, 0, 0, 0.59, 0.52);
  star(g, gold, 4, 0.114);
  const tiny = star(g, gold, 4, 0.054);
  tiny.position.set(0.13, 0.15, 0);
  return g;
});

// Icon-only controls. Accessible names are available to keyboards and screen readers.
const paths = {
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  back: 'M19 12H5m7-7-7 7 7 7',
  send: 'M21 3 3 10l8 3 3 8 7-18Zm0 0L11 13',
  save: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  link: 'M10 14a4 4 0 0 0 6 0l4-4a4.25 4.25 0 0 0-6-6l-2 2m2 4a4 4 0 0 0-6 0l-4 4a4.25 4.25 0 0 0 6 6l2-2',
  new: 'M10 3 4 11h3l-5 7h15l-5-7h3L10 3Zm0 15v3m9-17v6m-3-3h6',
  ok: 'M4 12l5 5L20 6',
  error: 'M6 6l12 12M18 6 6 18',
};
const svg = (id) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[id] +
  '"/></svg>';
const icons = new Map();
function thumbnail(kind, id) {
  const name = kind + id;
  if (!icons.has(name)) {
    const studio = new T.Scene(),
      model = group(studio);
    const light = new T.DirectionalLight(0xffeed9, 2);
    light.position.set(-4, 7, 4);
    studio.add(light, new T.HemisphereLight(0xfffaf6, 0xffdfcd, 1.8));
    if (kind === 'star') topper(model, id);
    else if (kind === 'orn') decoration(model, id + 1);
    else if (kind === 'cookie') decoration(model, id + 6);
    else if (kind === 'drink') {
      ball(model, cream, 0, 0, 0, 0.42, 0.26, 0.42);
      mesh(model, new T.TorusGeometry(0.13, 0.043, 10, 24), cream, 0.411, 0, 0).rotation.x = PI / 2;
      ball(model, flavors[id][1], 0, 0.13, 0, 0.345, 0.14, 0.345);
      heart(model, white, 0.105, 0, 0.273, 0).rotation.x = -PI / 2;
      model.rotation.x = 1;
    } else {
      topping(model, id);
      model.rotation.x = 0.45;
    }
    const box = new T.Box3().setFromObject(model),
      size = box.getSize(new T.Vector3());
    model.position.sub(box.getCenter(new T.Vector3()));
    const r = Math.max(size.x, size.y) * 0.71,
      cam = new T.OrthographicCamera(-r, r, r, -r, 0.01, 10);
    cam.position.z = 4;
    const old = renderer.getSize(new T.Vector2());
    renderer.setSize(112, 112, false);
    renderer.clear();
    renderer.render(studio, cam);
    icons.set(name, canvas.toDataURL());
    renderer.setSize(old.x, old.y, false);
    remove(model);
  }
  return '<img alt="" draggable="false" src="' + icons.get(name) + '">';
}
function button(parent, label, icon, action, pressed) {
  const b = document.createElement('button');
  b.setAttribute('aria-label', label);
  if (pressed !== undefined) b.setAttribute('aria-pressed', pressed);
  b.innerHTML = icon;
  b.onclick = action;
  parent.append(b);
  return b;
}
const editing = () => mode === 'tree' || mode === 'coffee',
  card = () => mode === 'preview' || mode === 'received';
let reaction = -10,
  previous = 'home',
  hover = '',
  bounce = -10;
const now = () => performance.now() / 1000;
function enter(next) {
  if (next === 'preview' && switching) return;
  if (next === 'preview') previous = mode;
  if (next !== 'preview' && mode !== 'preview') tab = 0;
  mode = next;
  hover = '';
  canvas.style.cursor = '';
  document.body.className = card() ? 'card' : editing() ? 'edit' : '';
  buildUI();
  if (active) preload();
  if (card()) hints.forEach((g) => (g.visible = false));
  resize();
}
function back() {
  enter(mode === 'preview' ? previous : 'home');
}
function update(kind, i) {
  if (!editing()) return;
  if (kind === 'orn' || kind === 'cookie') {
    const j = design.items.indexOf(0);
    if (j < 0) return;
    design.items[j] = i + (kind === 'orn' ? 1 : 6);
    setSlot(j, true);
  } else if (kind === 'remove') {
    design.items[i] = 0;
    setSlot(i);
  } else if (kind === 'star') {
    design.star = i;
    setStar(true);
  } else {
    if (kind === 'drink') design.drink = i;
    else {
      design.bits ^= 1 << i;
      extras[i].visible = !!(design.bits & (1 << i));
      if (extras[i].visible) pop(extras[i]);
    }
    reaction = now();
  }
  changed = true;
  buildUI();
}
function buildUI() {
  const focused = document.activeElement.getAttribute('aria-label');
  const tools = $('#tools'),
    targets = $('#targets'),
    tabs = $('#tabs'),
    items = $('#items');
  for (const el of [tools, targets, tabs, items]) el.replaceChildren();
  $('#picker').hidden = !editing();
  if (mode === 'received') {
    button(tools, 'Make my own postcard', svg('new'), () => {
      history.replaceState(null, '', location.pathname + location.search);
      location.reload();
    });
  } else if (mode === 'preview') {
    button(tools, 'Back', svg('back'), back);
    button(tools, 'Save or share PNG', svg('save'), saveCard);
    button(tools, 'Copy postcard link', svg('link'), copyCard);
  } else {
    if (editing()) button(tools, 'Back', svg('back'), back);
    if (changed && active) button(tools, 'Preview postcard', svg('send'), () => enter('preview'));
    if (mode === 'home') {
      button(targets, 'Decorate tree', '', () => enter('tree'));
      button(targets, 'Customize coffee', '', () => enter('coffee'));
    } else {
      if (mode === 'coffee' && active && neighbor(1)) {
        for (const step of [-1, 1]) {
          const arrow = button(
            targets,
            step < 0 ? 'Previous character' : 'Next character',
            svg(step < 0 ? 'left' : 'right'),
            () => selectAnimal(step),
          );
          arrow.className = 'swap';
          arrow.dataset.step = step;
        }
      }
      const categories =
        mode === 'tree'
          ? [
              ['Ornaments', 'orn', ornaments],
              ['Cookies', 'cookie', cookies],
              ['Toppers', 'star', stars],
            ]
          : [
              ['Flavors', 'drink', flavors],
              ['Toppings', 'extra', toppings],
            ];
      categories.forEach(([label, kind], i) =>
        button(
          tabs,
          label,
          thumbnail(kind, kind === 'extra' ? 1 : 0),
          () => {
            tab = i;
            buildUI();
          },
          tab === i,
        ),
      );
      const [, kind, choices] = categories[tab];
      choices.forEach((choice, i) => {
        const active =
          kind === 'star'
            ? design.star === i
            : kind === 'drink'
              ? design.drink === i
              : kind === 'extra'
                ? extras[i].visible
                : undefined;
        const b = button(
          items,
          Array.isArray(choice) ? choice[0] : choice,
          thumbnail(kind, i),
          () => update(kind, i),
          active,
        );
        if (active === undefined) b.disabled = !design.items.includes(0);
      });
      if (mode === 'tree')
        placed.forEach((o, j) => {
          if (o)
            button(targets, 'Remove decoration ' + (j + 1), '', () => update('remove', j)).dataset.slot =
              j;
        });
    }
  }
  if (focused) {
    const same = [...document.querySelectorAll('button')].find(
      (b) => b.getAttribute('aria-label') === focused,
    );
    (same || tools.firstChild || targets.firstChild)?.focus({ preventScroll: true });
  }
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && (editing() || mode === 'preview')) back();
});
window.addEventListener('hashchange', () => location.reload());
const ray = new T.Raycaster();
function hit(e) {
  if (mode !== 'home' && mode !== 'tree') return null;
  const rect = canvas.getBoundingClientRect();
  ray.setFromCamera(
    {
      x: (2 * (e.clientX - rect.left)) / rect.width - 1,
      y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
    },
    camera,
  );
  const meshes = [];
  for (const root of mode === 'tree' ? placed.filter(Boolean) : [pine, body]) {
    root.traverseVisible((o) => {
      if (o.isMesh) meshes.push(o);
    });
  }
  const hits = ray.intersectObjects(meshes, false);
  for (const h of hits) {
    // Ignore transparent padding around the sticker when picking the character.
    if (h.object === art) {
      const x = Math.min(127, Math.floor(h.uv.x * 128));
      const y = Math.min(127, Math.floor((1 - h.uv.y) * 128));
      if (art.userData.pixels[(y * 128 + x) * 4 + 3] < 12) continue;
    }
    for (let o = h.object; o; o = o.parent) {
      if (mode === 'tree' && o.userData.slot !== undefined) return o.userData.slot;
      if (mode === 'home' && (o === pine || o === body)) return o === pine ? 'tree' : 'coffee';
    }
  }
  if (mode === 'tree') {
    // Give tiny decorations a touch-friendly hit area, choosing the nearest.
    let best = 24,
      result = null;
    placed.forEach((o, j) => {
      if (!o) return;
      const q = screen(o);
      const d = Math.hypot(q.x - e.clientX + rect.left, q.y - e.clientY + rect.top);
      if (d < best) {
        best = d;
        result = j;
      }
    });
    return result;
  }
  return null;
}
canvas.onpointermove = (e) => {
  const h = hit(e);
  canvas.style.cursor = h === null ? '' : 'pointer';
  if (h !== hover) {
    hover = h;
    bounce = now();
  }
};
canvas.onpointerleave = () => {
  hover = '';
};
canvas.onclick = (e) => {
  const h = hit(e);
  if (h === null) return;
  if (mode === 'tree') update('remove', h);
  else if (mode === 'home') enter(h);
};

// Frame the same live scene for both the interactive view and the exported card.
let width, height, view;
function resize() {
  width = stage.clientWidth;
  height = stage.clientHeight;
  const ratio = Math.min(devicePixelRatio || 1, 1.75, 1800 / Math.max(width, height));
  renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false);
}
new ResizeObserver(resize).observe(stage);
function framing() {
  const aspect = width / height,
    edit = editing(),
    coffee = mode === 'coffee';
  const side = edit && height <= 520 && aspect > 1;
  const wide = width >= 700;
  const reserved = wide ? 120 : 252;
  const available = edit && !side ? Math.max(130, height - reserved) : height;
  const span = edit ? (coffee ? 3.96 : 4.55) : card() ? 5.38 : 6.22;
  const across = edit ? (coffee ? 3.25 : 3.85) : card() ? 7.02 : 6.99;
  const h = Math.max((span * height) / available, (across * height) / (width - (side ? 195 : 0)));
  const gap = edit ? 1.54 + (h * aspect) / 2 : 1.54;
  return {
    h,
    gap,
    x: (edit ? (coffee ? gap : -gap) : 0) + (side ? (35 * h) / height : 0),
    y: (coffee ? 1.49 : 1.93) - (edit && !side ? (44 * h) / height : 0),
    angle: coffee ? 0.46 : 0.17,
  };
}
function frame(v, aspect) {
  tree.position.x = -v.gap;
  friend.position.x = v.gap - 0.12;
  // Keep the directional shadow frustum centered on the subject while zoomed.
  key.position.x = v.x - 4;
  key.target.position.x = v.x;
  key.target.updateMatrixWorld();
  camera.position.set(v.x, v.y + 12 * sin(v.angle), 12 * cos(v.angle));
  camera.lookAt(v.x, v.y, 0);
  camera.top = v.h / 2;
  camera.bottom = -camera.top;
  camera.right = camera.top * aspect;
  camera.left = -camera.right;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  body.quaternion.copy(camera.quaternion);
}
function screen(o, y = 0) {
  const q = o.localToWorld(new T.Vector3(0, y, 0)).project(camera);
  return { x: ((1 + q.x) * width) / 2, y: ((1 - q.y) * height) / 2 };
}
// Screen-space snow stays slow and small even during a camera move.
const snowScene = new T.Scene(),
  snowCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
snowCam.position.z = 1;
const snow = Array.from({ length: 3 }, (_, layer) => {
  const seeds = Array.from({ length: 62 - layer * 14 }, () => [
    Math.random(),
    Math.random(),
    Math.random(),
  ]);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(3 * seeds.length), 3));
  const flakes = new T.Points(
    geo,
    new T.PointsMaterial({
      map: dot,
      color: layer === 0 ? 0xe3c7a1 : white,
      transparent: true,
      opacity: layer === 0 ? 0.31 : 0.75,
      depthTest: false,
      depthWrite: false,
      sizeAttenuation: false,
    }),
  );
  flakes.frustumCulled = false;
  snowScene.add(flakes);
  return { flakes, seeds };
});
renderer.autoClear = false;
function draw(t, pixels) {
  snow.forEach(({ flakes, seeds }, i) => {
    flakes.material.size = (5 + i * 3) * clamp(pixels / 900, 0.63, 2.3);
    const pos = flakes.geometry.attributes.position;
    seeds.forEach(([x, y, s], j) =>
      pos.setXYZ(
        j,
        2 * x - 1 + 0.024 * sin(t * 0.33 + s * 16),
        1 - 2 * ((y + t * (0.008 + 0.009 * s)) % 1),
        0,
      ),
    );
    pos.needsUpdate = true;
  });
  renderer.clear();
  renderer.render(scene, camera);
  renderer.render(snowScene, snowCam);
}
const start = now();
const drinkColor = new T.Color();
let last = start;
function animate() {
  const time = now();
  if (document.hidden || time - last < 1 / 55) return;
  const dt = Math.min(0.1, time - last);
  last = time;
  const t = reduce ? 0 : time - start,
    age = time - reaction;
  const dest = framing(),
    ease = reduce ? 1 : 1 - Math.exp(-7 * dt);
  if (!view || card() || reduce) view = dest;
  for (const k in dest) view[k] += (dest[k] - view[k]) * ease;
  frame(view, width / height);
  const hop = reduce ? 0 : 0.103 * sin(PI * clamp((time - bounce) / 0.43, 0, 1));
  pine.position.y = hover === 'tree' ? hop : 0;
  body.position.y = hover === 'coffee' ? hop : 0;
  pine.rotation.z = 0.014 * sin(t * 0.81);
  crown.rotation.y = 0.11 * sin(t * 1.7);
  glint.scale.setScalar(Math.max(0.001, sin(t * 2.3)) ** 6);
  halo.material.opacity = 0.43 + 0.14 * sin(t * 2.3);
  lights.forEach((o, i) => (o.material.opacity = 0.43 + 0.13 * sin(t * 1.4 + i)));
  hints.forEach((g, i) => {
    const fade = clamp((time - start - 2.7) * 1.6, 0, 1);
    g.visible = mode === 'home' && fade > 0;
    g.children[0].material.opacity = 0.52 * fade;
    g.scale.setScalar(fade * (0.81 + 0.19 * sin(t * 2 + i)));
  });
  // Camera-facing artwork, with all motion anchored at the feet.
  const breath = sin(t * 1.8),
    bob = sin(t * 2.4);
  const happy = reduce ? 0 : sin(PI * clamp(age / 0.65, 0, 1));
  const hopIdle = reduce ? 0 : Math.max(0, 1 - Math.abs((t % 14) - 10) / 0.38);
  body.position.y += 0.105 * happy + 0.066 * hopIdle * hopIdle;
  const phase = t % 9;
  const sip = reduce ? 0 : Math.max(0, cos((phase - 5) * 1.7)) ** 2 * (Math.abs(phase - 5) < 1 ? 1 : 0);
  let size = 1;
  if (swapStart) {
    const u = clamp((time - swapStart) / 0.46, 0, 1);
    if (u < 0.38) size = 1 - (u / 0.38) ** 2;
    else {
      if (pending) {
        showAnimal(pending);
        pending = null;
        changed = true;
      }
      const v = (u - 0.38) / 0.62 - 1;
      size = 1 + 2.7 * v ** 3 + 1.7 * v ** 2;
    }
    if (u === 1) {
      swapStart = 0;
      switching = false;
      buildUI();
    }
  }
  portrait.scale.set(size * (1 - 0.009 * breath), size * (1 + 0.012 * breath + 0.005 * bob), 1);
  portrait.rotation.z = 0.018 * sin(t * 0.9) + 0.036 * happy;
  const [dx, dy] = active?.cup || [0, 0];
  const h = tray.userData.height || 0;
  const rest = h * 0.32 + dy;
  const rim = h * (active?.mouth ?? 0.48) - 0.12 - (extras[1].visible ? 0.11 : 0);
  tray.position.set(
    dx - 0.012 * sin(t * 0.9),
    active ? T.MathUtils.lerp(rest, Math.max(rest, rim), sip) + 0.014 * breath : 0.69,
    0.86,
  );
  tray.rotation.x = view.angle + 0.075 - 0.12 * sip;
  steam.forEach((o, i) => {
    const u = (t * 0.42 + i * 0.5 + 0.18) % 1;
    o.position.set((i - 0.5) * 0.15 + 0.022 * sin(7 * u), 0.052 + u * 0.38, 0.085);
    o.material.opacity = 0.6 * sin(PI * u);
  });
  liquid.color.lerp(drinkColor.set(flavors[design.drink][1]), ease);
  for (const [o, at] of pops) {
    const u = clamp((performance.now() - at) / 350, 0, 1);
    o.scale.setScalar(1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2);
    if (u === 1) pops.delete(o);
  }
  draw(t, canvas.width);
  [...$('#targets').children].forEach((b, i) => {
    if (b.dataset.step) {
      const q = screen(body, 1.56);
      const margin = matchMedia('(max-height:520px) and (orientation:landscape)').matches ? 139 : 28;
      const x = q.x + Number(b.dataset.step) * ((1.38 * height) / view.h + 18);
      b.style.left = clamp(x, 28, width - margin) - 24 + 'px';
      b.style.top = q.y - 24 + 'px';
      return;
    }
    const home = mode === 'home',
      o = home ? (i ? body : pine) : placed[b.dataset.slot];
    const q = screen(o, home ? 1.6 : 0);
    b.style.left = q.x - 24 + 'px';
    b.style.top = q.y - 24 + 'px';
  });
}
enter(mode);
selectAnimal();
renderer.setAnimationLoop(animate);

// Composite the transparent Three.js frame onto paper, without any controls.
function postcardPNG() {
  // Even a quick save during a pop or color transition should capture the final design.
  liquid.color.set(flavors[design.drink][1]);
  for (const o of pops.keys()) o.scale.setScalar(1);
  pops.clear();
  const out = document.createElement('canvas');
  out.width = 1600;
  out.height = 1200;
  const ctx = out.getContext('2d');
  ctx.beginPath();
  ctx.roundRect(0, 0, 1600, 1200, 80);
  ctx.clip();
  const paper = ctx.createRadialGradient(736, 444, 0, 736, 444, 1130);
  paper.addColorStop(0, '#fffefa');
  paper.addColorStop(0.63, '#faf3e9');
  paper.addColorStop(1, '#f1e5d6');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1600, 1200);
  try {
    renderer.setSize(1600, 1200, false);
    frame(framing(), 4 / 3);
    draw(reduce ? 0 : now() - start, 1600);
    ctx.drawImage(canvas, 0, 0);
  } finally {
    resize();
  }
  ctx.beginPath();
  ctx.roundRect(24, 24, 1552, 1152, 58);
  ctx.strokeStyle = '#ddbd88';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Synchronous encoding keeps the original tap active for mobile share sheets.
  const bytes = Uint8Array.from(atob(out.toDataURL().split(',')[1]), (c) => c.charCodeAt(0));
  return new File([bytes], 'christmas.png', { type: 'image/png' });
}
function feedback(b, icon, ok) {
  b.innerHTML = svg(ok ? 'ok' : 'error');
  $('.sr').textContent = ok ? 'Done' : 'Could not complete this action';
  setTimeout(() => {
    b.innerHTML = svg(icon);
    $('.sr').textContent = '';
  }, 1800);
}
async function saveCard(e) {
  const b = e.currentTarget;
  try {
    const file = postcardPNG(),
      data = { files: [file] };
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.(data)) {
      try {
        await navigator.share(data);
        feedback(b, 'save', true);
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    feedback(b, 'save', true);
  } catch {
    feedback(b, 'save', false);
  }
}
async function copyCard(e) {
  const b = e.currentTarget,
    url = location.href.split('#')[0] + encodeCard(design);
  try {
    await navigator.clipboard.writeText(url);
    feedback(b, 'link', true);
  } catch {
    const field = document.createElement('textarea');
    field.className = 'sr';
    field.value = url;
    document.body.append(field);
    field.select();
    try {
      feedback(b, 'link', document.execCommand('copy'));
    } catch {
      feedback(b, 'link', false);
    } finally {
      field.remove();
      b.focus();
    }
  }
}
