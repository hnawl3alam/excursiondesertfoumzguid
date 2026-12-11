/* Real route maps (Leaflet + Esri satellite imagery), loaded only when a map nears the screen. The drawn SVG map stays in the page
   and is what people without JavaScript, or offline, see. Roads follow real road geometry; desert tracks are indicative. */
(function () {
  "use strict";
  var figs = [].slice.call(document.querySelectorAll(".route-map[data-key]")); if (!figs.length) return;
  var I = JSON.parse(document.getElementById("carte-i18n").textContent);
  var touch = matchMedia("(pointer:coarse)").matches, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var HUBS = ["fz", "chigaga", "iriki_lake", "mhazil", "mhamid", "zagora", "tissint", "ouarzazate", "marrakech", "agadir"], CDN = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/", lib, data;
  function leaflet() {
    if (window.L) return Promise.resolve(); if (lib) return lib;
    var css = document.createElement("link"); css.rel = "stylesheet"; css.href = CDN + "leaflet.min.css"; document.head.appendChild(css);
    return (lib = new Promise(function (ok, ko) { var s = document.createElement("script"); s.src = CDN + "leaflet.min.js"; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }));
  }
  var STY = {
    road: [{ color: "#0a1d16", weight: 5, opacity: .55 }, { color: "#fff", weight: 2.4, opacity: .92 }],
    piste: [{ color: "#0a1d16", weight: 7, opacity: .6 }, { color: "#ff9a4a", weight: 3.4, opacity: 1 }],
    walk: [{ color: "#0a1d16", weight: 7, opacity: .45 }, { color: "#fff", weight: 3.4, opacity: 1, dashArray: "1 8", lineCap: "round" }]
  };
  function tidy(el) {   // hide labels that collide; try the left side first
    var ls = [].slice.call(el.querySelectorAll(".pin span,.pin a")), kept = [], box = el.getBoundingClientRect(); ls.forEach(function (s) { s.classList.remove("off", "l"); });
    var dots = [].slice.call(el.querySelectorAll(".pin i")).map(function (d) { return [d, d.getBoundingClientRect()]; }), zc = el.querySelector(".leaflet-control-zoom"), obs = zc ? [zc.getBoundingClientRect()] : [];
    ls.forEach(function (s) {
      var own = s.previousElementSibling, ok = function () {
        var r = s.getBoundingClientRect(), hit = function (k) { return !(r.right + 6 < k.left || r.left - 6 > k.right || r.bottom + 2 < k.top || r.top - 2 > k.bottom); };
        return !(r.right > box.right - 4 || r.left < box.left + 4 || r.top < box.top + 2 || r.bottom > box.bottom - 2) && !kept.some(hit) && !obs.some(hit) && !dots.some(function (d) { return d[0] !== own && hit(d[1]); });
      };
      if (ok()) return kept.push(s.getBoundingClientRect()); s.classList.add("l"); if (ok()) return kept.push(s.getBoundingClientRect()); s.classList.remove("l"); s.classList.add("off");
    });
  }
  function init(fig, D) {
    var L = window.L, key = fig.dataset.key, home = key === "home", el = fig.querySelector(".carte"); fig.classList.add("sat");
    var map = L.map(el, { zoomControl: false, scrollWheelZoom: false, dragging: !touch, zoomSnap: .25 }); L.control.zoom({ position: "bottomright" }).addTo(map); map.attributionControl.setPrefix(false);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 17, attribution: "Imagery © Esri, Maxar, Earthstar Geographics" }).addTo(map);
    var redo = function () { requestAnimationFrame(function () { tidy(el); }); }; map.on("zoomend moveend resize", redo);
    var draw = function (x, live) {
      STY[x[0]].forEach(function (s) { L.polyline(x[1], Object.assign({ interactive: false }, s)).addTo(map); });
      if (live && x[0] !== "road" && !still) L.polyline(x[1], { color: "#fff", weight: 1.6, opacity: .85, dashArray: "2 24", className: "ant", interactive: false }).addTo(map);
    };
    var pin = function (id, first) { var n = I.names[id], u = home && I.href[id]; L.marker(D.p[id], { icon: L.divIcon({ className: "pin" + (first ? " go" : ""), iconSize: [0, 0], html: "<i></i>" + (u ? '<a href="' + u + '">' + n + "</a>" : "<span>" + n + "</span>") }), keyboard: false, interactive: !!u }).addTo(map); };
    if (home) {
      ["day", "mhazil", "zagora", "agadir", "mk3", "draa", "tissint"].forEach(function (k) { D.r[k].forEach(function (x) { draw(x, k === "day" || k === "mhazil"); }); });
      map.fitBounds(el.clientWidth < 520 ? [[30.4, -7.08], [29.4, -5.86]] : [[30.36, -7.36], [29.66, -5.62]], { padding: [10, 10] }); HUBS.forEach(function (id, i) { if (D.p[id] && I.names[id]) pin(id, i === 0); });
    } else {
      var all = [], w = D.r[key].some(function (x) { return x[0] === "walk"; }); D.r[key].forEach(function (x) { draw(x, 1); if (!w || x[0] !== "road") all = all.concat(x[1]); });
      var sm = el.clientWidth < 520; map.fitBounds(L.latLngBounds(all), { paddingTopLeft: sm ? [24, 40] : [40, 44], paddingBottomRight: sm ? [64, 30] : [110, 40] });
      D.m[key].forEach(function (id, i) { pin(id, i === 0); });
    }
    if (touch) { el.addEventListener("click", function () { el.classList.add("on"); map.dragging.enable(); }); new IntersectionObserver(function (es) { if (!es[0].isIntersecting) { el.classList.remove("on"); map.dragging.disable(); } }).observe(el); }
    redo(); setTimeout(redo, 700);
  }
  function seen(es) {
    es.forEach(function (e) {
      if (!e.isIntersecting || e.target._on) return; var fig = e.target; fig._on = true;
      Promise.all([leaflet(), data || (data = fetch(I.src).then(function (r) { return r.json(); }))]).then(function (r) { init(fig, r[1]); }).catch(function () {});
    });
  }
  var watch = function (m) { var io = new IntersectionObserver(seen, { rootMargin: m }); figs.forEach(function (f) { io.observe(f); }); };
  if (scrollY > 0) watch("600px 0px"); else addEventListener("scroll", function () { watch("600px 0px"); }, { once: true, passive: true });
})();
