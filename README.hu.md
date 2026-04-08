# GreenZenMonk portfólióoldal

English version: [README.md](README.md)

Ez a repository a kétnyelvű GreenZenMonk portfólió GitHub Pages publikációs célrepoja.
Tartalmazza az élesben kiszolgált statikus site kimenetet, valamint azt a prototípus munkaterületet is, ahol a portfólióverziók fejlesztése, összehasonlítása és exportja történik.

Élő oldal:

- Magyar: `https://green-zen-monk.github.io/`
- Angol: `https://green-zen-monk.github.io/en/`

## Áttekintés

A repository két fő szerepet lát el:

- a `site/` tartalmazza a publikált GitHub Pages kimenetet
- a `prototypes/` tartalmazza a helyi fejlesztéshez, verzió-összehasonlításhoz, asset-előkészítéshez és exporthoz használt forrásoldali munkaterületet

A publikált portfólió kétnyelvű, jelenleg magyar és angol oldalakkal.

## Mappaszerkezet

```text
site/                         Publikált GitHub Pages kimenet
  index.html                  Magyar nyitóoldal
  en/                         Angol belépési pont
  assets/                     Buildelt frontend assetek
  favicon/                    Közös favicon csomag

prototypes/                   Forrásoldali munkaterület a portfólió fejlesztéséhez
  README.md                   Angol prototípus dokumentáció
  README.hu.md                Magyar prototípus dokumentáció
  package.json                Helyi fejlesztési belépési pont
  docs/                       Közös tartalmi és vizuális dokumentáció
  prototype/                  Prototípus-választó és verzióimplementációk
  scripts/                    Asset- és helyi dev automatizáció

.github/workflows/
  deploy-pages.yml            Manuális GitHub Pages export és deploy workflow

CONTRIBUTING.md               Commit message és contribution szabályok
```

## Helyi fejlesztés

Fejlesztéshez a `prototypes/` munkaterületet használd.

```bash
cd prototypes
npm install
npm run dev
```

Ez indítja a közös helyi workflow-t a prototípus-választóhoz és az elérhető portfólióvariánsokhoz.

Fontos megjegyzések:

- a helyi fejlesztési parancsok a `prototypes/` könyvtárból futnak, nem a repo gyökeréből
- az asset-előkészítést a `prototypes/package.json` scriptjei kezelik
- a generált `site/` kimenet publikációs artefakt, nem ez az elsődleges szerkesztési felület

Részletesebb, prototípus-specifikus leírások:

- [prototypes/README.md](prototypes/README.md)
- [prototypes/README.hu.md](prototypes/README.hu.md)

## Publikálás

A GitHub Pages deploy a `.github/workflows/deploy-pages.yml` workflow-ban van definiálva.

A jelenlegi publikálási folyamat:

1. A workflow manuálisan indul egy forrás repository-val és egy verzióazonosítóval.
2. A workflow checkoutolja a privát prototípus forrásrepo-t.
3. Telepíti a forrásoldali workspace függőségeit.
4. A kiválasztott verziót exportálja a helyi `site/` könyvtárba.
5. Az exportált `site/` könyvtárat feltölti és deployolja GitHub Pages-re.

Ez azt jelenti, hogy a gyökér repository a publikus Pages célrepo szerepét tölti be, miközben a prototípus munkaterület és az exportfolyamat adja a forrásoldali tartalmat és buildlogikát.

## Dokumentáció

Fontos belépési pontok:

- `CONTRIBUTING.md` a repository-specifikus contribution és Conventional Commit szabályokhoz
- `prototypes/README.md` az angol prototípus dokumentációhoz
- `prototypes/README.hu.md` a magyar prototípus dokumentációhoz
- `prototypes/docs/versions/manifest.json` a kanonikus prototípus-verzió metaadatokhoz
- `prototypes/docs/wireframe.md` a közös szerkezeti és tartalmi szabályokhoz

## Megjegyzések

- Ez a README nem változtat kódot, API-t vagy workflow-viselkedést; a jelenlegi repository-felépítést dokumentálja.
- A gyökér README célja vegyes: először gyors projektkontextust ad, utána fejlesztői belépési pontot.
