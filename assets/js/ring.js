/* Anel 3D de fotos (WebGL puro, sem bibliotecas) — inspirado no "ring3d" da Greater Studio.
   Cada foto é um painel curvo num cilindro que gira devagar; dá para arrastar.
   Sem WebGL, com "reduzir movimento" ou sem JS: fica a galeria em grade (fallback). */
(() => {
  'use strict';
  const host = document.querySelector('[data-ring]');
  if (!host) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'ring__canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', host.dataset.label || 'Fotos do consultório');
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return; // mantém a grade

  const small = Math.min(window.innerWidth, screen.width || 9999) < 768;
  const srcs = JSON.parse(host.dataset.ring).map((u) => (small ? u.replace('.webp', '-sm.webp') : u));
  const N = srcs.length;
  const R = 1;                       // raio do cilindro
  const GAP = 0.055;                 // folga entre painéis (fração do setor)
  const SEG = 28;                    // subdivisões horizontais (curvatura)
  const step = (Math.PI * 2) / N;
  const span = step * (1 - GAP);
  const H = (R * span) / 1.5;        // painel 3:2

  /* Geometria: um painel curvo centrado em ângulo 0 */
  const pos = [], uv = [];
  for (let i = 0; i < SEG; i++) {
    const a0 = -span / 2 + (span * i) / SEG, a1 = -span / 2 + (span * (i + 1)) / SEG;
    const u0 = i / SEG, u1 = (i + 1) / SEG;
    const x0 = Math.sin(a0) * R, z0 = Math.cos(a0) * R, x1 = Math.sin(a1) * R, z1 = Math.cos(a1) * R;
    pos.push(x0, -H / 2, z0, x1, -H / 2, z1, x1, H / 2, z1, x0, -H / 2, z0, x1, H / 2, z1, x0, H / 2, z0);
    uv.push(u0, 1, u1, 1, u1, 0, u0, 1, u1, 0, u0, 0);
  }
  const VCOUNT = pos.length / 3;

  const vs = `attribute vec3 p;attribute vec2 t;uniform mat4 m;uniform float rot;varying vec2 vt;varying float vz;
  void main(){float c=cos(rot),s=sin(rot);vec3 q=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);vz=q.z;vt=t;gl_Position=m*vec4(q,1.);}`;
  const fs = `precision mediump float;uniform sampler2D tex;uniform vec2 asp;varying vec2 vt;varying float vz;
  float rbox(vec2 q,vec2 b,float r){q=abs(q)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
  void main(){vec2 uvx=gl_FrontFacing?vt:vec2(1.-vt.x,vt.y);
    vec2 q=(vt-.5)*asp;float d=rbox(q,asp*.5,.06*asp.y);float a=1.-smoothstep(-.004,.004,d);
    if(a<.01)discard;vec4 c=texture2D(tex,uvx);
    float shade=gl_FrontFacing?mix(.62,1.,smoothstep(-.2,.95,vz)):.42;
    gl_FragColor=vec4(c.rgb*shade*a,a);}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  const buf = (data, loc, size) => {
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(prog, loc); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0);
  };
  buf(pos, 'p', 3); buf(uv, 't', 2);
  const uM = gl.getUniformLocation(prog, 'm'), uRot = gl.getUniformLocation(prog, 'rot'), uAsp = gl.getUniformLocation(prog, 'asp');
  gl.uniform2f(uAsp, 1.5, 1.0);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /* Texturas (carregam só quando a seção se aproxima da tela) */
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
  const textures = new Array(N).fill(null);
  let loaded = 0, requested = false;
  const loadTextures = () => { if (requested) return; requested = true; srcs.forEach((src, i) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      textures[i] = t;
      if (++loaded === N) { host.classList.add('is-ready'); draw(); }
    };
    img.src = src;
  }); };

  /* Matrizes */
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]; };
  const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const trans = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];

  let W = 0, Hh = 0, view = null;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = host.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width * dpr)); Hh = Math.max(1, Math.round(r.height * dpr));
    canvas.width = W; canvas.height = Hh; gl.viewport(0, 0, W, Hh);
    const asp = W / Hh;
    const narrow = r.width < 640;
    // câmera um pouco abaixo do plano do anel: o fundo do cilindro aparece por baixo, como na referência
    const dist = r.width < 1200 ? 3.5 : 3.15;
    view = mul(persp(narrow ? 0.33 : 0.37, asp, 0.1, 20), mul(trans(0, narrow ? -0.12 : -0.15, -dist), rotX(-0.24)));
    draw();
  };

  let angle = 0, vel = 0, dragging = false, lastX = 0, visible = false, raf = 0, lastT = 0;
  const AUTO = reduce ? 0 : 0.12; // rad/s

  function draw() {
    if (!view || loaded < N) return;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uM, false, new Float32Array(view));
    // desenha de trás para frente (transparência dos cantos arredondados)
    const order = [...Array(N).keys()].map((i) => {
      const a = angle + i * step; return { i, a, z: Math.cos(a) };
    }).sort((p, q) => p.z - q.z);
    order.forEach(({ i, a }) => {
      gl.bindTexture(gl.TEXTURE_2D, textures[i]);
      gl.uniform1f(uRot, a);
      gl.drawArrays(gl.TRIANGLES, 0, VCOUNT);
    });
  }

  const loop = (t) => {
    const dt = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0); lastT = t;
    if (!dragging) { vel *= Math.pow(0.04, dt); angle += (AUTO + vel) * dt; }
    draw();
    raf = visible ? requestAnimationFrame(loop) : 0;
  };
  const start = () => { if (!raf && visible) { lastT = 0; raf = requestAnimationFrame(loop); } };

  /* Arrastar (mouse e toque) */
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; vel = 0; canvas.setPointerCapture(e.pointerId); host.classList.add('is-dragging'); });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX; lastX = e.clientX;
    const d = (dx / host.clientWidth) * 3.2; angle += d; vel = d * 60;
    if (!raf) draw();
  });
  const up = () => { dragging = false; host.classList.remove('is-dragging'); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  host.prepend(canvas);
  host.classList.add('is-webgl');
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([e]) => { if (e.isIntersecting) loadTextures(); }, { rootMargin: '800px 0px' }).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }, { rootMargin: '100px' }).observe(host);
  resize();
})();
