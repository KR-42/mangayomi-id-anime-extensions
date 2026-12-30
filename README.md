<p align="center"><img src="brand/logo-tile-rounded.png" width="120" height="120" alt="Logo ID Anime Extensions"></p>

<h1 align="center">ID Anime Extensions</h1>

Ekstensi anime dan donghua subtitle Indonesia untuk [Mangayomi](https://github.com/kodjodevf/mangayomi) dan [AnymeX](https://github.com/RyanYuuki/AnymeX). 23 sumber dalam satu repo, streaming dan unduh sampai 1080p, tanpa iklan tambahan.

**[Pasang ke Mangayomi](https://kr-42.github.io/mangayomi-id-anime-extensions/add.html)** · Website: [tampilan 3D interaktif](https://kr-42.github.io/mangayomi-id-anime-extensions/3d/) atau [simpel](https://kr-42.github.io/mangayomi-id-anime-extensions/simple.html) · [Lisensi Apache 2.0](LICENSE) · ![Stars](https://img.shields.io/github/stars/KR-42/mangayomi-id-anime-extensions?style=flat&color=6d28d9&label=stars)

Ditulis dalam JavaScript sesuai format ekstensi resmi Mangayomi. Ekstensi hanya membaca halaman publik situs sumbernya.

> [!NOTE]
> Pengguna AnymeX: pakai URL index yang sama di tab Mangayomi. AnymeX 3.2.x punya bug pada repo Mangayomi (daftar repo kosong, URL lama ditolak, update tidak muncul). Cara mengatasinya ada di [Pakai AnymeX](#anymex).

[Pasang sekali ketuk](#pasang-sekali-ketuk) · [Daftar sumber](#daftar-sumber) · [Pasang manual](#pasang-manual) · [AnymeX](#anymex) · [Masalah](#masalah) · [Download](#download) · [Lapor bug](#feedback) · [Disclaimer](#disclaimer)

---

<a id="pasang-sekali-ketuk"></a>

## Pasang sekali ketuk

1. **Tutup Mangayomi** sampai benar-benar berhenti (geser dari daftar aplikasi terbaru). Kalau aplikasi masih berjalan, tombol hanya membuka halaman utama tanpa dialog.
2. Dari HP, buka **[Tambah ke Mangayomi](https://kr-42.github.io/mangayomi-id-anime-extensions/add.html)**.
3. Pada dialog **Add Repository?**, ketuk **OK**.

Lebih suka cara manual? Lihat [Pasang manual](#pasang-manual): cukup tempel URL index.

---

<a id="daftar-sumber"></a>

## Daftar sumber

<details>
<summary><b>Lihat 23 sumber (versi, kualitas, tanggal update)</b></summary>

| Sumber | Versi | Kualitas maks. | Unduh | Diperbarui |
|:---|:---|:---|:---|:---|
| **Otaku Desu** | `0.3.10` | `1080p` | Bisa | 21 Des 2026 |
| **Samehadaku** | `0.1.14` | `1080p` | Bisa | 21 Des 2026 |
| **AnimeIndo** | `0.1.7` | `1080p` | Bisa | 21 Des 2026 |
| **Nonton Anime ID** | `0.2.1` | `1080p` | Bisa | 30 Des 2026 |
| **Anibatch** | `0.1.10` | `1080p` | Bisa | 30 Des 2026 |
| **Kuronime** | `0.3.5` | `1080p` | Bisa | 22 Des 2026 |
| **Oploverz** | `0.2.15` | `1080p` | Bisa | 30 Des 2026 |
| **Anoboy** | `0.1.8` | `1080p` | Bisa | 21 Des 2026 |
| **Animangahub** | `0.1.11` | `1080p` | Bisa | 22 Des 2026 |
| **Astronime** | `0.1.4` | `1080p` | Bisa | 21 Des 2026 |
| **Anichin (Donghua)** | `0.1.5` | `1080p` | Bisa | 21 Des 2026 |
| **AnimeXin (Donghua)** | `0.1.6` | `1080p` | Bisa | 21 Des 2026 |
| **Donghive (Donghua)** | `0.1.0` | `1080p` | Bisa | 22 Des 2026 |
| **Doronime** | `0.1.9` | `1080p` | Bisa | 30 Des 2026 |
| **Sokuja** | `0.1.0` | `1080p` | Bisa | 22 Des 2026 |
| **Nimegami** | `0.1.0` | `1080p` | Bisa | 22 Des 2026 |
| **Kuramanime** | `0.1.0` | `720p` | Bisa | 22 Des 2026 |
| **Alqanime** | `0.1.1` | `1080p` | Bisa | 30 Des 2026 |
| **AnimeSail** | `0.1.0` | `1080p` | Bisa | 28 Des 2026 |
| **Zoronime** | `0.1.0` | `1080p` | Bisa | 30 Des 2026 |
| **CA3D (Donghua)** | `0.1.0` | `1080p` | Bisa | 30 Des 2026 |
| **Nekopoi** · 18+ | `0.2.15` | `720p` | Bisa | 21 Des 2026 |
| **Minioppai** · 18+ | `0.1.0` | `1080p` | Bisa | 30 Des 2026 |

</details>

Sumber bertanda "(Donghua)" khusus donghua (animasi China).

> [!WARNING]
> **Nekopoi** dan **Minioppai** berisi konten dewasa (18+/NSFW): hentai, JAV, dan animasi dewasa. Kedua sumber ini ditandai NSFW, jadi baru muncul di aplikasi setelah tampilan konten NSFW diaktifkan. Hanya untuk pengguna berusia 18 tahun ke atas.

Setiap domain bawaan bisa diganti di Pengaturan sumber tanpa memasang ulang, berguna saat situs pindah domain. Lihat [Domain berubah?](#domain-berubah)

---

<a id="pasang-manual"></a>

## Pasang manual

<details open>
<summary><b>Langkah pasang</b></summary>

<br/>

1. Buka **Mangayomi** → **Browse / Jelajahi** → tab **Ekstensi** → **Anime**.
2. Ketuk ikon **+** (Extension repos).
3. Tempel URL index berikut:

   ```text
   https://raw.githubusercontent.com/KR-42/mangayomi-id-anime-extensions/main/anime_index.json
   ```

4. Konfirmasi, lalu pilih sumber yang ingin dipasang → ketuk **Install / Pasang**.
5. Sumber muncul di tab **Anime** dan siap dipakai.

</details>

<details>
<summary><b id="domain-berubah">Domain situs berubah?</b></summary>

<br/>

Situs anime Indonesia sering pindah domain. Biasanya kamu **tidak perlu melakukan apa-apa**: bila domain lama mengalihkan ke domain baru, ekstensi mengikutinya sendiri (dicek paling sering tiap 6 jam). Hanya bila situs pindah tanpa pengalihan, atur domainnya sendiri, tanpa install ulang:

1. **Ekstensi → Anime → (nama sumber) → Pengaturan sumber**.
2. Isi **Domain situs** dengan domain baru (tanpa `/` di akhir), misalnya `https://situs-baru.example`.
3. Kosongkan lagi untuk kembali ke domain bawaan.

Link di perpustakaan disimpan **relatif**, jadi ganti domain **tidak** menghilangkan daftar anime yang kamu ikuti. Khusus Anoboy dan Animangahub ada pula pilihan domain siap pakai.

Kalau ekstensi tetap rusak setelah situsnya pindah domain, misalnya domain baru punya tampilan yang berbeda, [lapor bug](https://github.com/KR-42/mangayomi-id-anime-extensions/issues/new) atau minta di [Discussions](https://github.com/KR-42/mangayomi-id-anime-extensions/discussions) supaya ekstensinya diperbarui ke domain baru.

</details>

---

<a id="anymex"></a>

## Pakai AnymeX

1. Buka **AnymeX** → pengaturan **Extensions** → tab **Mangayomi** → **Anime** → **Add Repo**.
2. Tempel URL index yang sama seperti di [Pasang manual](#pasang-manual), lalu pasang sumber dari daftar ekstensi.

> [!WARNING]
> **Bug AnymeX 3.2.x pada repo Mangayomi** (ditemukan di 3.2.0 dan 3.2.3; masalahnya ada di AnymeX, bukan di repo ini):
>
> | Gejala | Yang terjadi | Cara mengatasi |
> |:---|:---|:---|
> | Daftar repo **kosong** setelah AnymeX dibuka ulang | Repo tetap tersimpan dan ekstensi yang terpasang tetap berjalan; hanya daftarnya yang tidak ditampilkan. | Tidak perlu apa-apa. |
> | **"Could not save repository"** (3.2.3) atau "1 repo added" tapi tidak muncul apa-apa (3.2.0) | URL yang sudah pernah dimasukkan diabaikan diam-diam. | Tambahkan **varian URL** yang belum pernah dimasukkan (di bawah tabel ini). |
> | Tombol **update tidak pernah muncul** | AnymeX tidak pernah membandingkan versi ekstensi Mangayomi yang terpasang. | **Copot** ekstensinya lalu **pasang lagi**; periksa ulang _Pengaturan sumber_ setelahnya. |
>
> Varian URL (isinya sama persis dengan URL utama):
>
> ```text
> https://raw.githubusercontent.com/KR-42/mangayomi-id-anime-extensions/refs/heads/main/anime_index.json
> ```
>
> Kalau varian itu juga sudah pernah dimasukkan, ganti `refs/heads/main` dengan `HEAD`.

---

<a id="masalah"></a>

## Masalah yang diketahui

> Sumber yang tidak ada di tabel ini belum punya masalah yang diketahui.

<details>
<summary><b>Lihat masalah per sumber</b></summary>

| Sumber | Masalah |
|:---|:---|
| **Otaku Desu** | Situs pindah ke **otakudesu.show** (v0.3.9). Kalau kolom Domain situs di Pengaturan sumber masih berisi otakudesu.blog, kosongkan. |
| **Samehadaku** | Sebagian anime lama tidak bisa diputar, karena videonya hanya tersedia di server yang belum didukung. |
| **Anibatch** | Saat scrolling Populer/Terbaru ke halaman berikutnya, loading kadang macet di HP. |
| **Oploverz** | Kadang muncul verifikasi Cloudflare: ketuk **WebView** di layar error, lalu buka episodenya lagi. Download 1080p bisa makan 10–20 menit per episode, jadi lebih baik download di **720p ke bawah**. |
| **Astronime** | Server Apollo belum bisa dipakai, jadi video hanya dari Hydrax. Sebagian anime lama hanya tersedia sampai 720p. |
| **Anichin (Donghua)** | Sebagian anime lama tidak punya video OK.ru lagi karena sudah dihapus dari OK.ru. Kalau ada server lain (Rumble, Streamruby, Abyss), video tetap bisa diputar dari sana. Rumble butuh DNS Pribadi/DoH karena rumble.com diblokir ISP. Server Dailymotion dan Odysee tidak bisa dipakai (videonya hanya bisa diputar di browser / dikunci). |
| **AnimeXin (Donghua)** | Video utamanya dari OK.ru dan Rumble. Rumble butuh DNS Pribadi/DoH karena rumble.com diblokir ISP. Anime lama yang videonya sudah dihapus dari OK.ru hanya bisa diputar kalau Rumble atau server cadangan (DoodStream) lagi bisa diakses. Server Dailymotion dan Odysee tidak bisa dipakai. |
| **Donghive (Donghua)** | Episode baru sering hanya punya server Dailymotion dulu (tidak bisa diputar di luar pemutar Dailymotion); server D-Tube/OK.ru biasanya menyusul. Judul yang sama biasanya juga ada di **Anichin**, yang servernya lebih lengkap. |
| **Nimegami** | Sebagian episode (terutama yang diambil dari fansub lain) hanya tersedia di situs unduhan seperti Filesim, LetsUp, atau Mega, jadi tidak bisa diputar. Subtitle HiAnime tidak ikut terunduh; saat menonton hasil unduhan, video tampil tanpa subtitle. |
| **Alqanime** | Situs unduhan tanpa pemutar. Episode baru lancar sampai 1080p; episode lama sering hanya tersedia sebagai batch/folder (tidak muncul di daftar episode) atau berkasnya sudah dihapus. Server ReShare, GoFile, MediaFire, dan TeraBox tidak dipakai. Situs juga memuat judul dewasa (genre Hentong/Erotica), yang tidak dimasukkan ke filter genre. Banyak episode judul dewasa hanya punya tautan iklan ouo.io: episode itu tampil dengan tanda "(ouo.io)" dan harus diunduh manual lewat WebView. |
| **Kuramanime** | Domainnya diblokir ISP: aktifkan **DNS Pribadi** di Android (mis. `dns.google`), kalau tidak daftar anime kosong. Video dibaca dari pemutar situs lewat WebView, jadi membuka episode butuh beberapa detik. Kualitas maksimal 720p. |
| **Doronime** | Situs unduhan. Sejak akhir Desember 2026 kebanyakan episode baru diunggah sebagai arsip ZIP, bukan video, jadi tidak bisa diputar di aplikasi (pesan error menyebut ZIP/RAR; unduh lewat WebView lalu ekstrak). Episode yang masih .mkv tetap lancar, tetapi banyak berkas Google Drive episode lama sudah dihapus pengunggahnya, jadi episode itu tidak bisa diputar (pesan error menyebut "berkas Google Drive tidak bisa diakses"). Sebagian tautan lewat gerbang iklan yang hanya bisa diselesaikan di WebView; bila gagal, buka episode lewat WebView dan unduh manual. Membuka banyak episode dalam waktu singkat bisa membuat situs menolak sementara (coba lagi beberapa menit kemudian). |
| **AnimeSail** | Domain kini **anisail.com** (animesail.com dialihkan ke sana). Episode baru umumnya punya 1080p; episode lama dan sebagian rilisan hanya sampai 720p. Server AceFile, Mixdrop, Mega, VikingFile, BuzzHeavier, Dropbox, dan pemutar lokal situs ("lokal"/"kamado") tidak dipakai; episode yang hanya punya server itu tidak bisa diputar. Tab Populer memakai daftar "Lagi Rame" di beranda (satu halaman), dan pencarian situs hanya punya satu halaman hasil. |
| **Zoronime** | Episode baru hanya punya server stream Blogspot 360p dan Mega (tidak dipakai); 480p sampai 1080p diambil dari berkas unduhan PixelDrain dan AceFile, jadi kadang hanya PixelDrain yang muncul bila AceFile tidak menyediakan berkasnya. PixelDrain punya batas unduhan harian. Sebagian rilisan adalah salinan Samehadaku. |
| **CA3D (Donghua)** | Sekitar 1 dari 5 episode hanya tersedia di Dailymotion: episode itu ditandai "(Dailymotion)" dan tidak bisa diputar di aplikasi. Server Rumble butuh DNS Pribadi Android atau DoH aplikasi karena rumble.com diblokir ISP; tanpa itu OK.ru tetap dipakai. |
| **Nekopoi** · 18+ | Konten dewasa (18+/NSFW). Situs diblokir lewat DNS operator: pakai **DNS Pribadi** Android, mis. `dns.adguard-dns.com`. Domain bisa berpindah; ekstensi mengikuti pengalihan domain lama secara otomatis, atau atur di Pengaturan sumber. Sebagian episode yang hanya punya server Playmogo dibuka lewat WebView aplikasi karena server itu memasang verifikasi Cloudflare. |
| **Minioppai** · 18+ | Konten dewasa (18+/NSFW). Situs diblokir lewat DNS operator: pakai **DNS Pribadi** Android, mis. `dns.adguard-dns.com`. Sebagian besar episode hanya 480p; 1080p ada bila situs menyediakan Streampai 1080p, Abyss, atau Mp4Upload. Berkas lama kadang sudah dihapus dari server situs. Judul bertanda Loli/Shota sengaja tidak ditampilkan episodenya. |
| **Animangahub** | Situs selalu meminta verifikasi Cloudflare, jadi data dibaca lewat WebView aplikasi. Halaman pertama butuh beberapa detik; setelah itu hasilnya disimpan sementara (daftar 5 menit, detail dan episode 30 menit), jadi membuka ulang terasa cepat. Bila muncul error, ketuk **WebView**, tunggu sampai halaman situs tampil, kembali, lalu muat ulang. |

</details>

Menemukan masalah lain? [Lapor di sini](#feedback).

---

<a id="download"></a>

## Download

> [!NOTE]
> Unduhan memakai **tombol unduh bawaan Mangayomi** di daftar episode. Semua sumber sudah bisa mengunduh (diuji di HP pada 23 Nov 2026).

- **Kualitas mana yang diunduh?** Mangayomi tidak menanyakan kualitas saat mengunduh; ia mengambil video **teratas** di daftar. Urutan itu mengikuti **Pengaturan sumber → Kualitas yang diutamakan** (bawaan: tertinggi dulu). Untuk unduhan hemat kuota, hilangkan centang 1080p/720p sebelum mengunduh.
- Mangayomi selalu mendahulukan file **.mp4** daripada stream HLS. Di **Otaku Desu** file Pixeldrain tersedia dari 360p sampai 1080p, jadi unduhan mengikuti **Kualitas yang diutamakan**.

<details>
<summary><b>Lihat server unduhan per sumber</b></summary>

| Sumber | Server unduhan | Kecepatan terukur | Catatan |
|:---|:---|:---:|:---|
| **Otaku Desu** | Pixeldrain, Filedon, mirror .mp4 (archive.org, odcdn), Abyss | — | 360p–1080p. File Pixeldrain diambil dari daftar unduhan situs untuk semua kualitas. |
| **Samehadaku** | VIP HD (.mp4), VIP STREAMING (Filedon), Wibufile | — | Sampai 1080p. Episode yang hanya punya Blogger: ±12 menit. Episode lama yang hanya gdriveplayer/Mega: tidak bisa. |
| **AnimeIndo** | CEPAT (HLS) | ±10 MB/s | Mengikuti Kualitas yang diutamakan. |
| **Nonton Anime ID** | Cepat, Nontonku, Nonton, Kotakvideo (.mp4), Lokal-B/C (HLS), Ok-uhd (OK.ru) | — | Sampai 1080p (Lokal-B/C dan Ok-uhd; MP4 720p). Pindah ke situs resmi baru s13.nontonanimeid.boats (domain lama mati); anime di perpustakaan dari versi lama perlu ditambahkan ulang. Tiap server dibuka lewat WebView (1–2 detik). |
| **Anibatch** | BerkasDrive, Filedon, HiAnime | ±2 MB/s | Sampai 1080p, bila situsnya menyediakan (banyak episode hanya sampai 720p). Sebagian 1080p berformat MKV, tetap bisa diputar. HiAnime ikut mengunduh subtitle Indonesia. |
| **Kuronime** | File .mp4 Pixeldrain (cadangan Mp4Upload) | ±2,8 MB/s | 1080p, 720p, 480p. Sejak v0.3.5 unduhan memakai MP4 dari host unduhan; sebelumnya hasilnya file .ts tanpa suara yang tidak bisa diputar. Menonton langsung tetap lewat Kuroplayer (HLS, 240p–1080p). |
| **Oploverz** | Filedon (.mp4/.mkv), Abyss (.mp4), Upbolt (HLS) | 1080p lambat | Episode baru hampir semuanya Filedon, tiap kualitas dalam MP4, MKV, dan MKV hemat (x265, sekitar separuh ukurannya; pilih ini untuk unduhan hemat kuota). Abyss 1080p bisa ±10–20 menit per episode. Anime lama memakai file asli Filedon (480p–1080p), tidak lagi hanya 360p. |
| **Anoboy** | YourUpload, Mp4Upload | ±3 MB/s | Sampai 1080p (Mp4Upload dari daftar unduhan, bila filenya masih ada). Episode yang hanya punya Blogger: ±12 menit. |
| **Animangahub** | Filedon dll. | — | |
| **Astronime** | Hydrax (.mp4) | Cepat | Diuji di HP: download 1080p lebih cepat dari Oploverz. |
| **Anichin (Donghua)** | OK.ru (.mp4), Rumble (.mp4), D-Tube (HLS), Abyss | ±0,8 MB/s | Sampai 1080p (±10 menit per episode). Sub Indonesia. |
| **AnimeXin (Donghua)** | OK.ru (.mp4), Rumble (.mp4) | ±0,8 MB/s | Sampai 1080p. Bawaan hanya Sub Indo; ganti lewat Pengaturan sumber → Bahasa subtitle (Sub English / semua bahasa). |
| **Donghive (Donghua)** | D-Tube (HLS), VidHide (HLS), OK.ru (.mp4) | — | D-Tube 360p–1080p. |
| **Sokuja** | File .mp4 server Sokuja | ±4,5 MB/s | 480p, 720p, 1080p langsung dari server fansub Sokuja (tanpa pemutar/iklan). Episode lama yang videonya tidak ada di server bisa diunduh batch-nya dari situs. |
| **Nimegami** | File .mp4 HiAnime & BerkasDrive | ±3 MB/s | HiAnime 720p/1080p dengan subtitle Indonesia terpisah (dipasang otomatis saat diputar, tidak ikut terunduh); BerkasDrive 360p–1080p untuk judul lama. Episode yang hanya ada di situs unduhan (Filesim, LetsUp, Mega) dilewati. |
| **Alqanime** | File .mp4 AceFile (Google Drive) & PixelDrain | ±3 MB/s | Sampai 1080p. AceFile (±3 MB/s) didahulukan; PixelDrain (±1 MB/s) jadi cadangan. Berkas utuh, bukan HLS (±200–550 MB per episode 1080p). Berkas dicek dulu sebelum ditawarkan, jadi yang sudah dihapus tidak muncul. |
| **AnimeSail** | File .mp4 PixelDrain, Filedon, Mp4Upload, Abyss, Krakenfiles | — | Sampai 1080p bila situsnya menyediakan. File PixelDrain (termasuk tautan berbagi `/d/`) didahulukan dan dicek dulu sebelum ditawarkan, jadi yang sudah dihapus tidak muncul. Diuji: berkas 1080p keempat server utama utuh (1920×1080 dengan audio). |
| **Zoronime** | File .mp4 Wibufile & Filedon (episode lama), .mp4/.mkv PixelDrain & AceFile (Google Drive) | — | Sampai 1080p. Episode baru memakai berkas unduhan PixelDrain/AceFile; blok x265 dan GoFile/MediaFire tidak dipakai. |
| **CA3D (Donghua)** | File .mp4 OK.ru, Rumble | — | Sampai 1080p dari OK.ru, dengan Rumble sebagai cadangan. |
| **Nekopoi** · 18+ | DoodStream (playmogo/my3cloud), PeePlayer, AsiaStream, Streampoi | — | Konten dewasa (18+). Server 1 360p/480p, server 2 720p. |
| **Minioppai** · 18+ | File .mp4 Streampai (cdn.minioppai.org, subtitle Indonesia terpisah), Abyss, Mp4Upload | — | Konten dewasa (18+). Subtitle Streampai berupa berkas .vtt terpisah; MediaFire dan mirrored.to tidak dipakai. |
| **Kuramanime** | File .mp4 Kuramadrive | ±10 MB/s | 360p, 480p, 720p dari penyimpanan Cloudflare R2 situs. Tautan video berlaku sekitar 14 jam; kalau unduhan gagal karena kedaluwarsa, buka episodenya lagi lalu ulangi. |
| **Doronime** | Google Drive (.mkv), AceFile, mirror situs | — | Sampai 1080p. Berkas utuh (bukan HLS), jadi unduhan besar (±0,2–0,6 GB per episode). AceFile diputar dari berkas Drive yang sama (pemutarnya sendiri wajib login), jadi ia ditawarkan sebagai cadangan bila jalur Drive gagal. Server GDrive dan AceFile keduanya ada di Pengaturan → Server yang diutamakan. Episode yang tautannya lewat gerbang iklan diselesaikan lewat WebView app saat memutar. Rantai unduhannya tidak memakai DoH aplikasi; jika daftar tampil tetapi episode gagal, pakai DNS Pribadi Android atau VPN. |

</details>

**Kenapa ada yang lambat?** Mangayomi mengunduh satu episode per sumber dengan satu koneksi.
Server Abyss (Oploverz) dan Blogger (Google) membatasi kecepatan per koneksi, jadi ini tidak bisa
dipercepat dari ekstensi. Streaming tidak terpengaruh.

- Ganti pengaturan berlaku untuk **semua** episode dan juga kualitas saat menonton.

---

<a id="feedback"></a>

## Lapor bug dan feedback

Tempat lapor:

| Untuk | Pakai | Alasan |
|:---|:---|:---|
| Error atau bug (video tidak jalan, sumber error) | [GitHub Issues](https://github.com/KR-42/mangayomi-id-anime-extensions/issues/new) | Bisa dilacak sampai selesai, bisa lampirkan **screenshot/rekaman layar**, dan punya riwayat yang rapi. |
| Ide, permintaan sumber, tanya jawab | [GitHub Discussions](https://github.com/KR-42/mangayomi-id-anime-extensions/discussions) | Santai, terbuka, dan tidak mengganggu daftar bug yang sedang dikerjakan. |

> **Agar bug cepat diperbaiki**, sertakan: **nama sumber + versi**, **judul & nomor episode**, **server yang dipilih**, dan **screenshot/rekaman** pesan error-nya. Makin lengkap, makin cepat beres.

---

<a id="disclaimer"></a>

## Disclaimer

> [!IMPORTANT]
> **Tetap dukung situs streaming aslinya.**
> Ekstensi ini hanyalah **pembaca** halaman yang sudah publik. Para fansubber dan situs sumber bekerja keras (dan hidup dari iklan di situsnya). **Tolong tetap kunjungi dan dukung situs streaming aslinya** — matikan adblock untuk mereka, atau tonton langsung di webnya dari waktu ke waktu. Tanpa mereka, tidak ada anime sub Indo untuk kita semua.

- Proyek ini **tidak berafiliasi** dengan Mangayomi maupun situs anime mana pun.
- Ekstensi **hanya membaca & mengurai halaman publik**. Tidak **menyimpan, menyalin, atau mendistribusikan** konten berhak cipta, dan tidak melewati paywall/login.
- Ekstensi **tidak** memuat iklan dan **tidak** memblokir iklan di situs sumber.
- Semua konten milik pemegang hak masing-masing. **Pengguna bertanggung jawab penuh** atas penggunaan sesuai hukum di wilayahnya.
- Gunakan secara wajar — jangan membanjiri situs sumber dengan permintaan berlebihan.

<details>
<summary><b>Soal Cloudflare dan iklan</b></summary>

<br/>

Ekstensi **tidak** memuat iklan dan **tidak** membobol proteksi situs sendiri:

- URL stream diambil dari balik halaman embed, jadi player beriklan tidak dirender.
- Tantangan Cloudflare diselesaikan oleh **aplikasi Mangayomi** (WebView bawaan / FlareSolverr / Byparr), bukan oleh ekstensi.
- Player ter-obfuscate dibuka memakai **ekstraktor native** aplikasi, bukan kode ekstraksi yang disalin ke repo ini.

</details>

<details>
<summary><b>Untuk developer</b></summary>

<br/>

```bash
npm install
npm run build      # inline src-shared/ ke javascript/anime/src/id/
npm run generate   # tulis ulang anime_index.json
npm run check      # lint + validate + test harness
npm run test:live  # jalankan test yang sama ke situs asli
npm run web3d      # perbarui data web 3D (3d/data.js) setelah versi, README, atau simple.html berubah
```

Website: `index.html` adalah halaman pilihan, `simple.html` tampilan simpel, `3d/` tampilan 3D interaktif (Three.js dan GSAP disertakan di `3d/vendor/`).

Jangan edit `javascript/anime/src/id/*.js` langsung — itu hasil `npm run build`.
Panduan menambah sumber: [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md).

</details>

---

Kalau repo ini berguna, beri bintang di GitHub. Lisensi [Apache 2.0](LICENSE).
