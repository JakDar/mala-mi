const $ = (id) => document.getElementById(id);
const mobile = matchMedia('(any-pointer:coarse)').matches || navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
document.body.classList.toggle('mobile', mobile);
addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') document.body.classList.add('mobile');
});
import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js').then(start).catch((error) => {
  console.error(error);
  $('loading').textContent = 'Nie udało się otworzyć salonu. Sprawdź połączenie i obsługę WebGL 2.';
  $('loading').hidden = false;
});

function start(T) {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });

  const canvas = renderer.domElement;
  document.body.prepend(canvas);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.05, 94);
  scene.background = new T.Color(0xffdebd);
  scene.fog = new T.FogExp2(0xffd5bc, 0.023);
  scene.add(new T.HemisphereLight(0xfff5ed, 0xffb5c3, 1.37));
  const sun = new T.DirectionalLight(0xffefd7, 2.1);
  sun.position.set(6, 10, 5);
  scene.add(sun);
  const rim = new T.DirectionalLight(0xffdee5, 0.88);
  rim.position.set(-5, 3, -4);
  scene.add(rim);
  const room = buildSalon(T, scene),
    birds = buildBirds(T, scene);
  const { mi, mama, wardrobe, miShadow, mamaShadow, friendModels, props, stands, mirrors } = room;
  let r = newRound(),
    mode = 'title',
    time = 0,
    step = 0,
    mamaStep = 0,
    toast = 0,
    flash = 0;
  let best = 0,
    audio,
    sound = true,
    note = 0,
    beat = 0,
    photos = [];
  try {
    best = Number(localStorage.getItem('mi.wedding.best')) || 0;
  } catch {}
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const input = { forward: 0, turn: 0, drag: 0, dash: false, sneak: false };
  const keys = new Set();
  let stick = null,
    drag = null,
    sneaking = null;
  function resetInput() {
    keys.clear();
    stick = null;
    drag = null;
    sneaking = null;
    Object.assign(input, { forward: 0, turn: 0, drag: 0, dash: false, sneak: false });
    $('thumb').style.transform = '';
  }
  function tone(freq, delay = 0, duration = 0.17, volume = 0.05, type = 'sine') {
    if (!audio || !sound) return;
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime + delay;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t);
    osc.stop(t + duration);
  }
  function music(dt) {
    beat -= dt;
    if (beat > 0) return;
    beat = r.chase ? 0.145 : 0.225;
    const notes = [
      0, 7, 12, 16, 14, 7, 12, 16, 5, 12, 17, 21, 19, 12, 17, 12, 7, 14, 17, 19, 17, 14, 11, 7, 0, 7, 12, 16, 19, 16,
      12, 7,
    ];
    tone((r.chase ? 146.83 : 196) * 2 ** (notes[note] / 12), 0, 0.22, 0.025, 'triangle');
    if (note % 4 === 0) tone(r.chase ? 73 : 98, 0, 0.36, 0.04);
    note = (note + 1) % notes.length;
  }
  function menu(next) {
    mode = next;
    resetInput();
    const ended = mode === 'end',
      paused = mode === 'pause',
      title = mode === 'title';
    $('menu').hidden = mode === 'run';
    $('hud').hidden = mode !== 'run';
    $('flash').style.opacity = 0;
    $('speed').style.opacity = 0;
    if (mode === 'run') {
      previous = performance.now();
      lastHUD = 0;
      return;
    }
    if (ended) {
      best = Math.max(best, r.score);
      try {
        localStorage.setItem('mi.wedding.best', best);
      } catch {}
    }
    $('guide').hidden = ended;
    $('photos').hidden = !ended || !photos.length;
    $('photos').replaceChildren(...photos);
    $('again').hidden = !paused;
    $('play').textContent = paused ? '▶  Wznów' : ended ? 'Jeszcze raz' : '▶  Graj';
    $('best').textContent = best ? 'Rekord · ' + best.toLocaleString('pl-PL') + ' pkt' : '';
    if (!title) {
      $('menu').querySelector('h1').textContent = paused
        ? 'Pauza'
        : { won: 'Komplet fotek!', time: 'Czas minął!', caught: 'Pora na naleśniki!' }[r.result];
      $('intro').textContent =
        r.photos.length + ' / 6 zdjęć  ·  ' + r.score + ' pkt' + (r.secret ? '  ·  Raniuszki ♥' : '');
    }
  }
  function play() {
    if (!audio && window.AudioContext) audio = new AudioContext();
    audio?.resume();

    if (mode !== 'pause') {
      r = newRound();
      photos = [];
      toast = 0;
      flash = 0;
      camera.fov = 65;
      step = 0;
      beat = 0;
      bits.forEach((v) => (v.life = 0));
    }
    menu('run');
    tone(523);
    tone(784, 0.09);
  }
  $('play').onclick = play;
  $('again').onclick = () => {
    mode = 'end';
    play();
  };
  $('pause').onclick = () => menu('pause');
  $('sound').onclick = () => {
    sound = !sound;
    $('sound').textContent = sound ? '♫' : '×';
    tone(440);
  };
  addEventListener('blur', () => {
    if (mode === 'run') menu('pause');
  });
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (['Escape', 'KeyP'].includes(e.code)) {
      if (mode === 'run') menu('pause');
      else if (mode === 'pause') play();
      return;
    }
    if (mode !== 'run') return;
    keys.add(e.code);
    if (e.code === 'Space') {
      e.preventDefault();
      input.dash = true;
    }
    if (e.code === 'KeyM') $('sound').click();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  function stickMove(e) {
    const b = $('pad').getBoundingClientRect();
    const x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2,
      k = Math.max(42, Math.hypot(x, y));
    stick = { id: e.pointerId, x: x / k, y: y / k };
    $('thumb').style.transform = 'translate(' + 42 * stick.x + 'px,' + 42 * stick.y + 'px)';
  }
  $('pad').onpointerdown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    stickMove(e);
  };
  $('sneak').onpointerdown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    sneaking = e.pointerId;
  };
  $('dash').onpointerdown = () => (input.dash = true);
  canvas.onpointerdown = (e) => {
    if (mode !== 'run') return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX };
  };
  addEventListener('pointermove', (e) => {
    if (stick?.id === e.pointerId) stickMove(e);
    if (drag?.id === e.pointerId) {
      input.drag += (e.clientX - drag.x) * 0.007;
      drag.x = e.clientX;
    }
  });
  function release(e) {
    if (stick?.id === e.pointerId) {
      stick = null;
      $('thumb').style.transform = '';
    }
    if (drag?.id === e.pointerId) drag = null;
    if (sneaking === e.pointerId) sneaking = null;
  }
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  function controls() {
    const down = (a, b) => Number(keys.has(a) || keys.has(b));
    input.forward = stick ? -stick.y : down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown');
    input.turn = stick ? stick.x : down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft');
    input.sneak = sneaking !== null || !!down('ShiftLeft', 'ShiftRight');
  }

  // Sparkles and flower petals, all rendered in one draw call.
  const bits = Array.from({ length: 110 }, () => ({ life: 0 }));
  const petals = new T.InstancedMesh(new T.OctahedronGeometry(0.075), new T.MeshBasicMaterial(), bits.length);
  const tmp = new T.Object3D();
  petals.frustumCulled = false;
  scene.add(petals);
  let cursor = 0;
  function burst(n) {
    for (let i = 0; i < n; i++) {
      const index = cursor++ % bits.length;
      Object.assign(bits[index], {
        life: 0.5 + Math.random() * 0.55,
        x: r.player.x,
        y: 0.45 + Math.random(),
        z: r.player.z,
        dx: Math.random() * 6 - 3,
        dy: Math.random() * 5 + 1,
        dz: Math.random() * 6 - 3,
      });
      petals.setColorAt(index, new T.Color([0xffea80, 0xffffff, 0xff5d74][i % 3]));
    }
    petals.instanceColor.needsUpdate = true;
  }
  function particles(dt) {
    if (r.dash) burst(2);
    bits.forEach((v, i) => {
      v.life -= dt;
      if (v.life > 0) {
        v.x += v.dx * dt;
        v.y += v.dy * dt;
        v.z += v.dz * dt;
        v.dy -= 8 * dt;
        tmp.position.set(v.x, v.y, v.z);
        tmp.rotation.set(v.life * 5, i, v.life * 9);
        tmp.scale.set(0.6, 1.7, 0.6).multiplyScalar(Math.min(1, v.life * 3));
      } else tmp.scale.setScalar(0);
      tmp.updateMatrix();
      petals.setMatrixAt(i, tmp.matrix);
    });
    petals.instanceMatrix.needsUpdate = true;
  }
  function emit(type, text) {
    if (text) {
      toast = 1.85;
      $('toast').textContent = text;
    }
    if (type === 'hit') {
      tone(240);
      tone(145, 0.13);
      flash = 0.52;
    }
    if (type === 'alarm') {
      tone(330);
      tone(330, 0.16);
      tone(415, 0.32);
    }
    if (type === 'dash') {
      tone(170);
      tone(340, 0.05);
      burst(12);
    }
    if (['photo', 'wear', 'help', 'escape', 'secret'].includes(type)) {
      burst(type === 'photo' ? 90 : 48);
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.076, 0.31));
    }
    if (type === 'secret') for (let i = 0; i < 9; i++) tone(1550 + (i % 3) * 400, 0.42 + i * 0.08, 0.1, 0.036);
    if (type === 'photo') {
      toast = 0;
      flash = 0.92;
      $('caption').textContent = r.worn.name + ' · ' + text;
      capture();
    }
  }
  function actors(dt) {
    const p = r.player,
      m = r.mama,
      posing = mode === 'title' || mode === 'end';
    const dress = posing ? r.worn || r.photos.at(-1) || salon.dresses[0] : r.worn;
    const running = posing ? 0 : Math.min(1, Math.abs(p.speed) / 7);
    wardrobe.forEach((g, i) => (g.visible = dress === salon.dresses[i]));
    mi.dress.visible = !dress;
    const gown = wardrobe[salon.dresses.indexOf(dress)];
    room.veil.visible = !!dress;
    room.veil.rotation.x = -0.055 + running * (-0.24 + 0.09 * Math.sin(step - 0.5));
    room.veil.rotation.z = running * 0.08 * Math.sin(step - 0.4);
    mi.armL.sleeve.material = mi.armR.sleeve.material = gown?.userData.satin || room.sleeves;
    const x = posing ? 0 : p.x,
      z = posing ? 18 : p.z;
    mi.root.position.set(x, 0.04, z);
    mi.root.rotation.y = posing ? 0.45 + 0.16 * Math.sin(time) : Math.PI - p.yaw;
    miShadow.position.set(x, 0.057, z);
    step += dt * p.speed * 1.95;
    const stride = Math.sin(step) * running;
    mi.legL.rotation.x = stride * 0.93;
    mi.legR.rotation.x = -stride * 0.93;
    mi.armL.rotation.x = -stride * 0.91;
    mi.armR.rotation.x = stride * 0.91;
    mi.armR.rotation.z = posing ? 1.9 + 0.3 * Math.sin(time * 5) : 0.75;
    mi.armL.rotation.z = -0.75;
    mi.spin.position.y = 0.8 + Math.abs(stride) * 0.115 + 0.018 * Math.sin(time * 4);
    mi.spin.rotation.set(running * 0.19, 0, -input.turn * running * 0.16);
    mi.root.scale.y = !posing && r.sneak ? 0.72 : 1;
    mi.bun.rotation.z = 0.16 * Math.sin(step - 0.4) * running;
    const glance = r.chase && !r.hidden ? Math.pow(Math.max(0, Math.cos(time * 2.7)), 3) : 0;
    mi.head.rotation.y = posing ? -0.29 + 0.06 * Math.sin(time) : 0.14 * Math.sin(step * 0.5) * running + glance * 1.25;
    mi.head.rotation.z = posing ? -0.12 + 0.05 * Math.sin(time * 1.3) : 0.08 * stride;
    mi.expression(posing || !!r.dash, time % 3.4 > 3.28);
    if (gown) gown.rotation.z = 0.064 * Math.sin(step - 0.35) * running;
    mi.dress.rotation.z = 0.07 * Math.sin(step - 0.5) * running;
    mama.g.position.set(m.x, 0.04, m.z);
    mama.g.rotation.y = Math.PI - m.yaw;
    mamaShadow.position.set(m.x, 0.057, m.z);
    mamaStep += dt * (m.speed || 0) * 1.9;
    const s = Math.sin(mamaStep);
    mama.legL.rotation.x = s * 0.65;
    mama.legR.rotation.x = -s * 0.65;
    mama.armL.rotation.x = -s * 0.56;
    mama.armR.rotation.x = -1.38;
    mama.plate.rotation.x = 1.38;
    mama.body.position.y = 0.09 * Math.abs(s);
    mama.head.rotation.y = 0.18 * Math.sin(time * 3);
    friendModels.forEach((f, i) => {
      f.g.rotation.y = bearing(p, salon.friends[i]) * -1;
      f.head.rotation.z = Math.sin(time * 3) * 0.1;
    });
    friendModels[0].arm.rotation.z = Math.sin(time * 6) * 0.6;
    birds(time, r);
    stands.forEach(({ dress }, i) => (dress.rotation.y = time * 0.8 + i));
    mirrors.forEach((o) => (o.visible = !!r.worn));
  }
  function view(dt) {
    const p = r.player;
    const portrait = innerWidth <= 620 && innerWidth < innerHeight;
    const posing = mode === 'title' || mode === 'end';
    camera.clearViewOffset();
    if (posing) {
      camera.fov = portrait ? 56 : 32;
      camera.position.set(2.26, 1.61, portrait ? 22.95 : 22.08);
      camera.lookAt(0, 1, 18);
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        portrait ? 0 : -innerWidth * 0.225,
        portrait ? innerHeight * 0.282 : 0,
        innerWidth,
        innerHeight
      );
    } else {
      const kx = -Math.sin(p.yaw),
        kz = Math.cos(p.yaw);
      const speed = reduce ? 0 : Math.abs(p.speed);
      camera.fov += ((portrait ? 70 : 60) + Math.min(18, speed * 1.05) - camera.fov) * (1 - Math.exp(-7 * dt));
      let back = portrait ? 4.65 : 4.55;
      if (kx) back = Math.min(back, (Math.sign(kx) * 19.65 - p.x) / kx);
      if (kz) back = Math.min(back, (Math.sign(kz) * 23.65 - p.z) / kz);
      const high = back < 3.8 ? 3.8 - back : 0;
      camera.position.set(p.x + kx * back, 3.05 + high * 0.56, p.z + kz * back);
      camera.lookAt(p.x - kx * (2.45 - high * 0.45), 1.23, p.z - kz * (2.45 - high * 0.45));
      if (!reduce) camera.rotateZ(-input.turn * Math.min(speed, 10) * 0.004);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    props.forEach(({ g, box }) => {
      const close = distance(camera.position, box) < 1.9;
      g.visible = !close && !intersects(camera.position, mi.root.position, box, 0.12);
    });
    stands.forEach(({ g }, i) => {
      if (r.photos.includes(salon.dresses[i]) || r.worn === salon.dresses[i]) g.visible = false;
    });
    const behind = Math.abs(angle(bearing(p, r.mama) - p.yaw)) > 2.65;
    mama.g.visible = distance(camera.position, r.mama) > 1.65 && !(behind && distance(p, r.mama) < 5);
    mamaShadow.visible = mama.g.visible;
  }

  // Photograph the dressed character from the front with a dedicated square camera.
  function capture() {
    actors(0);
    const portrait = new T.PerspectiveCamera(35, 1, 0.1, 80);
    const p = r.player;
    portrait.position.set(p.x, 1.39, p.z + 3.86);
    portrait.lookAt(p.x, 1.02, p.z);
    const hidden = [...props.map((a) => a.g), mama.g].filter((o) => o.visible);
    hidden.forEach((o) => (o.visible = false));
    mi.root.rotation.y = 0.2;
    mi.head.rotation.y = -0.52;
    mi.root.scale.y = 1;
    mi.armR.rotation.z = 2.1;
    mi.expression(true);
    const size = new T.Vector2();
    renderer.getSize(size);
    const side = Math.min(size.x, size.y);
    portrait.setViewOffset(side, side, (side - size.x) / 2, (side - size.y) / 2, size.x, size.y);
    renderer.render(scene, portrait);
    const crop = document.createElement('canvas');
    crop.width = crop.height = 360;
    const edge = Math.min(canvas.width, canvas.height);
    crop
      .getContext('2d')
      .drawImage(canvas, (canvas.width - edge) / 2, (canvas.height - edge) / 2, edge, edge, 0, 0, 360, 360);
    const image = new Image();
    image.src = crop.toDataURL('image/jpeg', 0.9);
    image.alt = r.worn.name;
    photos.push(image);
    $('shot').src = image.src;
    hidden.forEach((o) => (o.visible = true));
  }
  // Rotating radar and world-space cues use the same local coordinates.
  const radar = $('map').getContext('2d');
  const markers = [];
  function marker(at, label, color, height, active) {
    const tag = document.createElement('span');
    tag.className = 'marker';
    tag.textContent = label;
    tag.style.background = color;
    $('hud').append(tag);
    markers.push({ at, label, color, height, tag, active });
  }
  salon.dresses.forEach((d) => marker(d, d.name, '#b82053', 3.3, () => !r.worn && !r.photos.includes(d)));
  salon.mirrors.forEach((m) => marker(m, 'Lustro', '#116e9e', 4.6, () => r.worn));
  salon.booths.forEach((b) => marker(b, 'Kryjówka', '#146657', 4.3, () => true));
  salon.friends.forEach((f, i) => marker(f, i ? 'Włóczykij' : 'Migotka', '#824b97', 3.6, () => !r.help[i]));
  const v = new T.Vector3();
  function hud() {
    const p = r.player;
    const goal = targets(r).reduce((a, b) => (distance(a, p) < distance(b, p) ? a : b));
    const dir = angle(bearing(p, goal) - p.yaw);
    $('arrow').style.transform = 'rotate(' + dir + 'rad)';
    $('goal').textContent = (r.worn ? 'Do lustra' : goal.name) + ' · ' + Math.ceil(distance(p, goal)) + ' m';
    $('hearts').textContent = '♥'.repeat(r.hearts);
    $('score').textContent = r.score + ' pkt';
    $('count').textContent = r.photos.length + '/6';
    const t = Math.ceil(r.left);
    $('clock').textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
    $('clock').style.color = t <= 10 ? '#ff8b89' : '';
    const danger = r.chase && !r.hidden && !r.safe;
    $('status').style.background = danger ? '#bd1e3c' : '#341828db';
    $('status').textContent = r.hidden
      ? 'Ukryta'
      : r.safe
        ? 'Bezpieczna · ' + Math.ceil(r.safe) + ' s'
        : r.distraction
          ? 'Mama zajęta · ' + Math.ceil(r.distraction) + ' s'
          : danger
            ? 'Mama goni · ' + Math.round(distance(p, r.mama)) + ' m'
            : r.sneak
              ? 'Po cichu'
              : 'Mama krąży';
    $('hint').textContent =
      (r.chain ? 'Seria ×' + r.combo + ' · ' + Math.ceil(r.chain) + ' s    |    ' : '') +
      'WASD · ruch    Shift · cicho    Spacja · ' +
      (r.cooldown ? r.cooldown.toFixed(1) + ' s' : 'zryw');
    $('dash').querySelector('small').textContent = r.cooldown ? r.cooldown.toFixed(1) + ' s' : 'Zryw';
    $('dash').style.opacity = r.cooldown ? 0.55 : 1;
    $('sneak').classList.toggle('active', !!r.sneak);
    $('polaroid').hidden = !r.pose;
    $('toast').hidden = r.pose || toast <= 0;
    if (!toast && !r.secret && distance(p, salon.friends[0]) < 7) {
      $('toast').hidden = false;
      $('toast').textContent = 'Migotka szepcze: „Ciii… na paluszkach, bo spłoszysz!”';
    }
    $('speed').style.opacity = reduce ? 0 : clamp((Math.abs(p.speed) - 6) * 0.05, 0, 0.7);
    $('flash').style.opacity = reduce ? 0 : flash;
    radar.clearRect(0, 0, 300, 300);
    radar.save();
    radar.translate(150, 150);
    radar.rotate(-p.yaw);
    const scale = 5;
    radar.translate(-scale * p.x, -scale * p.z);
    radar.scale(scale, scale);
    radar.fillStyle = '#885c50';
    radar.fillRect(-20, -24, 40, 48);
    radar.fillStyle = '#41242c';
    for (const b of salon.walls) radar.fillRect(b.x - b.w, b.z - b.h, b.w * 2, b.h * 2);
    function dot(at, color, size) {
      radar.fillStyle = color;
      radar.beginPath();
      radar.arc(at.x, at.z, size, 0, Math.PI * 2);
      radar.fill();
    }
    for (const m of markers) {
      const on = m.active(),
        d = distance(p, m.at);
      if (on) dot(m.at, m.at === goal ? '#fff690' : m.color, m.at === goal ? 1.85 : 1.13);
      v.set(m.at.x, m.height, m.at.z).project(camera);
      m.tag.hidden =
        !on ||
        v.z > 1 ||
        v.z < 0 ||
        d > 22 ||
        d < 2 ||
        Math.abs(v.x) > 0.93 ||
        v.y > Math.min(0.66, 1 - 310 / innerHeight) ||
        (d > 12 && m.at !== goal);
      if (!m.tag.hidden) {
        m.tag.style.left = (v.x + 1) * 50 + '%';
        m.tag.style.top = (1 - v.y) * 50 + '%';
        m.tag.style.zIndex = m.at === goal ? 2 : 1;
      }
    }
    const m = r.mama;
    radar.beginPath();
    radar.moveTo(m.x, m.z);
    radar.arc(m.x, m.z, r.sneak ? 6 : 15, m.yaw - Math.PI / 2 - 0.88, m.yaw - Math.PI / 2 + 0.88);
    radar.fillStyle = '#ff594f75';
    radar.fill();
    dot(m, '#ff453d', 1.8);
    radar.restore();
    radar.fillStyle = 'white';
    radar.beginPath();
    radar.moveTo(150, 134);
    radar.lineTo(162, 163);
    radar.lineTo(150, 158);
    radar.lineTo(138, 163);
    radar.fill();
  }

  // Scale only the WebGL buffer. The controls and radar stay at native CSS resolution.
  let ceiling,
    sampleTime = 0,
    samples = 0;
  function resize() {
    const pixels = mobile ? 1100000 : 2200000;
    ceiling = Math.min(devicePixelRatio, mobile ? 1.25 : 1.55, Math.sqrt(pixels / (innerWidth * innerHeight)));
    renderer.setPixelRatio(ceiling);
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
  }
  function adaptResolution(dt) {
    sampleTime += dt;
    samples++;
    if (sampleTime < 1.6) return;
    const fps = samples / sampleTime,
      current = renderer.getPixelRatio();
    const next =
      fps < 35 ? Math.max(ceiling * 0.65, current * 0.82) : fps > 55 ? Math.min(ceiling, current * 1.08) : current;
    if (Math.abs(next - current) > 0.01) renderer.setPixelRatio(next);
    samples = sampleTime = 0;
  }
  addEventListener('resize', resize);
  let previous = performance.now(),
    lastHUD = 0;
  resize();
  menu('title');
  $('loading').hidden = true;
  function frame(now) {
    if (mode === 'pause' && now - previous < 200) {
      requestAnimationFrame(frame);
      return;
    }
    const dt = Math.max(0.001, Math.min(0.1, (now - previous) / 1000));
    previous = now;

    if (mode !== 'pause') {
      time += dt;
      if (mode === 'run') {
        adaptResolution(dt);
        controls();
        music(dt);
        toast -= dt;
        flash = Math.max(0, flash - dt * 3);
        const steps = Math.ceil(dt * 90);
        for (let i = 0; i < steps; i++) tick(r, input, dt / steps, emit);
        if (r.result) menu('end');
      }
      actors(dt);
      particles(dt);
    }
    view(dt);
    if (mode === 'run' && now - lastHUD >= 30) {
      hud();
      lastHUD = now;
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  if (new URLSearchParams(location.search).has('debug')) {
    window.__salon = {
      get round() {
        return r;
      },
      get mode() {
        return mode;
      },
      renderer,
      scene,
      play,
    };
  }
  requestAnimationFrame(frame);
}
