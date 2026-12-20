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
    camera = new T.PerspectiveCamera(60, 1, 0.06, 135);
  scene.background = new T.Color(0xffdebd);
  scene.fog = new T.FogExp2(0xffd5bc, 0.023);
  scene.add(new T.HemisphereLight(0xfff5ed, 0xffb5c3, 1.37));
  const sun = new T.DirectionalLight(0xffefd7, 2.1);
  sun.position.set(6, 10, 5);
  scene.add(sun);
  const rim = new T.DirectionalLight(0xffdee5, 0.88);
  rim.position.set(-5, 3, -4);
  scene.add(rim);
  let world, room, birds, mi, mama, wardrobe, miShadow, mamaShadow, friendModels, props, stands;
  let r,
    salon,
    selected = 0,
    unlocked = 0;
  let mode = 'title',
    time = 0,
    portraitTime = 0,
    step = 0,
    mamaStep = 0,
    hallBack = 4.55,
    cameraRise = 0,
    cameraLead = 0,
    toast = 0,
    flash = 0;
  const scores = Object.fromEntries(
    Object.keys(difficulties).map((key) => [key, chapters.map(() => ({ best: 0, stars: 0, fastest: 0 }))])
  );
  let difficulty = 'medium';
  let audio,
    sound = true,
    note = 0,
    beat = 0,
    photos = [];
  const params = new URLSearchParams(location.search);
  const preview = params.has('debug') ? Number(params.get('level')) - 1 : -1;
  const practice = Number.isInteger(preview) && !!chapters[preview];
  if (practice) {
    selected = preview;
    unlocked = chapters.length - 1;
  } else {
    try {
      const saved = localStorage.getItem('mi.wedding.difficulty');
      if (Object.hasOwn(difficulties, saved)) difficulty = saved;
      const save = JSON.parse(localStorage.getItem('mi.wedding.rooms'));
      if (save) {
        unlocked = selected = clamp(save.unlocked | 0, 0, chapters.length - 1);
        for (const [key, records] of Object.entries(scores)) {
          // Earlier campaigns played with today's medium settings.
          const previous = key === 'medium' ? save.records : save[key];
          records.forEach((v, i) => {
            const entry = previous?.[i];
            if (!entry) return;
            v.best = entry.best | 0;
            v.stars = entry.stars & 7;
            v.fastest = Number(entry.fastest) || 0;
            if (chapters[i].mode === 'river') v.wedding = entry.wedding === true;
          });
        }
        // Saves made when the observatory was the finale already record the winning time.
        if (unlocked === 3 && scores.medium[3].fastest > 0) unlocked = selected = 4;
      }
    } catch {}
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const input = { forward: 0, turn: 0, drag: 0, jump: false, dash: false, sneak: false };
  const keys = new Set();
  const pointer = new T.Vector2();
  const ray = new T.Raycaster();
  let havePointer = false,
    shooting = null;
  let autoFire = mobile;
  let stick = null,
    drag = null,
    sneaking = null;
  function resetInput() {
    keys.clear();
    stick = null;
    shooting = null;
    havePointer = false;
    input.fire = input.tap = input.duck = false;
    input.lane = 0;
    input.aimX = input.aimZ = undefined;
    drag = null;
    sneaking = null;
    Object.assign(input, { forward: 0, turn: 0, drag: 0, jump: false, dash: false, sneak: false });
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
  function loadStage(index) {
    selected = index;
    if (salon?.index !== index) {
      if (world) {
        const resources = new Set();
        world.traverse((o) => {
          if (o.geometry) resources.add(o.geometry);
          if (o.material) {
            resources.add(o.material);
            if (o.material.map) resources.add(o.material.map);
            if (o.material.matcap) resources.add(o.material.matcap);
          }
          if (o.isInstancedMesh) resources.add(o);
        });
        world.removeFromParent();
        resources.forEach((o) => o.dispose());
      }
      world = new T.Group();
      scene.add(world);
      salon = makeLevel(index, difficulty);
      r = newRound(salon);
      scene.fog = new T.FogExp2(salon.fog, salon.mode === 'flight' ? 0.012 : index === 3 ? 0.016 : 0.014);
      scene.background.set(salon.fog);
      sun.color.set([0xffefd7, 0xf7ffd2, 0xffd0ad, 0xb3caff, 0xffedc2, 0xffe6da, 0xfff4da][index]);
      rim.color.set([0xffdee5, 0xd7fff7, 0xff99de, 0x83dcff, 0xd3f5ff, 0xffd57f, 0x9eefff][index]);
      room = buildSalon(T, world, r);
      birds = !salon.mode && buildBirds(T, world, salon);
      ({ mi, mama, wardrobe, miShadow, mamaShadow, friendModels, props, stands } = room);
    } else {
      setDifficulty(salon, difficulty);
      r = newRound(salon);
      stands?.forEach(({ g }, i) => {
        const d = r.dresses[i];
        g.position.set(d.x, d.y, d.z);
      });
    }
    hallBack = 4.55;
    if (salon.mode === 'river') $('weddingPhoto').src = 'assets/slub.webp';
    instructions();
    prepareMarkers();
    photos = [];
    toast = flash = step = beat = cameraRise = cameraLead = 0;
    bits.forEach((v) => (v.life = 0));
  }
  const stageButtons = chapters.map((level, i) => {
    const button = document.createElement('button');
    button.title = level.name;
    button.onclick = () => {
      loadStage(i);
      menu('title');
    };
    $('chapters').append(button);
    return button;
  });
  const difficultyButtons = Object.entries(difficulties).map(([key, setting]) => {
    const button = document.createElement('button');
    button.value = key;
    button.textContent = setting.name;
    button.onclick = () => {
      if (key === difficulty) return;
      difficulty = key;
      try {
        if (!practice) localStorage.setItem('mi.wedding.difficulty', key);
      } catch {}
      loadStage(selected);
      menu('title');
    };
    $('difficulty').append(button);
    return button;
  });
  function paceLabel() {
    const tier = { easy: 'Łatwy', medium: 'Średni', hard: 'Trudny' }[difficulty];
    const pace = {
      spray: { easy: 'Wolniejsze Hatifnaty', hard: 'Szybsze Hatifnaty' },
      flight: { easy: 'Wolniejszy lot', hard: 'Szybszy lot' },
      river: { easy: 'Spokojniejsze platformy', hard: 'Szybsze platformy' },
    }[salon.mode] || { easy: 'Mama szybciej odpuszcza', hard: 'Mama dłużej goni' };
    const goal = r.rows ? salon.required + ' kwiatów' : clockText(salon.seconds);
    return [tier, goal, pace[difficulty]].filter(Boolean).join(' · ');
  }
  const desktopKeys = document.querySelector('.keys.desktop'),
    touchKeys = document.querySelector('.keys.touch');
  const normalKeys = [desktopKeys.innerHTML, touchKeys.innerHTML];
  function instructions() {
    $('hud').classList.toggle('outdoor', !!salon.mode);
    $('hud').classList.toggle('forest', salon.mode === 'spray');
    const flight = salon.mode === 'flight',
      spray = salon.mode === 'spray';
    const warning = spray
      ? 'Oblejesz Mamę? Przez ' + rageSeconds + ' s rzuca plackami!'
      : 'Na murku lub dachu? Mama rzuci plackiem!';
    $('pancakeRule').textContent =
      warning + ' Uskocz z koła! Naleśnik to −1 ♥. Suknia wraca na stojak. Z pełnym brzuszkiem czekasz ' +
      pancakeSeconds + ' s na przymiarkę.';
    $('hud').classList.toggle('sky', flight);
    $('hud').classList.toggle('river', salon.mode === 'river');
    $('pad').hidden = flight;
    $('lanes').hidden = !flight;
    const buttons = mobile
      ? {
          sneak: '„Cicho”',
          dash: '„Zryw”',
          spray: 'Mi strzela sama. Możesz też stuknąć w cel.',
          leap: 'Przesuń palcem w górę.',
          slide: 'Przesuń palcem w dół.',
          spin: '„Piruet”',
          jump: '„Skok”',
        }
      : {
          sneak: 'Shift',
          dash: 'E',
          spray: 'Celuj myszką i przytrzymaj lewy przycisk.',
          leap: 'Skocz spacją lub strzałką ↑.',
          slide: 'Naciśnij ↓ lub S.',
          spin: 'E',
          jump: 'spację',
        };
    $('guide').replaceChildren(
      ...salon.guide.map((line) => {
        const step = document.createElement('li');
        step.textContent = line.replace(/\{(\w+)\}/g, (_, key) => buttons[key]);
        return step;
      })
    );
    desktopKeys.innerHTML = salon.mode
      ? (salon.hint + (spray ? '    E · zryw' : '') + '    P · pauza').replaceAll('    ', '  |  ')
      : normalKeys[0];
    touchKeys.innerHTML = salon.touch?.replace(/ {2,}/g, '  |  ') || normalKeys[1];
    $('sneak').hidden = !!salon.mode;
    const dash = flight ? 'Ślizg' : spray || !salon.mode ? 'Zryw' : 'Piruet';
    $('dash').firstChild.textContent = flight ? '↓' : salon.mode === 'river' ? '↻' : '»';
    $('dash').setAttribute('aria-label', dash);
    $('dash').querySelector('small').textContent = dash;
    $('map').hidden = !!salon.mode && !spray;
  }
  function counter() {
    if (!salon.mode) return r.photos.length + '/6';
    if (salon.mode === 'flight')
      return r.progress >= salon.required ? '✓ ' + r.progress : r.progress + '/' + salon.required;
    return r.progress + '/' + salon.total;
  }
  const objectives = ['Bez straty ♥', '3 piórka', 'Do'];
  function showWedding(stats) {
    $('menu').hidden = true;
    $('wedding').hidden = false;
    $('weddingStats').textContent = stats;
    $('return').focus({ preventScroll: true });
  }
  $('return').onclick = () => {
    $('wedding').hidden = true;
    $('menu').hidden = false;
    $('play').focus({ preventScroll: true });
  };
  $('keepsake').onclick = () => {
    const key = [difficulty, 'hard', 'medium', 'easy'].find((k) => scores[k][selected].wedding);
    showWedding('Wianek i obie obrączki · ' + difficulties[key].name + ' · ' + scores[key][selected].best + ' pkt');
  };
  function menu(next) {
    $('wedding').hidden = true;
    mode = next;
    portraitTime = 0;
    resetInput();
    const ended = mode === 'end',
      paused = mode === 'pause';
    $('menu').hidden = mode === 'run';
    $('menu').classList.toggle('ended', ended);
    $('menu').scrollTop = 0;
    $('hud').hidden = mode !== 'run';
    canvas.classList.toggle('aiming', mode === 'run' && salon.mode === 'spray');
    $('flash').style.opacity = $('speed').style.opacity = 0;
    if (mode === 'run') {
      previous = performance.now();
      lastHUD = 0;
      return;
    }
    const records = scores[difficulty];
    const won = ended && r.result === 'won',
      record = records[selected];
    if (ended) {
      record.best = Math.max(record.best, r.score);
      if (won) {
        if (r.islands) record.wedding = true;
        record.fastest = Math.min(r.elapsed, record.fastest || Infinity);
        unlocked = Math.max(unlocked, Math.min(chapters.length - 1, selected + 1));
        badges(r).forEach((ok, i) => {
          if (ok) record.stars |= 1 << i;
        });
      }
      try {
        if (!practice) {
          const { medium, easy, hard } = scores;
          localStorage.setItem('mi.wedding.rooms', JSON.stringify({ unlocked, records: medium, easy, hard }));
        }
      } catch {}
    }
    const more = won && selected < chapters.length - 1;
    $('chapters').hidden = paused;
    $('difficulty').hidden = paused || won;
    $('pace').textContent = paused || won ? salon.difficulty.name : paceLabel();
    for (const b of difficultyButtons) b.setAttribute('aria-pressed', b.value === difficulty);
    $('quit').hidden = !paused;
    $('keepsake').hidden = paused || !r.islands || !Object.values(scores).some((list) => list[selected].wedding);
    stageButtons.forEach((b, i) => {
      b.disabled = i > unlocked;
      b.setAttribute('aria-pressed', i === selected);
      b.textContent = i + 1 + (!b.disabled && records[i].stars === 7 ? '★' : '');
      b.setAttribute('aria-label', i + 1 + '. ' + chapters[i].name + (b.disabled ? ' (zablokowany)' : ''));
    });
    $('chapter').textContent =
      (practice ? 'Trening · ' : '') + (selected + 1) + ' / ' + chapters.length + ' · ' + salon.name;
    $('menu').querySelector('h1').textContent = paused
      ? 'Pauza'
      : !ended
        ? 'Ślubna przymiarka'
        : won
          ? salon.success || 'Komplet fotek!'
          : r.result === 'time'
            ? 'Czas minął!'
            : r.rows && r.hearts
              ? 'Zabrakło kwiatów!'
              : salon.failure || 'Pora na naleśniki!';
    $('intro').textContent =
      ended || paused
        ? counter() +
          (r.dresses ? ' zdjęć  ·  ' : r.rows ? ' kwiatów · ' : ' obrączki · ') +
          r.score +
          ' pkt' +
          (won ? ' · ' + r.elapsed.toFixed(1).replace('.', ',') + ' s' : '') +
          (r.secret ? '  ·  Raniuszki ♥' : '') +
          (r.letter ? '  ·  List z latarni' : '')
        : salon.tip;
    $('guide').hidden = ended;
    $('pancakeRule').hidden = !r.dresses || ended;
    if (ended && r.full && !r.hearts) $('intro').textContent = r.pancakeMessage + ' ' + $('intro').textContent;
    $('medals').textContent = objectives
      .map(
        (name, i) =>
          ((won ? badges(r)[i] : record.stars & (1 << i)) ? '★ ' : '☆ ') +
          (i === 0 && salon.mode === 'spray' ? 'Bez plam i strat ♥' : name) +
          (i === 2 ? ' ' + salon.target + ' s' : '')
      )
      .join('  ·  ');
    $('photos').hidden = !ended || !photos.length;
    $('photos').replaceChildren(...photos);
    $('again').hidden = !paused && !more;
    $('again').textContent = paused ? 'Od początku' : 'Powtórz etap';
    $('play').textContent = paused
      ? '▶  Wznów'
      : more
        ? 'Dalej · ' + chapters[selected + 1].name
        : ended
          ? 'Jeszcze raz'
          : '▶  Graj';
    $('best').textContent = practice
      ? 'Trening nie zmienia zapisu gry.'
      : record.best
        ? 'Rekord · ' +
          record.best.toLocaleString('pl-PL') +
          ' pkt' +
          (record.fastest ? ' · ' + record.fastest.toFixed(1).replace('.', ',') + ' s' : '')
        : '';
    if (won && r.islands) {
      showWedding(
        'Obrączki 2/2 · ' +
          salon.difficulty.name + ' · ' +
          badges(r)
            .map((b) => (b ? '★' : '☆'))
            .join('') +
          ' · ' +
          r.score +
          ' pkt'
      );
      [523, 659, 784, 1047, 987, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.38));
    }
  }
  function play(retry = false) {
    if (!retry && mode === 'end' && r.result === 'won' && selected < chapters.length - 1) {
      loadStage(selected + 1);
      menu('title');
      return;
    }
    if (!audio && window.AudioContext) audio = new AudioContext();
    audio?.resume();
    if (mode !== 'pause' || retry) {
      if (mode !== 'title') loadStage(selected);
      camera.fov = 65;
    }
    menu('run');
    tone(523);
    tone(784, 0.09);
  }
  $('play').onclick = () => play();
  $('again').onclick = () => play(true);
  $('quit').onclick = () => {
    loadStage(selected);
    menu('title');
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
    if (e.target.closest?.('dialog, .screen-toggle')) return;
    // Some keyboards drop Space when two arrows are held. Shift is free on the islands.
    const jump = e.code === 'Space' || (r?.islands && (e.code === 'ShiftLeft' || e.code === 'ShiftRight'));
    if (mode === 'run' && (jump || e.code.startsWith('Arrow'))) e.preventDefault();
    if (e.repeat) return;
    if (['Escape', 'KeyP'].includes(e.code)) {
      if (mode === 'run') menu('pause');
      else if (mode === 'pause') play();
      return;
    }
    if (mode !== 'run') return;
    keys.add(e.code);
    if (r.rows) {
      if (['KeyD', 'ArrowRight'].includes(e.code)) input.lane = 1;
      if (['KeyA', 'ArrowLeft'].includes(e.code)) input.lane = -1;
      if (['KeyW', 'ArrowUp'].includes(e.code)) input.jump = true;
      if (['KeyS', 'ArrowDown'].includes(e.code)) input.duck = true;
    }
    if (jump) input.jump = true;
    if (r.islands && e.code === 'KeyR') r.cameraYaw = 0;
    if (e.code === 'KeyE' || e.code === 'KeyX') input.dash = true;
    if (e.code === 'KeyM') $('sound').click();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  // A touch that starts in the game must not click the menu revealed on release.
  for (const surface of [canvas, $('controls')])
    surface.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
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
  $('jump').onpointerdown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    input.jump = true;
  };
  $('dash').onpointerdown = () => {
    if (r.rows) input.duck = true;
    else input.dash = true;
  };
  Array.from($('lanes').children).forEach((b, i) => (b.onpointerdown = () => (input.lane = i ? 1 : -1)));
  function pointAt(e) {
    pointer.set((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight);
    havePointer = true;
    autoFire = false;
  }
  canvas.onpointerdown = (e) => {
    if (mode !== 'run') return;
    if (salon.mode === 'spray') {
      if (e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      pointAt(e);
      shooting = e.pointerId;
      input.tap = true;
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') autoFire = true;
  });
  addEventListener('pointermove', (e) => {
    if (
      mode === 'run' &&
      salon.mode === 'spray' &&
      e.pointerType !== 'touch' &&
      (e.target === canvas || shooting === e.pointerId)
    )
      pointAt(e);
    if (stick?.id === e.pointerId) stickMove(e);
    if (drag?.id === e.pointerId) {
      if (r.rows) {
        const dx = e.clientX - drag.x,
          dy = e.clientY - drag.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 21) return;
        if (Math.abs(dx) > Math.abs(dy)) input.lane = Math.sign(dx);
        else if (dy < 0) input.jump = true;
        else input.duck = true;
        drag = null;
        return;
      }
      input.drag += (e.clientX - drag.x) * 0.007;
      drag.x = e.clientX;
    }
  });
  function release(e) {
    if (shooting === e.pointerId) shooting = null;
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
    if (salon.mode === 'spray') {
      input.fire = shooting !== null;
      // A tap aims one shot. Touch auto-fire resumes on the next frame.
      input.auto = autoFire && !input.tap;
      // Intersect the actual screen ray with the carriers' chest height.
      if (havePointer && !input.auto) {
        ray.setFromCamera(pointer, camera);
        const { origin, direction } = ray.ray;
        const reach = (origin.y - 1.1) / Math.max(0.01, -direction.y);
        input.aimX = origin.x + direction.x * reach;
        input.aimZ = origin.z + direction.z * reach;
      }
    }
  }

  // Sparkles and flower petals, all rendered in one draw call.
  const bits = Array.from({ length: 110 }, () => ({ life: 0 }));
  const petals = new T.InstancedMesh(new T.OctahedronGeometry(0.075), new T.MeshBasicMaterial(), bits.length);
  const tmp = new T.Object3D();
  petals.frustumCulled = false;
  scene.add(petals);
  let cursor = 0;
  function burst(n, at = r.player, color) {
    for (let i = 0; i < n; i++) {
      const index = cursor++ % bits.length;
      Object.assign(bits[index], {
        life: 0.5 + Math.random() * 0.55,
        x: at.x + (r.rows ? ribbonX(at.z) : 0),
        y: (at.y || 0) + (r.rows ? ribbonY(at.z) + 1 : 0) + 0.45 + Math.random(),
        z: at.z,
        dx: Math.random() * 6 - 3,
        dy: Math.random() * 5 + 1,
        dz: Math.random() * 6 - 3,
      });
      petals.setColorAt(
        index,
        new T.Color(color ?? (at === r.player ? [0xffea80, 0xffffff, 0xff5d74] : [0x4adbff, 0xffffff, 0x74fff4])[i % 3])
      );
    }
    petals.instanceColor.needsUpdate = true;
  }
  function particles(dt) {
    if (mode === 'run' && r.dash) burst(2);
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
  function emit(type, text, at) {
    if (type === 'portal') {
      burst(70);
      [659, 880, 1175].forEach((f, i) => tone(f, i * 0.05));
      flash = 0.34;
    }
    if (type === 'water') tone(450, 0.01, 0.095, 0.032, 'triangle');
    if (type === 'splash') {
      burst(17, at);
      tone(730, 0, 0.12, 0.038);
    }
    if (type === 'landing') {
      burst(21, at, 0xffaa32);
      tone(126, 0, 0.16, 0.065, 'triangle');
    }
    if (type === 'shout') {
      tone(494);
      tone(740, 0.14);
    }
    if (type === 'petal') {
      tone(523 * 2 ** ([0, 4, 7, 9, 12, 16][(r.combo - 1) % 6] / 12), 0, 0.14, 0.032);
      burst(9);
    }
    if (text) {
      toast = type === 'shout' ? 1.65 : 1.85;
      $('toast').textContent = type === 'shout' ? '„' + text + '”' : text;
    }
    if (type === 'hit') {
      if (r.stain) burst(42, r.player, r.stain.cargo.color);
      tone(240);
      tone(145, 0.13);
      flash = 0.52;
    }
    if (type === 'alarm') {
      tone(330);
      tone(330, 0.16);
      tone(415, 0.32);
    }
    if (type === 'jump' || type === 'spring') {
      tone(380);
      tone(type === 'spring' ? 980 : 640, 0.06, 0.12);
      burst(type === 'spring' ? 32 : 7);
    }
    if (type === 'feather') {
      tone(1046);
      tone(1568, 0.08);
      burst(25);
    }
    if (type === 'dash') {
      tone(170);
      tone(340, 0.05);
      burst(12);
    }
    if (['photo', 'wear', 'help', 'escape', 'secret', 'letter'].includes(type)) {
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
  function tiltFloor(o, x, z, onRamp) {
    const dx = onRamp ? ground(salon, x + 0.5, z) - ground(salon, x - 0.5, z) : 0;
    const dz = onRamp ? ground(salon, x, z + 0.5) - ground(salon, x, z - 0.5) : 0;
    floorNormal.set(-dx, 1, -dz).normalize();
    o.quaternion.setFromUnitVectors(planeNormal, floorNormal);
  }
  const floorNormal = new T.Vector3(),
    planeNormal = new T.Vector3(0, 0, 1);
  function greeting(arm, side, lift, sway = 0) {
    arm.rotation.set(-0.2, 0, side * (0.95 + 0.41 * lift));
    arm.elbow.rotation.set(-0.8 + 0.5 * lift, 0, side * (0.1 + 0.88 * lift));
    arm.wrist.rotation.set(0.52 - 0.42 * lift, 0, side * (0.62 * lift - 0.42 + sway));
  }
  // Lift a hand for the wink, then let the eyes lead a quick, lopsided smile.
  function portraitPose(dt, dress) {
    portraitTime += dt;
    const t = portraitTime % 11.6;
    const smooth = T.MathUtils.smoothstep;
    const lost = mode === 'end' && r.result !== 'won';
    const wave = reduce || lost ? 0 : smooth(t, 1.1, 1.66) - smooth(t, 2.45, 3.08);
    const glance = smooth(t, 4.3, 4.52) - smooth(t, 5.59, 5.84);
    const tilt = reduce ? 0 : smooth(t, 4.42, 4.85) - smooth(t, 5.75, 6.24);
    const breath = reduce ? 0 : Math.sin(2.4 * time);
    // One hand at the waist, the other brushing the skirt between waves.
    mi.armR.rotation.set(-0.15, 0, 1.14 + 0.03 * breath);
    mi.armR.elbow.rotation.set(-1.91, 0, -0.15);
    mi.armR.wrist.rotation.set(-0.37, -0.44, -0.48);
    const rest = dress?.width > 0.75 ? 0.21 : 0;
    greeting(mi.armL, -1, rest + (1 - rest) * wave, 0.18 * wave * Math.sin(13 * t));
    mi.head.rotation.z = -0.075 + 0.036 * breath + 0.19 * tilt - 0.07 * wave;
    mi.head.rotation.y = (r.rows ? -0.51 : -0.34) + 0.09 * Math.sin(time) + 0.25 * tilt;
    let mood = 'smile';
    if (mode === 'end' && portraitTime < 1.65) mood = lost ? 'oh' : 'grin';
    else if (lost && portraitTime < 3.33) mood = 'cheeky';
    else if (t >= 1.77 && t < 2.09) mood = 'wink';
    else if (t >= 2.09 && t < 3.33) mood = 'grin';
    else if (t >= 4.62 && t < 5.86) mood = 'sly';
    else if (t >= 7.9 && t < 8.86) mood = 'curious';
    const look = mood === 'curious' ? -0.45 : 0.25 + 0.66 * glance;
    mi.expression(mood, dt, look);
  }
  function actors(dt) {
    const p = r.player,
      m = r.mama,
      posing = mode === 'title' || mode === 'end';
    const running = posing ? 0 : Math.min(1, Math.abs(p.speed) / 7);
    let dress, gown, fullness = 0;
    if (wardrobe) {
      if (!posing && r.full) fullness = reduce ? 1 : Math.min(1, (pancakeSeconds - r.full) * 4, r.full * 2);
      mi.belly.visible = fullness > 0;
      mi.belly.scale.set(1.6 * fullness, 1.15 * fullness, 1.85 * fullness);
      mi.belly.position.z = 0.05 + 0.09 * fullness;
      mi.dress.scale.set(1 + 0.26 * fullness, 1, 1 + 0.24 * fullness);
      mi.legR.position.x = 0.1 + 0.07 * fullness;
      mi.legL.position.x = -mi.legR.position.x;
      mi.armR.position.x = 0.15 + 0.12 * fullness;
      mi.armL.position.x = -mi.armR.position.x;
      mi.body.rotation.z = reduce ? 0 : 0.12 * fullness * running * Math.sin(step);
      dress = posing ? r.worn || r.photos.at(-1) || r.dresses[0] : r.worn || r.stain?.dress;
      wardrobe.forEach((g, i) => (g.visible = dress === r.dresses[i]));
      mi.dress.visible = !dress;
      gown = wardrobe[r.dresses.indexOf(dress)];
      room.veil.visible = !!dress;
      room.veil.rotation.x = -0.055 + running * (-0.24 + 0.09 * Math.sin(step - 0.5));
      room.veil.rotation.z = running * 0.08 * Math.sin(step - 0.4);
      mi.setSleeves(gown ? room.silk : room.sleeves);
    }
    const x = posing ? 0 : p.x,
      z = posing ? salon.start.z : p.z;
    const y = posing ? salon.start.y : p.y,
      airborne = !posing && !p.grounded;
    mi.root.position.set(x, y + 0.04, z);
    mi.root.rotation.y = posing ? 0.45 + 0.16 * Math.sin(time) : Math.PI - p.yaw;
    miShadow.position.set(x, (posing ? y : p.floor) + 0.082, z);
    miShadow.scale.setScalar(airborne ? 0.73 : 1);
    if (!salon.mode) tiltFloor(miShadow, x, z, posing || Math.abs(p.floor - ground(salon, x, z)) < 0.1);
    step += dt * (r.rows ? 5 : p.speed * 1.95);
    const stride = Math.sin(step) * running;
    mi.legL.rotation.x = stride * 0.93;
    mi.legR.rotation.x = -stride * 0.93;
    mi.armL.rotation.x = -stride * 0.91;
    mi.armR.rotation.x = stride * 0.91;
    mi.armL.rotation.z = -0.75 - 0.53 * fullness;
    mi.armR.rotation.z = -mi.armL.rotation.z;
    mi.armL.elbow.rotation.set(-0.44, 0, 0);
    mi.armR.elbow.rotation.set(-0.44, 0, 0);
    mi.armL.wrist.rotation.set(0, 0, 0);
    mi.armR.wrist.rotation.set(0, 0, 0);
    if (airborne) {
      mi.legL.rotation.x = -0.96;
      mi.legR.rotation.x = 0.64;
      mi.armL.rotation.z = -2.24;
      mi.armR.rotation.z = 2.24;
    }
    mi.spin.position.y = 0.8 + Math.abs(stride) * 0.115 + 0.018 * Math.sin(time * 4);
    mi.spin.rotation.set(running * 0.19, 0, -input.turn * running * 0.16);
    mi.root.scale.y = !posing && r.sneak ? 0.72 : 1;
    mi.bun.rotation.z = 0.16 * Math.sin(step - 0.4) * running;
    if (posing) {
      portraitPose(dt, dress);
    } else {
      const glance = r.chase && !r.hidden ? Math.pow(Math.max(0, Math.cos(time * 2.7)), 3) : 0;
      mi.head.rotation.y = 0.14 * Math.sin(step * 0.5) * running + glance * 1.25;
      mi.head.rotation.z = 0.08 * stride;
      const mood = r.dash || r.birds || airborne ? 'grin' : r.sneak ? 'cheeky' : r.chase ? 'oh' : 'smile';
      mi.expression(r.full > pancakeSeconds - 1.5 ? 'oh' : mood, dt, r.chase ? 0.8 : input.turn * 0.6);
    }
    if (gown) gown.rotation.z = 0.064 * Math.sin(step - 0.35) * running;
    mi.dress.rotation.z = 0.07 * Math.sin(step - 0.5) * running;
    if (salon.mode) {
      if (mama) moveMama(m, p, dt);
      return room.update(r, time, posing);
    }
    mi.root.visible = miShadow.visible = posing || !r.hidden;
    room.boothCurtains.forEach((door, i) => (door.visible = !posing && r.booth === salon.booths[i]));
    room.garden?.(time, r.letter);
    moveMama(m, p, dt);
    friendModels[1].up.rotation.x = 0.06 * Math.cos(time * 4);
    friendModels.forEach((f, i) => {
      f.g.rotation.y = bearing(p, salon.friends[i]) * -1;
      f.head.rotation.z = Math.sin(time * (i ? 5 : 3)) * 0.1;
      f.blink(time + i * 1.6, Math.sin(time * 1.5), r.help[i] > 15);
    });
    friendModels[0].arm.rotation.z = -0.25 + Math.sin(time * 6) * 0.32;
    birds(time, r);
    stands.forEach(({ dress }, i) => (dress.rotation.y = time * 0.8 + i));
    room.mirrorHighlights.forEach((o, i) => (o.visible = activeMirror(r, salon.mirrors[i])));
    if (room.orrery) room.orrery.rotation.y = time * 0.26;
    room.feathers.forEach((o, i) => {
      const pad = salon.pads[i];
      o.visible = !r.feathers.includes(pad);
      o.rotation.y = time * 2;
      o.position.y = pad.y + 5.25 + 0.32 * Math.sin(time * 3 + i);
    });
    room.lights.forEach((o, i) => {
      const a = r.spots[i];
      o.position.set(a.x, a.y, a.z);
    });
  }
  const launchPoint = new T.Vector3();
  function moveMama(m, p, dt) {
    mama.g.position.set(m.x, m.y + 0.04, m.z);
    mama.g.rotation.y = Math.PI - m.yaw;
    mamaShadow.position.set(m.x, m.y + 0.08, m.z);
    if (!salon.mode) tiltFloor(mamaShadow, m.x, m.z, true);
    mamaStep += dt * (m.speed || 0) * 1.9;
    const shot = mode === 'run' && m.lob;
    const s = m.speed ? Math.sin(mamaStep) : 0;
    mama.legL.rotation.x = s * 0.65;
    mama.legR.rotation.x = -s * 0.65;
    mama.armL.rotation.x = -s * 0.56;
    const { cake, landing } = room;
    const flying = !!shot && shot.age >= shot.windup;
    const releasing = flying && !cake.visible;
    let lift = shot ? Math.min(1, shot.age / shot.windup) : 0;
    if (flying && !releasing) lift = Math.max(0, 1 - (shot.age - shot.windup) * 4);
    mama.armR.rotation.x = -1.38 - 0.95 * lift;
    mama.plate.rotation.x = -mama.armR.rotation.x;
    mama.body.position.y = 0.09 * Math.abs(s);
    landing.visible = !!shot;
    cake.visible = flying;
    mama.food.visible = !flying;
    if (shot) {
      landing.position.set(shot.x, shot.y + 0.11, shot.z);
      landing.material.opacity = reduce ? 1 : 0.87 + 0.13 * Math.cos(shot.age * 14);
      if (flying) {
        const t = (shot.age - shot.windup) / shot.flight;
        if (releasing) mama.plate.getWorldPosition(launchPoint);
        cake.position.lerpVectors(launchPoint, shot, t);
        cake.position.y += (3 + distance(shot, m) * 0.12) * 4 * t * (1 - t);
        cake.rotation.set(0.38 * Math.sin(t * Math.PI * 2), t * 9, 0.24);
        const size = 1.39 + 1.45 * Math.min(1, t * 5);
        cake.scale.set(size, 1.5, size);
      }
    }
    const tracking = r.chase ? clamp(angle(bearing(m, p) - m.yaw), -0.6, 0.6) : 0.18 * Math.sin(time * 3);
    mama.head.rotation.y = tracking;
    mama.head.rotation.z = 0.065 * Math.sin(time * (r.chase ? 7 : 2));
    mama.blink(time, tracking, !!r.distraction);
  }
  const islandAim = new T.Vector3();
  function view(dt) {
    const p = r.player;
    const portrait = innerWidth <= 620 && innerWidth < innerHeight;
    const posing = mode === 'title' || mode === 'end';
    camera.clearViewOffset();
    if (posing) {
      camera.fov = r.rows ? (portrait ? 67 : 44) : portrait ? 56 : 32;
      camera.position.set(2.26, salon.start.y + 1.61, salon.start.z + (portrait ? 4.95 : 4.08));
      camera.lookAt(0, salon.start.y + (r.rows ? 1.41 : 1), salon.start.z);
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        portrait ? 0 : -innerWidth * 0.225,
        portrait ? innerHeight * 0.282 : 0,
        innerWidth,
        innerHeight
      );
    } else if (r.rows) {
      const lean = clamp(r.lane * salon.spacing - p.x, -1, 1);
      const y = ribbonY(p.z) + p.y * 0.28;
      const back = portrait ? 8.65 : 6.42;
      const x = p.x * (portrait ? 0.72 : 0.47);
      camera.position.set(ribbonX(p.z + back) + x, y + (portrait ? 5.3 : 4.65), p.z + back);
      camera.lookAt(ribbonX(p.z - 13) + x * 0.6, ribbonY(p.z - 9) + 0.36, p.z - 13);
      camera.fov +=
        ((portrait ? 76 : 60) + (reduce ? 0 : (p.speed - 24) * 0.47) - camera.fov) * (1 - Math.exp(-7 * dt));
      if (!reduce) camera.rotateZ(-lean * 0.031);
    } else if (r.islands) {
      const a = nextIsland(r);
      const side = Math.sin(r.cameraYaw),
        back = Math.cos(r.cameraYaw);
      const dx = a.x - p.x,
        dz = a.z - p.z;
      const fork = r.lastIsland === salon.fork && !r.rings.length && Math.abs(p.x) < 1.9;
      const across = Math.abs(dx * back + dz * side);
      const behind = Math.max(0, dz * back - dx * side);
      const base = r.islands[r.lastIsland].y;
      const y = Math.max(0, base + (p.y - base) * (p.y < base ? 0.82 : 0.48));
      // Frame both ends of a lateral jump, including bends towards the viewer.
      const k = r.elapsed <= 0.101 || r.safe > 1.3 ? 1 : 1 - Math.exp(-dt * 7);
      const wide = portrait ? clamp((across - 3) / 7, 0, 1) : 0;
      const climb = clamp(a.y - y, 0, 5);
      const range = 1 + wide * 0.65 + Math.min(1, behind / 6) * 0.31 + (portrait ? 0.036 : 0.09) * climb;
      islandAim.x += ((fork ? 0 : clamp(dx, -10, 10) * 0.42) - islandAim.x) * k;
      islandAim.y += (y + climb * 0.42 - islandAim.y) * k;
      islandAim.z += (clamp(dz, -8, 7) * 0.36 - islandAim.z) * k;
      cameraLead += (range - cameraLead) * k;
      const x = p.x + islandAim.x,
        z = p.z + islandAim.z;
      camera.position.set(
        x - side * 8.15 * cameraLead,
        islandAim.y + (portrait ? 8.7 : 7.7) * cameraLead,
        z + back * 8.15 * cameraLead
      );
      camera.lookAt(x, islandAim.y + 0.53, z);
      camera.fov += ((portrait ? 79 : 61) - camera.fov) * k;
    } else if (salon.mode === 'spray') {
      let back = portrait ? 10.1 : 8.9,
        height = portrait ? 14.3 : 12.6;
      // Pitch up over a nearby crown or the back of the mirror, at constant viewing distance.
      let tilt = 0;
      for (const o of salon.obstacles) {
        if (o.z < p.z - 1 || o.z > p.z + 7) continue;
        const across = clamp(1 - (Math.abs(o.x - p.x) - o.radius) / 2.5, 0, 1);
        const along = Math.min(1, (7 - o.z + p.z) / 4.2, (o.z - p.z + 1) / 2.6);
        tilt = Math.max(tilt, across * along);
      }
      cameraRise += (tilt - cameraRise) * (1 - Math.exp(-dt * 16));
      const range = Math.hypot(back, height);
      back *= 1 - 0.81 * cameraRise;
      height = Math.sqrt(range ** 2 - back ** 2);
      const focus = p.y * 0.43;
      const fov = (portrait ? 77 : 62) + (reduce ? 0 : r.dash ? 10 : 0);
      camera.fov += (fov - camera.fov) * (1 - Math.exp(-8 * dt));
      camera.position.set(p.x, focus + height, p.z + back);
      camera.lookAt(p.x, focus, p.z - 1.28);
    } else {
      const kx = -Math.sin(p.yaw),
        kz = Math.cos(p.yaw);
      const speed = reduce ? 0 : Math.abs(p.speed);
      camera.fov += ((portrait ? 70 : 60) + Math.min(18, speed * 1.05) - camera.fov) * (1 - Math.exp(-7 * dt));
      const limit = cameraDistance(salon, p, r.hidden ? 6.6 : portrait ? 4.65 : 4.55, r);
      // Snap inward on contact. Ease outward when leaving a doorway.
      hallBack = Math.min(limit, hallBack + dt * 9);
      const back = hallBack;
      const high = Math.max(0, 3.8 - back);
      const x = p.x + kx * back,
        z = p.z + kz * back;
      const base = ground(salon, p.x, p.z);
      const focus = base + (p.y - base) * 0.67;
      const rise = 3.16 + high * 0.6 + (r.hidden ? Math.min(1.09, back * 0.4) : 0);
      camera.position.set(x, Math.max(focus + rise, ground(salon, x, z) + 2.25), z);
      const ahead = ground(salon, p.x - kx * 5, p.z - kz * 5) - base;
      camera.lookAt(p.x - kx * (2.45 - high * 0.45), focus + 1.23 + 0.14 * ahead, p.z - kz * (2.45 - high * 0.45));
      if (!reduce) camera.rotateZ(-input.turn * Math.min(speed, 10) * 0.004);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (salon.mode) return;
    // Three.js frustum-culls the architecture. A collected dress is the only removable prop.
    stands.forEach(({ g }, i) => {
      g.visible = !r.photos.includes(r.dresses[i]) && r.worn !== r.dresses[i];
    });
    const behind = Math.abs(angle(bearing(p, r.mama) - p.yaw)) > 2.65;
    mama.g.visible = distance(camera.position, r.mama) > 1.65 && !(behind && distance(p, r.mama) < 5);
    mamaShadow.visible = mama.g.visible;
  }

  // Photograph the dressed character from the front with a dedicated square camera.
  const photoPoses = [
    { mood: 'grin', yaw: -0.52, tilt: -0.08, gaze: 0.48 },
    { mood: 'wink', yaw: 0.05, tilt: 0.17, gaze: -0.42 },
    { mood: 'laugh', yaw: -0.28, tilt: -0.16, gaze: 0 },
    { mood: 'smile', yaw: -0.46, tilt: 0.08, gaze: 0.4 },
    { mood: 'curious', yaw: -0.13, tilt: -0.16, gaze: -0.8 },
    { mood: 'sly', yaw: -0.41, tilt: 0.08, gaze: 0.8 },
  ];
  function capture() {
    actors(0);
    const portrait = new T.PerspectiveCamera(35, 1, 2.2, 80);
    const p = r.player;
    const yaw = salon.mode === 'spray' ? 0 : portraitYaw(salon, p);
    portrait.position.set(p.x - 3.86 * Math.sin(yaw), p.y + 1.39, p.z + 3.86 * Math.cos(yaw));
    portrait.lookAt(p.x, p.y + 1.02, p.z);
    const hidden = [...props, mama.g, mamaShadow].filter((o) => o.visible);
    hidden.forEach((o) => (o.visible = false));
    const pose = photoPoses[r.dresses.indexOf(r.worn)];
    mi.root.rotation.y = 0.2 - yaw;
    mi.head.rotation.set(0, pose.yaw, pose.tilt);
    mi.root.scale.y = 1;
    greeting(mi.armL, -1, r.worn.width > 0.75 ? 0.21 : 0);
    greeting(mi.armR, 1, 1);
    mi.expression(pose.mood, undefined, pose.gaze);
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
  let goal,
    guide,
    guideTime = 0;
  function prepareMarkers() {
    markers.forEach((m) => m.tag.remove());
    markers.length = 0;
    goal = guide = null;
    if (!r.dresses) return;
    r.dresses.forEach((d) => marker(d, d.name, '#b82053', 3.3, () => !r.worn && !r.photos.includes(d)));
    salon.mirrors.forEach((m) => marker(m, m.name, '#116e9e', 5.25, () => activeMirror(r, m)));
    if (salon.mode) return;
    salon.booths.forEach((b) => marker(b, 'Kryjówka', '#146657', 4.3, () => !r.hidden));
    salon.portals.forEach((a) => marker(a, a.name, a.violet ? '#7444a6' : '#b82053', 5, () => true));
    salon.friends.forEach((f, i) => marker(f, i ? 'Włóczykij' : 'Migotka', '#824b97', 3.6, () => !r.help[i]));
  }
  const v = new T.Vector3();
  function forestRadar(p) {
    const target =
      r.worn?.mirror ||
      r.dresses.filter((d) => !r.photos.includes(d)).reduce((a, b) => (distance(a, p) < distance(b, p) ? a : b));
    const scale = 142 / salon.radius;
    radar.clearRect(0, 0, 300, 300);
    radar.save();
    radar.translate(150, 150);
    function spot(a, color, size) {
      radar.fillStyle = color;
      radar.beginPath();
      radar.arc(a.x * scale, a.z * scale, size, 0, Math.PI * 2);
      radar.fill();
    }
    spot(salon.mirrors[0], '#194e42', 146);
    for (const tree of salon.groves) spot(tree, '#072d31', 9);
    for (const pad of salon.pads) if (!r.feathers.includes(pad)) spot(pad, '#fdb44e', 5);
    radar.strokeStyle = '#ffeb99';
    radar.lineWidth = 3;
    radar.beginPath();
    radar.moveTo(p.x * scale, p.z * scale);
    radar.lineTo(target.x * scale, target.z * scale);
    radar.stroke();
    for (const m of markers) {
      const on = m.active();
      const near = m.at === target;
      if (on) spot(m.at, near ? '#fff399' : '#ffb4db', near ? 12 : 9);
      v.set(m.at.x, m.at.y + m.height, m.at.z).project(camera);
      m.tag.hidden = !near || distance(m.at, p) < 3 || Math.abs(v.x) > 0.8 || v.y > 0.6 || v.y < -0.6 || v.z > 1;
      if (!m.tag.hidden) {
        m.tag.style.left = (v.x + 1) * 50 + '%';
        m.tag.style.top = (1 - v.y) * 50 + '%';
      }
    }
    for (const a of r.enemies) spot(a, a === r.aim ? '#ffcf49' : '#fd7099', 6);
    spot(r.mama, '#ef433d', 11);
    spot(p, '#142d33', 13);
    spot(p, '#ecffff', 10);
    radar.restore();
    return target;
  }
  function outdoorHud(p) {
    let target, title;
    if (salon.mode === 'spray') {
      target = forestRadar(p);
      title = r.retry === target ? 'Odejdź od stojaka' : target.name + ' · ' + Math.ceil(distance(p, target)) + ' m';
      $('status').textContent = r.reload
        ? 'Dolewka · ' + r.reload.toFixed(1) + ' s'
        : (autoFire ? 'Auto · ' : '') + 'Woda ' + r.water + '/' + salon.tank;
    } else if (salon.mode === 'flight') {
      const next = r.rows[r.row + (r.flower === 2 ? 1 : 0)];
      title = r.progress >= salon.required ? 'Wianek gotowy!' : '✿ ' + r.progress + ' / ' + salon.required;
      if (next && p.z - next.z < p.speed * 0.76) {
        if (next.lane !== r.lane) title = (r.lane > next.lane ? '←' : '→') + ' Po kwiaty';
        else if (next.action && p.z - next.z < p.speed * 0.66) title = next.action === 'cake' ? '↑ Skok!' : '↓ Ślizg!';
      }
      $('status').textContent = Math.round(3.6 * p.speed) + ' km/h · seria ' + r.combo;
    } else {
      target = nextIsland(r);
      const onFork = r.lastIsland === salon.fork && !r.rings.length;
      title = onFork
        ? '← Wodospad · Latarnia →'
        : (target.ring
            ? 'Obrączka'
            : target.guard
              ? 'Piruet'
              : target.kind === 'spring'
                ? 'Muchomor'
                : target.flag
                  ? 'Flaga'
                  : target.kind === 'lift'
                    ? 'Winda'
                    : 'Skok') +
          ' · ' +
          Math.ceil(distance(p, target)) +
          ' m';
      if (onFork) target = null;
      $('status').textContent = r.rings.length
        ? r.rings[0] === 1
          ? 'Pod wodospad'
          : 'Do latarni'
        : r.jumps === 1
          ? 'Skocz drugi raz!'
          : 'Znajdź obie obrączki';
    }
    $('arrow').hidden = !target;
    $('arrow').style.transform = 'rotate(' + (target ? bearing(p, target) - (r.cameraYaw || 0) : 0) + 'rad)';
    $('goal').textContent = title;
    $('hint').textContent =
      salon.hint + (r.water !== undefined ? '    E · ' + (r.cooldown ? r.cooldown.toFixed(1) + ' s' : 'zryw') : '');
  }
  function salonHud(p, danger) {
    const options = targets(r);
    if (!options.includes(goal) || r.elapsed >= guideTime || distance(p, guide) < 1.2) {
      // Keep a stable destination as the player detours through an arch.
      const nearest = options.reduce((a, b) => (distance(a, p) < distance(b, p) ? a : b));
      if (!options.includes(goal) || distance(p, nearest) + 5 < distance(p, goal)) goal = nearest;
      guide = waypoint(salon, p, goal);
      guideTime = r.elapsed + 0.14;
    }
    const cue = r.booth ? { x: r.booth.x, z: r.booth.z + r.booth.door * 2.25 } : guide;
    const dir = angle(bearing(p, cue) - p.yaw);
    $('arrow').style.transform = 'rotate(' + dir + 'rad)';
    const jump = goal.rise && p.y < goal.y - 0.2 && distance(p, goal) < 9;
    $('goal').textContent =
      (jump ? 'Skocz!' : r.worn && !r.worn.mirror ? 'Dowolne lustro' : goal.name) +
      ' · ' +
      Math.ceil(distance(p, goal)) +
      ' m';
    if (r.booth) $('goal').textContent = 'Wyjście';
    $('status').textContent = r.hidden
      ? 'Ukryta'
      : r.safe
        ? 'Bezpieczna · ' + Math.ceil(r.safe) + ' s'
        : r.distraction
          ? 'Mama zajęta · ' + Math.ceil(r.distraction) + ' s'
          : danger
            ? r.inSpotlight && !r.sneak
              ? 'Alarm! Mama goni'
              : 'Mama goni · ' + Math.round(distance(p, r.mama)) + ' m'
            : r.sneak
              ? r.inSpotlight
                ? 'Bez alarmu'
                : 'Po cichu'
              : 'Mama krąży';
    $('hint').textContent =
      (r.chain ? 'Seria ×' + r.combo + ' · ' + Math.ceil(r.chain) + ' s    |    ' : '') +
      'WASD · ruch  |  Shift · cicho  |  Spacja · skok  |  E · ' +
      (r.cooldown ? r.cooldown.toFixed(1) + ' s' : 'zryw');
    radar.clearRect(0, 0, 300, 300);
    radar.save();
    radar.translate(150, 150);
    radar.rotate(-p.yaw);
    const scale = 3.6;
    radar.translate(-scale * p.x, -scale * p.z);
    radar.scale(scale, scale);
    radar.fillStyle = salon.index === 1 ? '#438978' : '#885c50';
    radar.fillRect(-salon.w, -salon.d, 2 * salon.w, 2 * salon.d);
    radar.fillStyle = '#41242c';
    for (const b of salon.solids) radar.fillRect(b.x - b.w, b.z - b.h, b.w * 2, b.h * 2);
    function dot(at, color, size) {
      radar.fillStyle = color;
      radar.beginPath();
      radar.arc(at.x, at.z, size, 0, Math.PI * 2);
      radar.fill();
    }
    for (const a of r.spots) dot(a, '#ff815e80', 3.1);
    for (const a of salon.pads) if (!r.feathers.includes(a)) dot(a, '#ffac29', 1.25);
    radar.beginPath();
    radar.moveTo(p.x, p.z);
    radar.lineTo(cue.x, cue.z);
    radar.strokeStyle = '#fff189';
    radar.lineWidth = 0.47;
    radar.stroke();
    for (const m of markers) {
      const on = m.active(),
        d = distance(p, m.at);
      if (on) dot(m.at, m.at === goal ? '#fff690' : m.color, m.at === goal ? 1.85 : 1.13);
      v.set(m.at.x, m.at.y + m.height, m.at.z).project(camera);
      m.tag.hidden =
        !on ||
        v.z > 1 ||
        v.z < 0 ||
        d > 30 ||
        (((1 - v.x) * innerWidth) / 2 < (innerWidth <= 800 ? 134 : 224) &&
          ((1 - v.y) * innerHeight) / 2 < (innerWidth <= 800 ? 181 : 274)) ||
        salon.walls.some((b) => b.partition && intersects(p, m.at, b)) ||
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
    radar.arc(m.x, m.z, sightRange(r), m.yaw - Math.PI / 2 - 0.94, m.yaw - Math.PI / 2 + 0.94);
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

  function clockText(t) {
    return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  }
  function hud() {
    const p = r.player;
    $('progress').textContent =
      (salon.mode ? '' : selected + 1 + '/' + chapters.length + ' · ' + salon.name + ' · ') +
      r.feathers.length +
      '/3 ★';
    $('hearts').textContent = '♥'.repeat(r.hearts);
    $('score').textContent = r.score + ' pkt';
    $('count').textContent = counter();
    const t = Math.ceil(r.left);
    $('clock').textContent = r.rows ? Math.ceil(salon.length + p.z) + ' m' : clockText(t);
    $('clock').style.color = !r.rows && t <= 10 ? '#ff8b89' : '';
    const danger = r.chase && !r.hidden && !r.safe;
    $('status').style.background = danger ? '#bd1e3c' : '#341828db';
    $('dash').querySelector('small').textContent = r.cooldown
      ? r.cooldown.toFixed(1) + ' s'
      : $('dash').getAttribute('aria-label');
    $('dash').style.opacity = r.cooldown ? 0.55 : 1;
    $('sneak').classList.toggle('active', !!r.sneak);
    $('polaroid').hidden = !r.pose;
    $('toast').hidden = r.pose || toast <= 0;
    // Keep the middle of the chase view clear for the incoming pancake.
    $('toast').classList.toggle('whisper', !salon.mode && !!r.mama.lob);
    if (r.full > pancakeSeconds - 3) {
      $('toast').hidden = false;
      $('toast').textContent = r.pancakeMessage;
    } else if (r.hidden) {
      toast = 0;
      $('toast').hidden = false;
      $('toast').classList.add('whisper');
      const facingDoor = -Math.cos(p.yaw) * r.booth.door;
      $('toast').textContent =
        Math.abs(facingDoor) < 0.65
          ? 'Obróć się w stronę wyjścia.'
          : facingDoor > 0
            ? 'Idź prosto, żeby wyjść.'
            : mobile
              ? 'Cofnij drążek, żeby wyjść.'
              : 'Przytrzymaj S, żeby wyjść.';
    } else if (salon.bottle && !r.letter && !r.pose && toast <= 0 && distance(p, salon.bottle) < 4.8) {
      $('toast').hidden = false;
      $('toast').textContent = 'W butelce coś jest… Podejdź na palcach.';
    } else if (!salon.mode && toast <= 0 && !r.pose && !r.cooldown && salon.portals.some((a) => distance(p, a) < 4.2)) {
      $('toast').hidden = false;
      $('toast').textContent = mobile
        ? 'Dotknij » pod bramą, żeby skorzystać ze skrótu.'
        : 'Naciśnij E pod bramą, żeby skorzystać ze skrótu.';
    } else if (!salon.mode && toast <= 0 && !r.pose && !r.secret && distance(p, salon.friends[0]) < 7) {
      $('toast').hidden = false;
      $('toast').textContent = 'Migotka szepcze „Ciii… bo spłoszysz!”';
    }
    $('speed').style.opacity = reduce
      ? 0
      : r.rows
        ? 0.2 + 0.022 * (p.speed - 24)
        : clamp((Math.abs(p.speed) - 6) * 0.05, 0, 0.7);
    $('flash').style.opacity = reduce ? 0 : flash;
    $('arrow').hidden = false;
    if (salon.mode) outdoorHud(p);
    else salonHud(p, danger);
    if (r.mama?.rage) $('progress').textContent = 'Złość · ' + Math.ceil(r.mama.rage) + ' s';
    const shot = r.mama?.lob;
    if (shot && !r.hidden && !r.safe && !r.distraction) {
      const seconds = Math.ceil(10 * (shot.windup + shot.flight - shot.age)) / 10;
      const inRange = distance(p, shot) <= pancakeRadius;
      const water = salon.mode ? (r.reload ? ' · ↻' : ' · 💧' + r.water) : '';
      $('status').textContent = (inRange ? 'Uskocz!' : 'Placek') + ' · ' + seconds.toFixed(1).replace('.', ',') + ' s' + water;
      $('status').style.background = inRange ? '#bd1e3c' : '#116054';
    }
    if (r.full) $('status').textContent = 'Przymiarka za ' + Math.ceil(r.full) + ' s';
    if (r.waiting) {
      $('arrow').hidden = true;
      $('goal').textContent = r.waiting.name + ' · Poczekaj';
    }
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
  loadStage(selected);
  menu('title');
  $('loading').hidden = true;
  function frame(now) {
    if (!$('wedding').hidden || (mode === 'pause' && now - previous < 200)) {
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
  if (params.has('debug')) {
    window.__salon = {
      get round() {
        return r;
      },
      get mode() {
        return mode;
      },
      renderer,
      scene,
      get level() {
        return salon;
      },
      play,
    };
  }
  requestAnimationFrame(frame);
}
