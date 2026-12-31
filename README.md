# Pilahin

**Pilahin** adalah aplikasi web progresif (PWA) untuk klasifikasi sampah **Organik** dan **Anorganik** secara real-time langsung di browser menggunakan **TensorFlow.js**—tanpa server inferensi.

> **Privasi Terjaga:** Semua pemrosesan terjadi di perangkat pengguna. Foto dan video tidak diunggah ke mana pun.

## Fitur Utama

- **Kamera Real-time**: Prediksi berulang pada frame video dengan throttle (`requestAnimationFrame`), menampilkan kelas teratas, persentase confidence, waktu inferensi (ms), dan FPS. Default menggunakan kamera belakang (`facingMode: environment`) dengan opsi ganti kamera depan/belakang.
- **Unggah & Ambil Foto**: Mendukung drag-and-drop maupun pemilihan file gambar, serta tombol **Ambil Foto & Simpan** dari kamera, lengkap dengan visualisasi probabilitas per kelas.
- **Ambang Confidence Jujur**: Jika confidence di bawah ambang batas (dapat diatur 50%–95%, default 65%), aplikasi menampilkan status **Tidak Yakin** daripada memaksakan satu kelas. Jika file model belum tersedia, aplikasi menampilkan pesan yang jelas tanpa hasil acak.
- **Riwayat Lokal (IndexedDB)**: Menyimpan thumbnail ringan, label prediksi, confidence, dan waktu secara lokal di browser dengan opsi hapus per item atau **Hapus Semua**.
- **Halaman Info**: Menjelaskan cara kerja model, akurasi uji yang dilaporkan, keterbatasan, dan tips mengambil foto yang baik.
- **PWA Offline-ready**: Dapat diinstal di ponsel/desktop, men-cache aset dan file model (`/model/*`), serta memberi tahu pengguna ketika versi baru tersedia.

## Tech Stack

- **UI & State**: React 18, TypeScript (`strict`), Vite, Tailwind CSS, Zustand
- **Machine Learning**: TensorFlow.js (`@tensorflow/tfjs`) dengan backend WebGL dan fallback otomatis ke WASM / CPU
- **PWA**: `vite-plugin-pwa` (Workbox `generateSW`)
- **Testing**: Vitest

## Arsitektur & Cara Kerja

Kode dipisahkan berdasarkan tanggung jawab agar mudah dirawat:

```text
src/
├── config/modelConfig.ts   # Konfigurasi tunggal model (path, format, kelas, input, normalisasi)
├── ml/                     # Layer model & inferensi (di luar render React)
│   ├── backend.ts          # Inisialisasi backend WebGL -> WASM -> CPU
│   ├── modelLoader.ts      # Pemuatan LayersModel/GraphModel + warmup
│   ├── preprocess.ts       # Resize & normalisasi gambar + pemetaan skor
│   ├── predictor.ts        # Eksekusi prediksi + pembersihan tensor (tf.tidy / dispose)
│   ├── realtimeRunner.ts   # Loop inferensi real-time dengan throttle & FPS EMA
│   └── confidence.ts       # Evaluasi ambang batas "Tidak Yakin"
├── camera/                 # Layer akses kamera & tangkap frame
├── storage/                # Layer IndexedDB & pembuat thumbnail
├── store/                  # State aplikasi (Zustand)
└── components/             # Komponen UI (Kamera, Unggah, Riwayat, Info, PWA banner)
```

### Pra-pemrosesan & Manajemen Memori

1. Frame video atau gambar diubah ukurannya ke `224 × 224` piksel (`resizeBilinear`).
2. Nilai piksel `[0, 255]` dinormalisasi ke `[-1, 1]` dengan rumus `(pixel / 127.5) - 1`.
3. Seluruh tensor perantara dibungkus dalam `tf.tidy()` dan tensor output dibebaskan eksplisit dengan `dispose()` setelah pembacaan `.data()` untuk mencegah kebocoran memori GPU/WebGL.

## Data Model & Keterbatasan

- **Kelas default**: `Organik` dan `Anorganik`.
- **Akurasi data uji**: Dikelola lewat properti `reportedTestAccuracy` di `src/config/modelConfig.ts` (bernilai `null` secara default hingga diisi sesuai hasil evaluasi model Anda).
- **Keterbatasan**:
  - Model hanya memprediksi kelas yang terdaftar pada konfigurasi; tidak membedakan sub-kategori spesifik (mis. B3 atau jenis resin plastik).
  - Akurasi dapat menurun pada pencahayaan redup, objek buram, latar belakang ramai, atau sampah yang bertumpuk.

## Cara Mengganti Model

1. Salin file `model.json` dan seluruh shard bobot (`.bin`) ke folder `public/model/`.
2. Buka `src/config/modelConfig.ts` dan sesuaikan satu objek `MODEL_CONFIG`:
   - `modelPath`: path relatif ke `model.json` (default `'/model/model.json'`)
   - `modelFormat`: `'layers'` (`tf.loadLayersModel`) atau `'graph'` (`tf.loadGraphModel`)
   - `classes`: urutan nama kelas sesuai indeks output model
   - `inputSize`: `{ width, height }` sesuai ukuran input saat pelatihan
   - `normalization`: `'minus-one-to-one'` (`[-1, 1]`), `'zero-to-one'` (`[0, 1]`), atau `'none'` (`[0, 255]`)
   - `reportedTestAccuracy`: string akurasi uji model Anda untuk ditampilkan di halaman Info

## Menjalankan Secara Lokal

```bash
# 1. Instal dependensi
npm install

# 2. Jalankan server pengembangan
npm run dev

# 3. Jalankan unit test
npm test

# 4. Build produksi & pratinjau PWA
npm run build
npm run preview
```
