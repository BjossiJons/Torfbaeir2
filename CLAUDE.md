# Torfbæir á Íslandi – leiðbeiningar fyrir Claude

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

**Möppur**
- `Tomthus/` – ein síða á hvert tómthús í Reykjavík (`T-<nafn>.html`), nota `../js/pdf-popup.js`.
- `Ibuar/` – manntöl á PDF-sniði (`Manntal-<nafn>.pdf`).
- `data/` – `baeir.js` er gagnaskrá landsbyggðarbæja (listi í `window.BAEIR = (window.BAEIR || []).concat([ ... ]);`). `OLD-baeir.js` er eldri útgáfa. `LEIDBEININGAR.md` lýsir sniði gagnanna.
- `Myndir/` – myndir; `Myndir/Baeir/<id>/` geymir myndir hvers bæjar (`id` úr `baeir.js`).
- `js/` – `baeir-gogn.js` (sameiginlegur gagnalestur), `landsbyggd.js` (kortið), `landid-yfirlit.js` (yfirlitið), `map-links.js`, `pdf-popup.js`; `vendor/` geymir Leaflet og markercluster.
- `css/` – `main.css` (sameiginlegt) og sérstök stílblöð fyrir hverja síðutegund (`home`, `farm-page`, `about-page`, `landsbyggd`, `landid-yfirlit`).
- `tools/athuga-gogn.py` – athugar `data/baeir*.js` og myndamöppurnar. VILLA þarf að laga, ATH eru ábendingar.

## Keyrsla athugunar

`python` á PATH er aðeins flýtileið í Microsoft Store og virkar ekki. Notaðu:

```
"C:\Program Files\Python\python.exe" tools/athuga-gogn.py
```
