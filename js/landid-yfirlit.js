/*
  Stafrófsyfirlit yfir torfbæi á landsbyggðinni.

  Les bæina úr js/baeir-gogn.js (sem les data/baeir*.js, sömu gögn og kortið).
  Hver bær tengir á kortið með bæinn opinn (LandidBujardir.html#auðkenni).
*/
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  var listEl = $("alphabet"), indexEl = $("letter-index"), searchEl = $("search"),
      countEl = $("count"), emptyEl = $("empty");

  var G = window.BaeirGogn;
  if (!G) {
    listEl.appendChild(document.createTextNode("Ekki tókst að hlaða gögnunum (js/baeir-gogn.js)."));
    return;
  }
  var el = G.el, fold = G.fold;

  // Íslenska stafrófið. Stafir sem vantar hér (t.d. tölustafir) raðast aftast.
  var ORDER = "AÁBCDÐEÉFGHIÍJKLMNOÓPQRSTUÚVWXYÝZÞÆÖ".split("");

  function letterOf(f) {
    var ch = f.nafn.trim().charAt(0).toLocaleUpperCase("is");
    return ch || "#";
  }
  function rank(l) {
    var i = ORDER.indexOf(l);
    return i === -1 ? ORDER.length : i;
  }

  function render() {
    var q = fold(searchEl.value.trim());
    var list = G.farms.filter(function (f) { return !q || f.leit.indexOf(q) !== -1; });

    var groups = {};
    list.forEach(function (f) {
      var l = letterOf(f);
      (groups[l] = groups[l] || []).push(f);
    });
    var letters = Object.keys(groups).sort(function (a, b) {
      return (rank(a) - rank(b)) || a.localeCompare(b, "is");
    });

    listEl.textContent = "";
    indexEl.textContent = "";
    letters.forEach(function (l) {
      var id = "stafur-" + l.codePointAt(0);
      groups[l].sort(function (a, b) { return G.collator.compare(a.nafn, b.nafn); });
      var links = groups[l].map(function (f) {
        return el("a", { href: "LandidBujardir.html#" + encodeURIComponent(f.id) }, [
          el("span", { class: "name", text: f.nafn }),
          f.stadsetning ? el("span", { class: "place", text: f.stadsetning }) : null
        ]);
      });
      listEl.appendChild(el("div", { class: "letter-group", id: id }, [el("p", { class: "letter-mark", text: l })].concat(links)));
      indexEl.appendChild(el("a", { href: "#" + id, text: l, "aria-label": "Stökkva á stafinn " + l }));
    });

    countEl.textContent = G.countText(list.length);
    emptyEl.hidden = list.length > 0;
    indexEl.hidden = !list.length;
  }

  searchEl.addEventListener("input", render);
  render();
})();
