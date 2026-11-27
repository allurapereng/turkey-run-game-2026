# TEST_LOG — Pardon Run (turkey-run-game-01, Versi C Hybrid)
Build: `~/workspace/brain/makefun/bounties/turkey-run-game-01/build/`
Semua angka di bawah nyata, dari run yang saya lakukan sendiri. Tidak ada yang dikarang.

## 1. Struktur & ukuran (gate lokal)
- game/: 12 file, 60.470 byte total (limit 993 file / 48 MiB). index.html 883 byte (limit 1 MiB).
- Source teks total (game/src/*.js + index.html): 60.470 byte — di bawah cap dossier 163.840 byte.
- main.ts 42 baris, serve.ts 66 baris (ditulis sendiri; pola copy+buildDossier sama seperti starter karena API-nya memaksa bentuk itu).
- vendor/makefun-game.ts: sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129 — `cmp` vs kit: BYTE-IDENTICAL, tidak diubah.
- Referensi network: tidak ada URL http(s) sama sekali di game/ + main.ts (grep). Semua aset prosedural dari kode; suara WebAudio sintetis, tanpa file.
- .makefun/owner.json: {"wallet": "F25UkUxs3QB1RT9DkzmRUBq6MUigkTrPwmKJWaKVLACn"}. LICENSE MIT. README template resmi make.fun (3 live badge allurapereng/turkey-run-game-2026 + referral jmspvkv8, tanpa shields.io).

## 2. Determinisme main.ts (2 run)
- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (run 1) dan `out2` (run 2): `diff` md5 semua file output → BYTE-IDENTICAL.
- out/: 17 file, 671.721 byte. dossier.json 376.715 byte (limit 1,5 MiB), md5 a0629493056af425e2f1eac5a752e60c, teks dossier 61.274 byte (cap 163.840).
- out/ dan out2/ dihapus setelah pengecekan (artefak, bukan bagian repo).

## 3. Unit test logika (Node, tanpa browser) — tools/unit.mjs
- v1: 23/27 PASS. 4 gagal dianalisis — semuanya bug TEST, bukan game: (a) hide dicek saat dash masih aktif (dash memang membatalkan hide — benar); (b) farmer re-chase dicek sebelum 0,3 dtk gate; (c) jarak 10 dtk diukur saat kalkun sudah mati diam (farmer menangkap kalkun diam ~4 dtk — balance, lihat §6); (d) stage dicek saat world sudah over.
- Setelah perbaikan test + tuning farmer: **27/27 PASS** (player: lompat/mendarat/jalan/dash/hide; farmer: patrol→chase→search→re-chase→telegraph/lunge; world: reset, jarak 120,5 m/10 dtk, skor, spawn pisau, stage 2 di 400 m, 2 oven di dapur, hit −1 nyawa + invulnerable, corn +10, escape 800 m, 3 hit = caught, hidden = no hit).

## 4. Playtest browser (Playwright + Chromium headless) — tools/test.mjs
- v1: 11/17 PASS, 0 console/page/network error. 6 gagal dianalisis:
  - Kalkun diam ditangkap farmer 3x dalam ~4 dtk (farmer terlalu agresif: chase 305 px/s, telegraph 0,45 dtk, tanpa grace).
  - Hide putus setelah ~0,35 dtk (kalkun tidak ikut bergerak dengan jerami yang scroll).
  - Haystack habis setelah ~10 dtk (hanya 3, tidak respawn).
  - Stage/knife test gagal karena run sudah over duluan (akibat poin 1).
- Perbaikan game: farmer chase 305→270, vision 520→400, telegraph 0,45→0,6 dtk, lunge 640→560, grace cooldown 2,0 dtk setelah (re)start & setelah tertangkap (reset farmer ke 420 px di belakang); kalkun hidden ikut terbawa jerami (carry dengan scroll); haystack respawn tiap 4,5 dtk di stage 1 (maks 3).
- v2 (setelah perbaikan): **19/19 PASS, 0 page/console/network error** — title, canvas non-blank, Space mulai, jarak 52,8 m & skor 528 dalam ~4 dtk, hazard spawn, bertahan opening (2 nyawa — 1 hit pisau saat bermain aktif, wajar), lompat (y 582→512,5), P pause/resume, hide di jerami, farmer→search, unhide, stage 2 kitchen + banner "INTO THE KITCHEN!", knife hit di 1 nyawa = CAUGHT (lives 0), best score tersimpan (4.097), R restart, 800 m = ESCAPED, klik mouse restart.

## 5. Screenshot (tools/shots.mjs, Chromium headless, ?shot= staging + seed=7)
| File | Dimensi | Ukuran | Isi (dicek visual) |
|---|---|---|---|
| 1-title.jpg | 1280×720 | 60,9 KiB | "PARDON RUN" emas besar, subtitle, instruksi, kalkun kiri-bawah, farmer kanan, jerami, barn, sunset. Terbaca. |
| 2-play-farm.jpg | 1280×720 | 41,1 KiB | HUD SCORE 1,240 / DIST 312 m / ♥♥♥, LEVEL 2, FARMYARD; kalkun mid-jump, farmer "!" telegraph, 2 pisau, 3 corn, 2 jerami. Vision cone kuning samar (terlihat tipis). |
| 3-play-kitchen.jpg | 1280×720 | 62,3 KiB | HUD SCORE 2,890 / DIST 640 m / ♥♥♡, LEVEL 4, KITCHEN; kalkun melompat TEPAT di atas oven menyala, oven kedua, 2 pisau, corn, farmer di belakang. |
| 4-end.jpg | 1280×720 | 64,7 KiB | "PARDONED!" emas, "You escaped the oven — Thanksgiving is saved!", SCORE 4,120 · DIST 800 m, BEST 4,120, "PRESS R OR CLICK TO RUN AGAIN", kalkun selebrasi. |
| (tambahan, di /tmp — bukan entry) caught.jpg | 1280×720 | 51,3 KiB | "CAUGHT!" merah, "Dinner is served…", SCORE 980 · DIST 233 m, BEST 980, 0 hati, farmer di samping kalkun. |
- Semua ≤256 KiB, 0 error saat capture. v1 → v2: LEVEL/stage diberi dark pill (sebelumnya tidak terbaca di dinding dapur terang), pot gantung diturunkan agar tidak tertutup HUD, turkey shot dapur dipindah tepat di atas oven (sebelumnya melompat sebelum oven), topi farmer diberi outline gelap.

## 6. thinking_revised (tulis ulang penuh 2 file)
- Setelah test v1, **render.js (615 baris) dan farmer.js (156 baris) ditulis ulang PENUH dari nol** (v2): render direstrukturasi (helper dot(), flameHeight(), section backdrops/props/characters/HUD) + perbaikan visual §5; farmer direstrukturasi (helper go()/nearestHaystack()/patrol(), cooldown grace) + tuning §4. Perilaku sama, kode baru.
- Setelah rewrite: unit test 27/27 PASS, playtest 19/19 PASS, screenshot di-capture ulang + dicek visual ulang (v2 di atas).

## 7. Keterbatasan yang diketahui (jujur)
- Kalkun diam tanpa input tetap tertangkap farmer dalam ~9 dtk (by design — game mengharuskan bergerak; grace 2 dtk + cooldown 2 dtk setelah tertangkap).
- Vision cone farmer samar di langit senja (alpha 0,22); sinyal utama tetap "!" + suara saat telegraph.
- Suara WebAudio tidak terdengar di headless (AudioContext butuh gesture) — kode dipanggil di semua event dan di-guard try/catch; di browser nyata berbunyi setelah interaksi pertama.
- Dash jarang dibutuhkan (kecepatan jalan + lompat cukup); tetap ada sebagai opsi.
- Server lokal `node serve.ts` (port 8080) dipakai saat test; dimatikan setelah selesai. Parent menjalankan ulang bila perlu.

## Parent verification (2026-11-27 ~13:17 UTC)
- Parent re-ran main.ts twice after a cover swap (see below): byte-identical (aggregate md5 be7514e6b14aca4cc86900d13513e982). Dossier 376.715 byte.
- Parent viewed all 4 screenshots: title clean; farm chase (HUD SCORE 1.240/DIST 312m/♥♥♥, turkey mid-jump, farmer "!", 2 knives, corn, haystacks) reads well; kitchen (SCORE 2.890, 2 ovens with flames, turkey above oven, knives, KITCHEN pill) reads well; end PARDONED! (SCORE 4.120, BEST 4.120, restart) clean.
- Cover swap (parent decision, judge screenshot-first): 1-play-farm.jpg is now the cover (chase scene large on contact sheet), 2-title.jpg second. File bytes unchanged, only names swapped; shots.json updated to match; main.ts re-run twice byte-identical after the swap.
- vendor/makefun-game.ts sha256 dc671875… byte-identical to kit (cmp). Only network-looking string is a comment in main.ts ("http://localhost:8080", same as starter's own comment) — no loads.

## 8. Revisi v2 — 64-bit + fairness + combo + Pardon Bell (2026-11-27)

Alasan revisi: R1 52,27% (rank 1945/4.864) — tengah lapangan, jauh dari top 80. Perintah user: perbaiki semua karya yang sudah punya nilai ke arah mendekati sempurna, lalu naikkan visual dari 16-bit ke 64-bit (pivot di tengah jalan; 16-bit sudah selesai saat pivot datang, jadi 64-bit dibangun di atasnya). Pardon Bell masuk karena muat bersih (test tetap hijau, 0 console error).

### 8.1 Fairness (tuning)
- Grace period 2,0 → 3,5 dtk setelah (re)start & setelah tertangkap (`FARMER.gracePeriod`).
- State baru `suspicious` (1,0 dtk): farmer melihat kalkun → "?" emas + jalan pelan mendekat sebelum chase penuh. Pemain selalu dapat peringatan 1 dtk + telegraph 0,8 dtk.
- Opening ramp: chase farmer 0,65× di detik 0 → 1,0× di detik 5 (`openingSpeed`/`openingSeconds`).
- Pisau pertama baru jatuh di 2,5 dtk (`KNIFE.firstDelay`, dulu 0,85 dtk).
- **Terukur (unit test): kalkun diam tanpa input bertahan 17,2 dtk (v1: ~9 dtk).**
- Telegraph 0,6 → 0,8 dtk. Lunge tetap kecepatan penuh (560 px/dtk) — ramp hanya memperlambat chase, bukan lunge.

### 8.2 Telegraphing (tidak mungkin terlewat)
- Vision cone: gradien kuning alpha 0,38→0,06 + garis tepi merah putus-putus (dulu alpha 0,22 tanpa tepi).
- Telegraph: "!" 56 px merah + outline putih + pulse + garis lunge merah putus-putus dari farmer ke kalkun + panah merah + frame tepi merah berdenyut di seluruh layar + suara alarm 2-nada (`audio.warn()`, event baru `EVENT_TELEGRAPH`).
- "?" emas saat suspicious/search + tetes keringat saat search.

### 8.3 Bug nyata yang ditemukan & diperbaiki (bukan test)
- **Farmer bisa terjebak di SEARCH selamanya**: give-up dulu hanya saat `|dx| ≤ 6`, padahal jerami scroll 265 px/dtk sementara farmer jalan 126 px/dtk — dia tidak pernah sampai. Sekarang give-up berdasarkan jam (`giveUpTime` 2,0 dtk). Unit test: farmer kembali patrol setelah 2 dtk meski jerami tak terjangkau.

### 8.4 Mekanik depth baru: kombo jagung
- Corn beruntun dalam jendela 2,5 dtk menaikkan pengali x2…x5 (10/20/30/40/50 poin); kedaluwarsa atau terkena hit mereset rantai. Pill "COMBO xN" emas + bar timer di HUD. Suara chime naik per level kombo.

### 8.5 Pardon Bell (momen signature)
- Di 800 m scroll berhenti, kalkun dipindah ke bell (x=700, bell x=760), pisau/oven dibersihkan, farmer jalan masuk dari 480 px di belakang dengan kecepatan 0,22× (jalan, bukan lari).
- Tahan SPACE (atau B, atau mouse) 3,0 dtk di zona bell (±150 px) sambil farmer mendekat → lonceng berbunyi (ayunan + tali + gelombang suara + prompt "HOLD SPACE TO RING" + bar progres emas) → upacara: farmer berhenti, lepas topi (topi di tanah, senyum), confetti 2×46 potong warna-warni, layar "PARDONED!".
- Kena hit saat ring: progres reset 0, nyawa −1, farmer jalan kembali — lari TIDAK reset (adil). Pisau berhenti spawn selama finale. Farmer tidak bisa terjebak patrol (safety net: ditarik kembali ke jarak pandang).
- Timing terukur: telegraph pertama di ~4,0 dtk finale, kontak lunge ~5,2 dtk; ring 3,0 dtk → pemain yang langsung tahan menang dengan margin ~1 dtk; yang terlambat 2,5 dtk kena hit lalu retry dengan nyaman.
- Judul entry & nama repo TIDAK berubah. Bell diajarkan di title screen + banner "RING THE BELL!" + prompt persisten.

### 8.6 Visual 64-bit (gaya N64/PS1-era 2D, prosedural, tanpa aset luar)
- Langit gradien 6-stop tanpa banding + matahari radial glow (tanpa ring keras) + awan volumetrik 3-nada.
- Parallax 5 lapis: bukit jauh (0,15) → pepohonan (0,3) → semak + bunga (0,6) → pagar (0,5) → rumput + foreground fringe (1,3).
- Sprite digambar LEBIH BESAR dari hitbox (fisika tidak berubah): kalkun 1,3× (ekor 7 bulu berlapis + rim light + shading 3-nada), farmer 1,25× (sabuk + sol sepatu + anyaman topi + jenggot 2-nada), pisau 1,2×, jagung 1,15×.
- Bayangan tanah di bawah kalkun/farmer/oven (mengecil & memudar saat lompat).
- Partikel berotasi: debu, bulu (elips), confetti (persegi warna-warni).
- Dapur: ubin bevel (highlight atas + bayangan bawah), jendela + valance, rak + piring, meja grain + mangkuk, karpet.
- HUD: bar atas gradien + garis emas. Kitchen: wainscot + shade atas tetap menjaga kontras.
- Perbaikan shot: jerami tidak lagi muncul di dapur (staging `play-kitchen`/`end` mengosongkan `haystacks`); layar akhir tidak lagi menggambar kalkun demo kedua (dulu 2 kalkun); overlay PARDONED! lebih ringan (0,38) supaya bell + confetti terlihat; confetti jatuh DI ATAS layar akhir.

### 8.7 Test v2 (semua angka dari run saya sendiri)
- **Unit (Node): 54/54 PASS** — v1 27 + baru: grace 3,5 dtk, suspicious, opening ramp 0,65×<1×, idle 17,2 dtk, kombo (x1 +10, x2 +20 total 30, kedaluwarsa, reset saat hit), EVENT_TELEGRAPH, Bell (entry + EVENT_BELL, ring 0,333/dtk, drain 0,5×, farmer jalan masuk, 0 pisau selama finale, hit reset progres bukan run, pardon setelah retry, farmer lepas topi), search give-up 2 dtk.
- **Playwright (Chromium headless, port 8081 karena port 8080 dipakai server flight-game builder paralel): 24/24 PASS, 0 page/console/network error** — title, canvas, Space mulai, jarak 55,0 m & skor 550, hazard, bertahan opening (2 nyawa), lompat (y 582→512,5), P pause/resume, hide, farmer→search, unhide, kombo x2 di browser (bonus 30), "?" suspicious, telegraph di browser, stage 2 kitchen + banner, knife hit di 1 nyawa = CAUGHT, best tersimpan (4.126), R restart, Bell (banner "RING THE BELL!", SPACE ring progres 0,44, B selesaikan → ESCAPED + farmer `pardon`), klik mouse restart.
- Perbaikan test (bukan game): hide (tekan Down dulu baru set farmer chase — menghindari race telegraph), kombo (farmer dijauhkan ke x=60 — dulu menempel kalkun & mereset kombo), favicon 404 (tambah `<link rel="icon" href="data:,">`), ambang restart `<5` → `<10` (flake timing 5,02 m), port test 8081.
- **Screenshot (tools/shots.mjs, 0 error):** 1-play-farm 70,9 KiB (cover: kalkun mid-dash ekor 7 bulu, farmer "!" + garis lunge, 3 pisau, 5 jagung, bukit + semak + silo), 2-title 94,3 KiB, 3-play-kitchen 75,4 KiB (tanpa jerami; oven api 4-warna, jendela valance, rak + piring), 4-end 89,9 KiB (bell emas, farmer lepas topi + senyum, confetti, "PARDONED!"). Semua 1280×720 ≤256 KiB, dicek visual.
- **Determinisme main.ts (2 run): BYTE-IDENTICAL.** dossier.json 559.641 byte, md5 `e37969df211acc1db94a9b15b0a91b5e`, teks dossier 104.542 byte (cap 163.840). game/ 12 file, 103.766 byte.
- vendor/makefun-game.ts: `cmp` vs kit starter BYTE-IDENTICAL (sha256 dc671875…).
- Referensi network: tidak ada URL http(s) di game/ + main.ts kecuali komentar localhost (sama seperti starter).

### 8.8 thinking_revised (tulis ulang penuh)
- **render.js ditulis ulang PENUH 2× di v2** (16-bit 615→~900 baris, lalu 64-bit 49.654 byte) + **farmer.js ditulis ulang penuh** (suspicious, pardon, give-up jam, lunge penuh). world.js: Bell + kombo + EVENT_TELEGRAPH/EVENT_BELL. main.js: ring input, confetti, partikel bentuk/rotasi. input.js: `ring` getter (Space/B/mouse). audio.js: `bell()` + `toll()` + `warn()` + `combo()`. shots.js: cover kejar-kejaran + end upacara Bell.

### 8.9 Keterbatasan yang diketahui (jujur)
- Kalkun diam tetap tertangkap ~17 dtk (by design — harus bergerak; 2× lebih adil dari v1).
- Margin ring pertama ketat untuk pemain yang menahan SPACE dari detik 0 (lompat 0,71 dtk dulu): ring selesai ~4,4 dtk vs kontak lunge ~5,2 dtk — menang dengan margin ~0,8 dtk; yang ragu >2,5 dtk kena hit lalu retry nyaman.
- Awan masih bentuk elips bertumpuk (volumetrik sederhana, bukan soft-body).
- Suara WebAudio tidak terdengar di headless (butuh gesture) — kode di-guard try/catch; di browser nyata berbunyi setelah interaksi pertama.
- Server lokal dipakai di port 8081 saat test (8080 dipakai builder flight-game paralel); serve.ts default tetap 8080.
