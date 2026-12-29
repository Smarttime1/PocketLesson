// Orthographic 3D for browsers without accelerated graphics. Build faces and project
// them with the same world units as the WebGL scene. A painter's pass sorts by depth.
function softLab(view) {
  const surface = document.createElement('canvas'),
    p = surface.getContext('2d', { alpha: true });
  view.replaceChildren(surface);
  let angle = -0.23,
    up = 0.54,
    drag,
    w = 1,
    h = 1,
    A = 0,
    B = 0,
    m = 2,
    S = 1;
  const cos = Math.cos,
    sin = Math.sin;
  function project(x, y, z) {
    const d = x * sin(angle) + z * cos(angle);
    return [
      w / 2 + S * (x * cos(angle) - z * sin(angle)),
      h / 2 - S * ((y - 0.34) * cos(up) - d * sin(up)),
      d * cos(up) + (y - 0.34) * sin(up),
    ];
  }
  const path = (points, c, stroke = c, line = 0.5) => {
    p.beginPath();
    for (const [x, y] of points) p.lineTo(x, y);
    p.closePath();
    p.fillStyle = c;
    p.fill();
    if (line) {
      p.lineWidth = line;
      p.strokeStyle = stroke;
      p.stroke();
    }
  };
  function paint() {
    p.clearRect(0, 0, w, h);
    p.lineJoin = 'round';
    const rect = (x, y, z, a, b, c) =>
      path(
        [
          [x - a, y, z - b],
          [x + a, y, z - b],
          [x + a, y, z + b],
          [x - a, y, z + b],
        ].map((q) => project(...q)),
        c,
      );
    const box = (x, y, z, a, b, d, cs, side = '') => {
      let r = [];
      for (let i = 0; i < 8; i++)
        r.push(project(x + (i & 1 ? a : -a), y + (i & 2 ? b : -b), z + (i & 4 ? d : -d)));
      let face = (is, c) =>
        path(
          is.map((i) => r[i]),
          c,
        );
      if (angle < 0) face([0, 2, 6, 4], cs[2]);
      else face([1, 3, 7, 5], cs[2]);
      face([4, 5, 7, 6], cs[1]);
      face([2, 3, 7, 6], cs[0]);
      if (side) {
        p.save();
        const [x0, y0] = r[6];
        p.transform(
          (r[7][0] - x0) / 160,
          (r[7][1] - y0) / 160,
          (r[4][0] - x0) / 54,
          (r[4][1] - y0) / 54,
          x0,
          y0,
        );
        p.fillStyle = '#004740';
        p.direction = 'ltr';
        p.font = '800 44px sans-serif';
        p.textAlign = 'center';
        p.fillText(side, 80, 43);
        p.restore();
      }
    };
    const wheel = (x, y, z, r, roll) => {
      const disk = (rad, depth, c) =>
        path(
          Array.from({ length: 28 }, (_, i) => {
            let o = (i * Math.PI) / 14;
            return project(x + rad * cos(o), y + rad * sin(o), z + depth);
          }),
          c,
        );
      for (let j = -5; j <= 5; j++) disk(r, j * 0.019, j === 5 ? '#123f3c' : '#385555');
      disk(r * 0.74, 0.105, '#021f25');
      disk(r * 0.6, 0.109, '#e1faf0');
      disk(r * 0.33, 0.111, '#006963');
      const [a, b] = project(x, y, z + 0.122),
        [c, d] = project(x + r * 0.6 * cos(roll), y + r * 0.6 * sin(roll), z + 0.122);
      p.beginPath();
      p.moveTo(a, b);
      p.lineTo(c, d);
      p.lineWidth = S * 0.035;
      p.strokeStyle = '#005953';
      p.stroke();
    };
    const cart = (x, z, n, cs, dist) => {
      const [a, b] = project(x, 0, z);
      p.save();
      p.translate(a, b);
      p.rotate(Math.atan2(sin(angle) * sin(up), cos(angle)));
      p.scale(S, S);
      p.scale(1.3, 0.85 * sin(up));
      const g = p.createRadialGradient(0, 0, 0.2, 0, 0, 1.08);
      g.addColorStop(0, '#00251c86');
      g.addColorStop(1, '#153f3400');
      p.fillStyle = g;
      p.fillRect(-1.1, -1.1, 2.2, 2.2);
      p.restore();
      for (let dx of [-0.54, 0.54]) wheel(x + dx, 0.258, z - 0.49, 0.251, -dist * 12);
      box(x, 0.354, z, 0.8, 0.108, 0.504, [cs[0], cs[1], cs[2]]);
      box(x, 0.49, z, 0.75, 0.05, 0.473, cs);
      box(x, 0.55, z, 0.578, 0.025, 0.395, ['#146b60', '#024a43', '#064943']);
      for (let dx of [-0.54, 0.54]) wheel(x + dx, 0.258, z + 0.49, 0.251, -dist * 12);
      for (let j = 0; j < n; j++)
        box(x, 0.762 + j * 0.373, z, 0.516, 0.178, 0.349, ['#fffef2', '#e1ece6', '#b5d7cf'], '1 kg');
    };
    box(0, -0.183, 0, 4.7, 0.157, 2.12, ['#277f74', '#005953', '#06433d']);
    box(0, -0.045, 0, 4.62, 0.052, 2.04, ['#fefff8', '#d0e7dc', '#bbd8c8']);
    for (let i = 0; i <= 20; i++) {
      const x = -3 + i * 0.3;
      for (let z of [-1.76, 0, 1.76])
        rect(x, 0.015, z, i % 5 ? 0.011 : 0.022, i % 5 ? 0.066 : 0.146, i % 5 ? '#aacfc6' : '#005953');
      if (i % 10 === 0) for (let z of [-0.91, 0.91]) rect(x, 0.016, z, 0.012, 0.62, '#9cc6bc');
    }
    for (let x = -4.31; x < 4.4; x += 0.42) rect(x, 0.018, 0, 0.083, 0.012, '#8ab5a8');
    cart(-3 + 3 * A, -0.9, 1, ['#daff86', '#b2e446', '#95ca34'], A);
    cart(-3 + 3 * B, 0.9, m, ['#a0f1f3', '#6ad3da', '#39a6ac'], B);
  }
  function fit() {
    w = view.clientWidth;
    h = view.clientHeight;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    surface.width = Math.max(1, w * scale);
    surface.height = Math.max(1, h * scale);
    p.setTransform(scale, 0, 0, scale, 0, 0);
    S = Math.min(w / 10.7, h / 6.6);
    paint();
  }
  const obs = new ResizeObserver(fit);
  obs.observe(view);
  fit();
  view.onpointerdown = (e) => {
    view.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY];
  };
  view.onpointermove = (e) => {
    if (!drag) return;
    angle = Math.max(-0.83, Math.min(0.83, angle - (e.clientX - drag[0]) * 0.008));
    up = Math.max(0.24, Math.min(0.97, up + (e.clientY - drag[1]) * 0.006));
    drag = [e.clientX, e.clientY];
    paint();
  };
  view.onpointerup = view.onpointercancel = () => {
    drag = null;
  };
  return {
    render: (x, y, mass) => {
      A = x;
      B = y;
      m = mass;
      paint();
    },
    dispose: () => obs.disconnect(),
  };
}
export function cartState(elapsed, mass) {
  const x = 2 * elapsed * elapsed;
  return { x, y: x / mass, acceleration: 4 / mass };
}
export function cartLab(host, t, auto = false) {
  host.innerHTML = `<div class="experiment6">
   <div class="expView" aria-label="${t('Drag to rotate the track', 'اسحب لتدوير المسار')}"></div>
   <div class="readouts" dir="ltr"><b></b><time></time><b></b></div>
   <div class="labControls"><button class="btn main" type="button" data-lab="run"></button><input type="range" min="0" max="1000" value="0" step="1" dir="ltr" aria-label="${t('Time', 'الزمن')}"><button class="btn outline" type="button" data-lab="mass"></button></div>
   <p class="labRead"></p>
 </div>`;
  const find = (s) => host.querySelector(s),
    view = find('.expView'),
    model = softLab(view),
    run = find('[data-lab=run]'),
    massBtn = find('[data-lab=mass]'),
    track = find('input');
  let mass = 2,
    time = 0,
    start = 0,
    frame = 0,
    active = false;
  function paint() {
    const { x, y, acceleration } = cartState(time, mass);
    model.render(x, y, mass);
    track.value = Math.round(time * 1000);
    find('time').textContent = time.toFixed(2) + ' s';
    find('b:first-child').textContent = '1 kg   ·   ' + x.toFixed(2) + ' m';
    find('b:last-child').textContent = mass + ' kg   ·   ' + y.toFixed(2) + ' m';
    run.textContent = active ? t('Pause', 'إيقاف') : time === 1 ? t('Replay', 'إعادة') : t('Run', 'شغل');
    massBtn.textContent = t('Blue mass · ' + mass + ' kg', 'كتلة الزرقاء · ' + mass + ' كغم');
    find('.labRead').textContent = t(
      'Net force 4 N on each cart. Blue acceleration is ' +
        Number(acceleration.toFixed(2)) +
        ' m/s². Drag to rotate.',
      'القوة على كل عربة ٤ نيوتن. تسارع الزرقاء ' +
        Number(acceleration.toFixed(2)) +
        ' م/ث². اسحب لتدوير المشهد.',
    );
  }
  function halt() {
    cancelAnimationFrame(frame);
    active = false;
  }
  function tick(now) {
    if (!active) return;
    time = Math.max(0, Math.min(1, (now - start) / 3950));
    if (time >= 1) halt();
    paint();
    if (active) frame = requestAnimationFrame(tick);
  }
  function begin() {
    if (time >= 1) time = 0;
    active = true;
    start = performance.now() - 3950 * time;
    frame = requestAnimationFrame(tick);
    paint();
  }
  run.onclick = () => {
    if (active) {
      halt();
      paint();
    } else begin();
  };
  track.oninput = () => {
    halt();
    time = Number(track.value) / 1000;
    paint();
  };
  massBtn.onclick = () => {
    mass = (mass % 3) + 1;
    paint();
  };
  paint();
  if (auto) begin();
  return () => {
    halt();
    model.dispose();
  };
}
