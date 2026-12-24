# Ojol Vir 3D Ultra HD v2 — Nusantara Life Simulator

Versi **Ultra HD Max** dengan grafik PBR realistis, refleksi genangan air & gedung, efek percikan air ban motor saat hujan, sistem **GoRide + GoFood**, dan **Karakter Manusia 14-Sendi Realistis** (bukan NPC kaku) siap build APK di GitHub Actions tanpa error.

## Upgrade Utama v2 Ultra HD
- **Karakter Manusia 14-Sendi Realistis (Anti-NPC)**:
  - Anatomi halus berbasis `CapsuleGeometry` + sendi bahu, siku, pinggul, lutut, leher, dan pergelangan.
  - Wajah HD prosedural dengan **kedipan mata alami**, alis, hidung 3D, telinga, gaya rambut/hijab/kacamata, tas ransel, serta baju batik & kemeja kantor Indonesia.
  - **AI Perilaku Hidup**: Warga menoleh memperhatikan motor saat melintas, mengecek smartphone menyala, menghindar saat motor mendekat, dan **otomatis membuka payung warna-warni saat hujan turun**.
  - Penumpang GoRide melambai dengan tekukan siku alami, berjalan menghampiri motor, memakai helm hijau Gojek, dan **ikut miring mengikuti tikungan Honda BeAT 2026**.
- **Grafis Ultra HD Max PBR**:
  - **PMREM IBL Sky Reflections** + **GLSL Atmospheric Sky Dome** (matahari, senja, bintang malam, awan 3D bergerak).
  - **Efek Percikan Air Ban Motor Saat Hujan** (*rooster-tail spray* real-time dari ban depan & belakang sesuai kecepatan dan sudut belok).
  - **Refleksi Genangan Air & Lampu Gedung Malam** di aspal basah 1024px PBR + Shadow Map hingga 2048px.
- **GoRide + GoFood + PT KAI & KAI Commuter**:
  - Order GoRide, GoRide Lintas Kota, dan **GoFood** (boks hijau di jok belakang), melintasi Jabodetabek & 12 kota se-Indonesia bersama KRL Commuter Line & PT KAI CC201.

## Cara Build APK di GitHub (0 Error)
1. Upload seluruh isi ekstrak `OjolVir3D_UltraHD_v2.zip` ke repository GitHub (termasuk `.github/workflows/build-apk.yml`).
2. Buka tab **Actions** → workflow **Build Ojol Vir 3D Ultra HD APK** jalan otomatis.
3. Download **`OjolVir3D-UltraHD-APK`** di **Artifacts**, ekstrak, dan install di HP Android.
