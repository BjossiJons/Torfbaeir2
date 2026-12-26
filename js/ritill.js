/*
  Ritill bæja (ritill.html). Les og skrifar data/baeir.js beint með File System Access
  (Edge/Chrome). Myndir eru settar handvirkt í Myndir/Baeir/<id>/; ritillinn les aðeins
  hvaða skrár eru þar og skrifar skráarnöfnin í gögnin. Hann eyðir aldrei né endurnefnir skrám.

  Þegar vistað er er öll baeir.js skrifuð upp á nýtt í samræmdu sniði. Athugasemdalínurnar
  efst í skránni (á undan „window.BAEIR =“) haldast óbreyttar.
*/
(function () {
  "use strict";

  var FARM_ORDER = ["id", "nafn", "stadsetning", "landshluti", "lat", "lng", "lysing", "sida", "myndir"];
  var IMG_ORDER = ["src", "texti", "heimild"];
  var ID_RX = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  var IMG_EXT_RX = /\.(jpe?g|png|webp|gif)$/i;

  function $(id) { return document.getElementById(id); }

  var state = {
    root: null,        // möppuhandfang fyrir Torfbaeir2
    fileText: "",      // innihald baeir.js eins og það var lesið síðast
    farms: [],         // færslurnar eins og þær eru í skránni (í sömu röð)
    current: null,     // vísir í farms; -1 = nýr bær; null = ekkert valið
    images: [],        // myndalínur í forminu: { src, texti, heimild, extra }
    folderFiles: null, // skrár í myndamöppu bæjarins (null = mappan finnst ekki)
    idTouched: false,  // hefur auðkenni nýs bæjar verið slegið inn handvirkt?
    origId: null,      // auðkenni bæjarins eins og það er í skránni (null = nýr bær)
    dirty: false
  };

  // ---------- Hjálparföll ----------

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

  function fold(s) {
    return String(s).toLowerCase()
      .replace(/þ/g, "th").replace(/ð/g, "d").replace(/æ/g, "ae").replace(/ö/g, "o")
      .normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  function makeId(nafn) {
    return fold(nafn).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function setStatus(msg, isError) {
    var s = $("status");
    s.textContent = msg || "";
    s.classList.toggle("is-error", !!isError);
  }

  function clock() {
    var d = new Date();
    return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
  }

  // ---------- Geymsla möppuhandfangs milli heimsókna ----------

  function idb(mode, fn) {
    return new Promise(function (resolve, reject) {
      var open = indexedDB.open("torfbaeir-ritill", 1);
      open.onupgradeneeded = function () { open.result.createObjectStore("h"); };
      open.onerror = function () { reject(open.error); };
      open.onsuccess = function () {
        var tx = open.result.transaction("h", mode);
        var req = fn(tx.objectStore("h"));
        tx.oncomplete = function () { resolve(req && req.result); };
        tx.onerror = function () { reject(tx.error); };
      };
    });
  }

  function saveHandle(h) {
    return idb("readwrite", function (s) { return s.put(h, "root"); }).catch(function () {});
  }

  function loadHandle() {
    return idb("readonly", function (s) { return s.get("root"); }).catch(function () { return null; });
  }

  // ---------- Lestur og skrif baeir.js ----------

  function dataFileHandle(root) {
    return root.getDirectoryHandle("data").then(function (d) { return d.getFileHandle("baeir.js"); });
  }

  // Á netdrifi getur tímastimpill skrárinnar breyst milli getFile() og text() (t.d. rétt eftir
  // vistun), og þá kastar vafrinn InvalidStateError. Þá er einfaldlega lesið aftur eftir smástund.
  function readDataText(tries) {
    tries = tries || 0;
    return dataFileHandle(state.root)
      .then(function (fh) { return fh.getFile(); })
      .then(function (f) { return f.text(); })
      .catch(function (e) {
        if (e && e.name === "InvalidStateError" && tries < 5) {
          return new Promise(function (r) { setTimeout(r, 300 * (tries + 1)); })
            .then(function () { return readDataText(tries + 1); });
        }
        throw e;
      });
  }

  // Keyrir skrána á sama hátt og vafrinn gerir á kortasíðunni, með „gervi-window“.
  function parseData(text) {
    var fake = {};
    new Function("window", text)(fake);
    if (!Array.isArray(fake.BAEIR)) { throw new Error("window.BAEIR er ekki listi"); }
    return fake.BAEIR;
  }

  function keyText(k) {
    return /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
  }

  function valueText(v) {
    return JSON.stringify(v);
  }

  function orderedKeys(obj, order) {
    var keys = order.filter(function (k) { return Object.prototype.hasOwnProperty.call(obj, k); });
    Object.keys(obj).forEach(function (k) { if (keys.indexOf(k) < 0) { keys.push(k); } });
    return keys;
  }

  function farmText(f) {
    var lines = ["  {"];
    orderedKeys(f, FARM_ORDER).forEach(function (k) {
      if (k === "myndir" && Array.isArray(f.myndir)) {
        if (!f.myndir.length) { lines.push("    myndir: [],"); return; }
        lines.push("    myndir: [");
        f.myndir.forEach(function (m) {
          var parts = orderedKeys(m, IMG_ORDER).map(function (ik) { return keyText(ik) + ": " + valueText(m[ik]); });
          lines.push("      { " + parts.join(", ") + " },");
        });
        lines.push("    ],");
      } else {
        lines.push("    " + keyText(k) + ": " + valueText(f[k]) + ",");
      }
    });
    lines.push("  },");
    return lines.join("\n");
  }

  function buildFileText(farms) {
    var nl = state.fileText.indexOf("\r\n") >= 0 ? "\r\n" : "\n";
    var lines = state.fileText.split(/\r?\n/);
    var start = -1;
    for (var i = 0; i < lines.length; i++) {
      if (/^\s*window\.BAEIR\s*=/.test(lines[i])) { start = i; break; }
    }
    if (start < 0) { throw new Error("línan „window.BAEIR = …“ fannst ekki í baeir.js"); }
    var header = lines.slice(0, start);
    var body = farms.map(farmText).join("\n");
    var text = header.concat(["window.BAEIR = (window.BAEIR || []).concat([", body, "]);", ""]).join("\n");
    return text.replace(/\n/g, nl);
  }

  // Vafrinn skrifar fyrst í tímabundna skrá (baeir.js.crswap) og setur hana svo í stað baeir.js.
  // Á netdrifi getur síðasta skrefið brugðist (t.d. ef vírusvörn er að skoða skrána). Þá er
  // athugað hvort skráin hafi samt skrifast, og annars reynt aftur eftir smástund.
  function writeData(text, tries) {
    tries = tries || 0;
    return dataFileHandle(state.root)
      .then(function (fh) { return fh.createWritable(); })
      .then(function (w) {
        return w.write(text).then(function () { return w.close(); }, function (e) {
          return w.abort().catch(function () {}).then(function () { throw e; });
        });
      })
      .catch(function (e) {
        console.warn("Ritill: skrif á baeir.js mistókust (tilraun " + (tries + 1) + ")", e);
        if (e && (e.name === "NotAllowedError" || e.name === "SecurityError")) { throw e; }
        return readDataText().catch(function () { return null; }).then(function (now) {
          if (now === text) { return; } // skráin skrifaðist þrátt fyrir villuna
          if (tries >= 3) {
            var err = new Error("Gat ekki skrifað data/baeir.js (" + (e && e.name ? e.name + ": " : "") + (e && e.message ? e.message : e) + ")");
            throw err;
          }
          return new Promise(function (r) { setTimeout(r, 700 * (tries + 1)); })
            .then(function () { return writeData(text, tries + 1); });
        });
      });
  }

  // ---------- Tenging við möppuna ----------

  function connect(root) {
    state.root = root;
    return readDataText().then(function (text) {
      state.fileText = text;
      state.farms = parseData(text);
      saveHandle(root);
      $("connect").hidden = true;
      $("editor").hidden = false;
      setStatus("Tengt við möppuna „" + root.name + "“. " + state.farms.length + " bæir í data/baeir.js.");
      renderList();
      if (state.current !== null) { showFarm(state.current); }
    }).catch(function (e) {
      state.root = null;
      if (e && e.name === "NotFoundError") {
        connectError("Mappan „" + root.name + "“ var valin, en í henni fannst ekki data/baeir.js. " +
          "Veldu sjálfa verkefnismöppuna Torfbaeir2 (þá sem inniheldur möppurnar data, js og Myndir), ekki möppu inni í henni.", e);
      } else {
        connectError("Mappan „" + root.name + "“ var valin, en ekki tókst að lesa data/baeir.js.", e);
      }
    });
  }

  // Sýnir villu greinilega í tengireitnum, með tæknilegu heiti villunnar til að auðvelda bilanaleit.
  function connectError(msg, e) {
    if (e) { console.error(e); }
    var box = $("connect-error");
    box.textContent = "";
    box.appendChild(el("p", { text: msg }));
    if (e) { box.appendChild(el("p", { class: "ritill-tech" }, [el("code", { text: (e.name || "Villa") + ": " + (e.message || e) })])); }
    box.hidden = false;
    setStatus("");
    $("connect").hidden = false;
  }

  function pickFolder() {
    $("connect-error").hidden = true;
    window.showDirectoryPicker({ id: "torfbaeir", mode: "readwrite" })
      .then(connect)
      .catch(function (e) {
        if (e && e.name === "AbortError") {
          connectError("Engin mappa var valin, eða vafrinn hafnaði möppunni. Ef þú valdir Torfbaeir2: smelltu einu sinni á hana " +
            "(ekki tvísmella inn í hana) og síðan á hnappinn „Velja möppu“ / „Select folder“. Ef það dugar ekki, prófaðu að fara " +
            "í möppuna í gegnum H: drifið (H:\\My Documents\\GitHub\\Torfbaeir2).", e);
        } else {
          connectError("Vafrinn gat ekki opnað möppuna.", e);
        }
      });
  }

  // Sýnir tengireitinn, nema búið sé að tengjast (t.d. ef valið var áður en geymt handfang fannst).
  function showConnect() {
    if (!state.root) { setStatus(""); $("connect").hidden = false; }
  }

  function init() {
    if (typeof window.showDirectoryPicker !== "function") {
      $("unsupported").hidden = false;
      return;
    }
    $("btn-pick").addEventListener("click", pickFolder);
    // Á netdrifi getur vafrinn hangið við að opna möppuna frá því síðast án þess að svara.
    // Þá er möppuvalið sýnt eftir smástund svo síðan standi ekki auð.
    setStatus("Opna möppuna sem var notuð síðast…");
    setTimeout(function () {
      if ($("editor").hidden && $("connect").hidden) {
        console.warn("Ritill: ekkert svar við opnun geymdrar möppu eftir 5 sek.");
        setStatus("Ekki tókst að opna möppuna sem var notuð síðast (vafrinn svaraði ekki). Veldu hana aftur.", true);
        $("connect").hidden = false;
      }
    }, 5000);
    loadHandle().then(function (h) {
      if (!h) { showConnect(); return; }
      return h.queryPermission({ mode: "readwrite" }).then(function (p) {
        if (p === "granted") { return connect(h); }
        var btn = $("btn-reopen");
        btn.textContent = "Opna „" + h.name + "“ aftur";
        btn.hidden = false;
        btn.onclick = function () {
          h.requestPermission({ mode: "readwrite" }).then(function (p2) {
            if (p2 === "granted") { connect(h); }
            else { connectError("Vafrinn veitti ekki leyfi til að breyta skrám í möppunni (svar: " + p2 + ")."); }
          }).catch(function (e) { connectError("Ekki tókst að opna möppuna aftur. Prófaðu „Velja verkefnismöppu“.", e); });
        };
        showConnect();
      });
    }).catch(showConnect);

    $("btn-new").addEventListener("click", function () { selectFarm(-1); });
    $("search").addEventListener("input", renderList);
    $("form").addEventListener("submit", function (e) { e.preventDefault(); save(); });
    $("form").addEventListener("input", function () { state.dirty = true; });
    $("btn-cancel").addEventListener("click", function () {
      if (!state.dirty || confirm("Henda óvistuðum breytingum?")) { state.dirty = false; showFarm(state.current); }
    });
    $("f-nafn").addEventListener("input", function () {
      if (state.current === -1 && !state.idTouched) {
        $("f-id").value = makeId($("f-nafn").value);
        refreshFolderSoon();
      }
    });
    $("f-id").addEventListener("input", function () { state.idTouched = true; refreshFolderSoon(); });
    $("f-hnit").addEventListener("input", updateGmapsLink);
    $("btn-add-img").addEventListener("click", addImage);
    $("btn-reload-img").addEventListener("click", function () { loadFolder().then(renderImages); });
    $("btn-make-folder").addEventListener("click", makeFolder);
    $("btn-rename-id").addEventListener("click", startRename);
    $("btn-delete").addEventListener("click", deleteFarm);
    window.addEventListener("beforeunload", function (e) {
      if (state.dirty) { e.preventDefault(); e.returnValue = ""; }
    });
  }

  // ---------- Listinn ----------

  function renderList() {
    var q = fold($("search").value.trim());
    var list = $("farm-list");
    list.textContent = "";
    var rows = state.farms.map(function (f, i) { return { f: f, i: i }; })
      .filter(function (r) {
        return !q || fold((r.f.nafn || "") + " " + (r.f.stadsetning || "") + " " + (r.f.id || "")).indexOf(q) >= 0;
      })
      .sort(function (a, b) { return String(a.f.nafn || "").localeCompare(String(b.f.nafn || ""), "is"); });
    rows.forEach(function (r) {
      list.appendChild(el("li", {}, [
        el("button", {
          type: "button",
          "aria-current": r.i === state.current ? "true" : "false",
          onclick: function () { selectFarm(r.i); }
        }, [r.f.nafn || "(nafnlaus)", r.f.stadsetning ? el("small", { text: r.f.stadsetning }) : null])
      ]));
    });
    $("count").textContent = state.farms.length + " bæir" + (q ? ", " + rows.length + " passa við leit" : "");
  }

  function selectFarm(i) {
    if (state.dirty && !confirm("Þú átt óvistaðar breytingar. Henda þeim?")) { return; }
    state.dirty = false;
    showFarm(i);
    renderList();
  }

  // ---------- Formið ----------

  function showFarm(i) {
    state.current = i;
    var isNew = i === -1;
    var f = isNew ? { myndir: [] } : state.farms[i];
    $("form-empty").hidden = true;
    $("form").hidden = false;
    $("errors").hidden = true;
    Array.prototype.forEach.call(document.querySelectorAll(".is-invalid"), function (n) { n.classList.remove("is-invalid"); });

    $("form-title").textContent = isNew ? "Nýr bær" : (f.nafn || "(nafnlaus)");
    $("f-nafn").value = f.nafn || "";
    $("f-id").value = f.id || "";
    $("f-id").readOnly = !isNew;
    state.origId = isNew ? null : (f.id || "");
    $("btn-rename-id").hidden = isNew;
    $("btn-delete").hidden = isNew;
    $("id-hint").textContent = isNew
      ? "Myndirnar fara í möppuna Myndir/Baeir/<auðkenni>/. Búið til sjálfkrafa úr nafninu; lágstafir án íslenskra stafa."
      : "Auðkennið er líka nafn myndamöppunnar Myndir/Baeir/" + (f.id || "") + "/.";
    $("f-stadsetning").value = f.stadsetning || "";
    $("f-hnit").value = (typeof f.lat === "number" && typeof f.lng === "number") ? f.lat + ", " + f.lng : "";
    $("f-lysing").value = f.lysing || "";
    $("f-sida").value = f.sida || "";
    state.idTouched = false;

    var ml = $("map-link");
    ml.hidden = isNew;
    if (!isNew) { ml.href = "LandidBujardir.html#" + encodeURIComponent(f.id); }

    state.images = (Array.isArray(f.myndir) ? f.myndir : []).map(function (m) {
      var extra = {};
      Object.keys(m || {}).forEach(function (k) { if (IMG_ORDER.indexOf(k) < 0) { extra[k] = m[k]; } });
      return { src: (m && m.src) || "", texti: (m && m.texti) || "", heimild: (m && m.heimild) || "", extra: extra };
    });
    updateGmapsLink();
    loadFolder().then(renderImages);
    if (isNew) { $("f-nafn").focus(); }
  }

  function parseCoords(s) {
    var nums = String(s).match(/-?\d+(?:[.,]\d+)?/g);
    if (!nums || nums.length !== 2) { return null; }
    return nums.map(function (n) { return parseFloat(n.replace(",", ".")); });
  }

  function updateGmapsLink() {
    var c = parseCoords($("f-hnit").value);
    var a = $("gmaps-link");
    a.hidden = !c;
    if (c) { a.href = "https://www.google.com/maps?q=" + c[0] + "," + c[1]; }
  }

  // ---------- Myndir ----------

  var folderTimer = null;
  function refreshFolderSoon() {
    clearTimeout(folderTimer);
    folderTimer = setTimeout(function () { loadFolder().then(renderImages); }, 300);
  }

  function folderId() {
    return $("f-id").value.trim();
  }

  // Er verið að breyta auðkenni bæjar sem þegar er til?
  function isRenaming() {
    return state.origId !== null && folderId() !== state.origId;
  }

  // Opnar auðkennisreitinn. Ritillinn endurnefnir ekki möppuna sjálfur; það er gert í Explorer.
  function startRename() {
    $("btn-rename-id").hidden = true;
    $("f-id").readOnly = false;
    $("id-hint").textContent = "Sláðu inn nýja auðkennið. Endurnefndu síðan möppuna Myndir/Baeir/" + state.origId +
      "/ í Explorer í sama nafn og smelltu á „Endurlesa myndamöppu“. Myndanöfn og textar haldast óbreytt.";
    $("f-id").focus();
    $("f-id").select();
  }

  function loadFolder() {
    var id = folderId();
    state.folderFiles = null;
    if (!state.root || !ID_RX.test(id)) { return Promise.resolve(); }
    return state.root.getDirectoryHandle("Myndir")
      .then(function (d) { return d.getDirectoryHandle("Baeir"); })
      .then(function (d) { return d.getDirectoryHandle(id); })
      .then(function (d) {
        var names = [];
        var it = d.values();
        function next() {
          return it.next().then(function (r) {
            if (r.done) { return; }
            if (r.value.kind === "file" && IMG_EXT_RX.test(r.value.name)) { names.push(r.value.name); }
            return next();
          });
        }
        return next().then(function () {
          names.sort(function (a, b) { return a.localeCompare(b, "is", { numeric: true }); });
          state.folderFiles = names;
        });
      })
      .catch(function () { state.folderFiles = null; });
  }

  function makeFolder() {
    var id = folderId();
    if (!ID_RX.test(id)) { return; }
    state.root.getDirectoryHandle("Myndir")
      .then(function (d) { return d.getDirectoryHandle("Baeir"); })
      .then(function (d) { return d.getDirectoryHandle(id, { create: true }); })
      .then(function () { setStatus("Mappan Myndir/Baeir/" + id + "/ var búin til. Settu myndirnar þar og smelltu á „Endurlesa myndamöppu“."); })
      .then(loadFolder).then(renderImages)
      .catch(function (e) { setStatus("Gat ekki búið til möppu: " + e.message, true); });
  }

  function imageUrl(src) {
    return "Myndir/Baeir/" + encodeURIComponent(folderId()) + "/" + encodeURIComponent(src);
  }

  function renderImages() {
    var id = folderId();
    var files = state.folderFiles;
    var note = $("img-folder");
    // Við nafnabreytingu á að endurnefna gömlu möppuna, ekki búa til nýja tóma.
    $("btn-make-folder").hidden = !(files === null && ID_RX.test(id) && !isRenaming());
    if (!ID_RX.test(id)) {
      note.textContent = "Fylltu út nafn og auðkenni fyrst; þá sést myndamappan.";
    } else if (files === null && isRenaming()) {
      note.textContent = "Mappan Myndir/Baeir/" + id + "/ finnst ekki ennþá. Endurnefndu möppuna Myndir/Baeir/" +
        state.origId + "/ í Explorer í „" + id + "“ og smelltu á „Endurlesa myndamöppu“.";
    } else if (files === null) {
      note.textContent = "Mappan Myndir/Baeir/" + id + "/ er ekki til. Búðu hana til, settu myndirnar þar og smelltu á „Endurlesa myndamöppu“.";
    } else {
      var used = state.images.map(function (m) { return m.src; });
      var unused = files.filter(function (n) { return used.indexOf(n) < 0; }).length;
      note.textContent = "Mappa: Myndir/Baeir/" + id + "/ – " + files.length + " myndir" +
        (unused ? ", þar af " + unused + " ekki notaðar." : ".");
    }

    var list = $("img-list");
    list.textContent = "";
    state.images.forEach(function (m, i) {
      var options = (files || []).slice();
      if (m.src && options.indexOf(m.src) < 0) { options.unshift(m.src); }
      var select = el("select", {
        "aria-label": "Myndaskrá",
        onchange: function () { m.src = select.value; state.dirty = true; renderImages(); }
      }, [el("option", { value: "", text: "— veldu skrá —" })].concat(options.map(function (n) {
        var missing = files && files.indexOf(n) < 0;
        return el("option", { value: n, text: n + (missing || !files ? " (finnst ekki)" : "") });
      })));
      select.value = m.src;
      if (m.src && (!files || files.indexOf(m.src) < 0)) { select.classList.add("is-invalid"); }

      var thumb = m.src && files && files.indexOf(m.src) >= 0
        ? el("img", { class: "ritill-img-thumb", src: imageUrl(m.src), alt: "" })
        : el("div", { class: "ritill-img-thumb" });

      list.appendChild(el("li", { class: "ritill-img" }, [
        thumb,
        el("div", { class: "ritill-img-fields" }, [
          select,
          el("input", {
            type: "text", value: m.texti, placeholder: "Texti við myndina", "aria-label": "Texti við myndina",
            oninput: function (e) { m.texti = e.target.value; }
          }),
          el("input", {
            type: "text", value: m.heimild, placeholder: "Heimild, t.d. Ljósmynd: Jón Jónsson (má vera autt)", "aria-label": "Heimild",
            oninput: function (e) { m.heimild = e.target.value; }
          })
        ]),
        el("div", { class: "ritill-img-tools" }, [
          el("button", { type: "button", class: "r-btn r-btn-small", title: "Færa upp", "aria-label": "Færa upp", disabled: i === 0 ? "" : null, text: "↑", onclick: function () { moveImage(i, -1); } }),
          el("button", { type: "button", class: "r-btn r-btn-small", title: "Færa niður", "aria-label": "Færa niður", disabled: i === state.images.length - 1 ? "" : null, text: "↓", onclick: function () { moveImage(i, 1); } }),
          el("button", { type: "button", class: "r-btn r-btn-small", title: "Fjarlægja úr listanum (skránni er ekki eytt)", "aria-label": "Fjarlægja mynd", text: "✕", onclick: function () { state.images.splice(i, 1); state.dirty = true; renderImages(); } })
        ])
      ]));
    });
  }

  function addImage() {
    var used = state.images.map(function (m) { return m.src; });
    var free = (state.folderFiles || []).filter(function (n) { return used.indexOf(n) < 0; });
    state.images.push({ src: free[0] || "", texti: "", heimild: "", extra: {} });
    state.dirty = true;
    renderImages();
  }

  function moveImage(i, d) {
    var j = i + d;
    if (j < 0 || j >= state.images.length) { return; }
    var t = state.images[i]; state.images[i] = state.images[j]; state.images[j] = t;
    state.dirty = true;
    renderImages();
  }

  // ---------- Athugun og vistun ----------

  function collect() {
    var errors = [];
    var bad = [];
    var isNew = state.current === -1;
    var f = isNew ? {} : JSON.parse(JSON.stringify(state.farms[state.current]));

    var nafn = $("f-nafn").value.trim();
    var id = $("f-id").value.trim();
    var stadsetning = $("f-stadsetning").value.trim();
    var lysing = $("f-lysing").value.trim();
    var sida = $("f-sida").value.trim();
    var c = parseCoords($("f-hnit").value);

    if (!nafn) { errors.push("Nafn vantar."); bad.push("f-nafn"); }
    if (!ID_RX.test(id)) {
      errors.push("Auðkenni á að vera lágstafir, tölustafir og bandstrik, án íslenskra stafa (t.d. „glaumbaer“).");
      bad.push("f-id");
    } else if (state.farms.some(function (o, i) { return o.id === id && i !== state.current; })) {
      errors.push("Auðkennið „" + id + "“ er þegar notað af öðrum bæ.");
      bad.push("f-id");
    }
    if (!c) {
      errors.push("Hnit vantar eða eru á röngu sniði. Dæmi: 65.6038, -19.5087");
      bad.push("f-hnit");
    } else if (c[1] >= 63 && c[1] <= 67 && c[0] >= -25 && c[0] <= -13) {
      errors.push("Hnitin virðast víxluð: fyrri talan (breiddargráða) á að vera um 63–67 og sú seinni um -25 til -13.");
      bad.push("f-hnit");
    } else if (!(c[0] >= 63 && c[0] <= 67 && c[1] >= -25 && c[1] <= -13)) {
      errors.push("Hnitin (" + c[0] + ", " + c[1] + ") eru utan Íslands. Lengdargráðan á að vera neikvæð, t.d. -19.5087.");
      bad.push("f-hnit");
    }
    state.images.forEach(function (m, i) {
      if (!m.src) { errors.push("Mynd " + (i + 1) + ": veldu myndaskrá eða fjarlægðu línuna."); }
    });

    f.id = id;
    f.nafn = nafn;
    if (stadsetning) { f.stadsetning = stadsetning; } else { delete f.stadsetning; }
    if (c) { f.lat = c[0]; f.lng = c[1]; }
    if (lysing) { f.lysing = lysing; } else { delete f.lysing; }
    if (sida) { f.sida = sida; } else { delete f.sida; }
    f.myndir = state.images.map(function (m) {
      var o = { src: m.src, texti: m.texti.trim() };
      if (m.heimild.trim()) { o.heimild = m.heimild.trim(); }
      Object.keys(m.extra).forEach(function (k) { o[k] = m.extra[k]; });
      return o;
    });
    return { farm: f, errors: errors, bad: bad };
  }

  function showErrors(errors, bad) {
    Array.prototype.forEach.call(document.querySelectorAll(".is-invalid"), function (n) { n.classList.remove("is-invalid"); });
    bad.forEach(function (id) { $(id).classList.add("is-invalid"); });
    var box = $("errors");
    box.textContent = "";
    box.hidden = !errors.length;
    if (errors.length) {
      box.appendChild(el("ul", {}, errors.map(function (e) { return el("li", { text: e }); })));
      box.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function save() {
    var r = collect();
    showErrors(r.errors, r.bad);
    if (r.errors.length) { setStatus("Ekki vistað – lagaðu atriðin í rauða kassanum.", true); return; }

    var oldId = state.origId;
    var renamed = isRenaming();
    if (!renamed) { writeFarm(r, null); return; }
    // Athuga hvort búið sé að endurnefna möppuna áður en vistað er.
    loadFolder().then(function () {
      renderImages();
      if (state.folderFiles === null && !confirm(
        "Mappan Myndir/Baeir/" + r.farm.id + "/ finnst ekki ennþá.\n\n" +
        "Vista samt? Myndirnar birtast ekki fyrr en mappan Myndir/Baeir/" + oldId + "/ hefur verið endurnefnd í „" + r.farm.id + "“.")) {
        setStatus("Ekki vistað.", true);
        return;
      }
      writeFarm(r, oldId);
    });
  }

  function writeFarm(r, oldId) {
    var farms = state.farms.slice();
    var index = state.current === -1 ? farms.length : state.current;
    farms[index] = r.farm;

    writeFarms(farms, $("btn-save"), function () {
      state.current = index;
      renderList();
      showFarm(index);
      setStatus("Vistað kl. " + clock() + ": " + r.farm.nafn +
        (oldId ? " (auðkenni breytt úr „" + oldId + "“ í „" + r.farm.id + "“)" : "") +
        ". " + farms.length + " bæir í data/baeir.js.");
    });
  }

  // Skrifar nýjan bæjalista í baeir.js, eftir að hafa athugað að skránni hafi ekki verið breytt annars staðar.
  function writeFarms(farms, btn, onDone) {
    btn.disabled = true;
    return readDataText().catch(function (e) {
      throw new Error("Gat ekki lesið data/baeir.js fyrir vistun (" + (e && e.name ? e.name + ": " : "") + (e && e.message ? e.message : e) + ")");
    }).then(function (current) {
      if (current !== state.fileText) {
        throw { outside: true };
      }
      var text = buildFileText(farms);
      var check = parseData(text); // öryggisathugun áður en skrifað er
      if (check.length !== farms.length) { throw new Error("talning bæja stemmir ekki eftir umbreytingu"); }
      return writeData(text).then(function () {
        state.fileText = text;
        state.farms = farms;
        state.dirty = false;
        onDone();
      });
    }).catch(function (e) {
      if (e && e.outside) {
        setStatus("Ekki vistað: data/baeir.js hefur breyst utan ritilsins (t.d. í VS Code). Endurhlaðið síðuna til að lesa nýjustu útgáfuna – breytingarnar í forminu tapast.", true);
      } else {
        setStatus("Ekki vistað: " + (e && e.message ? e.message : e), true);
      }
    }).then(function () { btn.disabled = false; });
  }

  // Fjarlægir bæinn úr baeir.js. Myndamappan og myndirnar verða áfram á diskinum.
  function deleteFarm() {
    var i = state.current;
    if (i === null || i === -1) { return; }
    var f = state.farms[i];
    var nafn = f.nafn || "(nafnlaus)";
    if (!confirm("Eyða bænum „" + nafn + "“ úr data/baeir.js?\n\n" +
      "Lýsing, hnit og myndatextar bæjarins hverfa úr gögnunum. Myndamappan Myndir/Baeir/" + f.id +
      "/ og myndirnar í henni verða áfram á diskinum.\n\n" +
      "Ef þú sérð eftir þessu má ná færslunni aftur í GitHub Desktop.")) { return; }

    var farms = state.farms.slice();
    farms.splice(i, 1);
    writeFarms(farms, $("btn-delete"), function () {
      state.current = null;
      state.origId = null;
      $("form").hidden = true;
      $("form-empty").hidden = false;
      renderList();
      setStatus("Bænum „" + nafn + "“ var eytt kl. " + clock() + ". " + farms.length +
        " bæir í data/baeir.js. Myndamappan Myndir/Baeir/" + f.id + "/ er óbreytt.");
    });
  }

  init();
})();
