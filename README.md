# Danzzlone Planet 🪐

Game browser: astronaut kecil berlari mengelilingi planet yang berputar. HTML + CSS + JavaScript murni, tanpa backend, tanpa library, tanpa file gambar/suara.

## Cara menjalankan
1. Ekstrak ZIP.
2. Klik dua kali `index.html` (Chrome, Edge, atau Firefox).

Saat mengedit kode, pakai VS Code + ekstensi **Live Server** (klik kanan `index.html` → *Open with Live Server*).

## Struktur folder
```
danzzlone-planet/
├── index.html          Kerangka halaman: canvas, HUD, semua menu
├── css/style.css       Warna, tombol, popup, transisi, tampilan HP
└── js/
    ├── config.js       Angka pengaturan, daftar PLANET dan KOSTUM
    ├── storage.js      Simpan skor, koin, waktu tercepat, planet & kostum (localStorage)
    ├── audio.js        Efek suara dan musik (Web Audio API)
    ├── particles.js    Kilau koin, debu, tulisan skor melayang
    ├── background.js   Bintang, nebula, planet lain, asteroid
    ├── planet.js       Gambar planet, rumput, pohon, batu, pagar, bunga
    ├── player.js       Gravitasi melingkar, lompat, animasi astronaut + kostum
    ├── entities.js     Rintangan, musuh, koin, power-up, pembuat level
    ├── ui.js           HUD, timer, menu, daftar planet & kostum
    └── game.js         Game loop, status, tabrakan, input
```
Urutan `<script>` di `index.html` penting. `game.js` harus paling akhir.

## Kontrol
Hanya dua tombol permainan, fungsinya sama persis:

| Aksi | Keyboard | HP |
|---|---|---|
| Lompat | **Space** atau **↑** | ketuk layar / tombol LOMPAT |
| Pause | P / Esc | tombol ❚❚ |
| Restart level | R | menu Pause |
| Suara | M | menu utama |

Astronaut berlari otomatis di puncak planet; planet yang berputar membawa rintangan ke arahmu. Panah kiri/kanan/bawah dan WASD tidak dipakai lagi. Menahan tombol tidak mengulang lompat, dan menekan Space + ↑ bersamaan tetap satu lompat. Di menu dan popup, Space / ↑ / Enter menekan tombol utama layar itu.

## Aturan main
- Ambil **semua koin**. Setelah koin terakhir, **Bintang Emas** muncul (di tempat aman). Ambil bintang itu untuk menyelesaikan level.
- Menabrak sisi peti/batu/pagar, bola duri, atau drone = kehilangan nyawa, lalu kebal sebentar. Slime bisa diinjak.
- ⚡ **Kecepatan bertahap:** tiap level mulai dari x1.00, lalu naik halus selama timer berjalan (sekitar +10% per 10 detik, maksimum x1.8). Level yang lebih tinggi dan planet yang lebih sulit mulai dengan kecepatan dasar lebih besar, laju naiknya lebih cepat, dan rintangannya lebih banyak.
- Skor: koin +10, injak slime +50, bintang +100, ditambah bonus waktu dan nyawa. Nyawa awal 3.

### Cara kerja kecepatan
Seluruh dunia permainan (lari, putaran planet, musuh) dijalankan dengan skala waktu `S = faktor dasar x pertambahan waktu`. Jarak lompat tetap sama di semua kecepatan, jadi level selalu bisa diselesaikan; yang berkurang hanya waktu untuk bereaksi. Semua angkanya ada di `js/config.js` (`speedRamp`, `maxRamp`, `levelSpeedStep`, `maxScale`).

## Catatan perubahan
**v3:** kontrol hanya Space / ↑ (lari otomatis ala Chrome Dino), planet berputar mengikuti laju lari, kecepatan naik bertahap, tabrakan sisi rintangan melukai, bintang muncul di posisi aman, ketuk layar untuk lompat di HP.
**v2:** semua koin wajib, timer, kostum, kamera dihapus.

## Cara mengembangkan

### Mengubah kesulitan
Edit `js/config.js`, misalnya `jumpPower: 560`, `startLives: 5`, atau `speedRamp: 0.006` (kenaikan kecepatan lebih lambat).

### Menambah planet
Tambahkan blok ke array `PLANETS` di `js/config.js` (nilai `speed` menentukan kecepatan dasar planet):
```js
{
  id: 'ocean', name: 'Planet Laut', difficulty: 'Sedang', price: 800,
  desc: 'Planet biru yang tenang.',
  radius: 250, speed: 1.2, gravity: 0.7, grip: 0.8, hazard: 2,
  colors: { soil: '#e8d29a', soilDark: '#a88c55', grass: '#2fb8c9', grassDark: '#177a99',
            leaf: '#1f9e7a', leafLight: '#7ee8b8', rock: '#6a7fa8', glow: '#3fd8ff', flower: '#ffffff' },
  enemies: ['slime', 'drone'],
},
```

### Menambah kostum
Salin satu baris di array `COSTUMES` (`js/config.js`), lalu ubah `id`, `name`, `price`, dan warnanya. Aksesori yang tersedia: `''`, `'ears'`, `'antenna'`, `'crown'`. Untuk aksesori baru, tambah satu cabang `else if` di `drawAccessory` (`js/player.js`).

### Menambah musuh
Di `js/entities.js`: tambah ukuran di `ENEMY_TYPES`, tambah cabang `else if` di `drawEnemy` (sebelum cabang drone), lalu masukkan ke `enemies` milik planet. Jika musuh melayang rendah, ingat bahwa semua koin wajib bisa diambil tanpa terluka.

### Ide latihan
- Magnet koin sebagai power-up baru.
- Pengatur volume (`<input type="range">` + kalikan `vol` di `audio.js`).
- Total waktu satu run penuh (jumlahkan `levelTime` tiap level).
- Gambar sendiri dengan `new Image()` + `ctx.drawImage(...)`.

## Debugging
`F12` → tab **Console**. Coba `Game.lives = 5` atau `Storage.data.wallet = 999`.
Reset progres: `localStorage.removeItem('danzzlone-planet-save-v1')` lalu muat ulang.
