// Live wireframe house for the home page. No libraries: plain canvas and a little maths.
// Drag to orbit. Turns slowly on its own unless the visitor prefers reduced motion.
(function () {
  const box = document.querySelector(".viewport");
  if (!box) return;
  const canvas = document.createElement("canvas");
  box.prepend(canvas);
  const ctx = canvas.getContext("2d");
  const css = getComputedStyle(document.documentElement);
  const INK = css.getPropertyValue("--ink").trim() || "#17212b";
  const SELECT = css.getPropertyValue("--select").trim() || "#2e6bd6";
  const RULE = css.getPropertyValue("--rule").trim() || "#c3ccd2";
  const AX = [css.getPropertyValue("--x").trim(), css.getPropertyValue("--y").trim(), SELECT];

  // House: walls 4 wide, 2.4 tall, 3 deep, gable roof to 3.6
  const W = 2, D = 1.5, H = 2.4, R = 3.6;
  const v = [
    [-W, 0, -D], [W, 0, -D], [W, 0, D], [-W, 0, D],      // 0-3 floor
    [-W, H, -D], [W, H, -D], [W, H, D], [-W, H, D],      // 4-7 wall tops
    [-W, R, 0], [W, R, 0],                               // 8-9 ridge
    // door on front (z = D)
    [-0.4, 0, D], [0.4, 0, D], [0.4, 1.5, D], [-0.4, 1.5, D], // 10-13
    // two windows on front
    [-1.6, 1.0, D], [-0.9, 1.0, D], [-0.9, 1.7, D], [-1.6, 1.7, D], // 14-17
    [0.9, 1.0, D], [1.6, 1.0, D], [1.6, 1.7, D], [0.9, 1.7, D],     // 18-21
    // side window (x = W)
    [W, 0.9, -0.6], [W, 0.9, 0.6], [W, 1.7, 0.6], [W, 1.7, -0.6],   // 22-25
  ];
  const walls = [
    [0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7],
    [10,13],[13,12],[12,11],
    [14,15],[15,16],[16,17],[17,14],[18,19],[19,20],[20,21],[21,18],
    [22,23],[23,24],[24,25],[25,22],
  ];
  const roof = [[4,8],[7,8],[5,9],[6,9],[8,9]]; // the "selected" part

  let yaw = -0.6, pitch = 0.32;
  let dragging = false, lastX = 0, lastY = 0, idle = 0;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function size() {
    const r = box.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = r.width * dpr; canvas.height = r.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function project(p, w, h) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    let x = p[0], y = p[1] - 1.6, z = p[2];
    let x1 = x * cy - z * sy, z1 = x * sy + z * cy;
    let y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    const dist = 9, f = Math.min(w, h) * 1.25;
    const s = f / (dist - z2);
    return [w / 2 + x1 * s, h * 0.52 - y1 * s];
  }

  function lines(list, color, width) {
    const r = canvas.getBoundingClientRect();
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
    for (const [a, b] of list) {
      const p = project(v[a], r.width, r.height), q = project(v[b], r.width, r.height);
      ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
    }
    ctx.stroke();
  }

  function draw() {
    const r = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, r.width, r.height);
    // ground grid under the house
    ctx.strokeStyle = RULE; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = -6; i <= 6; i++) {
      const t = i * 0.5;
      const a = project([-3, 0, t], r.width, r.height), b = project([3, 0, t], r.width, r.height);
      const c = project([t, 0, -3], r.width, r.height), d = project([t, 0, 3], r.width, r.height);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]);
    }
    ctx.stroke();
    lines(walls, INK, 1.4);
    lines(roof, SELECT, 2.4);
    gizmo(r);
  }

  function gizmo(r) {
    const ox = 44, oy = r.height - 44;
    const axes = [[1,0,0],[0,1,0],[0,0,1]];
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    axes.forEach((a, i) => {
      const x1 = a[0] * cy - a[2] * sy, z1 = a[0] * sy + a[2] * cy;
      const y1 = a[1] * cp - z1 * sp;
      ctx.strokeStyle = AX[i]; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(ox, oy); ctx.lineTo(ox + x1 * 24, oy - y1 * 24); ctx.stroke();
      ctx.fillStyle = AX[i]; ctx.font = "600 11px Archivo, Arial, sans-serif";
      ctx.fillText("XYZ"[i], ox + x1 * 31 - 3, oy - y1 * 31 + 4);
    });
  }

  box.addEventListener("pointerdown", e => {
    if (e.target.closest("button") || box.classList.contains("live")) return;
    dragging = true; lastX = e.clientX; lastY = e.clientY; box.setPointerCapture(e.pointerId); });
  box.addEventListener("pointermove", e => {
    if (!dragging) return;
    yaw -= (e.clientX - lastX) * 0.008;
    pitch = Math.max(-0.15, Math.min(1.2, pitch + (e.clientY - lastY) * 0.006));
    lastX = e.clientX; lastY = e.clientY; idle = 0; draw();
  });
  const stop = () => { dragging = false; };
  box.addEventListener("pointerup", stop); box.addEventListener("pointercancel", stop);

  // Keyboard: arrow keys turn it too
  box.tabIndex = 0;
  box.addEventListener("keydown", e => {
    const k = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
    if (!k) return; e.preventDefault();
    yaw += k[0]; pitch = Math.max(-0.15, Math.min(1.2, pitch + k[1])); idle = 0; draw();
  });

  function tick() {
    if (!dragging && !reduced) { idle++; if (idle > 90) { yaw += 0.0035; draw(); } }
    requestAnimationFrame(tick);
  }
  window.addEventListener("resize", size);
  size();
  requestAnimationFrame(tick);

  // Swap the drawing for the real house in Postmodel, only when asked (keeps first load light)
  const src = box.dataset.embed, btn = box.querySelector(".swap");
  if (src && btn) {
    btn.hidden = false;
    let frame = null;
    btn.addEventListener("click", () => {
      if (!frame) {
        frame = document.createElement("iframe");
        frame.src = src;
        frame.title = "The house model from the usability study, in Postmodel";
        frame.loading = "lazy";
        frame.allow = "fullscreen; xr-spatial-tracking";
        frame.className = "embed";
        box.appendChild(frame);
        box.classList.add("live");
        btn.textContent = "Back to the drawing";
      } else {
        frame.remove(); frame = null;
        box.classList.remove("live");
        btn.textContent = "Open the real model in Postmodel";
      }
    });
  }
})();
