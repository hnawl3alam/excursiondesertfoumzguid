/* Hero: the gate of the desert. One drive, told by the scroll: the oasis of Foum Zguid at dawn, through the gap of the
   Jebel Bani, across Lake Iriki, into the dunes of Erg Chigaga at sunset, then the night. The name stands behind the ridge.
   Without WebGL2, with a software renderer or with reduced motion, the dawn picture simply stays. */
(function () {
  var TOUCH = matchMedia("(pointer:coarse)").matches;
  "use strict";
  var sec = document.querySelector(".porte"); if (!sec) return;
  var stage = sec.querySelector(".stage"), cv = stage.querySelector("canvas"), caps = [].slice.call(sec.querySelectorAll(".cap")), bar = sec.querySelector(".route"), stops = [].slice.call(bar.children);
  var D = JSON.parse(document.getElementById("porte-data").textContent), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ss(a, b, x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }

  // ---- captions and the route line work with or without WebGL
  var STOP = [0, .56, .83], EDGE = [.4, .7], at = -1, t = 0;
  function pos() { var r = sec.getBoundingClientRect(); return cl(-r.top / Math.max(1, r.height - stage.clientHeight)); }
  function caption() {
    var p = t < STOP[1] ? t / STOP[1] * .5 : t < STOP[2] ? .5 + (t - STOP[1]) / (STOP[2] - STOP[1]) * .5 : 1; bar.style.setProperty("--p", p.toFixed(3));
    var i = t < EDGE[0] ? 0 : t < EDGE[1] ? 1 : 2; if (i === at) return; at = i;
    caps.forEach(function (c, k) { c.classList.toggle("on", k === i); c.inert = k !== i; });
    stops.forEach(function (b, k) { b.classList.toggle("on", k <= i); if (b.firstChild && b.firstChild.setAttribute) b.firstChild.setAttribute("aria-pressed", k === i ? "true" : "false"); });
  }
  if (!still) stops.forEach(function (li, k) {
    var b = document.createElement("button"); b.type = "button"; while (li.firstChild) b.appendChild(li.firstChild); li.appendChild(b);
    b.addEventListener("click", function () { scrollTo({ top: sec.getBoundingClientRect().top + scrollY + STOP[k] * (sec.offsetHeight - stage.clientHeight), behavior: "smooth" }); });
  });
  if (still) { caps.slice(1).forEach(function (c) { c.inert = true; }); return; }
  addEventListener("scroll", function () { t = pos(); caption(); }, { passive: true }); t = pos(); caption();

  var VS = "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  var FS = [
    "#version 300 es", "precision highp float;precision highp int;", "out vec4 o;",
    "uniform sampler2D A,B,I,S,N,K,T;uniform vec2 R,Siz;uniform vec3 Ox;uniform float Oy,t,time,nameY,nameA,ptr,H;uniform vec3 nameC;",
    "uint hs(uvec2 v){v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;v^=v>>16u;return v.x;}",
    "float h(vec2 p){return float(hs(uvec2(ivec2(floor(p))+65536))>>8u)/16777216.;}",
    "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}",
    "float gate(float x){return texture(K,vec2(x,.25)).r;}",
    "float dune(float x){return texture(K,vec2(x,.75)).r;}",
    "vec3 px(sampler2D s,vec2 u){vec3 c=texture(s,u).rgb;return c*c;}",
    "void main(){",
    " vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);vec3 col=vec3(0.);float nm=0.;",

    // ---- 1. Foum Zguid: the ridge opens, the camera drives through the gap
    " float d=smoothstep(.17,.47,t),pass=1.-smoothstep(.36,.46,t);",
    " vec2 q=(f-vec2(Ox.x,Oy))/Siz,F=vec2(.7715,.6475);float m=0.;vec3 g=vec3(0.);",
    " float s=1.+.05*smoothstep(0.,.2,t)+(exp(d*2.75)-1.);",
    " vec2 pg=F+(q-F)/s;",
    " float near=smoothstep(.62,1.,pg.y);pg.x+=ptr*(.0015+.007*near)*(1.-d);",
    " float L=gate(pg.x),aa=1.1/(Siz.y);m=smoothstep(L-aa/s,L+aa/s,pg.y);",
    " vec2 ps=F+(q-F)/(1.+.03*smoothstep(0.,.2,t)+.10*d);ps.x+=ptr*.0015+.002*sin(time*.06+q.y*5.)*smoothstep(0.,.25,L-q.y);",
    " ps.y=mix(ps.y,min(ps.y,gate(ps.x)-.004),smoothstep(.0,.03,t));",
    " float day=smoothstep(.02,.16,t);",
    " vec3 sk=mix(px(A,ps),px(B,ps),day),gd=mix(px(A,pg),px(B,pg),day);",

    // ---- 2. Lake Iriki: its horizon first lies inside the gap, then fills the frame
    " float k=mix(1.32,1.,d)-.05*smoothstep(.45,.75,t),hz=mix(H,.4815,d);",
    " vec2 qi=(f-vec2(Ox.y,Oy))/Siz;vec2 ui=vec2(.46+(qi.x-.46)/k,.4815+(qi.y-hz)/k);ui.x+=ptr*.004*smoothstep(.5,1.,ui.y);",
    " ui.x+=.0011*sin(ui.y*900.+time*3.)*(1.-smoothstep(0.,.012,abs(ui.y-.4835)));",
    " vec3 ir=px(I,ui);",
    " sk=mix(sk,ir,smoothstep(.14,.34,t));",
    " float land=m*pass;",
    " col=mix(sk,gd,land);nm=(1.-m);",

    // ---- 3. Erg Chigaga: the dunes rise out of the plain, the sun goes down, the night comes
    " float rise=1.-smoothstep(.6,.78,t);",
    " if(t>.58){vec2 qd=(f-vec2(Ox.z,Oy))/Siz;float z=1.+.05*smoothstep(.7,1.,t);vec2 C=vec2(.68,.5);",
    "  vec2 ud=C+(qd-C)/z;float gr=clamp((ud.y-.48)/.52,0.,1.);vec2 ul=ud;ul.y-=rise*rise*.62;ul.x+=ptr*(.002+.008*gr*gr);",
    "  float D=dune(ul.x),md=smoothstep(D-aa,D+aa,ul.y);",
    "  vec2 us=ud;us.x+=ptr*.0015+.002*sin(time*.06+q.y*5.)*smoothstep(0.,.25,D-ud.y);us.y=min(us.y,dune(us.x)-.004);",
    "  vec3 du=px(S,us),la=px(S,ul);vec2 u=mix(us,ul,step(.5,md));",
    "  vec3 ni=px(N,u);float c=smoothstep(.85,.99,t),w=c,lum=max(ni.r,max(ni.g,ni.b));",
    "  if(md<.5){vec2 e=vec2(.0035,.00525);vec3 av=(px(N,u+vec2(e.x,0.))+px(N,u-vec2(e.x,0.))+px(N,u+vec2(0.,e.y))+px(N,u-vec2(0.,e.y)))*.25;float st=smoothstep(.02,.14,lum-max(av.r,max(av.g,av.b)));float tw=.8+.2*sin(time*(1.2+2.*vn(u*260.))+40.*vn(u*260.+9.));w=mix(c,smoothstep(.9,1.,t),st);ni*=mix(1.,tw*1.2,st);}",
    "  else{float warm=smoothstep(.06,.28,ni.r-ni.b)*smoothstep(.44,.5,u.x)*smoothstep(.56,.6,u.y);float sw=.84+u.x*.07;w=mix(c,smoothstep(sw,sw+.03,t),warm);ni*=1.+warm*.14*(sin(time*5.+u.x*90.)*.5+sin(time*8.3+u.x*40.)*.5);}",
    "  vec3 night=ni;du=mix(du,night,w);la=mix(la,night,w);",
    "  if(md>.5){vec2 v=vec2((u.x-u.y*.5)*9.-time*.5,(u.y+u.x*.28)*70.);float dn=vn(v)*vn(v*vec2(2.3,1.7)+7.-vec2(time*.4,0.));la+=la*smoothstep(.3,.62,dn)*smoothstep(.02,.2,gr)*(1.-smoothstep(.55,1.,gr))*.3*(1.-.5*c);}",
    "  float lk=smoothstep(.478,.487,ui.y)*(1.-smoothstep(.7,.79,t));",
    "  vec3 base=mix(col*mix(vec3(1.),mix(vec3(1.05,.8,.62),vec3(.95,.5,.27),lk),smoothstep(.58,.72,t)),du,smoothstep(.58,.71,t)*(1.-lk));",
    "  col=mix(base,la,md*smoothstep(.585,.62,t));}",

    // ---- the name, behind the ridge
    " float ta=texture(T,vec2(f.x/R.x,(f.y-nameY)/R.y)).a*nameA*nm;",
    " col=sqrt(max(col,0.));col=mix(col,nameC,ta);",
    " col+=(h(gl_FragCoord.xy+floor(time*12.)*31.)-.5)*.02;",
    " o=vec4(col,1.);}"
  ].join("\n").replace("\n\n", "\n");

  var gl, p, U = {}, tx = {}, live = false, cur = 0, ptrW = 0, ptr = 0, seen = true, scale = 1, nameCv, q = new URLSearchParams(location.search);
  function img(src) {   // decoded off the main thread
    return fetch(src).then(function (r) { if (!r.ok) throw new Error(src); return r.blob(); }).then(function (b) { return createImageBitmap(b); })
      .catch(function () { return new Promise(function (ok, ko) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = ko; i.src = src; }); });
  }
  function next() { return new Promise(function (ok) { requestAnimationFrame(function () { setTimeout(ok, 0); }); }); }
  function tex(unit, name, set) {
    var x = gl.createTexture(); tx[name] = x; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); set();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(p, name), unit);
  }
  function drawName() {
    var el = stage.querySelector(".name"), r0 = stage.getBoundingClientRect(), dpr = cv.width / r0.width, c = nameCv || (nameCv = document.createElement("canvas")), x = c.getContext("2d"), st = getComputedStyle(el), fs = parseFloat(st.fontSize);
    c.width = cv.width; c.height = cv.height; x.clearRect(0, 0, c.width, c.height);
    x.font = st.fontWeight + " " + fs * dpr + 'px "Sofia XC"'; try { x.letterSpacing = parseFloat(st.letterSpacing) * dpr + "px"; } catch (e) {}
    x.fillStyle = "#fff"; x.textBaseline = "alphabetic";
    [].slice.call(el.children).forEach(function (s) {
      var r = s.getBoundingClientRect(), b = s.querySelector("i").getBoundingClientRect(), w = x.measureText(s.dataset.w).width;
      x.save(); x.translate((r.left - r0.left) * dpr, (b.bottom - r0.top) * dpr); var k = r.width * dpr / w; if (k > .8 && k < 1.25) x.scale(k, 1); x.fillText(s.dataset.w, 0, 0); x.restore();
    });
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, tx.T); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  function size() {
    var dpr = Math.min(devicePixelRatio || 1, TOUCH ? 1.5 : 1.75) * scale, w = Math.round(stage.clientWidth * dpr), hh = Math.round(stage.clientHeight * dpr);
    if (cv.width === w && cv.height === hh) return; cv.width = w; cv.height = hh; gl.viewport(0, 0, w, hh); drawName();
  }
  function frame(now) {
    var W = cv.width, H = cv.height, bw = Math.max(W, H * 1.5), bh = bw / 1.5, tall = W / H < 1, oy = (H - bh) * .35, sp = W - bw;
    var ox = tall ? [sp * .86, sp * .3, sp * .79] : [sp * .5, sp * .5, sp * .5];
    gl.uniform2f(U.R, W, H); gl.uniform3f(U.Ox, ox[0], ox[1], ox[2]); gl.uniform1f(U.Oy, oy); gl.uniform2f(U.Siz, bw, bh); gl.uniform1f(U.H, .6475);
    gl.uniform1f(U.t, cur); gl.uniform1f(U.time, now / 1000); gl.uniform1f(U.ptr, ptr);
    gl.uniform1f(U.nameY, ss(.01, .24, cur) * H * (tall ? .3 : .24)); gl.uniform1f(U.nameA, 1 - ss(.16, .25, cur)); gl.uniform3fv(U.nameC, D.name);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  var last = 0, drawn = 0, n = 0, slow = 0;
  function tick(now) {
    if (!seen || document.hidden) { last = 0; return; }
    requestAnimationFrame(tick);
    var dt = last ? Math.min(now - last, 100) : 16; last = now;
    var d0 = cur; cur += (t - cur) * (1 - Math.exp(-dt / 120)); ptr += (ptrW - ptr) * .06;
    var busy = Math.abs(cur - d0) > .0001 || Math.abs(ptrW - ptr) > .004;
    if (!busy && now - drawn < 40) return; drawn = now; size(); frame(now);
    if (busy) { n++; if (dt > 28) slow++; if (n > 30) { if (slow > 18 && scale > .55) scale *= .8; n = slow = 0; } }
  }
  function start() {
    if (start.did) return; start.did = true;
    gl = cv.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: !TOUCH, powerPreference: "high-performance" }); if (!gl) { sec.classList.add("flat"); return; }
    var dbg = gl.getExtension("WEBGL_debug_renderer_info"); if (dbg && /swiftshader|llvmpipe|software/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) && !q.has("force")) { sec.classList.add("flat"); return; }
    var par = gl.getExtension("KHR_parallel_shader_compile"); p = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) { var h = gl.createShader(s[0]); gl.shaderSource(h, s[1]); gl.compileShader(h); gl.attachShader(p, h); p["e" + s[0]] = h; });
    gl.linkProgram(p);
    var big = Math.max(innerWidth, innerHeight * 1.5) * Math.min(devicePixelRatio || 1, TOUCH ? 1.5 : 1.75) > 1500 ? "l" : "m";
    Promise.all([Promise.all(D.src.map(function (s) { return img(s.replace("{s}", big)); })), document.fonts ? document.fonts.load('800 60px "Sofia XC"', "Foum Zguid") : 0, new Promise(function (ok) { (function w() { if (par && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) return setTimeout(w, 40); ok(); })(); })]).then(function (r) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(p["e" + gl.FRAGMENT_SHADER]) || gl.getProgramInfoLog(p));
      gl.useProgram(p); var k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < k; i++) { var a = gl.getActiveUniform(p, i).name; U[a] = gl.getUniformLocation(p, a); }
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(p, "a"), 2, gl.FLOAT, false, 0, 0);
      return ["A", "B", "I", "S", "N"].reduce(function (q, nm, j) { return q.then(next).then(function () { tex(j, nm, function () { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, r[0][j]); }); if (r[0][j].close) r[0][j].close(); }); }, Promise.resolve());   // one picture per frame
    }).then(next).then(function () {
      tex(5, "K", function () {   // the two skylines, as half floats: they need more than 8 bits
        var n = D.gate.length, hf = new Uint16Array(n * 2); D.gate.concat(D.dunes).forEach(function (v, j) { var e = Math.floor(Math.log2(v)); hf[j] = ((e + 15) << 10) | Math.round((v / Math.pow(2, e) - 1) * 1023); });
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, n, 2, 0, gl.RED, gl.HALF_FLOAT, hf);
      });
      tex(6, "T", function () { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); });
      t = cur = pos(); size(); frame(performance.now()); live = true;
      requestAnimationFrame(function () { stage.classList.add("live"); window.__porte = 1; requestAnimationFrame(tick); });
    }).catch(function (e) { if (window.console) console.warn("porte:", e && e.message); });
  }
  new IntersectionObserver(function (es) { var v = es[0].isIntersecting; if (v && !seen && live) { seen = true; last = 0; requestAnimationFrame(tick); } seen = v; }).observe(stage);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && seen && live) { last = 0; requestAnimationFrame(tick); } });
  addEventListener("resize", function () { if (live) { size(); if (!seen) return; drawn = 0; } });   // size() only reallocates when the stage itself changed size
  if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", function (e) { ptrW = (e.clientX / innerWidth - .5) * 2; }, { passive: true });
  ["scroll", "pointermove"].forEach(function (k) { addEventListener(k, start, { passive: true, once: true }); });
})();
