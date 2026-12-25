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
- Textar á vefnum eru á íslensku. Ekki umorða texta nema ég biðji um það.

## Uppbygging

**Síður í rótinni**
- `index.html` – forsíða; `um-vefinn.html` – um vefinn; `BlankPage.html` – „Efni í vinnslu“.
- `RvkBujardir.html`, `RvkTomthus.html` – bújarðir og tómthús í Reykjavík; `Borgarkort.html` – kort af Reykjavík (`js/map-links.js`).
- `LandidBujardir.html` – Leaflet-kort af bæjum á landsbyggðinni; `LandidYfirlit.html` – stafrófsyfirlit sömu bæja.
- `pdf-viewer.html` – birtir manntöl (PDF).
- `ritill.html` (+ `js/ritill.js`, `css/ritill.css`) – ritill fyrir `data/baeir.js`, aðeins til staðbundinnar notkunar. Tannhjól neðst á `um-vefinn.html` vísar á hann og sést aðeins á `file://`/localhost. Notar File System Access (Edge/Chrome): les skrána með því að keyra hana með gervi-`window`, og skrifar hana alla upp á nýtt (athugasemdalínur efst haldast). Myndir eru aðeins valdar úr því sem er í `Myndir/Baeir/<id>/`; ritillinn eyðir aldrei né endurnefnir skrám. Ef reit er bætt við gögnin þarf `FARM_ORDER` í `js/ritill.js` líka að fá hann.

**Möppur**
- `Tomthus/` – ein síða á hvert tómthús í Reykjavík (`T-<nafn>.html`), nota `../js/pdf-popup.js`.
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
- Snið gagna og reitir: sjá `data/LEIDBEININGAR.md`. Ef reit er bætt við þarf að uppfæra `FARM_KEYS`/`IMG_KEYS` í `tools/athuga-gogn.py`, `js/baeir-gogn.js` og `LEIDBEININGAR.md` saman.

## Keyrsla athugunar

`python` á PATH er aðeins flýtileið í Microsoft Store og virkar ekki. Notaðu:

```
"C:\Program Files\Python\python.exe" tools/athuga-gogn.py
```

Skilar exit-kóða 1 ef VILLA finnst. Engin byggingarskref, lint eða prófanir eru til; til að skoða breytingu er síðan opnuð í vafra.
