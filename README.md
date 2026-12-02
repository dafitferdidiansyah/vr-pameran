# Pameran VR - WebXR + VRM (Meta Quest 2 / 3S)

Aplikasi WebXR berbasis **Three.js** + **@pixiv/three-vrm** untuk pameran VR. Pengunjung cukup membuka link di **Meta Quest Browser** dan klik **ENTER VR** tanpa perlu install APK.

**Live URL (HTTPS):** https://dafitferdidiansyah.github.io/vr-pameran/

## Fitur
- **Avatar VRM + Cermin (`Reflector`)**: Saat masuk VR, kepala dan lengan avatar mengikuti gerakan headset & controller Meta Quest secara real-time di cermin.
- **Teleportasi VR**: Arahkan laser controller ke lantai (muncul lingkaran hijau) lalu tekan **Trigger** untuk berpindah tempat.
- **Kuis Tebak-Tebakan Receh 3D**: Panel kuis interaktif melayang di sebelah kanan cermin. Bisa diklik dengan **Trigger** controller di VR atau klik mouse di laptop.
- **Lingkungan Sci-Fi Exhibition Hall**: Langit berbintang, portal ring berputar, 6 pilar neon, dan kristal hologram.

## Kontrol di Meta Quest 2 / 3S
- **Arahkan kepala**: Menggerakkan kamera & kepala avatar VRM.
- **Gerakkan controller**: Menggerakkan lengan avatar VRM.
- **Trigger ke Panel Kuis**: Memilih jawaban A / B / C.
- **Trigger ke Lantai**: Teleport ke titik lingkaran hijau.
- **Grip (Squeeze) Controller Kanan**: Tembak **Laser Beam**.
- **Grip (Squeeze) Controller Kiri**: Panggil **Meteor** jatuh ke lantai + shockwave.
- **Tombol `Ganti Karakter (.vrm)`** di layar awal: Upload file `.vrm` lain langsung dari Quest/laptop tanpa deploy ulang.

## Kontrol Testing di Laptop (Non-VR)
- **Mouse Klik**: Pilih jawaban kuis 3D.
- **Tombol `L`**: Tembak Laser Beam.
- **Tombol `M`**: Panggil Meteor.

## Menjalankan Lokal (Laptop)
```powershell
npm install
npm run dev
```
Untuk testing di Quest via jaringan lokal (WebXR wajib HTTPS):
```powershell
cloudflared tunnel --url http://localhost:5173
```

## Checklist Sebelum Pameran (Belum Dites di Perangkat Fisik)
- [ ] Buka `https://dafitferdidiansyah.github.io/vr-pameran/` di **Meta Quest Browser**.
- [ ] Pastikan status berubah menjadi **"Siap! Klik ENTER VR & lihat ke cermin."** (model `model.vrm` ~42 MB butuh beberapa detik untuk load pertama kali).
- [ ] Klik **ENTER VR** dan uji gerakan kepala di cermin, teleportasi ke lantai, serta klik jawaban kuis.
