// Request form (composes a WhatsApp message; nothing is stored or sent by this website), header, drawn maps.
(function () {
  "use strict";
  var hd = document.querySelector(".site-header"), hero = document.querySelector(".porte"), root = document.documentElement;
  if (hero) { var on = function () { var inside = scrollY < hero.offsetHeight - innerHeight * .5; hd.classList.toggle("solid", scrollY > hero.offsetHeight - innerHeight + 30); root.classList.toggle("in-hero", inside); }; addEventListener("scroll", on, { passive: true }); on(); }
  document.querySelectorAll(".lang").forEach(function (d) { document.addEventListener("click", function (e) { if (d.open && !d.contains(e.target)) d.open = false; }); addEventListener("keydown", function (e) { if (e.key === "Escape") d.open = false; }); });
  var mn = document.querySelector(".menu"); if (mn) { addEventListener("keydown", function (e) { if (e.key === "Escape") mn.open = false; }); document.addEventListener("click", function (e) { if (mn.open && !mn.contains(e.target)) mn.open = false; }); }
})();
// Quick request form: composes a WhatsApp message from the fields and opens it.
// Nothing is stored or sent by this website.
(function () {
  var L = {
    fr: { hello: "Bonjour,", trip: "Excursion", date: "Date souhaitée", people: "Voyageurs", note: "Message", flex: "dates flexibles", end: "Pouvez-vous me confirmer les disponibilités ?" },
    en: { hello: "Hello,", trip: "Excursion", date: "Preferred date", people: "Travellers", note: "Message", flex: "flexible dates", end: "Could you confirm availability?" },
    es: { hello: "Hola:", trip: "Excursión", date: "Fecha deseada", people: "Viajeros", note: "Mensaje", flex: "fechas flexibles", end: "¿Podéis confirmarme la disponibilidad?" },
    de: { hello: "Hallo,", trip: "Ausflug", date: "Wunschtermin", people: "Reisende", note: "Nachricht", flex: "flexible Daten", end: "Können Sie mir die Verfügbarkeit bestätigen?" },
    it: { hello: "Buongiorno,", trip: "Escursione", date: "Data desiderata", people: "Viaggiatori", note: "Messaggio", flex: "date flessibili", end: "Potete confermarmi la disponibilità?" }
  };
  function fmt(d, lang) {
    if (!d) return "";
    var p = d.split("-");
    return lang === "en" ? d : lang === "de" ? p[2] + "." + p[1] + "." + p[0] : p[2] + "/" + p[1] + "/" + p[0];
  }
  document.querySelectorAll("form.ask").forEach(function (form) {
    var dateInput = form.querySelector('input[type="date"]');
    if (dateInput) {
      var t = new Date();
      dateInput.min = t.toISOString().slice(0, 10);
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var lang = L[form.dataset.lang] ? form.dataset.lang : "fr";
      var l = L[lang];
      var f = new FormData(form);
      var lines = [l.hello, ""];
      if (f.get("trip")) lines.push(l.trip + " : " + f.get("trip"));
      lines.push(l.date + " : " + (fmt(f.get("date"), lang) || l.flex));
      if (f.get("people")) lines.push(l.people + " : " + f.get("people"));
      if ((f.get("note") || "").trim()) lines.push(l.note + " : " + f.get("note").trim());
      lines.push("", l.end);
      if (e.submitter && e.submitter.value === "mail") {
        window.location.href = "mailto:" + form.dataset.mail + "?subject=" + encodeURIComponent(f.get("trip") || document.querySelector("h1").textContent) + "&body=" + encodeURIComponent(lines.join("\r\n"));
        return;
      }
      var url = "https://wa.me/" + form.dataset.wa + "?text=" + encodeURIComponent(lines.join("\n"));
      if (matchMedia("(pointer:coarse)").matches) { window.location.href = url; } else { var w = window.open(url, "_blank"); if (w) w.opener = null; else window.location.href = url; }
    });
  });
})();

// Animated route maps: draw when scrolled into view, replay on demand.
(function () {
  var maps = document.querySelectorAll("[data-map]");
  if (!maps.length) return;
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function play(fig) {
    fig.classList.remove("go");
    void fig.offsetWidth;
    fig.classList.add("go");
    if (!still) fig.querySelectorAll("animateMotion").forEach(function (a) { try { a.beginElement(); } catch (e) {} });
  }
  maps.forEach(function (fig) {
    fig.classList.add("armed");
    var btn = fig.querySelector(".m-replay");
    if (btn) btn.addEventListener("click", function () { play(fig); });
  });
  if (still || !("IntersectionObserver" in window)) { maps.forEach(play); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { play(en.target); io.unobserve(en.target); } });
  }, { threshold: 0.35 });
  maps.forEach(function (fig) { io.observe(fig); });
})();
/* home: the five roads draw themselves once, when they come into view */
(function(){var r=document.querySelector(".roads");if(!r||!("IntersectionObserver" in window))return;r.classList.add("wait");
var o=new IntersectionObserver(function(e){e.forEach(function(x){if(x.isIntersecting){r.classList.remove("wait");o.disconnect()}})},{rootMargin:"0px 0px -35% 0px"});o.observe(r.querySelector(".road"))})();

/* WhatsApp: phones open the app from the same tab at the first tap (that is how the page is written); computers get a new tab */
(function(){if(matchMedia("(pointer:coarse)").matches)return;document.querySelectorAll('a[href*="wa.me/"]').forEach(function(a){a.target="_blank"})})();
/* the moving hero is for computers only: phones keep the still picture and never download it */
(function(){var d=document.getElementById("porte-data");if(!d||matchMedia("(pointer:coarse),(max-width:860px)").matches)return;var s=document.createElement("script");s.src=d.dataset.js;document.head.appendChild(s)})();
/* the floating WhatsApp button steps aside while the page's own booking button is on screen, so the two never overlap */
(function(){var b=document.querySelectorAll(".trip-hero a.btn,.ask button.btn");if(!b.length||!("IntersectionObserver" in window))return;var on=new Set();
var o=new IntersectionObserver(function(e){e.forEach(function(x){x.isIntersecting?on.add(x.target):on.delete(x.target)});document.documentElement.classList.toggle("wa-seen",on.size>0)});b.forEach(function(x){o.observe(x)})})();
