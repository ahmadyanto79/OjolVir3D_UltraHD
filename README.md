# Ojol Vir 3D: Nusantara Life Simulator

Game simulasi kehidupan Ojek Online Indonesia 3D (Kotlin + Java + Three.js) siap build APK otomatis lewat GitHub Actions tanpa error.

## Fitur Utama
- **Honda BeAT 2026 3D + Driver Jaket & Helm Gojek** dengan animasi artikulasi halus (kaki otomatis turun ke aspal saat berhenti, tangan ikut setang, badan miring saat menikung — *anti NPC, anti kaku*).
- **Sistem Antar Penumpang Realistis**: Order masuk dengan notifikasi & suara, penumpang melambaikan tangan, jalan ke motor, memakai helm hijau, naik ke jok belakang, panduan GPS panah 3D & radar minimap, hingga turun di tujuan + bayar Rp & rating.
- **Map Luas Jabodetabek & Keliling Se-Indonesia**: Jakarta Pusat (Monas & Gambir), Jakarta Selatan (SCBD & Manggarai), Depok, Bogor (Tugu Kujang), Tangerang (BSD), Bekasi, serta Tol Trans-Nusantara ke Bandung (Gedung Sate), Yogyakarta (Tugu Jogja), Surabaya (Suramadu), Bali (Gapura Kuta), Palembang (Ampera), dan IKN Kalimantan.
- **PT KAI & KAI Commuter (KRL) Realistis**: Rangkaian 6 gerbong KRL Commuter Line dan Lokomotif CC201 + 5 gerbong Eksekutif PT KAI berjalan otomatis, berhenti di stasiun, lengkap dengan palang pintu kereta api bergerak, klakson Semboyan 35, dan pengumuman suara stasiun Indonesia (Java Android TTS).
- **Cuaca Dinamis & Siklus Siang-Malam**: Cerah, Berawan, Hujan Gerimis, hingga Hujan Badai + Petir dengan aspal basah reflektif dan lampu LED otomatis saat malam.
- **Backsound Musik & Audio 3D**: Suara mesin Honda BeAT 2026 eSP CVT, klakson, musik backsound Nusantara chill, bel palang kereta, dan suara hujan.
- **Auto-Landscape & Optimasi All Android**: Otomatis mode HP miring (`sensorLandscape`) dengan `DeviceOptimizer.java` untuk menyesuaikan grafis Lite / High / Ultra secara otomatis.

## Cara Build APK di GitHub (0 Error)
1. Buat repository baru di GitHub (misal `OjolVir3D`).
2. Ekstrak file `OjolVir3D_Nusantara.zip` dan upload seluruh isinya ke repository GitHub (pastikan folder `.github/workflows/build-apk.yml` ikut ter-upload).
3. Buka tab **Actions** di GitHub → klik workflow **Build Ojol Vir 3D APK** (otomatis jalan saat push, atau klik **Run workflow**).
4. Tunggu ~2–3 menit sampai status centang hijau, lalu download **OjolVir3D-Nusantara-APK** di bagian **Artifacts** dan install langsung di HP Android!
