# Torfbæir um allt land – leiðbeiningar um gögnin

## Hvar er hvað

| Hvað | Hvar |
|---|---|
| Listi yfir alla bæi (ein færsla á bæ) | `data/baeir.js` |
| Myndir hvers bæjar | `Myndir/Baeir/<id>/` – t.d. `Myndir/Baeir/keldur/keldur-1.jpg` |
| Kortið | `LandidBujardir.html` (+ `css/landsbyggd.css`, `js/landsbyggd.js`) |
| Stafrófsyfirlit | `LandidYfirlit.html` (+ `css/landid-yfirlit.css`, `js/landid-yfirlit.js`) |
| Sameiginlegur gagnalestur (kortið og yfirlitið lesa sömu gögn í gegnum hann) | `js/baeir-gogn.js` |
| Athugun á gögnunum | `tools/athuga-gogn.py` |

Gagnaskráin er `.js` skrá (ekki `.json`) til þess að kortið virki líka þegar þú opnar
`LandidBujardir.html` með tvísmelli á tölvunni þinni. Vafrar leyfa ekki að lesa `.json` skrár þannig.
Innihaldið er listi af færslum. Ekki breyta fyrstu línunum (sem byrja á `//` og `window.`)
eða síðustu línunni (`]);`).

**Snið skráarinnar:** Lyklarnir mega vera með gæsalöppum (`"nafn": "Keldur"`) eða án (`nafn: "Keldur"`), og aukakomma á eftir síðasta atriði er leyfð. VS Code breytir þessu oft sjálfkrafa þegar þú vistar, og það skemmir ekkert: vafrinn og athugunarforritið skilja bæði sniðin. Sniðmátið hér að neðan er skrifað með gæsalöppum en má vera án þeirra.

## Að bæta við bæ

**Einfaldast:** opnaðu `ritill.html` (tannhjólið neðst á Um vefinn) í Edge eða Chrome. Þar er listi yfir bæi, hægt að breyta þeim og skrá nýjan bæ, og ritillinn skrifar í `data/baeir.js`. Settu myndirnar fyrst í `Myndir/Baeir/<id>/`; þá velurðu þær úr lista í ritlinum. Skrefin hér að neðan lýsa því að gera þetta handvirkt.

**1. Veldu auðkenni (`id`).** Nafn bæjarins með lágstöfum, án íslenskra stafa og án bila:
Glaumbær → `glaumbaer`, Hof á Skaga → `hof-a-skaga`.
Stafir: á→a, é→e, í→i, ó→o, ú→u, ý→y, þ→th, ð→d, æ→ae, ö→o.

**2. Settu myndirnar í sína möppu.** Búðu til `Myndir/Baeir/<id>/` og nefndu myndirnar
`<id>-1.jpg`, `<id>-2.jpg` o.s.frv. (lágstafir, endingin `.jpg`).
Lengri hlið myndar á að vera mest 1600 px og skráin helst undir 250–400 KB.
Sendu mér möppuna og ég minnka myndirnar í lotu.

**3. Finndu hnitin.** Í Google Maps: hægri-smelltu á bæjarstæðið og smelltu á fyrstu línuna í glugganum
(t.d. `65.6038, -19.5087`). Þá afritast hnitin. Fyrri talan er `lat`, sú seinni `lng`.
Tugabrot eru skrifuð með punkti (65.6038), ekki kommu.

**4. Bættu færslu við `data/baeir.js`.** Afritaðu sniðmátið hér að neðan, límdu það á undan síðustu línunni `]);`
og fylltu út. Komma á að vera á milli færslna (og á milli mynda).

**5. Opnaðu `LandidBujardir.html` með tvísmelli** og athugaðu að bærinn birtist á kortinu.
Hann birtist sjálfkrafa líka í stafrófsyfirlitinu (`LandidYfirlit.html`). Þú þarft ekki að gera neitt fleira.

## Sniðmát

```js
  {
    "id": "",
    "nafn": "",
    "stadsetning": "",
    "lat": 0,
    "lng": 0,
    "lysing": "",
    "myndir": [
      { "src": "", "texti": "" }
    ]
  },
```

Fleiri myndir: bættu við línu `{ "src": "...", "texti": "..." }` með kommu á milli.

## Reitirnir

| Reitur | Skylda | Lýsing |
|---|---|---|
| `id` | já | Auðkenni, sjá að ofan. Einstakt. Notað í slóð bæjarins (`LandidBujardir.html#keldur`) og myndamöppunni. |
| `nafn` | já | Nafn bæjarins eins og það á að birtast. |
| `stadsetning` | nei | Frjáls texti um staðsetningu, t.d. `"Austurdalur í Skagafirði"` eða `"Mývatnssveit"`. Birtist undir nafninu og er hægt að leita að. Skrifaðu hvað sem hentar. |
| `lat`, `lng` | já | Hnit (tölur, án gæsalappa). |
| `lysing` | nei | Stuttur texti um bæinn sjálfan. Má sleppa. |
| `sida` | nei | Slóð á ítarlegri síðu, t.d. `"Tomthus/T-Hali.html"`, eða ytri vefslóð sem byrjar á `https://` (eða `http://`). Þá birtist hlekkurinn „Lesa meira“ í spjaldinu. |
| `myndir` | já | Listi af myndum. Má vera tómur `[]` meðan myndir vantar. |
| `src` | já | Skráarnafn myndar, t.d. `"keldur-1.jpg"`. Mappan ræðst af `id`. |
| `texti` | já | Texti við myndina. Má vera tómur `""`. |
| `heimild` | nei | Ljósmyndari eða uppruni myndar, t.d. `"Ljósmynd: Jón Jónsson"`. |

Reiturinn `landshluti` er ekki notaður á kortinu í bili. Athugunarforritið tekur við honum ef hann er í færslu
(leyfileg gildi: Höfuðborgarsvæðið, Suðurnes, Vesturland, Vestfirðir, Norðurland vestra, Norðurland eystra, Austurland, Suðurland),
en hann þarf ekki að vera með.

## Algeng mistök

- **Komma vantar** milli færslna, milli reita eða milli mynda. VS Code undirstrikar slíkt með rauðu. (Aukakomma á eftir *síðasta* atriðinu er í lagi.)
- **Gæsalappir (`"`) inni í texta** brjóta skrána. Notaðu „svona“ gæsalappir í textanum.
- **Hástafir eða íslenskir stafir í skráarnöfnum.** Vefurinn greinir á milli `Keldur-1.jpg` og `keldur-1.jpg`.
- **Skráarending sem passar ekki:** `laufas-1.png` er ekki `laufas-1.jpg`.
- **Víxluð hnit.** `lat` á að vera um 63–67 og `lng` um -25 til -13.

## Athugun áður en þetta fer á vefinn

Úr verkefnismöppunni (þarf Python): `python tools/athuga-gogn.py`
Hún bendir á villur (kommur, myndir sem vantar, hástafi, hnit utan Íslands) og á myndir sem eru of stórar eða ónotaðar.
Annars máttu bara láta Claude athuga skrána.

Ráð í VS Code: `Shift+Alt+F` lagar inndrátt.

## Stafrófsyfirlitið

`LandidYfirlit.html` les sömu gagnaskrá og kortið og raðar bæjunum í íslenska stafrófsröð (A, Á, B, D, Ð, E, É ... Þ, Æ, Ö), með staðsetningu undir nafni. Efst er leit (finnur líka á staðsetningu og þolir að skrifað sé án íslenskra stafa) og stafavísir sem stekkur á staf. Smellur á bæ opnar kortið með bænum opnum. Valrofinn „Kort / Stafrófsyfirlit“ efst á báðum síðum skiptir á milli.

## Kortagerð

Í stikunni fyrir ofan kortið er val á kortagerð: **Landslag** og **Loftmynd**. Heimildalínan undir kortinu breytist með valinu.
Landslag er sjálfgefið. Hægt er að opna kortið með `?kort=topo` eða `?kort=loftmynd` aftan við slóðina.

Til að **breyta sjálfgefnu korti**: breyttu `var DEFAULT_PROVIDER = "topo";` í `js/landsbyggd.js`.
Til að **fjarlægja kortagerð úr valinu**: eyddu henni úr `PROVIDERS` í sömu skrá.
Til að **bæta við kortagerð**: afritaðu einn lið í `PROVIDERS` og breyttu nafni, flísaslóð og heimildartexta.

Ekki nota `tile.openstreetmap.org` (hann lokar á síður sem eru opnaðar með tvísmelli og sýnir „403 Access blocked“) né CARTO (krefst API-lykils).

## Þegar bæirnir verða mjög margir

Skráin ræður við mörghundruð bæi (400 bæir hlaðast á innan við sekúndu). Ef hún verður óþægileg í meðförum
má skipta henni í fleiri skrár, t.d. `data/baeir-sudurland.js`, `data/baeir-austurland.js` o.s.frv.
Hver skrá hefur sömu umbúðir. Þá þarf aðeins að bæta `<script src="data/baeir-....js"></script>` bæði í `LandidBujardir.html` og `LandidYfirlit.html` (á undan línunni með `js/baeir-gogn.js`).
