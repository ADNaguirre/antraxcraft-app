// Fondo vivo (0.30): una sola pasada de WebGL2 que da profundidad, luz y movimiento al paisaje elegido.
// Si el celular no tiene WebGL2 o está en modo ahorro, se queda la imagen fija de siempre (y las partículas de escena.js).
(() => {
  'use strict';
  const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
  const FS = `#version 300 es
precision highp float;
uniform sampler2D tex; uniform vec2 res,img,mov; uniform float t,foco,modo,partic,zoom; uniform vec3 ac; uniform vec4 ondas[4];
out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n2(p); p=p*2.03+vec2(7.1,3.7); a*=.5; } return s; }
vec3 foto(vec2 uv,float lod){
  if(lod<.05) return textureLod(tex,uv,0.).rgb;
  vec2 e=exp2(lod)/img*.75; vec3 c=textureLod(tex,uv,lod).rgb*2.;
  c+=textureLod(tex,uv+vec2(e.x,e.y),lod).rgb+textureLod(tex,uv+vec2(-e.x,e.y),lod).rgb+textureLod(tex,uv+vec2(e.x,-e.y),lod).rgb+textureLod(tex,uv-e,lod).rgb;
  return c/6.;
}
// Cintas de luz: la firma de los escritorios de cristal, teñidas con el color de acento.
vec3 aurora(vec2 q){
  vec3 c=mix(vec3(.018,.022,.062),mix(vec3(.07,.12,.30),ac*.34,.4),smoothstep(-.9,.9,-q.y+.25*q.x));
  for(int i=0;i<4;i++){
    float f=float(i),w=t*(.05+.012*f);
    float y=.34*sin(q.x*(1.1+.25*f)+w*3.+f*1.9)+.16*sin(q.x*2.7-w*4.+f)+(f-1.5)*.24+mov.y*.05*(f+1.);
    float d=q.y-y, cinta=exp(-abs(d)*(d>0.?3.2:15.)), filo=exp(-abs(d)*170.);
    vec3 k=mix(ac,vec3(.36,.86,1.),f*.27)*(.55+.45*sin(q.x*1.7+w*5.+f*2.));
    c+=k*cinta*(.36+.08*f)+(k*.8+.5)*filo*.75*smoothstep(-1.,.5,sin(q.x*1.3+w*6.+f*1.4));
  }
  c+=ac*.10*exp(-3.*length(q-vec2(.5,-.9)));
  return c;
}
vec3 nether(vec2 q){
  vec2 p=q*2.2; p.y+=t*.05; float a=fbm(p+fbm(p*1.6-vec2(0.,t*.07))*1.7), v=smoothstep(.43,.5,a)*smoothstep(.62,.5,a);
  vec3 c=mix(vec3(.05,.012,.02),vec3(.17,.035,.03),a); c+=vec3(1.,.36,.06)*pow(v,2.)*(1.05+.35*sin(t*.9+a*20.))+vec3(1.,.78,.3)*pow(v,7.)*.8;
  return c+vec3(.42,.11,.03)*smoothstep(.2,-1.2,q.y)*.75;
}
vec3 vacio(vec2 q){
  vec3 c=vec3(.016,.01,.04)+vec3(.30,.13,.52)*pow(fbm(q*1.5+vec2(t*.012,-t*.008)),2.5)*1.5+vec3(.05,.32,.38)*pow(fbm(q*2.1-vec2(t*.01,3.)),3.2)*1.5;
  for(int i=0;i<3;i++){ float f=float(i+1); vec2 g=(q+mov*.03*f)*(9.*f)+vec2(0.,t*.03*f), id=floor(g), r=fract(g)-.5; float h=h1(id+f*17.);
    if(h>.82){ vec2 s=vec2(h1(id+3.),h1(id+5.))-.5; float d=max(abs(r.x-s.x*.7),abs(r.y-s.y*.7)); c+=mix(vec3(1.),vec3(.83,.6,1.),h1(id))*smoothstep(.055,.03,d)*(.45+.55*sin(t*(1.+h*2.)+h*50.))/f; } }
  return c;
}
void main(){
  vec2 f=gl_FragCoord.xy/res; f.y=1.-f.y; vec2 q=(f-.5)*vec2(res.x/res.y,1.)*2.; float asp=res.x/res.y; vec3 c;
  vec2 des=vec2(0.); float luz=0.;
  for(int i=0;i<4;i++){ float e=t-ondas[i].z; if(e<0.||e>1.6||ondas[i].w<.5) continue; vec2 d=(f-ondas[i].xy)*vec2(asp,1.); float r=length(d),a=(r-e*.62)*22.; float k=exp(-a*a*.35)*(1.-e/1.6); des+=normalize(d+1e-4)*k*.014; luz+=k; }
  if(modo<.5){
    float ai=img.x/img.y; vec2 s=ai>asp?vec2(asp/ai,1.):vec2(1.,ai/asp); s/=zoom;
    vec2 uv=(f-vec2(.5,.3))*s+vec2(.5,.3); uv+=vec2(sin(t*.07),cos(t*.05))*.006;
    float prof=mix(.25,1.,smoothstep(.15,1.,f.y)); uv+=mov*prof*.018+des;
    vec3 b=textureLod(tex,uv,2.5).rgb;
    float agua=smoothstep(.10,.34,min(b.g,b.b)-b.r*.92)*smoothstep(.3,.6,b.b), port=smoothstep(.12,.34,min(b.r,b.b)-b.g*1.12)*smoothstep(.3,.65,b.b);
    if(foco<.6){
      uv.y-=agua*(n2(vec2(uv.x*46.,uv.y*15.-t*2.3))-.5)*.012; uv.x+=agua*(n2(vec2(uv.x*24.,uv.y*22.-t*1.7))-.5)*.004;
      uv+=port*vec2(sin(uv.y*42.+t*1.8),cos(uv.x*38.-t*1.5))*.0042;
    }
    c=foto(uv,foco*4.6);
    float vela=smoothstep(.55,.95,b.r)*smoothstep(.18,.5,b.r-b.b), tit=n2(uv*9.+vec2(t*2.3,-t*1.1))*.6+n2(uv*5.+vec2(-t*4.1,t*3.))*.4;
    c*=1.+vela*(tit-.45)*.8*smoothstep(.16,.3,f.y); c+=vec3(1.,.55,.18)*smoothstep(.3,.8,textureLod(tex,uv,6.).r-textureLod(tex,uv,6.).b)*(.05+.05*tit);
    c+=port*vec3(.28,.08,.5)*(.35+.35*sin(t*1.3+uv.y*9.)); c+=agua*vec3(.05,.16,.2)*n2(vec2(uv.x*60.,uv.y*20.-t*3.));
    float r1=smoothstep(.45,.95,n2(vec2((f.x+f.y*.55)*4.2+t*.03+mov.x*.12,1.7))); c+=r1*vec3(1.,.78,.5)*.075*(1.-f.y)*(1.-foco*.5);
    c=mix(c,vec3(.10,.08,.17),.26*smoothstep(.55,1.1,f.y)*fbm(vec2(f.x*3.+t*.06,f.y*5.)));
  } else { vec2 w=q+des*6.+mov*.04; c=modo<1.5?aurora(w):modo<2.5?nether(w):vacio(w); }
  // Luciérnagas y brasas: dos capas de celdas, sin coste en el procesador.
  if(partic>.5) for(int i=0;i<2;i++){ float k=float(i); vec2 g=vec2(f.x*asp,f.y)*(5.+3.*k)+vec2(sin(t*.2+k)*.3,t*(.10+.07*k)); g+=mov*(.12+.1*k); vec2 id=floor(g),r=fract(g)-.5; float h=h1(id+k*31.);
    if(h>.74){ vec2 s=.32*vec2(sin(t*.6+h*40.),cos(t*.5+h*70.)); float d=length(r-s),p=.5+.5*sin(t*(1.4+h)+h*90.); vec3 kc=modo>1.5&&modo<2.5?vec3(1.,.5,.15):mix(vec3(1.,.72,.32),ac,.35); c+=kc*(exp(-d*d*2600.)*1.3+exp(-d*13.)*.18)*p*(1.-foco*.75); } }
  c+=ac*luz*.16+luz*.05;
  c*=mix(1.,.50,foco); c*=1.-.30*smoothstep(.55,1.35,length((f-vec2(.5,.42))*vec2(.9,1.25)));
  c+=(h1(gl_FragCoord.xy+fract(t))-.5)/255.;
  o=vec4(c,1.);
}`;
  let cv, gl, pr, U = {}, tex = null, img = [1, 1], modo = 0, listo = false, vivo = false, raf = 0, ult = 0, t0 = performance.now();
  let foco = 0, focoA = 0, ac = [1, .7, .28], mov = [0, 0], movA = [0, 0], nivel = 3, sucio = true, turno = 0, urlActual = '';
  const ondas = new Float32Array(16); let io = 0;
  const seg = () => (performance.now() - t0) / 1000;
  const sombra = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; };
  function crear() {
    gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) return false;
    try {
      pr = gl.createProgram(); gl.attachShader(pr, sombra(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sombra(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'link');
    } catch (e) { console.warn('Fondo vivo no disponible', e.message); gl = null; return false; }
    gl.useProgram(pr); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['tex', 'res', 'img', 'mov', 't', 'foco', 'modo', 'partic', 'zoom', 'ac', 'ondas']) U[n] = gl.getUniformLocation(pr, n);
    return true;
  }
  const ESC = { 3: 0.75, 2: 0.5 };
  // Con el teclado abierto la pantalla se encoge: el paisaje conserva su tamaño para no redibujarse en cada paso.
  const escribiendo = () => { const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !/^(checkbox|radio|range|button|submit|file)$/.test(a.type); };
  function medir() {
    if (!gl || (escribiendo() && cv.width > 2 && Math.abs(cv.clientWidth - anchoCss) < 2)) return; anchoCss = cv.clientWidth; const d = Math.min(window.devicePixelRatio || 1, 2) * (ESC[nivel] || .5), w = Math.max(2, Math.round(cv.clientWidth * d)), h = Math.max(2, Math.round(cv.clientHeight * d));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); sucio = true; }
  }
  function dibujar() {
    const t = seg(); medir();
    gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.img, img[0], img[1]); gl.uniform2f(U.mov, movA[0], movA[1]); gl.uniform1f(U.t, t % 3600); gl.uniform1f(U.foco, focoA);
    gl.uniform1f(U.modo, modo); gl.uniform1f(U.partic, 1); gl.uniform1f(U.zoom, 1.08 + focoA * .05); gl.uniform3f(U.ac, ac[0], ac[1], ac[2]); gl.uniform4fv(U.ondas, ondas);
    gl.drawArrays(gl.TRIANGLES, 0, 3); sucio = false;
  }
  let quietoHasta = 0, anchoCss = 0;
  function cuadro(a) {
    raf = 0; if (!vivo) return; raf = requestAnimationFrame(cuadro);
    if (document.hidden || document.body.classList.contains('en-juego') || !listo || a < quietoHasta || (nivel < 3 && escribiendo())) return;
    // En calidad media el desenfoque cambia de una vez y, con una app abierta, el paisaje queda quieto: no gasta nada detrás.
    if (nivel < 3) { if (foco !== focoA) { focoA = foco; movA = [...mov]; ult = a; dibujar(); return; } if (focoA === 1 && !sucio) return; }
    const activo = Math.abs(foco - focoA) > .004 || Math.abs(mov[0] - movA[0]) + Math.abs(mov[1] - movA[1]) > .01 || (ondas[io * 4 + 3] && seg() - ondas[io * 4 + 2] < 1.6);
    const paso = activo ? (nivel === 3 ? 15 : 30) : focoA > .9 ? 90 : nivel === 3 ? 30 : 42;      // detrás de una app está desenfocado: basta con moverse despacio
    if (a - ult < paso) return; const dt = Math.min(.1, (a - ult) / 1000); ult = a;
    focoA += (foco - focoA) * Math.min(1, dt * 8); if (Math.abs(foco - focoA) < .003) focoA = foco;
    for (let i = 0; i < 2; i++) movA[i] += (mov[i] - movA[i]) * Math.min(1, dt * 5);
    dibujar();
  }
  function hexa(h) { const m = /^#?([0-9a-f]{6})$/i.exec(String(h).trim()); if (!m) return null; const n = parseInt(m[1], 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  const MODOS = { aurora: 1, noche: 1, nether: 2, vacio: 3 };

  window.Fondo = {
    disponible: () => !!gl, activo: () => vivo && listo,
    iniciar(canvas) {
      cv = canvas; if (!crear()) return false;
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); listo = false; tex = null; document.body.classList.remove('fondo-vivo'); });
      cv.addEventListener('webglcontextrestored', () => { if (crear()) { const u = urlActual; urlActual = ''; window.Fondo.poner(u); } });
      window.addEventListener('resize', () => { if (escribiendo()) return; sucio = true; if (vivo && listo) dibujar(); });
      return true;
    },
    // id de un fondo animado ("aurora", "nether"...) o la dirección de una imagen
    poner(que) {
      if (!gl) return; if (que === urlActual && listo) return; urlActual = que; const mio = ++turno;
      if (MODOS[que]) { modo = MODOS[que]; listo = true; document.body.classList.toggle('fondo-vivo', vivo); if (vivo) dibujar(); return; }
      const im = new Image(); im.onload = () => {
        if (mio !== turno || !gl) return;
        const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        if (tex) gl.deleteTexture(tex); tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
        img = [c.width, c.height]; modo = 0; listo = true; document.body.classList.toggle('fondo-vivo', vivo); if (vivo) dibujar();
      };
      im.src = que;
    },
    acento(hex) { const c = hexa(hex); if (c) { ac = c; sucio = true; } },
    enfocar(si) { foco = si ? 0 : 1; if (AX.reducido()) { focoA = foco; if (vivo && listo) dibujar(); } },
    // Congela el paisaje un momento para dejar libre la tarjeta gráfica mientras algo se mueve encima.
    pausa(ms) { if (nivel < 3 || ms > 300) quietoHasta = Math.max(quietoHasta, performance.now() + ms); },
    mover(x, y) { mov[0] = Math.max(-1, Math.min(1, x)); mov[1] = Math.max(-1, Math.min(1, y)); },
    onda(x, y) { if (!vivo) return; io = (io + 1) % 4; ondas.set([x, y, seg() % 3600, 1], io * 4); },
    // 3 = alta, 2 = media, 1 = ahorro (imagen fija)
    calidad(n) {
      nivel = n; vivo = !!gl && n > 1; document.body.classList.toggle('fondo-vivo', vivo && listo); if (vivo && listo) dibujar();
      if (vivo && !raf && !AX.reducido()) raf = requestAnimationFrame(cuadro); if (AX.reducido() && raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    miniatura(id, w, h) {   // vista previa para Ajustes
      if (!gl || !MODOS[id]) return ''; const ant = [modo, focoA, cv.width, cv.height]; modo = MODOS[id]; focoA = 0; cv.width = w; cv.height = h; gl.viewport(0, 0, w, h);
      gl.uniform2f(U.res, w, h); gl.uniform2f(U.img, 1, 1); gl.uniform2f(U.mov, 0, 0); gl.uniform1f(U.t, 21); gl.uniform1f(U.foco, 0); gl.uniform1f(U.modo, modo); gl.uniform1f(U.partic, 0); gl.uniform1f(U.zoom, 1); gl.uniform3f(U.ac, ac[0], ac[1], ac[2]); gl.uniform4fv(U.ondas, new Float32Array(16)); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const u = cv.toDataURL('image/jpeg', .8); modo = ant[0]; focoA = ant[1]; cv.width = ant[2]; cv.height = ant[3]; gl.viewport(0, 0, ant[2], ant[3]); if (vivo && listo) dibujar(); return u;
    }
  };
})();
