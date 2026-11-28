/*
  Sameiginlegur gagnalestur fyrir kortið (LandidBujardir.html) og stafrófsyfirlitið (LandidYfirlit.html).

  Les window.BAEIR (skrárnar data/baeir*.js), sleppir færslum sem vantar id, nafn eða hnit,
  og býr til window.BaeirGogn með bæjunum og hjálparföllum. Þannig er allt sem snýr að gögnunum á einum stað.
  Sjá data/LEIDBEININGAR.md.
*/
(function () {
  "use strict";

  var IMAGE_ROOT = "Myndir/Baeir/";

  // Býr til HTML-element. Allur texti er settur inn með textContent, svo gæsalappir
  // eða sérstafir í gögnunum geta ekki brotið síðuna.
  function el(tag, props, kids) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v === null || v === undefined || v === false) { return; }
      if (k === "text") { n.textContent = v; }
      else if (k === "class") { n.className = v; }
      else if (k.slice(0, 2) === "on") { n.addEventListener(k.slice(2), v); }
      else { n.setAttribute(k, v); }
    });
    (kids || []).forEach(function (c) {
      if (c) { n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); }
    });
    return n;
  }

  // Leit sem þolir íslenska stafi: „thingholt“ finnur „Þingholt“, „abaer“ finnur „Ábær“.
  function fold(s) {
    return String(s).toLowerCase()
      .replace(/þ/g, "th").replace(/ð/g, "d").replace(/æ/g, "ae").replace(/ö/g, "o")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  // 1 bær, 2 bæir, 11 bæir, 21 bær ...
  function countText(n) {
    return n + ((n % 10 === 1 && n % 100 !== 11) ? " bær" : " bæir");
  }

  var farms = [];
  var byId = {};
  (Array.isArray(window.BAEIR) ? window.BAEIR : []).forEach(function (f, i) {
    var ok = f && typeof f.id === "string" && typeof f.nafn === "string" &&
      typeof f.lat === "number" && isFinite(f.lat) && typeof f.lng === "number" && isFinite(f.lng);
    if (!ok) { console.warn("Bær sleppt (vantar id, nafn eða hnit): færsla " + (i + 1), f); return; }
    if (byId[f.id]) { console.warn("Auðkennið „" + f.id + "“ er notað tvisvar – seinni færslu sleppt"); return; }
    var item = {
      id: f.id, nafn: f.nafn, lat: f.lat, lng: f.lng,
      stadsetning: f.stadsetning || "", lysing: f.lysing || "", sida: f.sida || "",
      myndir: []
    };
    (Array.isArray(f.myndir) ? f.myndir : []).forEach(function (m) {
      if (!m || typeof m.src !== "string") { return; }
      item.myndir.push({
        url: IMAGE_ROOT + encodeURIComponent(f.id) + "/" + encodeURIComponent(m.src),
        texti: m.texti || "",
        heimild: m.heimild || ""
      });
    });
    item.leit = fold([item.nafn, item.stadsetning].join(" "));
    farms.push(item);
    byId[item.id] = item;
  });

  var collator = new Intl.Collator("is");
  farms.sort(function (a, b) { return collator.compare(a.nafn, b.nafn); });

  window.BaeirGogn = {
    farms: farms,
    byId: byId,
    el: el,
    fold: fold,
    countText: countText,
    collator: collator,
    placeOf: function (f) { return f.stadsetning; }
  };
})();
