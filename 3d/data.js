window.EXT_DATA = {
 "repoUrl": "https://raw.githubusercontent.com/KR-42/mangayomi-id-anime-extensions/main/anime_index.json",
 "repoUrlAlt": "https://raw.githubusercontent.com/KR-42/mangayomi-id-anime-extensions/refs/heads/main/anime_index.json",
 "deeplink": "mangayomi://add-repo?repo_name=ID%20Anime%20Extensions&anime_url=https%3A%2F%2Fraw.githubusercontent.com%2FKR-42%2Fmangayomi-id-anime-extensions%2Fmain%2Fanime_index.json",
 "github": "https://github.com/KR-42/mangayomi-id-anime-extensions",
 "sources": [
  {
   "name": "Otaku Desu",
   "fullName": "Otaku Desu",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": false,
   "domain": "otakudesu.show",
   "version": "0.3.10",
   "icon": "../icons/otakudesu.png",
   "color": "#0192dc",
   "desc": "Salah satu situs anime sub Indo terbesar, berisi anime ongoing dan tamat.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "21 Des 2026",
   "servers": "Pixeldrain, Filedon, mirror .mp4 (archive.org, odcdn), Abyss",
   "speed": "",
   "serverNotes": "360p–1080p. File Pixeldrain diambil dari daftar unduhan situs untuk semua kualitas.",
   "issue": "Situs pindah ke otakudesu.show (v0.3.9). Kalau kolom Domain situs di Pengaturan sumber masih berisi otakudesu.blog, kosongkan.",
   "summary": "Domain bisa berpindah; atur di Pengaturan sumber. Tidak ada rute popularitas, jadi tab Popular memakai daftar anime tamat.",
   "log": [
    {
     "v": "0.3.10",
     "title": "",
     "text": "Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
    },
    {
     "v": "0.3.9",
     "title": "",
     "text": "domain pindah ke otakudesu.show. Di domain lama server streaming (vidhide, odstream, dan lainnya) gagal dimuat sehingga hanya tersisa Pixeldrain dan satu server 360p; kini semuanya kembali. File Pixeldrain dari daftar unduhan kini dipakai untuk semua kualitas (360p sampai 1080p), tidak hanya 720p ke atas. Jika kolom Domain situs di Pengaturan sumber berisi otakudesu.blog, kosongkan."
    },
    {
     "v": "0.3.8",
     "title": "",
     "text": "Daftar episode kini juga muncul di AnymeX (tanggal episode diurai sendiri, tidak lagi lewat fungsi yang hanya ada di Mangayomi)."
    },
    {
     "v": "0.3.7",
     "title": "",
     "text": "Server Mp4Upload kembali berfungsi (Mp4Upload mengganti pemutarnya, Des 2026)."
    },
    {
     "v": "0.3.6",
     "title": "",
     "text": "server Filedon kini ikut diputar, dan file Pixeldrain 720p/1080p dari daftar unduhan dipakai sebagai server tambahan (banyak anime lama yang dulu hanya 360p kini 720p, sebagian 1080p)."
    },
    {
     "v": "0.3.5",
     "title": "",
     "text": "Label kualitas video Google (Blogger/Desustream) kini dibaca dari videonya sendiri, bukan dari tulisan situs yang sering keliru (misalnya \"480p\" yang ternyata 360p)."
    },
    {
     "v": "0.3.4",
     "title": "",
     "text": "episode bisa diunduh (tombol unduh Mangayomi). Mangayomi mengunduh file .mp4 (server odstream/odcdn) teratas sesuai Kualitas yang diutamakan: umumnya 720p, 480p bila episode punya file 480p asli. Bila tak ada .mp4, dipakai server vidhide (HLS) yang kini juga bisa diunduh. Server odcdn yang dilabeli 480p oleh situs sebenarnya file 720p, jadi labelnya diperbaiki."
    }
   ],
   "order": 0
  },
  {
   "name": "Samehadaku",
   "fullName": "Samehadaku",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": true,
   "domain": "v1.samehadaku.si",
   "version": "0.1.14",
   "icon": "../icons/samehadaku.jpg",
   "color": "#d6321e",
   "desc": "Situs anime sub Indo populer dengan katalog besar.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "21 Des 2026",
   "servers": "VIP HD (.mp4), VIP STREAMING (Filedon), Wibufile",
   "speed": "",
   "serverNotes": "Sampai 1080p. Episode yang hanya punya Blogger: ±12 menit. Episode lama yang hanya gdriveplayer/Mega: tidak bisa.",
   "issue": "Sebagian anime lama tidak bisa diputar, karena videonya hanya tersedia di server yang belum didukung.",
   "summary": "Domain bisa berpindah; atur di Pengaturan sumber. Bila muncul error Cloudflare, buka WebView dari layar error lalu coba lagi.",
   "log": [
    {
     "v": "0.1.14",
     "title": "",
     "text": "Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
    },
    {
     "v": "0.1.13",
     "title": "",
     "text": "situs pindah ke v1.samehadaku.si. Server baru VIP HD kini didukung, dengan pilihan 1080p, 720p, dan 360p yang bisa diunduh, dan server dimuat bersamaan sehingga episode lebih cepat terbuka. VIP STREAMING (Filedon) untuk sementara ditolak Filedon di domain baru, juga di situsnya sendiri. Jika kolom Domain situs di Pengaturan sumber berisi alamat lama, kosongkan."
    },
    {
     "v": "0.1.12",
     "title": "",
     "text": "Server Mp4Upload kembali berfungsi (Mp4Upload mengganti pemutarnya, Des 2026)."
    },
    {
     "v": "0.1.11",
     "title": "",
     "text": "Server Filedon tidak lagi otomatis berlabel 1080p: resolusinya dibaca dari nama file, dan dibiarkan kosong bila memang tidak tercantum."
    },
    {
     "v": "0.1.10",
     "title": "",
     "text": "Label kualitas video Google (Blogger/Desustream) kini dibaca dari videonya sendiri, bukan dari tulisan situs yang sering keliru (misalnya \"480p\" yang ternyata 360p)."
    },
    {
     "v": "0.1.9",
     "title": "",
     "text": "daftar episode kini bisa dimuat di AnymeX (sebelumnya selalu gagal)."
    },
    {
     "v": "0.1.8",
     "title": "",
     "text": "episode bisa diunduh (tombol unduh Mangayomi). VIP STREAMING (Filedon) dan Wibufile didahulukan. Episode yang hanya punya Blogger tetap bisa diunduh tetapi lambat (sekitar 12 menit) karena Google membatasi kecepatannya."
    },
    {
     "v": "0.1.7",
     "title": "",
     "text": "jauh lebih cepat saat Cloudflare sedang menantang. Begitu permintaan biasa ditolak sekali, selama 1 jam berikutnya halaman langsung dibuka lewat WebView, tanpa menunggu resolver Cloudflare aplikasi yang lama dan sering gagal. Pembukaan pertama tetap bisa lambat; berikutnya cepat."
    }
   ],
   "order": 1
  },
  {
   "name": "AnimeIndo",
   "fullName": "AnimeIndo",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": true,
   "domain": "anime-indo.lol",
   "version": "0.1.7",
   "icon": "../icons/animeindo.png",
   "color": "#726982",
   "desc": "Anime sub Indo rilisan terbaru dan daftar anime populer.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "21 Des 2026",
   "servers": "CEPAT (HLS)",
   "speed": "±10 MB/s",
   "serverNotes": "Mengikuti Kualitas yang diutamakan.",
   "issue": "",
   "summary": "Domain bisa berpindah; atur di Pengaturan sumber. Tab Popular hanya satu halaman, sesuai daftar populer di situs.",
   "log": [
    {
     "v": "0.1.7",
     "title": "",
     "text": "Episode lebih cepat terbuka: server dimuat bersamaan."
    },
    {
     "v": "0.1.6",
     "title": "",
     "text": "Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
    },
    {
     "v": "0.1.5",
     "title": "",
     "text": "Server Mp4Upload kembali berfungsi (Mp4Upload mengganti pemutarnya, Des 2026)."
    },
    {
     "v": "0.1.4",
     "title": "",
     "text": "Label kualitas video Google (Blogger/Desustream) kini dibaca dari videonya sendiri, bukan dari tulisan situs yang sering keliru (misalnya \"480p\" yang ternyata 360p). Server B-TUBE 720p tidak lagi tertulis 360p."
    },
    {
     "v": "0.1.3",
     "title": "",
     "text": "memperbaiki aplikasi yang membeku lalu tertutup sendiri (\"tidak merespons\") saat membuka atau mengunduh episode. Penyebabnya server GDRIVE (gdplayer) yang dekripsinya butuh belasan detik di HP; server itu kini hanya dipakai bila server lain (CEPAT) tidak ada. Unduhan episode baru kini memakai CEPAT sesuai Kualitas yang diutamakan."
    }
   ],
   "order": 2
  },
  {
   "name": "Nonton Anime ID",
   "fullName": "Nonton Anime ID",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": true,
   "domain": "s13.nontonanimeid.boats",
   "version": "0.2.1",
   "icon": "../icons/nontonanimeid.ico",
   "color": "#f8423d",
   "desc": "Situs resmi baru Nonton Anime ID dengan katalog anime sub Indo yang besar.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "30 Des 2026",
   "servers": "Cepat, Nontonku, Nonton, Kotakvideo (.mp4), Lokal-B/C (HLS), Ok-uhd (OK.ru)",
   "speed": "",
   "serverNotes": "Sampai 1080p (Lokal-B/C dan Ok-uhd; MP4 720p). Pindah ke situs resmi baru s13.nontonanimeid.boats (domain lama mati); anime di perpustakaan dari versi lama perlu ditambahkan ulang. Tiap server dibuka lewat WebView (1–2 detik).",
   "issue": "",
   "summary": "",
   "log": [
    {
     "v": "0.2.1",
     "title": "",
     "text": "streaming diperbaiki, sebelumnya semua episode gagal karena situs mengubah alamat permintaan server. Lokal-C/B kini tampil per kualitas sampai 1080p, server Ok-uhd (OK.ru, sampai 1080p) dicoba lebih dulu di episode lama, dan nama server tampil benar. Server Streamku, U-hd, dan Kotakstreamku (rpmvip, GDrivePlayer, Mega) tidak bisa diputar di aplikasi dan hanya dicoba bila tidak ada yang lain. Sebelumnya (v0.2.0): ditulis ulang untuk situs resmi NontonAnimeID yang baru (s13.nontonanimeid.boats). Domain lama nontonanimeid.my.id sudah mati, jadi anime yang tersimpan di perpustakaan dari versi lama perlu dicari dan ditambahkan lagi. Video diambil dengan membuka pemutar situs di WebView aplikasi, jadi tiap server butuh 1–2 detik; paling banyak 4 server dimuat per episode. Bila situs meminta verifikasi keamanan, buka WebView dari layar error lalu coba lagi. Jika kolom Domain situs di Pengaturan sumber berisi alamat lama, kosongkan."
    }
   ],
   "order": 3
  },
  {
   "name": "Anibatch",
   "fullName": "Anibatch",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": true,
   "domain": "www.animebatch.id",
   "version": "0.1.10",
   "icon": "../icons/anibatch.png",
   "color": "#b9aeae",
   "desc": "Anime sub Indo dengan koleksi batch, dari rilisan musiman sampai judul lama.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "30 Des 2026",
   "servers": "BerkasDrive, Filedon, HiAnime",
   "speed": "±2 MB/s",
   "serverNotes": "Sampai 1080p, bila situsnya menyediakan (banyak episode hanya sampai 720p). Sebagian 1080p berformat MKV, tetap bisa diputar. HiAnime ikut mengunduh subtitle Indonesia.",
   "issue": "Saat scrolling Populer/Terbaru ke halaman berikutnya, loading kadang macet di HP.",
   "summary": "Pencarian hanya satu halaman, sesuai situs. Domain bisa berpindah; atur di Pengaturan sumber.",
   "log": [
    {
     "v": "0.1.10",
     "title": "",
     "text": "server BerkasDrive kembali jalan; sebelumnya banyak episode (terutama donghua dan seri baru) tampil tanpa video sama sekali karena pemutar situs sedang error (HTTP 502). Alamat video kini dibaca langsung dari halaman BerkasDrive, dan bila tetap tidak ada server yang bisa diputar, aplikasi menampilkan pesan, bukan daftar kosong."
    },
    {
     "v": "0.1.9",
     "title": "",
     "text": "Server Filedon dari daftar unduhan situs kini ikut ditawarkan (sering satu-satunya 1080p selain BerkasDrive), dan server Komikcast/Desustream yang lewat relay situs kini terbaca. Catatan: banyak episode memang hanya tersedia sampai 720p di situsnya."
    },
    {
     "v": "0.1.8",
     "title": "",
     "text": "Episode lebih cepat terbuka: empat server dimuat bersamaan (sebelumnya dua)."
    },
    {
     "v": "0.1.7",
     "title": "",
     "text": "Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
    },
    {
     "v": "0.1.6",
     "title": "",
     "text": "Server Mp4Upload kembali berfungsi (Mp4Upload mengganti pemutarnya, Des 2026)."
    },
    {
     "v": "0.1.5",
     "title": "",
     "text": "Server Filedon tidak lagi otomatis berlabel 1080p: resolusinya dibaca dari nama file, dan dibiarkan kosong bila memang tidak tercantum."
    },
    {
     "v": "0.1.4",
     "title": "",
     "text": "Label kualitas video Google (Blogger/Desustream) kini dibaca dari videonya sendiri, bukan dari tulisan situs yang sering keliru (misalnya \"480p\" yang ternyata 360p)."
    },
    {
     "v": "0.1.3",
     "title": "",
     "text": "episode bisa diunduh (tombol unduh Mangayomi). Server BerkasDrive (1080p/720p/480p/360p, sekitar 2 MB/s) dan HiAnime (file .mp4 dengan subtitle Indonesia) kini bisa diunduh. Unduhan mengikuti Kualitas yang diutamakan."
    }
   ],
   "order": 4
  },
  {
   "name": "Kuronime",
   "fullName": "Kuronime",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": false,
   "domain": "kuronime.sbs",
   "version": "0.3.5",
   "icon": "../icons/kuronime.png",
   "color": "#36362c",
   "desc": "Anime sub Indo musiman dan judul populer.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "22 Des 2026",
   "servers": "File .mp4 Pixeldrain (cadangan Mp4Upload)",
   "speed": "±2,8 MB/s",
   "serverNotes": "1080p, 720p, 480p. Sejak v0.3.5 unduhan memakai MP4 dari host unduhan; sebelumnya hasilnya file .ts tanpa suara yang tidak bisa diputar. Menonton langsung tetap lewat Kuroplayer (HLS, 240p–1080p).",
   "issue": "",
   "summary": "",
   "log": [
    {
     "v": "0.3.5",
     "title": "",
     "text": "Unduhan diperbaiki: sebelumnya episode terunduh sebagai .ts tanpa header dan tanpa suara (tidak bisa diputar di Mangayomi/AnymeX). Kini unduhan memakai file MP4 dari Pixeldrain/Mp4Upload (1080p/720p/480p) yang diambil bersamaan dengan stream, sedangkan HLS hanya untuk menonton langsung."
    },
    {
     "v": "0.3.4",
     "title": "",
     "text": "Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
    },
    {
     "v": "0.3.3",
     "title": "",
     "text": "master HLS jadi jalur utama saat membuka episode — satu permintaan jawaban pemutar ditambah satu master, sekitar 1,5 detik. Sebelumnya semua host unduhan ikut diurai setiap kali episode dibuka (3-8 detik), yang membuat tombol putar menggantung dan memicu pesan timeout preparing download pada unduhan. Host unduhan (Mp4Upload/Pixeldrain) hanya dipakai bila master gagal; DoodStream dicoba paling akhir karena selalu 403 untuk permintaan biasa. Satu sesi CSRF dan satu pasangan kunci ECDH untuk seluruh episode. HLS kuroplayer 5 kualitas (240p-1080p). Domain bisa berpindah; atur di Pengaturan sumber."
    }
   ],
   "order": 5
  },
  {
   "name": "Oploverz",
   "fullName": "Oploverz",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": true,
   "domain": "oploverz.mov",
   "version": "0.2.15",
   "icon": "../icons/oploverz.png",
   "color": "#b6b0b0",
   "desc": "Anime sub Indo musiman, dengan daftar seri pilihan di tab Populer.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "30 Des 2026",
   "servers": "Filedon (.mp4/.mkv), Abyss (.mp4), Upbolt (HLS)",
   "speed": "1080p lambat",
   "serverNotes": "Episode baru hampir semuanya Filedon, tiap kualitas dalam MP4, MKV, dan MKV hemat (x265, sekitar separuh ukurannya; pilih ini untuk unduhan hemat kuota). Abyss 1080p bisa ±10–20 menit per episode. Anime lama memakai file asli Filedon (480p–1080p), tidak lagi hanya 360p.",
   "issue": "Kadang muncul verifikasi Cloudflare: ketuk WebView di layar error, lalu buka episodenya lagi. Download 1080p bisa makan 10–20 menit per episode, jadi lebih baik download di 720p ke bawah.",
   "summary": "Data dari API situs.",
   "log": [
    {
     "v": "0.2.15",
     "title": "",
     "text": "episode yang servernya hanya bernama \"HD\" kini berlabel sesuai berkasnya (misalnya 1080p), jadi ikut terpilih oleh Kualitas yang diutamakan. Sejak akhir Des 2026 situs hanya memakai Filedon untuk streaming (480p-1080p, MP4 dan MKV) dan VikingFile untuk unduhan; VikingFile tidak dipakai karena berupa halaman unduhan. Episode di upbolt dan abyssplayer bisa diputar langsung; bila upbolt menampilkan tantangan Cloudflare, selesaikan lewat tombol WebView atau atur FlareSolverr. Tab Popular berisi seri berlabel hot."
    },
    {
     "v": "0.2.14",
     "title": "",
     "text": "File unduhan kini diberi keterangan format (MKV, MKV hemat = x265 yang ukurannya sekitar separuh), jadi tiga pilihan 1080p tidak lagi tampak sama. Server yang hanya bernama 'HD' kini menampilkan kualitas aslinya (mis. 1080p) dan ikut terurut sesuai Kualitas yang diutamakan."
    },
    {
     "v": "0.2.13",
     "title": "",
     "text": "Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
    },
    {
     "v": "0.2.12",
     "title": "",
     "text": "memperbaiki error \"tidak ada server yang bisa diputar\" di semua episode. Situs pindah ke oploverz.xin dan daftar server episode tidak lagi dikirim lewat API, jadi kini dibaca dari halaman episode. Ekstensi memakai alamat oploverz.mov (halaman Web Asli) yang selalu meneruskan ke domain aktif. Jika kolom Domain situs di Pengaturan sumber berisi alamat lama, kosongkan."
    },
    {
     "v": "0.2.11",
     "title": "",
     "text": "Server Mp4Upload kembali berfungsi (Mp4Upload mengganti pemutarnya, Des 2026)."
    },
    {
     "v": "0.2.10",
     "title": "",
     "text": "Server Filedon tidak lagi otomatis berlabel 1080p: resolusinya dibaca dari nama file, dan dibiarkan kosong bila memang tidak tercantum."
    },
    {
     "v": "0.2.9",
     "title": "",
     "text": "Label kualitas video Google (Blogger/Desustream) kini dibaca dari videonya sendiri, bukan dari tulisan situs yang sering keliru (misalnya \"480p\" yang ternyata 360p)."
    },
    {
     "v": "0.2.8",
     "title": "",
     "text": "anime lama yang dulu hanya 360p (Blogger) kini juga memakai file asli dari server Filedon dan Pixeldrain, biasanya 480p–1080p, dan bisa diunduh. File tanpa keterangan resolusi diberi label \"file asli\"."
    },
    {
     "v": "0.2.7",
     "title": "",
     "text": "episode dari server Upbolt kini juga bisa diunduh (sebelumnya hanya Abyss). Unduhan Upbolt berupa HLS dan mengikuti Kualitas yang diutamakan."
    },
    {
     "v": "0.2.6",
     "title": "catatan unduhan",
     "text": "server Abyss membatasi kecepatan per koneksi (sering hanya 0,2–0,5 MB/s) dan aplikasi mengunduh satu episode per sumber dengan satu koneksi, jadi unduhan 1080p (±200–400 MB) bisa makan 10–20 menit per episode. Untuk mengunduh disarankan memilih kualitas 720p ke bawah di Kualitas yang diutamakan (480p biasanya hanya beberapa menit). Streaming tidak terpengaruh."
    },
    {
     "v": "0.2.5",
     "title": "",
     "text": "perbaikan v0.2.4 ternyata tidak berjalan di HP karena klien HTTP bawaan aplikasi selalu mengikuti pengalihan. Kini memakai klien yang bisa berhenti di pengalihan, jadi unduhan tidak lagi gagal 403."
    },
    {
     "v": "0.2.4",
     "title": "",
     "text": "memperbaiki unduhan yang gagal dengan \"status 403\". Server Abyss mengalihkan video ke server lain yang hanya menerima permintaan dari halaman player, dan pengunduh aplikasi kehilangan informasi itu saat dialihkan. Ekstensi kini langsung memberi alamat tujuan akhirnya."
    },
    {
     "v": "0.2.3",
     "title": "",
     "text": "memperbaiki error \"tidak ada server yang bisa diputar (player.abyssplayer.com)\" yang muncul di sebagian episode (kira-kira 1 dari 20), karena data terenkripsi Abyss terpotong satu byte."
    },
    {
     "v": "0.2.2",
     "title": "",
     "text": "episode bisa diunduh (tombol unduh Mangayomi). Server Abyss memberi file .mp4 per resolusi (1080p/720p/480p), jadi unduhan mengikuti Kualitas yang diutamakan."
    }
   ],
   "order": 6
  },
  {
   "name": "Anoboy",
   "fullName": "Anoboy",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": true,
   "domain": "anoboy.art",
   "version": "0.1.8",
   "icon": "../icons/anoboy.png",
   "color": "#b1915c",
   "desc": "Situs anime sub Indo lama dengan katalog besar, termasuk serial panjang.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "21 Des 2026",
   "servers": "YourUpload, Mp4Upload",
   "speed": "±3 MB/s",
   "serverNotes": "Sampai 1080p (Mp4Upload dari daftar unduhan, bila filenya masih ada). Episode yang hanya punya Blogger: ±12 menit.",
   "issue": "",
   "summary": "Domain Anoboy sering berpindah: pilih di 'Domain cepat' atau isi 'Domain manual' di Pengaturan. Hanya domain build yang sama (mis. anoboy.at) yang didukung; .by/.ws beda struktur. Player situs maksimal 720p; 1080p datang dari file Mp4Upload di daftar unduhan (v0.1.4).",
   "log": [
    {
     "v": "0.1.8",
     "title": "",
     "text": "Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
    },
    {
     "v": "0.1.7",
     "title": "",
     "text": "memperbaiki daftar episode yang kosong. Situs pindah ke anoboy.art, dan ekstensi mencari tautan seri dengan alamat lama, jadi setiap anime gagal dibuka. Jika kolom Domain manual di Pengaturan berisi anoboy.at, kosongkan."
    },
    {
     "v": "0.1.6",
     "title": "",
     "text": "Server Mp4Upload 720p/1080p kini benar-benar muncul di aplikasi (sebelumnya hanya terbaca di pengujian laptop)."
    },
    {
     "v": "0.1.5",
     "title": "",
     "text": "Server Mp4Upload kembali berfungsi (Mp4Upload mengganti pemutarnya, Des 2026)."
    },
    {
     "v": "0.1.4",
     "title": "",
     "text": "File Mp4Upload 720p/1080p (bahkan 1440p di sebagian One Piece) dari daftar unduhan kini ikut menjadi server. File yang sudah dihapus otomatis dilewati."
    },
    {
     "v": "0.1.3",
     "title": "",
     "text": "Label kualitas video Google (Blogger/Desustream) kini dibaca dari videonya sendiri, bukan dari tulisan situs yang sering keliru (misalnya \"480p\" yang ternyata 360p)."
    },
    {
     "v": "0.1.2",
     "title": "",
     "text": "episode bisa diunduh (tombol unduh Mangayomi). Server YourUpload (cepat, sekitar 3 MB/s) didahulukan. Bila episode hanya punya Blogger, unduhan tetap bisa tetapi lambat (sekitar 12 menit per episode) karena Google membatasi kecepatannya."
    }
   ],
   "order": 7
  },
  {
   "name": "Animangahub",
   "fullName": "Animangahub",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": true,
   "domain": "animeindo.cloud",
   "version": "0.1.11",
   "icon": "../icons/animangahub.png",
   "color": "#982a28",
   "desc": "Anime sub Indo dengan katalog judul baru dan lama.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "22 Des 2026",
   "servers": "Filedon dll.",
   "speed": "",
   "serverNotes": "",
   "issue": "Situs selalu meminta verifikasi Cloudflare, jadi data dibaca lewat WebView aplikasi. Halaman pertama butuh beberapa detik; setelah itu hasilnya disimpan sementara (daftar 5 menit, detail dan episode 30 menit), jadi membuka ulang terasa cepat. Bila muncul error, ketuk WebView, tunggu sampai halaman situs tampil, kembali, lalu muat ulang.",
   "summary": "Video utama Blogger (kualitas seadanya). Mirror Filedon/Pixeldrain membawa 1080p MP4 maupun MKV; keduanya diambil lewat redirector link.desustream.com yang membalas 302 ke host aslinya, jadi tidak ada gerbang yang perlu ditembus. Domain bisa berpindah; atur di Pengaturan.",
   "log": [
    {
     "v": "0.1.11",
     "title": "",
     "text": "Jauh lebih cepat saat situs memasang verifikasi Cloudflare: setelah sekali ditolak, ekstensi langsung memakai WebView selama 30 menit (tidak lagi mencoba HTTP dulu tiap halaman), dan hasil terakhir disimpan sementara (daftar 5 menit, detail dan server episode 30 menit), jadi kembali ke daftar atau membuka ulang anime tidak memuat WebView lagi. Verifikasi yang meminta ketukan kini langsung dilaporkan dalam sekitar 6 detik, bukan menunggu 23 detik."
    },
    {
     "v": "0.1.10",
     "title": "",
     "text": "Bila situs menolak dengan verifikasi Cloudflare, data kini dibaca lewat WebView aplikasi (seperti browser biasa), jadi daftar, detail, dan episode tetap terbuka; tiap halaman butuh beberapa detik lebih lama. Bila verifikasinya meminta interaksi, ketuk WebView sekali, selesaikan, lalu muat ulang."
    },
    {
     "v": "0.1.9",
     "title": "",
     "text": "Situs kini selalu meminta verifikasi Cloudflare. Sebelumnya, walau sudah diselesaikan di WebView, situs tetap menolak karena ekstensi memakai identitas browser yang berbeda dari WebView; sekarang cukup buka WebView sekali (tunggu sampai halaman situs tampil), kembali, lalu muat ulang."
    },
    {
     "v": "0.1.8",
     "title": "",
     "text": "Episode terbuka sekitar 3 kali lebih cepat (dari 5–6 detik menjadi sekitar 2 detik): server dimuat bersamaan. Tautan server Filedon/Pixeldrain kini dibuka langsung tanpa WebView, yang sebelumnya selalu dipakai di HP sehingga lambat dan hanya sebagian server yang muncul."
    },
    {
     "v": "0.1.7",
     "title": "",
     "text": "Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
    },
    {
     "v": "0.1.6",
     "title": "",
     "text": "Server Mp4Upload kembali berfungsi (Mp4Upload mengganti pemutarnya, Des 2026)."
    },
    {
     "v": "0.1.5",
     "title": "",
     "text": "Server Filedon tidak lagi otomatis berlabel 1080p: resolusinya dibaca dari nama file, dan dibiarkan kosong bila memang tidak tercantum."
    },
    {
     "v": "0.1.4",
     "title": "",
     "text": "Label kualitas video Google (Blogger/Desustream) kini dibaca dari videonya sendiri, bukan dari tulisan situs yang sering keliru (misalnya \"480p\" yang ternyata 360p)."
    }
   ],
   "order": 8
  },
  {
   "name": "Astronime",
   "fullName": "Astronime",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": true,
   "domain": "astronime.com",
   "version": "0.1.4",
   "icon": "../icons/astronime.png",
   "color": "#919191",
   "desc": "Anime sub Indo rilisan musiman.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "21 Des 2026",
   "servers": "Hydrax (.mp4)",
   "speed": "Cepat",
   "serverNotes": "Diuji di HP: download 1080p lebih cepat dari Oploverz.",
   "issue": "Server Apollo belum bisa dipakai, jadi video hanya dari Hydrax. Sebagian anime lama hanya tersedia sampai 720p.",
   "summary": "Domain bisa berpindah; atur di Pengaturan sumber. Video dari server Hydrax (sampai 1080p) dan bisa diunduh lewat tombol unduh Mangayomi; kualitas unduhan mengikuti Kualitas yang diutamakan. Server Apollo belum didukung.",
   "log": [
    {
     "v": "0.1.4",
     "title": "",
     "text": "Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
    },
    {
     "v": "0.1.3",
     "title": "",
     "text": "domain pindah ke astronime.com (astronime.id sudah tidak aktif); jika kolom Domain situs di Pengaturan sumber berisi astronime.id, kosongkan."
    },
    {
     "v": "0.1.2",
     "title": "",
     "text": "Server Mp4Upload kembali berfungsi (Mp4Upload mengganti pemutarnya, Des 2026)."
    },
    {
     "v": "0.1.1",
     "title": "",
     "text": "peringatan unduhan 1080p lambat dihapus, karena di HP unduhannya ternyata cepat."
    }
   ],
   "order": 9
  },
  {
   "name": "Anichin",
   "fullName": "Anichin (Donghua)",
   "kind": "donghua",
   "nsfw": false,
   "cloudflare": true,
   "domain": "anichin.moe",
   "version": "0.1.5",
   "icon": "../icons/anichin.png",
   "color": "#ed523a",
   "desc": "Khusus donghua (animasi China) sub Indo.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "21 Des 2026",
   "servers": "OK.ru (.mp4), Rumble (.mp4), D-Tube (HLS), Abyss",
   "speed": "±0,8 MB/s",
   "serverNotes": "Sampai 1080p (±10 menit per episode). Sub Indonesia.",
   "issue": "Sebagian anime lama tidak punya video OK.ru lagi karena sudah dihapus dari OK.ru. Kalau ada server lain (Rumble, Streamruby, Abyss), video tetap bisa diputar dari sana. Rumble butuh DNS Pribadi/DoH karena rumble.com diblokir ISP. Server Dailymotion dan Odysee tidak bisa dipakai (videonya hanya bisa diputar di browser / dikunci).",
   "summary": "Khusus donghua (animasi China) subtitle Indonesia. Video dari OK.ru (sampai 1080p) dan server cadangan (Abyss, VidHide, DoodStream); bisa diunduh lewat tombol unduh Mangayomi. Domain bisa berpindah: alamat terbaru diumumkan di anichin.care, lalu atur di Pengaturan sumber.",
   "log": [
    {
     "v": "0.1.5",
     "title": "",
     "text": "Server baru D-Tube (360p/720p)."
    },
    {
     "v": "0.1.4",
     "title": "",
     "text": "Server baru Rumble (file asli .mp4 sampai 1080p) dan Streamruby (360p–1080p), serta VidHide dari mirror baru. Semua server dimuat bersamaan, jadi episode terbuka lebih cepat walau servernya lebih banyak. Server Rumble butuh DNS Pribadi Android atau DoH aplikasi, karena rumble.com diblokir ISP; tanpa itu Rumble dilewati dan server lain tetap dipakai."
    },
    {
     "v": "0.1.3",
     "title": "",
     "text": "Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
    },
    {
     "v": "0.1.2",
     "title": "",
     "text": "Server Mp4Upload kembali berfungsi (Mp4Upload mengganti pemutarnya, Des 2026)."
    },
    {
     "v": "0.1.1",
     "title": "",
     "text": "server OK.ru lebih andal; bila OK.ru sesekali menjawab kosong, ekstensi mencoba sekali lagi."
    }
   ],
   "order": 10
  },
  {
   "name": "AnimeXin",
   "fullName": "AnimeXin (Donghua)",
   "kind": "donghua",
   "nsfw": false,
   "cloudflare": true,
   "domain": "animexin.dev",
   "version": "0.1.6",
   "icon": "../icons/animexin.png",
   "color": "#a6d504",
   "desc": "Khusus donghua, dengan subtitle Indonesia dan Inggris.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "21 Des 2026",
   "servers": "OK.ru (.mp4), Rumble (.mp4)",
   "speed": "±0,8 MB/s",
   "serverNotes": "Sampai 1080p. Bawaan hanya Sub Indo; ganti lewat Pengaturan sumber → Bahasa subtitle (Sub English / semua bahasa).",
   "issue": "Video utamanya dari OK.ru dan Rumble. Rumble butuh DNS Pribadi/DoH karena rumble.com diblokir ISP. Anime lama yang videonya sudah dihapus dari OK.ru hanya bisa diputar kalau Rumble atau server cadangan (DoodStream) lagi bisa diakses. Server Dailymotion dan Odysee tidak bisa dipakai.",
   "summary": "Khusus donghua (animasi China). Tiap episode tersedia dengan subtitle Indonesia dan English; secara bawaan hanya server Sub Indo yang ditampilkan (bisa diubah di Pengaturan sumber → Bahasa subtitle). Video dari OK.ru (sampai 1080p) dan DoodStream sebagai cadangan; bisa diunduh lewat tombol unduh Mangayomi. Domain bisa berpindah; atur di Pengaturan sumber.",
   "log": [
    {
     "v": "0.1.6",
     "title": "",
     "text": "Server baru D-Tube (360p/720p)."
    },
    {
     "v": "0.1.5",
     "title": "",
     "text": "Server baru Rumble (file asli .mp4 sampai 1080p) dan Streamruby, dimuat bersamaan dengan OK.ru. Server Rumble butuh DNS Pribadi Android atau DoH aplikasi, karena rumble.com diblokir ISP; tanpa itu Rumble dilewati dan server lain tetap dipakai."
    },
    {
     "v": "0.1.4",
     "title": "",
     "text": "Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
    },
    {
     "v": "0.1.3",
     "title": "",
     "text": "Pengaturan baru 'Bahasa subtitle': tampilkan Sub Indo saja (bawaan; episode tanpa Sub Indo tetap bisa diputar dengan bahasa lain), hanya Sub Indo, Sub English, atau semua bahasa. Memuat video juga lebih cepat karena server bahasa lain tidak ikut dibuka."
    },
    {
     "v": "0.1.2",
     "title": "",
     "text": "Server Mp4Upload kembali berfungsi (Mp4Upload mengganti pemutarnya, Des 2026)."
    },
    {
     "v": "0.1.1",
     "title": "",
     "text": "label server Sub Indo / Sub English kini selalu terbaca dengan benar."
    }
   ],
   "order": 11
  },
  {
   "name": "Donghive",
   "fullName": "Donghive (Donghua)",
   "kind": "donghua",
   "nsfw": false,
   "cloudflare": true,
   "domain": "donghive.vip",
   "version": "0.1.0",
   "icon": "../icons/donghive.png",
   "color": "#857b59",
   "desc": "Khusus donghua sub Indo. Episode terbaru kadang baru punya server yang belum bisa diputar.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "22 Des 2026",
   "servers": "D-Tube (HLS), VidHide (HLS), OK.ru (.mp4)",
   "speed": "",
   "serverNotes": "D-Tube 360p–1080p.",
   "issue": "Episode baru sering hanya punya server Dailymotion dulu (tidak bisa diputar di luar pemutar Dailymotion); server D-Tube/OK.ru biasanya menyusul. Judul yang sama biasanya juga ada di Anichin, yang servernya lebih lengkap.",
   "summary": "Khusus donghua (animasi China) subtitle Indonesia, dari Donghive (dulu Donghub). Video dari D-Tube (360p/720p), VidHide, dan OK.ru (sampai 1080p). Server Dailymotion yang paling banyak dipakai situs tidak bisa diputar di luar pemutar Dailymotion, jadi episode yang hanya punya Dailymotion tidak bisa diputar.",
   "log": [],
   "order": 12
  },
  {
   "name": "Doronime",
   "fullName": "Doronime",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": false,
   "domain": "doronime.id",
   "version": "0.1.9",
   "icon": "../icons/doronime.png",
   "color": "#ae1616",
   "desc": "Situs anime unduhan (.mkv sampai 1080p). Episode lama sering sudah dihapus dari Google Drive.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "30 Des 2026",
   "servers": "Google Drive (.mkv), AceFile, mirror situs",
   "speed": "",
   "serverNotes": "Sampai 1080p. Berkas utuh (bukan HLS), jadi unduhan besar (±0,2–0,6 GB per episode). AceFile diputar dari berkas Drive yang sama (pemutarnya sendiri wajib login), jadi ia ditawarkan sebagai cadangan bila jalur Drive gagal. Server GDrive dan AceFile keduanya ada di Pengaturan → Server yang diutamakan. Episode yang tautannya lewat gerbang iklan diselesaikan lewat WebView app saat memutar. Rantai unduhannya tidak memakai DoH aplikasi; jika daftar tampil tetapi episode gagal, pakai DNS Pribadi Android atau VPN.",
   "issue": "Situs unduhan. Sejak akhir Desember 2026 kebanyakan episode baru diunggah sebagai arsip ZIP, bukan video, jadi tidak bisa diputar di aplikasi (pesan error menyebut ZIP/RAR; unduh lewat WebView lalu ekstrak). Episode yang masih .mkv tetap lancar, tetapi banyak berkas Google Drive episode lama sudah dihapus pengunggahnya, jadi episode itu tidak bisa diputar (pesan error menyebut \"berkas Google Drive tidak bisa diakses\"). Sebagian tautan lewat gerbang iklan yang hanya bisa diselesaikan di WebView; bila gagal, buka episode lewat WebView dan unduh manual. Membuka banyak episode dalam waktu singkat bisa membuat situs menolak sementara (coba lagi beberapa menit kemudian).",
   "summary": "Situs unduhan (tanpa pemutar).",
   "log": [
    {
     "v": "0.1.9",
     "title": "",
     "text": "sejak akhir Des 2026 kebanyakan episode baru diunggah Doronime sebagai arsip ZIP (bukan video), yang membuat pemutar memuat terus tanpa hasil; berkas ZIP/RAR kini dilewati dan aplikasi langsung memberi tahu alasannya. Episode yang masih berupa .mkv tetap diputar seperti biasa."
    },
    {
     "v": "0.1.8",
     "title": "",
     "text": "Episode yang tautannya langsung mengarah ke Google Drive atau AceFile (tanpa pemendek) kini bisa diputar; sebelumnya dianggap gerbang iklan dan gagal."
    },
    {
     "v": "0.1.7",
     "title": "",
     "text": "Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
    },
    {
     "v": "0.1.6",
     "title": "",
     "text": "pesan error menyebut langkah yang gagal (halaman unduhan, safelink, /go, Google Drive) plus petunjuk DNS Pribadi bila situs terblokir; tanggal episode juga muncul di AnymeX; label AceFile disamakan dengan GDrive."
    },
    {
     "v": "0.1.5",
     "title": "",
     "text": "daftar Server yang diutamakan berisi GDrive dan AceFile, dan tiap entri video kini membawa nama servernya (sebelumnya GDrive tidak berlabel, jadi pengaturan server tidak pernah cocok). AceFile ditawarkan sebagai cadangan jika jalur Google Drive gagal — berkasnya memang sama, jadi menampilkannya bersamaan hanya menggandakan kualitas."
    },
    {
     "v": "0.1.4",
     "title": "",
     "text": "AceFile jadi server (diputar dari berkas Drive yang sama, tanpa akun); mirror berkas situs bisa diunduh."
    },
    {
     "v": "0.1.3",
     "title": "",
     "text": "mirror berkas situs dikenali."
    },
    {
     "v": "0.1.2",
     "title": "",
     "text": "referer ke Google Drive dihapus."
    },
    {
     "v": "0.1.1",
     "title": "",
     "text": "gerbang iklan dibuka di WebView. Berkas .mkv softsub. Situs diblokir DNS operator Indonesia; pakai DNS Pribadi (dns.adguard-dns.com) atau VPN. Domain bisa berpindah; atur di Pengaturan sumber."
    }
   ],
   "order": 13
  },
  {
   "name": "Sokuja",
   "fullName": "Sokuja",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": false,
   "domain": "x6.sokuja.uk",
   "version": "0.1.0",
   "icon": "../icons/sokuja.png",
   "color": "#8d92a6",
   "desc": "Fansub anime sub Indo, video MP4 langsung sampai 1080p tanpa iklan.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "22 Des 2026",
   "servers": "File .mp4 server Sokuja",
   "speed": "±4,5 MB/s",
   "serverNotes": "480p, 720p, 1080p langsung dari server fansub Sokuja (tanpa pemutar/iklan). Episode lama yang videonya tidak ada di server bisa diunduh batch-nya dari situs.",
   "issue": "",
   "summary": "Anime subtitle Indonesia dari fansub Sokuja. Video berupa file MP4 langsung dari server Sokuja (480p, 720p, 1080p), jadi cepat diputar dan bisa diunduh lewat tombol unduh Mangayomi. Katalog bisa disaring menurut status, tipe, genre, dan urutan (filter berlaku tanpa kata kunci).",
   "log": [],
   "order": 14
  },
  {
   "name": "Nimegami",
   "fullName": "Nimegami",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": false,
   "domain": "nimegami.id",
   "version": "0.1.0",
   "icon": "../icons/nimegami.png",
   "color": "#2b7bfc",
   "desc": "Katalog sekitar 4.500 judul anime sub Indo, termasuk judul lama.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "22 Des 2026",
   "servers": "File .mp4 HiAnime & BerkasDrive",
   "speed": "±3 MB/s",
   "serverNotes": "HiAnime 720p/1080p dengan subtitle Indonesia terpisah (dipasang otomatis saat diputar, tidak ikut terunduh); BerkasDrive 360p–1080p untuk judul lama. Episode yang hanya ada di situs unduhan (Filesim, LetsUp, Mega) dilewati.",
   "issue": "Sebagian episode (terutama yang diambil dari fansub lain) hanya tersedia di situs unduhan seperti Filesim, LetsUp, atau Mega, jadi tidak bisa diputar. Subtitle HiAnime tidak ikut terunduh; saat menonton hasil unduhan, video tampil tanpa subtitle.",
   "summary": "Katalog besar (sekitar 4.500 judul, termasuk anime lama). Video berupa file MP4 langsung: HiAnime (720p/1080p, subtitle Indonesia terpisah yang otomatis dipasang) dan BerkasDrive (360p-720p, untuk judul lama). Bisa diunduh lewat tombol unduh Mangayomi; subtitle HiAnime tidak ikut terunduh. Katalog bisa disaring menurut urutan, status, format, tahun, dan genre.",
   "log": [],
   "order": 15
  },
  {
   "name": "Kuramanime",
   "fullName": "Kuramanime",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": false,
   "domain": "v21.kuramanime.bet",
   "version": "0.1.0",
   "icon": "../icons/kuramanime.png",
   "color": "#cc491e",
   "desc": "Katalog besar anime sub Indo. Butuh DNS Pribadi karena domainnya diblokir ISP.",
   "quality": "720p",
   "download": "Bisa",
   "updated": "22 Des 2026",
   "servers": "File .mp4 Kuramadrive",
   "speed": "±10 MB/s",
   "serverNotes": "360p, 480p, 720p dari penyimpanan Cloudflare R2 situs. Tautan video berlaku sekitar 14 jam; kalau unduhan gagal karena kedaluwarsa, buka episodenya lagi lalu ulangi.",
   "issue": "Domainnya diblokir ISP: aktifkan DNS Pribadi di Android (mis. dns.google), kalau tidak daftar anime kosong. Video dibaca dari pemutar situs lewat WebView, jadi membuka episode butuh beberapa detik. Kualitas maksimal 720p.",
   "summary": "Katalog besar (sekitar 3.900 judul). Video dari server Kuramadrive berupa file MP4 langsung (360p, 480p, 720p) yang dibaca dari pemutar situs lewat WebView aplikasi, jadi membuka episode butuh beberapa detik dan bisa diunduh. Domain Kuramanime diblokir ISP: aktifkan DNS Pribadi (mis. dns.google atau one.one.one.one) di Android. Katalog bisa disaring menurut urutan, kategori, dan genre.",
   "log": [],
   "order": 16
  },
  {
   "name": "Alqanime",
   "fullName": "Alqanime",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": true,
   "domain": "alqanime.net",
   "version": "0.1.1",
   "icon": "../icons/alqanime.png",
   "color": "#ff0000",
   "desc": "Situs unduhan anime sub Indo, MP4 sampai 1080p dari AceFile dan PixelDrain.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "30 Des 2026",
   "servers": "File .mp4 AceFile (Google Drive) & PixelDrain",
   "speed": "±3 MB/s",
   "serverNotes": "Sampai 1080p. AceFile (±3 MB/s) didahulukan; PixelDrain (±1 MB/s) jadi cadangan. Berkas utuh, bukan HLS (±200–550 MB per episode 1080p). Berkas dicek dulu sebelum ditawarkan, jadi yang sudah dihapus tidak muncul.",
   "issue": "Situs unduhan tanpa pemutar. Episode baru lancar sampai 1080p; episode lama sering hanya tersedia sebagai batch/folder (tidak muncul di daftar episode) atau berkasnya sudah dihapus. Server ReShare, GoFile, MediaFire, dan TeraBox tidak dipakai. Situs juga memuat judul dewasa (genre Hentong/Erotica), yang tidak dimasukkan ke filter genre. Banyak episode judul dewasa hanya punya tautan iklan ouo.io: episode itu tampil dengan tanda \"(ouo.io)\" dan harus diunduh manual lewat WebView.",
   "summary": "Situs unduhan anime sub Indo.",
   "log": [
    {
     "v": "0.1.1",
     "title": "",
     "text": "episode yang tautannya hanya lewat ouo.io (sering di judul dewasa) kini tetap tampil dengan tanda \"(ouo.io)\", jadi daftar episode tidak lagi kosong atau melompat; saat dibuka, aplikasi menjelaskan bahwa episode itu harus diunduh manual lewat WebView. Label kualitas \"1080\" diperbaiki jadi 1080p. Video MP4 sampai 1080p dari AceFile (berkas Google Drive) dan PixelDrain; keduanya bisa diunduh. ReShare dan GoFile tidak dipakai (ReShare memakai captcha, GoFile butuh token khusus situsnya). Episode lama sering hanya tersedia sebagai batch atau folder, atau berkasnya sudah dihapus, jadi tidak bisa diputar."
    }
   ],
   "order": 17
  },
  {
   "name": "AnimeSail",
   "fullName": "AnimeSail",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": true,
   "domain": "anisail.com",
   "version": "0.1.0",
   "icon": "../icons/animesail.png",
   "color": "#ea386e",
   "desc": "Fansub lama dengan banyak server per episode, sampai 1080p (PixelDrain, Filedon, Mp4Upload, Abyss).",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "28 Des 2026",
   "servers": "File .mp4 PixelDrain, Filedon, Mp4Upload, Abyss, Krakenfiles",
   "speed": "",
   "serverNotes": "Sampai 1080p bila situsnya menyediakan. File PixelDrain (termasuk tautan berbagi /d/) didahulukan dan dicek dulu sebelum ditawarkan, jadi yang sudah dihapus tidak muncul. Diuji: berkas 1080p keempat server utama utuh (1920×1080 dengan audio).",
   "issue": "Domain kini anisail.com (animesail.com dialihkan ke sana). Episode baru umumnya punya 1080p; episode lama dan sebagian rilisan hanya sampai 720p. Server AceFile, Mixdrop, Mega, VikingFile, BuzzHeavier, Dropbox, dan pemutar lokal situs (\"lokal\"/\"kamado\") tidak dipakai; episode yang hanya punya server itu tidak bisa diputar. Tab Populer memakai daftar \"Lagi Rame\" di beranda (satu halaman), dan pencarian situs hanya punya satu halaman hasil.",
   "summary": "Fansub AnimeSail (domain kini anisail.com). Banyak server per episode, sampai 1080p: PixelDrain, Filedon, Mp4Upload, Abyss, Krakenfiles, dan DoodStream. Episode bisa diunduh (berkas MP4 PixelDrain didahulukan). AceFile tidak dipakai karena berkasnya tidak bisa dibaca di luar pemutar AceFile. Mixdrop, Mega, VikingFile, BuzzHeavier, Dropbox, serta pemutar lokal situs tidak dipakai. Tab Popular memakai daftar \"Lagi Rame\" di beranda situs (satu halaman).",
   "log": [],
   "order": 18
  },
  {
   "name": "Zoronime",
   "fullName": "Zoronime",
   "kind": "anime",
   "nsfw": false,
   "cloudflare": false,
   "domain": "zoronime.live",
   "version": "0.1.0",
   "icon": "../icons/zoronime.png",
   "color": "#737373",
   "desc": "Anime sub Indo yang rajin update, sampai 1080p dari Wibufile, Filedon, PixelDrain, dan AceFile.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "30 Des 2026",
   "servers": "File .mp4 Wibufile & Filedon (episode lama), .mp4/.mkv PixelDrain & AceFile (Google Drive)",
   "speed": "",
   "serverNotes": "Sampai 1080p. Episode baru memakai berkas unduhan PixelDrain/AceFile; blok x265 dan GoFile/MediaFire tidak dipakai.",
   "issue": "Episode baru hanya punya server stream Blogspot 360p dan Mega (tidak dipakai); 480p sampai 1080p diambil dari berkas unduhan PixelDrain dan AceFile, jadi kadang hanya PixelDrain yang muncul bila AceFile tidak menyediakan berkasnya. PixelDrain punya batas unduhan harian. Sebagian rilisan adalah salinan Samehadaku.",
   "summary": "Anime sub Indo, rajin update. Video sampai 1080p: episode lama dari Wibufile dan Filedon, episode baru dari berkas unduhan PixelDrain dan AceFile (MP4/MKV); semuanya bisa diunduh lewat tombol unduh Mangayomi. Blogspot 360p jadi cadangan. Server Mega dan GoFile tidak dipakai. Domain bisa berpindah; atur di Pengaturan sumber.",
   "log": [],
   "order": 19
  },
  {
   "name": "CA3D",
   "fullName": "CA3D (Donghua)",
   "kind": "donghua",
   "nsfw": false,
   "cloudflare": false,
   "domain": "ca3d.site",
   "version": "0.1.0",
   "icon": "../icons/ca3d.png",
   "color": "#2469ab",
   "desc": "Khusus donghua 3D sub Indo, OK.ru sampai 1080p. Sebagian episode hanya ada di Dailymotion.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "30 Des 2026",
   "servers": "File .mp4 OK.ru, Rumble",
   "speed": "",
   "serverNotes": "Sampai 1080p dari OK.ru, dengan Rumble sebagai cadangan.",
   "issue": "Sekitar 1 dari 5 episode hanya tersedia di Dailymotion: episode itu ditandai \"(Dailymotion)\" dan tidak bisa diputar di aplikasi. Server Rumble butuh DNS Pribadi Android atau DoH aplikasi karena rumble.com diblokir ISP; tanpa itu OK.ru tetap dipakai.",
   "summary": "Khusus donghua (animasi China 3D) subtitle Indonesia. Video dari OK.ru sampai 1080p, dengan Rumble, D-Tube dan VidHide sebagai cadangan; bisa diunduh lewat tombol unduh Mangayomi. Episode yang hanya punya Dailymotion ditandai \"(Dailymotion)\" dan tidak bisa diputar di aplikasi. Server Rumble butuh DNS Pribadi Android atau DoH aplikasi, karena rumble.com diblokir ISP. Domain bisa berpindah; atur di Pengaturan sumber.",
   "log": [],
   "order": 20
  },
  {
   "name": "Nekopoi",
   "fullName": "Nekopoi",
   "kind": "nsfw",
   "nsfw": true,
   "cloudflare": true,
   "domain": "nekopoi.care",
   "version": "0.2.15",
   "icon": "../icons/nekopoi.png",
   "color": "#f3cddb",
   "desc": "Anime hentai, JAV, dan animasi dewasa sub Indo (18+).",
   "quality": "720p",
   "download": "Bisa",
   "updated": "21 Des 2026",
   "servers": "DoodStream (playmogo/my3cloud), PeePlayer, AsiaStream, Streampoi",
   "speed": "",
   "serverNotes": "Konten dewasa (18+). Server 1 360p/480p, server 2 720p.",
   "issue": "Konten dewasa (18+/NSFW). Situs diblokir lewat DNS operator: pakai DNS Pribadi Android, mis. dns.adguard-dns.com. Domain bisa berpindah; ekstensi mengikuti pengalihan domain lama secara otomatis, atau atur di Pengaturan sumber. Sebagian episode yang hanya punya server Playmogo dibuka lewat WebView aplikasi karena server itu memasang verifikasi Cloudflare.",
   "summary": "Konten 18+. Situs diblokir lewat DNS operator. Cara tanpa VPN: Pengaturan Android > DNS Pribadi > dns.adguard-dns.com (membuka situs sekaligus memblokir iklan popunder).",
   "log": [
    {
     "v": "0.2.15",
     "title": "",
     "text": "Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
    },
    {
     "v": "0.2.14",
     "title": "",
     "text": "episode tidak lagi menggantung. Setiap permintaan kini punya batas waktu, dan batas itu dipakai bersama oleh semua percobaan klien — sebelumnya dua percobaan x 15 detik plus WebView 25 detik membuat pemutar menunggu hampir satu menit pada host yang diam. Host yang tidak menjawab tidak lagi dicoba ulang lewat WebView, dan handshake DoodStream dibatasi 8 detik karena embed yang hidup menjawab di bawah 1 detik. Pengaturan halaman nekopoi.care kini memakai identitas Android WebView lebih dulu, sehingga AnymeX tidak lagi ditolak Cloudflare."
    },
    {
     "v": "0.2.13",
     "title": "",
     "text": "server peestream/PeePlayer."
    },
    {
     "v": "0.2.12",
     "title": "",
     "text": "my3cloud dan AsiaStream. Domain bisa berpindah; atur di Pengaturan sumber."
    }
   ],
   "order": 21
  },
  {
   "name": "Minioppai",
   "fullName": "Minioppai",
   "kind": "nsfw",
   "nsfw": true,
   "cloudflare": false,
   "domain": "minioppai.org",
   "version": "0.1.0",
   "icon": "../icons/minioppai.png",
   "color": "#da004e",
   "desc": "Hentai sub Indo (18+) dari server Streampai milik situs, dengan subtitle Indonesia terpisah.",
   "quality": "1080p",
   "download": "Bisa",
   "updated": "30 Des 2026",
   "servers": "File .mp4 Streampai (cdn.minioppai.org, subtitle Indonesia terpisah), Abyss, Mp4Upload",
   "speed": "",
   "serverNotes": "Konten dewasa (18+). Subtitle Streampai berupa berkas .vtt terpisah; MediaFire dan mirrored.to tidak dipakai.",
   "issue": "Konten dewasa (18+/NSFW). Situs diblokir lewat DNS operator: pakai DNS Pribadi Android, mis. dns.adguard-dns.com. Sebagian besar episode hanya 480p; 1080p ada bila situs menyediakan Streampai 1080p, Abyss, atau Mp4Upload. Berkas lama kadang sudah dihapus dari server situs. Judul bertanda Loli/Shota sengaja tidak ditampilkan episodenya.",
   "summary": "Konten 18+. Hentai sub Indo dari server Streampai milik situs (MP4 langsung 480p/1080p dengan subtitle Indonesia terpisah), plus Abyss dan Mp4Upload bila ada; bisa diunduh lewat tombol unduh Mangayomi. Situs diblokir lewat DNS operator: pakai DNS Pribadi Android (mis. dns.adguard-dns.com). Judul bertanda Loli/Shota tidak ditampilkan episodenya. Domain bisa berpindah; atur di Pengaturan sumber.",
   "log": [],
   "order": 22
  }
 ],
 "faq": [
  {
   "q": "Bagaimana cara menambahkan ekstensi anime Indonesia di Mangayomi?",
   "a": [
    "Tutup Mangayomi, lalu ketuk Tambah ke Mangayomi dari HP dan pilih OK pada dialog Add Repository? .",
    "Cara manual: buka Jelajahi → Ekstensi → Anime , ketuk ikon + (Extension repos), lalu tempel URL https://raw.githubusercontent.com/KR-42/mangayomi-id-anime-extensions/main/anime_index.json . Setelah itu pilih sumber yang ingin dipasang."
   ]
  },
  {
   "q": "Apakah ekstensi anime sub Indo ini bisa dipakai di AnymeX?",
   "a": [
    "Bisa. AnymeX memakai format ekstensi yang sama dengan Mangayomi. Buka pengaturan Ekstensi di AnymeX, pilih tab Mangayomi , tambahkan repo anime, lalu tempel URL anime_index.json yang sama seperti di atas.",
    "Perhatian: AnymeX 3.2.x punya bug pada repo Mangayomi. Daftar repo tampil kosong setelah aplikasi dibuka ulang, URL yang sudah pernah dimasukkan ditolak, dan tombol update tidak pernah muncul. Ekstensi yang terpasang tetap berjalan. Untuk menambah ulang repo, pakai varian URL di tabel bug AnymeX ; untuk memperbarui ekstensi, copot lalu pasang ulang."
   ]
  },
  {
   "q": "Apakah ekstensinya gratis?",
   "a": [
    "Gratis dan sumber terbuka dengan lisensi Apache 2.0. Ekstensi tidak menambahkan iklan; video diputar dari server yang dipakai situs sumbernya."
   ]
  },
  {
   "q": "Situs pindah domain dan ekstensi berhenti bekerja",
   "a": [
    "Situs anime Indonesia sering berganti domain. Kamu tidak perlu memasang ulang: buka Ekstensi → Anime → (nama sumber) → Pengaturan , lalu isi Domain situs dengan alamat baru, misalnya https://situs-baru.example .",
    "Kosongkan kolom itu untuk kembali ke domain bawaan. Daftar anime di perpustakaanmu tidak hilang karena tautannya disimpan relatif."
   ]
  },
  {
   "q": "Daftar anime muncul, tetapi video tidak bisa diputar",
   "a": [
    "Beberapa situs dan server video diblokir DNS operator Indonesia. Atur Pengaturan Android → Jaringan → DNS Pribadi ke dns.adguard-dns.com , atau gunakan VPN.",
    "Coba juga pilih server lain di pemutar. Jika semua server gagal, laporkan nama sumber, judul, dan nomor episodenya."
   ]
  },
  {
   "q": "Muncul error Cloudflare",
   "a": [
    "Ketuk WebView di layar error, tunggu sampai halaman situs terbuka, lalu kembali dan muat ulang. Setelah itu ekstensi biasanya berjalan normal untuk beberapa waktu."
   ]
  },
  {
   "q": "Pembaruan ekstensi belum muncul di aplikasi",
   "a": [
    "Muat ulang daftar ekstensi (tarik ke bawah di halaman Ekstensi). GitHub menyimpan salinan lama beberapa menit, jadi versi baru bisa terlambat muncul.",
    "Mangayomi dan AnymeX memperbarui ekstensi secara terpisah, jadi periksa keduanya bila kamu memakai dua aplikasi itu.",
    "Di AnymeX tombol update ekstensi Mangayomi memang tidak pernah muncul karena bug AnymeX. Copot ekstensinya, lalu pasang lagi untuk mendapat versi terbaru."
   ]
  },
  {
   "q": "Kualitas unduhan tidak sesuai yang saya pilih",
   "a": [
    "Aplikasi mengunduh video teratas di daftar server. Urutannya diatur lewat Pengaturan sumber → Kualitas yang diutamakan . Hilangkan centang 1080p atau 720p bila ingin unduhan yang lebih hemat kuota."
   ]
  }
 ],
 "anymexBugs": [
  {
   "gejala": "Daftar repo Mangayomi tampil kosong setelah AnymeX dibuka ulang",
   "solusi": "Tidak perlu apa-apa. Ekstensi yang terpasang tidak hilang."
  },
  {
   "gejala": "URL yang pernah dimasukkan ditolak (“Could not save repository”)",
   "solusi": "Tambahkan ulang dengan varian URL refs/heads/main."
  },
  {
   "gejala": "Tombol update tidak pernah muncul",
   "solusi": "Copot ekstensinya lalu pasang lagi; periksa ulang pengaturan sumbernya setelah itu."
  }
 ]
};
