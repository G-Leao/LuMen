/* ==========================================================================
   LUMEN CORE — runtime compartilhado por todas as animações.
   Tudo vive dentro de __lumenCore() para que o código-fonte possa ser
   embutido (toString) nos exports HTML standalone de cada animação.
   ========================================================================== */
function __lumenCore() {
  'use strict';

  /* ---------- matemática ---------- */
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const map = (v, a, b, c, d) => c + (d - c) * ((v - a) / (b - a));

  /** PRNG determinístico (mulberry32) */
  function rng(seed = 1) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Ruído de Perlin 3D (versão melhorada, 2002) */
  function createNoise(seed = 7) {
    const r = rng(seed);
    const perm = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    const p = new Uint8Array(512);
    for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
    const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    const grad = (h, x, y, z) => {
      h &= 15;
      const u = h < 8 ? x : y;
      const v = h < 4 ? y : (h === 12 || h === 14 ? x : z);
      return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
    };
    function n3(x, y, z) {
      const fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
      const X = fx & 255, Y = fy & 255, Z = fz & 255;
      x -= fx; y -= fy; z -= fz;
      const u = fade(x), v = fade(y), w = fade(z);
      const A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z;
      const B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
      return lerp(
        lerp(lerp(grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z), u),
             lerp(grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z), u), v),
        lerp(lerp(grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1), u),
             lerp(grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1), u), v), w);
    }
    return { n3, n2: (x, y) => n3(x, y, 0.5) };
  }

  /* ---------- cor ---------- */
  /** '#rrggbb' -> [r,g,b] em 0..1 (pronto para uniform) */
  function hex(h) {
    const s = String(h).replace('#', '');
    const f = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
    const n = parseInt(f, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  const hsl = (h, s, l, a = 1) => `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${a})`;

  /* ---------- matrizes 4x4 (column-major) ---------- */
  const mat4 = {
    perspective(fovy, aspect, near, far) {
      const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far), o = new Float32Array(16);
      o[0] = f / aspect; o[5] = f; o[10] = (far + near) * nf; o[11] = -1; o[14] = 2 * far * near * nf;
      return o;
    },
    lookAt(e, c, up) {
      let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
      let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
      let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
      l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return new Float32Array([
        xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
        -(xx * e[0] + xy * e[1] + xz * e[2]),
        -(yx * e[0] + yy * e[1] + yz * e[2]),
        -(zx * e[0] + zy * e[1] + zz * e[2]), 1,
      ]);
    },
    multiply(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
        o[c * 4 + r] = s;
      }
      return o;
    },
  };

  /* ---------- WebGL ---------- */
  function createProgram(gl, vsSrc, fsSrc) {
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(s) || 'erro de compilação';
        gl.deleteShader(s);
        const e = new Error(log); e.isShader = true; throw e;
      }
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    let fs;
    try { fs = compile(gl.FRAGMENT_SHADER, fsSrc); } catch (err) { gl.deleteShader(vs); throw err; }
    const program = gl.createProgram();
    gl.attachShader(program, vs); gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const e = new Error(gl.getProgramInfoLog(program) || 'erro de link'); e.isShader = true;
      gl.deleteShader(vs); gl.deleteShader(fs); gl.deleteProgram(program); throw e;
    }
    gl.deleteShader(vs); gl.deleteShader(fs);
    const cache = {};
    const loc = (n) => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(program, n)));
    return {
      program,
      loc,
      use() { gl.useProgram(program); },
      /** float / vec2..4 / mat4 / boolean (use seti para int e sampler) */
      set(n, v) {
        const l = loc(n); if (l === null) return;
        if (typeof v === 'number') gl.uniform1f(l, v);
        else if (typeof v === 'boolean') gl.uniform1i(l, v ? 1 : 0);
        else if (v.length === 2) gl.uniform2fv(l, v);
        else if (v.length === 3) gl.uniform3fv(l, v);
        else if (v.length === 4) gl.uniform4fv(l, v);
        else if (v.length === 16) gl.uniformMatrix4fv(l, false, v);
      },
      seti(n, v) { const l = loc(n); if (l !== null) gl.uniform1i(l, v); },
      destroy() { gl.deleteProgram(program); },
    };
  }

  const FS_HEADER = '#version 300 es\nprecision highp float;\nprecision highp int;\nuniform vec2 uRes;\nuniform float uTime;\nuniform vec4 uMouse;\nout vec4 outColor;\n';
  const FS_HEADER_LINES = FS_HEADER.split('\n').length - 1;

  /** Triângulo que cobre a tela + fragment shader estilo "shadertoy".
      Uniforms automáticos: uRes (px), uTime (s), uMouse (xy px, z=pressionado, w=dentro) */
  function createFullscreen(stage, fragSrc) {
    const gl = stage.gl;
    const vs = '#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.0-1.0,0.0,1.0);}';
    const prog = createProgram(gl, vs, FS_HEADER + fragSrc);
    const vao = gl.createVertexArray();
    prog.headerLines = FS_HEADER_LINES;
    prog.draw = (extra) => {
      const p = stage.pointer, kx = stage.pw / stage.w, ky = stage.ph / stage.h;
      gl.bindVertexArray(vao);
      prog.use();
      prog.set('uRes', [stage.pw, stage.ph]);
      prog.set('uTime', stage.t);
      prog.set('uMouse', [p.sx * kx, (stage.h - p.sy) * ky, p.down ? 1 : 0, p.inside ? 1 : 0]);
      if (extra) extra(prog);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const destroyProg = prog.destroy;
    prog.destroy = () => { destroyProg(); gl.deleteVertexArray(vao); };
    return prog;
  }

  /* ---------- órbita de câmera ---------- */
  function createOrbit(stage, o = {}) {
    const s = Object.assign({ yaw: 0.6, pitch: 0.3, dist: 5, auto: 0, minPitch: -1.45, maxPitch: 1.45 }, o);
    let vy = 0, vp = 0;
    s.update = (dt) => {
      const p = stage.pointer;
      if (p.down) { vy = -p.dx * 0.006; vp = p.dy * 0.006; s.yaw += vy; s.pitch += vp; }
      else { s.yaw += vy + s.auto * dt; s.pitch += vp; vy *= 0.94; vp *= 0.94; }
      s.pitch = clamp(s.pitch, s.minPitch, s.maxPitch);
    };
    s.eye = (t = [0, 0, 0]) => [
      t[0] + s.dist * Math.cos(s.pitch) * Math.sin(s.yaw),
      t[1] + s.dist * Math.sin(s.pitch),
      t[2] + s.dist * Math.cos(s.pitch) * Math.cos(s.yaw),
    ];
    return s;
  }

  /* ---------- Stage: canvas/GL/DOM + loop + ponteiro + ciclo de vida ---------- */
  function createStage(host, opts = {}) {
    const o = Object.assign({
      type: '2d',            // '2d' | 'webgl' | 'dom'
      maxDpr: 2, quality: 1, alpha: false, antialias: false, depth: false,
      adaptive: false, minFps: 42, touch: 'none', startPaused: false, poster: false,
    }, opts);

    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

    const stage = {
      type: o.type, host, canvas: null, ctx: null, gl: null, root: null,
      w: 1, h: 1, dpr: 1, pw: 1, ph: 1,
      t: 0, dt: 1 / 60, frame: 0, fps: 60, speed: 1, quality: o.quality,
      paused: !!o.startPaused, visible: true, destroyed: false, error: null, poster: !!o.poster,
      pointer: { x: 0, y: 0, nx: 0, ny: 0, sx: 0, sy: 0, lx: 0, ly: 0, dx: 0, dy: 0, px: 0, py: 0, down: false, inside: false, button: 0 },
    };

    /* elemento base */
    if (o.type === 'dom') {
      const root = document.createElement('div');
      root.style.cssText = 'position:absolute;inset:0;overflow:hidden';
      host.appendChild(root);
      stage.root = root;
    } else {
      const c = document.createElement('canvas');
      c.style.cssText = `position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:${o.touch}`;
      host.appendChild(c);
      stage.canvas = c;
      if (o.type === 'webgl') {
        const gl = c.getContext('webgl2', {
          antialias: o.antialias, alpha: o.alpha, depth: o.depth, stencil: false,
          premultipliedAlpha: false, powerPreference: 'high-performance',
        });
        if (!gl) { c.remove(); throw new Error('WebGL2 não está disponível neste navegador ou dispositivo.'); }
        stage.gl = gl;
      } else {
        stage.ctx = c.getContext('2d', { alpha: o.alpha });
      }
    }

    const frameFns = [], resizeFns = [], destroyFns = [], watchers = [];

    /* dimensionamento */
    function measure() {
      const r = host.getBoundingClientRect();
      stage.w = Math.max(1, r.width); stage.h = Math.max(1, r.height);
      /* celulares: teto de 1.5x (e 1x com economia de dados ou pouca memória) — mesma nitidez percebida, bem menos pixels */
      const nav = navigator, lite = !!(nav.connection && nav.connection.saveData) || (nav.deviceMemory && nav.deviceMemory <= 2);
      const cap = lite ? 1 : (window.matchMedia && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820 ? 1.5 : o.maxDpr);
      stage.dpr = Math.min(window.devicePixelRatio || 1, o.maxDpr, cap) * stage.quality;
      if (stage.canvas) {
        stage.pw = Math.max(1, Math.floor(stage.w * stage.dpr));
        stage.ph = Math.max(1, Math.floor(stage.h * stage.dpr));
        if (stage.canvas.width !== stage.pw || stage.canvas.height !== stage.ph) {
          stage.canvas.width = stage.pw; stage.canvas.height = stage.ph;
        }
        if (stage.ctx) stage.ctx.setTransform(stage.pw / stage.w, 0, 0, stage.ph / stage.h, 0, 0);
        if (stage.gl) stage.gl.viewport(0, 0, stage.pw, stage.ph);
      } else { stage.pw = stage.w; stage.ph = stage.h; }
      const p = stage.pointer;
      if (!p.inside && !p.down) { p.x = p.sx = p.lx = stage.w / 2; p.y = p.sy = p.ly = stage.h / 2; }
      resizeFns.forEach((fn) => fn(stage));
    }
    const ro = new ResizeObserver(() => { if (!stage.destroyed) measure(); });
    ro.observe(host);

    /* ponteiro */
    const pt = stage.pointer;
    const setXY = (e) => {
      const r = host.getBoundingClientRect();
      pt.x = e.clientX - r.left; pt.y = e.clientY - r.top;
      pt.nx = (pt.x / r.width) * 2 - 1; pt.ny = 1 - (pt.y / r.height) * 2;
    };
    const onMove = (e) => { setXY(e); pt.inside = true; };
    const onDown = (e) => {
      setXY(e); pt.inside = true; pt.down = true; pt.button = e.button; pt.lx = pt.x; pt.ly = pt.y;
      try { host.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    };
    const onUp = () => { pt.down = false; };
    const onLeave = (e) => { if (e.pointerType !== 'mouse') pt.inside = false; else pt.inside = false; };
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerdown', onDown, { passive: true });
    host.addEventListener('pointerup', onUp, { passive: true });
    host.addEventListener('pointercancel', onUp, { passive: true });
    host.addEventListener('pointerleave', onLeave, { passive: true });

    /* loop */
    let raf = 0, last = 0, slow = 0;
    function step(dt) {
      if (stage.destroyed) return;
      dt *= stage.speed;
      stage.dt = dt; stage.t += dt; stage.frame++;
      pt.dx = pt.x - pt.lx; pt.dy = pt.y - pt.ly; pt.px = pt.lx; pt.py = pt.ly; pt.lx = pt.x; pt.ly = pt.y;
      const k = 1 - Math.exp(-Math.max(dt, 0.001) * 14);
      pt.sx += (pt.x - pt.sx) * k; pt.sy += (pt.y - pt.sy) * k;
      try {
        for (let i = 0; i < frameFns.length; i++) frameFns[i](stage.t, dt, stage);
      } catch (err) {
        stage.error = err; stage.paused = true; sync();
        if (stage.onError) stage.onError(err); else console.error(err);
      }
    }
    function loop(now) {
      raf = requestAnimationFrame(loop);
      const real = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60;
      last = now;
      stage.fps += ((1 / Math.max(real, 1e-4)) - stage.fps) * 0.08;
      step(Math.min(real, 0.05));
      if (o.adaptive && stage.frame > 40) {
        slow = stage.fps < o.minFps ? slow + real : Math.max(0, slow - real * 0.5);
        if (slow > 1.2 && stage.quality > 0.4) { slow = 0; stage.setQuality(Math.max(0.4, stage.quality * 0.85)); }
      }
    }
    function sync() {
      const run = !stage.destroyed && !stage.paused && stage.visible && !document.hidden;
      if (run && !raf) { last = 0; raf = requestAnimationFrame(loop); }
      else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    const io = new IntersectionObserver((es) => { stage.visible = es[es.length - 1].isIntersecting; sync(); });
    io.observe(host);
    const onVis = () => sync();
    document.addEventListener('visibilitychange', onVis);

    /* API pública */
    Object.assign(stage, {
      onFrame(fn) { frameFns.push(fn); },
      /** registra e já chama uma vez (inicialização dependente do tamanho) */
      onResize(fn) { resizeFns.push(fn); fn(stage); },
      onDestroy(fn) { destroyFns.push(fn); },
      /** observa mudanças de parâmetros vindas do painel de controles */
      watch(keys, fn) { watchers.push({ keys: [].concat(keys), fn }); },
      notify(key, value) { watchers.forEach((w) => { if (w.keys.includes(key)) w.fn(value, key); }); },
      requestControlSync() { if (stage.controlSync) stage.controlSync(); },
      tick(dt = 1 / 60) { step(dt); },
      pause() { stage.paused = true; sync(); },
      play() { stage.paused = false; sync(); },
      toggle() { stage.paused ? stage.play() : stage.pause(); return !stage.paused; },
      setSpeed(s) { stage.speed = s; },
      setQuality(q) { stage.quality = q; measure(); },
      /** captura PNG do canvas (re-renderiza e lê no mesmo tick) */
      capture(type = 'image/png', quality = 0.86) {
        if (!stage.canvas) return null;
        step(0);
        return stage.canvas.toDataURL(type, quality);
      },
      destroy() {
        if (stage.destroyed) return;
        stage.destroyed = true;
        if (raf) cancelAnimationFrame(raf);
        ro.disconnect(); io.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        host.removeEventListener('pointermove', onMove);
        host.removeEventListener('pointerdown', onDown);
        host.removeEventListener('pointerup', onUp);
        host.removeEventListener('pointercancel', onUp);
        host.removeEventListener('pointerleave', onLeave);
        destroyFns.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
        if (stage.gl) { const ext = stage.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
        if (stage.canvas) stage.canvas.remove();
        if (stage.root) stage.root.remove();
      },
    });

    measure();
    sync();
    return stage;
  }

  return {
    TAU, clamp, lerp, smoothstep, map, rng, createNoise, hex, hsl, mat4,
    createProgram, createFullscreen, createOrbit, createStage, FS_HEADER_LINES,
  };
}

window.__lumenCoreSrc = __lumenCore.toString();
window.CORE = __lumenCore();
