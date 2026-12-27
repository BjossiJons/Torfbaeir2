# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Torfbæir á Íslandi – leiðbeiningar fyrir Claude

## Reglur

- Svara alltaf á íslensku.
- Þetta er kyrrstæður vefur (HTML/CSS/JS) án byggingarskrefs. Ekki bæta við frameworkum eða pakkastjórnun.
- Aldrei breyta hnitum (`lat`/`lng`) í `data/baeir.js` nema ég biðji sérstaklega um það.
- Aldrei eyða eða endurnefna myndaskrám í `Myndir/Baeir/`. Ég geymi gamlar skrár viljandi.
- Ég breyti sjálfur `data/baeir.js` (bæi, texta). Ekki endurskrifa þá skrá, aðeins laga augljósar villur og segja mér hvað var breytt.
- Eftir breytingar á gögnum eða myndum: keyra `tools/athuga-gogn.py` og segja mér niðurstöðuna.
- Ekki gera commit eða push. Ég geri það sjálfur í GitHub Desktop.
- Myndanöfn: lágstafir, `<id>-1.jpg`, `<id>-2.jpg` o.s.frv. Gamlar frummyndir (oft með íslenskum stöfum og bilum) eru geymdar viljandi í sömu möppu; ekki benda á þær sem vandamál.
- Textar á vefnum eru á íslensku. Ekki umorða texta nema ég biðji um það.

## Uppbygging

**Síður í rótinni**
- `index.html` – forsíða; `um-vefinn.html` – um vefinn; `BlankPage.html` – „Efni í vinnslu“.
- `RvkBujardir.html`, `RvkTomthus.html` – bújarðir og tómthús í Reykjavík; `Borgarkort.html` – kort af Reykjavík (`js/map-links.js`).
- `LandidBujardir.html` – Leaflet-kort af bæjum á landsbyggðinni; `LandidYfirlit.html` – stafrófsyfirlit sömu bæja.
- `pdf-viewer.html` – PDF-birting (`?file=`); engin síða vísar á hana núna. Manntöl opnast með `openPdfWindow()` í `js/pdf-popup.js`.
- `ritill.html` (+ `js/ritill.js`, `css/ritill.css`) – ritill fyrir `data/baeir.js`, aðeins til staðbundinnar notkunar. Tannhjól neðst á `um-vefinn.html` vísar á hann og sést aðeins á `file://`/localhost. Notar File System Access (Edge/Chrome): les skrána með því að keyra hana með gervi-`window`, og skrifar hana alla upp á nýtt (athugasemdalínur efst haldast). Myndir eru aðeins valdar úr því sem er í `Myndir/Baeir/<id>/`; ritillinn eyðir aldrei né endurnefnir skrám eða möppur. „Breyta auðkenni“ breytir aðeins `id` í gögnunum; notandinn endurnefnir möppuna sjálfur í Explorer og ritillinn leiðbeinir. „Eyða bæ“ fjarlægir aðeins færsluna úr `baeir.js`; myndamappan verður eftir. Vinnueintakið er á staðbundnum C:-diski; GitHub er afritið. Ekki færa það á netdrif (H:/`\\lsh.is\...`): þar mistekst vistun ritilsins (`InvalidStateError` þegar vafrinn setur tímabundnu skrána í stað `baeir.js`) og möppuvalið getur hangið.
**Möppur**
- `Tomthus/` – ein síða á hvert tómthús í Reykjavík (`T-<nafn>.html`). Síður með manntali nota `../js/pdf-popup.js`.
- `Ibuar/` – manntöl á PDF-sniði (`Manntal-<nafn>.pdf`).
- `data/` – `baeir.js` er gagnaskrá landsbyggðarbæja (listi í `window.BAEIR = (window.BAEIR || []).concat([ ... ]);`). `OLD-baeir.js` er eldri útgáfa. `LEIDBEININGAR.md` lýsir sniði gagnanna.
- `Myndir/` – myndir; `Myndir/Baeir/<id>/` geymir myndir hvers bæjar (`id` úr `baeir.js`).
- `js/` – `baeir-gogn.js` (sameiginlegur gagnalestur), `landsbyggd.js` (kortið), `landid-yfirlit.js` (yfirlitið), `map-links.js`, `pdf-popup.js`; `vendor/` geymir Leaflet og markercluster.
- `css/` – `main.css` (sameiginlegt) og sérstök stílblöð fyrir hverja síðutegund (`home`, `farm-page`, `about-page`, `overview` (Rvk-yfirlit og landsbyggðaryfirlit), `map-links` (Borgarkort), `landsbyggd`, `landid-yfirlit`).
- `tools/athuga-gogn.py` – athugar `data/baeir*.js` og myndamöppurnar. VILLA þarf að laga, ATH eru ábendingar.

## Tveir aðskildir hlutar

- **Reykjavík** (`RvkBujardir.html`, `RvkTomthus.html`, `Borgarkort.html`, `Tomthus/*.html`): handskrifaðar HTML-síður, ekki gagnadrifnar. Nýtt tómthús = ný `T-<nafn>.html` síða og tenglar á hana í yfirlitssíðunum/kortinu.
- **Landsbyggðin** (`LandidBujardir.html`, `LandidYfirlit.html`): gagnadrifið úr `data/baeir.js`. Hleðsluröð skripta skiptir máli: `data/baeir.js` → `js/baeir-gogn.js` (staðfestir færslur og býr til `window.BaeirGogn`, myndaslóð = `Myndir/Baeir/<id>/<src>`) → `js/landsbyggd.js` eða `js/landid-yfirlit.js`. Færsla getur tengst Rvk-síðu með `sida`.
- Vefurinn verður að virka þegar síður eru opnaðar beint af diski (`file://`). Þess vegna eru gögnin `.js` en ekki `.json`; ekki nota `fetch()` eða ES-module (`import`). Leaflet er geymt staðbundið í `js/vendor/`, ekki af CDN.
- Slóðir á kortið: `LandidBujardir.html#<id>` opnar bæ og `?kort=topo|loftmynd` velur kortagerð. Breytt `id` brýtur eldri tengla.
- Snið gagna og reitir: sjá `data/LEIDBEININGAR.md`. Ef reit er bætt við þarf að uppfæra saman: `FARM_KEYS`/`IMG_KEYS` í `tools/athuga-gogn.py`, `FARM_ORDER` í `js/ritill.js`, `item`-hlutinn í `js/baeir-gogn.js` (hann afritar aðeins þá reiti sem eru taldir þar upp) og `LEIDBEININGAR.md`.
- Valmyndin (`<header class="topbar">` með `<div class="menu">`) er handafrituð í hverja HTML-síðu, líka í `Tomthus/` (með `../`-slóðum). Breyting á valmyndinni þarf að fara í allar síðurnar.

## Keyrsla athugunar

`python` á PATH er aðeins flýtileið í Microsoft Store og virkar ekki. Notaðu:

```
"C:\Program Files\Python\python.exe" tools/athuga-gogn.py
```

Keyra skipanir beint úr verkefnismöppunni, án `cd ... &&` fremst, svo þær passi við leyfislistann í `.claude/settings.local.json`.

Eftir breytingu á JS-skrá: `node --check js/<skrá>.js` (athugar aðeins málfræði).

Athugunin skilar exit-kóða 1 ef VILLA finnst. Engin byggingarskref, lint eða prófanir eru til; til að skoða breytingu er síðan opnuð í vafra.
