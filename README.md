# Lumang Sine

Libreng streaming web app ng mga klasikong pelikulang Tagalog (1946–1975) na public domain na sa Pilipinas. Ang mga video ay galing sa Internet Archive (archive.org). Walang sariling server o database na kailangan.

## Mga file
- `index.html`, `style.css`, `app.js`: ang app
- `data/pelikula.json`: ang listahan ng mga pelikula
- `tools/build_list.py`: gumagawa ulit ng listahan mula sa Internet Archive
- `config.js`: dito ilalagay ang AdSense publisher ID at ad slot IDs
- `ads.txt`: palitan ang `pub-0000000000000000` ng sarili mong publisher ID

## Paano i-online (libre)
1. Gumawa ng GitHub repo at i-upload ang lahat ng file sa folder na ito.
2. Sa repo: Settings > Pages > Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. Puwede ring gamitin ang Netlify o Cloudflare Pages (i-drag lang ang folder).
4. Para sa AdSense, mas mabuti ang sariling domain (hal. lumangsine.com) na nakakonekta sa hosting.

## Paano ilagay ang AdSense
1. Pumunta sa adsense.google.com, mag-sign in, at idagdag ang site/domain mo.
2. Kopyahin ang publisher ID (`ca-pub-...`) at ilagay sa `ADSENSE_CLIENT` sa `config.js`.
3. Gumawa ng Display ad unit at ilagay ang slot ID sa `ADSENSE_SLOTS`.
4. Palitan ang ID sa `ads.txt` (ang `pub-...` na walang `ca-`).
5. Hintaying i-approve ng Google ang site. Hindi lalabas ang ads hangga't hindi approved.

Paalala: maaaring tanggihan ng AdSense ang site na puro embed lang ng ibang site ("low-value content"). Makakatulong kung may sarili kang nilalaman, gaya ng maikling review o kasaysayan ng bawat pelikula.

## Bakit public domain ang mga ito
Sa Intellectual Property Code ng Pilipinas (RA 8293, Sec. 214), 50 taon mula sa pagkakalabas ang proteksyon ng pelikula, at nagsisimula ang bilang sa Enero 1 ng sumunod na taon (Sec. 215). Kaya mula Enero 1, 2026, public domain na sa Pilipinas ang mga pelikulang inilabas noong 1975 pababa. Tagalog na pelikula lang na 1975 pababa ang nasa listahan.

Paalala:
- Maaaring iba ang batas sa ibang bansa, kaya posibleng may copyright pa ang ilan sa US.
- May ilang kopya na "restored" ng ibang kompanya, at maaari nilang i-claim ang restoration.
- Kapag may nagreklamo tungkol sa isang pelikula, tanggalin ito sa `data/pelikula.json`.

## Pag-update ng listahan
Para isama ang mga bagong upload sa Internet Archive, patakbuhin `python3 tools/build_list.py`. Simula Enero 1, 2027, puwede nang gawing 1976 ang `LAST_YEAR` sa file na iyon.

## Sarili mong video at YouTube
Buksan ang `config.js` at punan ang `EXTRA_ROWS`:
- Sariling video: ilagay ang `.mp4` sa folder na `videos/`, tapos idagdag ang `{ title, year, desc, video: "videos/file.mp4", poster: "videos/file.jpg" }`.
- YouTube: idagdag ang `{ title, desc, youtube: "11-character ID" }`. Gamitin lang ang sarili mong upload o opisyal na upload ng may-ari.
Lalabas lang ang row kapag may laman na. Paalala: may limit ang GitHub Pages (100 MB bawat file), kaya para sa mahahabang video mas mabuting i-upload sa YouTube o Internet Archive.

## Sariling .com domain
1. Bumili ng domain sa Cloudflare Registrar, Porkbun o Namecheap (mga $10–15 kada taon). Kailangan ng sarili mong account at bayad.
2. Sa GitHub: Settings > Pages > Custom domain, ilagay ang domain mo (hal. `lumangsine.com`) at i-check ang "Enforce HTTPS".
3. Sa binilhan ng domain, magdagdag ng DNS records:
   - `A` record sa `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `CNAME` record sa `www`: `USERNAME.github.io`
4. Maghintay ng ilang oras hanggang gumana.
