# Model 3D untuk tempat (interior toko)

Taruh file `.glb` di folder ini dengan **nama persis sesuai slot**, lalu push ke GitHub.
Tidak perlu edit kode. Jika file tidak ada atau rusak, game memakai versi bawaan.

| Nama file (huruf kecil) | Untuk apa | Ukuran target | Cari model dengan kata kunci |
|---|---|---|---|
| `barber-chair.glb` | Kursi barber (dipakai 2x) | tinggi 1,5 m | barber chair, salon chair |
| `sofa.glb` | Sofa ruang tunggu | lebar 3,0 m | sofa 3 seater, couch |
| `cashier-counter.glb` | Meja kasir | lebar 2,2 m | counter, reception desk |
| `wash-station.glb` | Kursi + wastafel keramas | tinggi 1,25 m | shampoo chair, backwash |
| `grooming-rack.glb` | Rak di dinding kiri | tinggi 2,0 m | bookcase, shelf |
| `potted-plant.glb` | Tanaman pot | tinggi 1,0 m | potted plant, houseplant |
| `pendant-lamp.glb` | Lampu gantung (dipakai 2x) | tinggi 1,0 m | pendant lamp |
| `barber-pole.glb` | Tiang barber | tinggi 2,0 m | barber pole |

Skala dan posisi **otomatis**: model diperbesar/diperkecil ke ukuran target, dipusatkan,
dan ditaruh menapak lantai (lampu: menggantung dari titik atas).
Orientasi bawaan mengikuti standar glTF (sisi depan = +Z) lalu diputar agar menghadap
cermin / ruangan. Jika terlihat kebalik, geser, atau tenggelam, setel nilai di
`PROP_OVERRIDES` pada `src/lib/propModels.ts` (putaran, ukuran, offset).

Syarat model: format GLB, disarankan di bawah 3 MB dan di bawah ±15.000 segitiga,
tekstur maksimal 1024 px. Cek lisensi (CC0 bebas; CC-BY wajib mencantumkan kredit).

`npm run scan:props` memperbarui daftar file (otomatis jalan saat `npm run dev` / `npm run build`).
