# Dokumentasi Lengkap Website Portofolio & CMS — Abrar Astafaraiz

Dokumen ini menjelaskan secara menyeluruh arsitektur perangkat lunak, tumpukan teknologi (*tech stack*), sistem desain visual, fitur halaman publik maupun panel Admin CMS, mekanisme keamanan, skema database, hingga rincian teknik animasi dan fisika interaksi yang digunakan pada website portofolio **Abrar Astafaraiz**.

---

## 1. Gambaran Umum Proyek

Website ini adalah platform **Personal Portfolio & Headless/Integrated Content Management System (CMS)** modern yang dibangun dengan pendekatan *full-stack* di atas **Next.js 16 (App Router)** dan **Supabase (PostgreSQL, Auth, Storage)**.

Tujuan utamanya adalah menggabungkan dua pengalaman yang biasanya terpisah:
1. **Halaman Publik Bergaya Editorial Interaktif (*Ink & Signal Design System*)** — cepat, kaya interaksi mikro dan *scroll-driven motion*, mendukung *Light/Dark Mode* independen, serta ramah SEO dan aksesibilitas.
2. **Studio Administrasi Mandiri (*Ink & Signal Studio CMS*)** — memungkinkan pemilik portofolio memperbarui profil, 3 foto cover depan, *fun facts*, daftar keahlian, studi kasus proyek beserta galeri gambar, sertifikat & piagam, riwayat organisasi, urutan seksi, tampilan logo/favicon, hingga metadata SEO secara langsung tanpa perlu mengubah kode atau melakukan *redeploy*.

---

## 2. Teknologi & Library Utama (*Tech Stack*)

### Core Framework & Bahasa
| Kategori | Teknologi | Versi | Peran Utama |
| :--- | :--- | :--- | :--- |
| **Framework Full-Stack** | **Next.js (App Router)** | `16.5.1` | Server Components, Route Handlers (`/api/*`), Dynamic Metadata, Cache Components, Partial Prefetching, & Turbopack. |
| **UI Library** | **React & React DOM** | `19.3.0` | Arsitektur komponen klien/server modern, hooks (`useSyncExternalStore`, `useMemo`, `useCallback`), dan *hydration* bersih. |
| **Bahasa Pemrograman** | **TypeScript** | `^5` | *Strict static typing* untuk seluruh entitas database, *API payload*, komponen UI, dan konfigurasi situs. |

### Styling, Tipografi & Ikonografi
| Teknologi | Versi | Peran Utama |
| :--- | :--- | :--- |
| **Tailwind CSS v4** (`@tailwindcss/turbopack`) | `^4` | *Utility-first styling* generasi ke-4 dengan CSS variables dinamis dan varian tema kustom (`@variant dark`). |
| **Google Fonts (`next/font/google`)** | Built-in | 4 keluarga font teroptimasi: **Bricolage Grotesque** (*Display/Heading*), **Inter** (*Body publik*), **JetBrains Mono** (*Metadata teknis/indeks*), dan **Plus Jakarta Sans** (*UI Admin CMS*). |
| **Lucide React** | `^1.59.0` | Ikon vektor konsisten untuk navigasi, indikator teknologi, kategori keahlian, dan aksi CMS (+ ikon SVG sosial kustom di `SocialIcons.tsx`). |

### Animasi & Interaksi
| Teknologi | Versi | Peran Utama |
| :--- | :--- | :--- |
| **Framer Motion** | `^14.3.0` | Fisika pegas (*spring*), *scroll-linked horizontal rail* (`useScroll`, `useTransform`), `AnimatePresence`, dan *ambient motion*. |
| **Custom rAF Smooth Scroll Engine** | Internal (`smooth-scroll.ts`) | Mesin *smooth scrolling* berbasis `requestAnimationFrame` dengan kurva *cubic ease-in-out*, durasi adaptif, dan sinkronisasi hash URL instan. |
| **CSS Custom Properties Spotlight** | Internal (`SpotlightCard.tsx`) | Efek sorotan cahaya radial mengikuti kursor secara langsung di level CSS tanpa memicu *React re-render*. |

### Backend, Database, Form & Validasi
| Teknologi | Versi | Peran Utama |
| :--- | :--- | :--- |
| **Supabase PostgreSQL (`@supabase/supabase-js`)** | `^2.118.0` | Penyimpanan relasional utama di cloud dengan proteksi *Row Level Security (RLS)*. |
| **Supabase SSR (`@supabase/ssr`)** | `^0.12.7` | Manajemen sesi autentikasi berbasis *HTTP cookies* pada Server/Proxy Guard (`src/proxy.ts`). |
| **Supabase Storage** | Cloud Bucket | Penyimpanan objek publik untuk foto profil, tangkapan layar proyek, foto piagam sertifikat (`portfolio-assets`), dan file pengaturan (`site-config`). |
| **React Hook Form + Zod** (`@hookform/resolvers`) | `^7.90.0` / `^3.25.76` | Validasi skema data dan manajemen form terstruktur (`src/lib/validation/schemas.ts`). |

---

## 3. Arsitektur Data 3-Lapis (*3-Tier Resilient Data Architecture*)

Salah satu keunggulan teknis utama proyek ini adalah sistem ketahanan datanya yang tidak pernah mati (*zero-downtime fallback*):

```text
[Pengunjung Publik / SSR]
       │
       ▼
ServerDataService.getPublishedContent()
  ├── Lapis 1 (Utama)   : Supabase PostgreSQL + Supabase Storage (`site-config/settings.json`)
  ├── Lapis 2 (Fallback): File Snapshot Lokal (`data/published-content.json`)
  └── Lapis 3 (Default) : Konstanta In-Memory (`INITIAL_*` pada `src/services/data-service.ts`)
```

- **Sinkronisasi Dua Arah di Admin (`AdminLayout` & API Routes):**
  Saat admin membuka `/admin`, `DataService.syncWithServer()` selalu menarik data *live* terbaru dari Supabase terlebih dahulu agar cache `localStorage` browser yang lama tidak pernah menimpa data terbaru di server.
- **Revalidasi Cache Otomatis:**
  Setiap operasi simpan atau hapus melalui `/api/content`, `/api/profile`, `/api/achievements`, `/api/settings`, dan `/api/admin/supabase` langsung memanggil `revalidatePath('/', 'page')` dan `revalidatePath('/', 'layout')` sehingga perubahan tampil seketika di halaman publik tanpa menunggu *rebuild*.

---

## 4. Sistem Desain Visual: *Ink & Signal*

### 4.1 Arsitektur Dual-Theme Independen (Publik vs Admin)
Website menyimpan preferensi tema halaman publik (`abrar_public_theme_pref`, default: **Dark / Obsidian Ink**) secara **terpisah** dari preferensi tema dashboard admin (`abrar_admin_theme_pref`, default: **Light / Warm Studio**):
- Diatur melalui atribut `<html data-public-theme="..." data-admin-theme="...">` pada `src/lib/theme/theme-context.tsx`.
- Dilengkapi **Anti-FOUC Inline Script** di dalam `<head>` (`src/app/layout.tsx`) yang membaca `localStorage` sebelum halaman melakukan *first paint*, sehingga tidak pernah terjadi kedipan warna (*flash of wrong theme*) saat halaman dimuat ulang.

### 4.2 Palet Warna & Atmosfer Per-Seksi
Setiap seksi pada halaman publik memiliki warna latar belakang atmosferik tersendiri (`--sec-*-bg`) agar transisi antar-bab terasa jelas namun tetap harmonis:

| Token / Elemen | Light Mode (*Warm Cream*) | Dark Mode (*Obsidian Ink*) |
| :--- | :--- | :--- |
| **Background Utama (`--pub-bg`)** | `#F4F1EA` | `#0B0B0F` |
| **Permukaan Kartu (`--pub-surface`)** | `#FFFFFF` | `#14141B` |
| **Teks Utama (`--pub-text`)** | `#121212` | `#F2F2EE` |
| **Aksen Signal (`--pub-accent`)** | `#C8FF3D` (*Signal Lime*) | `#C8FF3D` (*Signal Lime*) |
| **Teks Aksen Kontras (`--pub-accent-text`)** | `#2B5400` (*Deep Moss*, lolos WCAG AA) | `#C8FF3D` (*Signal Lime*) |
| **Hero / Showcase / About / Skills / Projects / Achievements / Experience / Contact** | `#F4F1EA` / `#EAE4D7` / `#F8F6F0` / `#EAF0E6` / `#EFEBE2` / `#E9EAEF` / `#F4EFE6` / `#E7ECE3` | `#0B0B0F` / `#101219` / `#0E1014` / `#0C1310` / `#121118` / `#0D111A` / `#131214` / `#0B110D` |

---

## 5. Rincian Lengkap Fitur Website Publik

### 5.1 Intro Curtain (`PageLoader.tsx`)
- Layar pembuka berdurasi ~2,95 detik bergaya konsol sinyal dengan grid teknis tipis, cahaya *Signal Lime* berdenyut, dua cincin orbital berputar berlawanan arah, logo utama, *progress bar* dengan kurva *ease-out* (`1 - (1 - r)^2.2`), serta status teks bertahap (*Initializing Ink & Signal* → *Loading Projects & Case Studies* → *Calibrating Motion & Surfaces* → *Ready to Explore*).
- Saat tirai terangkat ke atas (`y: '-100%'`), properti `pointerEvents: 'none'` langsung aktif sehingga menu Navbar bisa langsung diklik tanpa terhalang animasi penutupan.

### 5.2 Sticky Navbar & Command Palette (`Navbar.tsx` & `CommandPalette.tsx`)
- **Sticky Compact Header:** Transparan saat di puncak halaman dan otomatis berubah menjadi kaca buram (`backdrop-blur-md bg-[var(--pub-bg)]/90`) saat digulir.
- **Pelacak Seksi Aktif & Direct URL Navigation:** Menandai seksi aktif dengan indikator titik hijau/lime. Saat menu diklik sejak awal halaman dibuka, URL browser langsung berpindah ke `#section` tujuan tanpa melompat-lompat melewati hash seksi perantara.
- **Command Palette (`Ctrl+K` / `⌘K`):** Modal pencarian cepat bergaya *developer tool* untuk melompat ke seksi mana pun, mencari dan membuka halaman studi kasus proyek berdasarkan nama/tahun/teknologi, mengganti tema *Light/Dark*, atau kembali ke puncak halaman — sepenuhnya dapat dioperasikan lewat keyboard (`↑`, `↓`, `Enter`, `Esc`).
- **Keamanan Navigasi Publik:** Tidak menampilkan satu pun tautan menuju `/admin` atau halaman login pada kode HTML maupun drawer mobile.

### 5.3 Hero Section 2-Tahap (`HeroSection.tsx`)
1. **Tahap 1 — Personal Cover (`#hero`):**
   - Menampilkan *headline*, nama besar dengan titik aksen, bio singkat, tag lokasi & bidang studi, tombol CTA dinamis, serta *watermark* tipografi nama berukuran raksasa (`11.5vw–16vw`) di latar bawah yang bergerak mengikuti paralaks mouse.
   - **3 Kartu Foto Potret Bergandeng (*Fanned Interactive Photo Deck*):** Tiga kartu foto (`3:4`) yang tersusun menyerupai kipas di depan dua cincin orbital berputar. Pengguna dapat mengklik kartu kiri/kanan atau indikator *pill* di bawahnya untuk menukar foto mana yang maju ke posisi tengah (*Active*) dengan animasi pegas (*spring*), serta melebarkan kipas saat kursor melakukan *hover*. Ketiga foto dan *caption*-nya dapat diubah langsung dari halaman Admin Profile.
2. **Tahap 2 — Full-Screen Widescreen Device Showcase (`#showcase`):**
   - Menampilkan pratinjau proyek unggulan di dalam bingkai laptop/browser 16:9 lengkap dengan bilah alamat `/projects/{slug}` dan panel ringkasan teknologi di sisi kanan.
   - Di layar desktop (`>= 1024px`), panggung ini menempel (*sticky*) dan otomatis mengganti proyek aktif seiring pengguna menggulir halaman ke bawah (*scroll-driven slide switching*), sementara di perangkat sentuh mendukung *swipe* kiri/kanan dan tombol *prev/next*.

### 5.4 About & Fun Facts Section (`AboutSection.tsx`)
- Menampilkan narasi profil lengkap, kartu sorotan bidang fokus (*highlight cards* dengan pemetaan ikon dinamis), serta **Live CMS Telemetry Stats** yang menghitung jumlah proyek aktif, keahlian, sertifikat, pengalaman organisasi, dan tanggal pembaruan terakhir secara otomatis dari database.
- **Interactive Fun Facts Card:** Kartu interaktif untuk menampilkan sisi personal & kebiasaan *engineering* penulis dengan tombol pengacak/pergantian fakta (*Next Fact / Shuffle*) bertransisi halus.

### 5.5 Skills & Tech Stack Section (`SkillsSection.tsx`)
- Mengelola katalog keahlian teknis lintas 6 kategori terstruktur (*Programming Languages, Web Development, Database Management, Network & Security, UI/UX Design, Tools & Platforms*).
- Dilengkapi tab filter kategori, kotak pencarian instan, *toggle expand/collapse* untuk daftar panjang, serta label tingkat kemahiran kontekstual (**Advanced**, **Proficient**, **Familiar**) tanpa bar persentase arbitrer.

### 5.6 Selected Projects & Halaman Studi Kasus (`ProjectsSection.tsx`, `ProjectCard.tsx`, `/projects/[slug]/page.tsx`)
- **Horizontal Sticky Rail:** Proyek utama (*Featured*) dirender dengan kartu ukuran lebar (`660px` di desktop) diikuti proyek-proyek lainnya dalam rel horizontal yang meluncur mulus saat digulir ke bawah.
- **Halaman Studi Kasus Khusus (`/projects/[slug]`):**
  - Membangun metadata SEO & Open Graph spesifik per proyek secara dinamis.
  - Memecah deskripsi panjang proyek secara cerdas menjadi 3 blok terstruktur: **The Challenge / Problem**, **Architecture & Solution**, dan **Impact & Outcome**.
  - Menyediakan **ImageCarousel** interaktif (mendukung klik panah, *keyboard Left/Right Arrow*, *touch swipe* di ponsel, *caption* per gambar, dan indikator slide) yang menggabungkan *cover image* dengan galeri tangkapan layar aplikasi (seperti *SIRAJ, ASTAA POS, FaceSync, ASTRACK, MotoCare, BICHAMP, Desa Kabut, GenBI Portal*).
  - Menyediakan navigasi berantai ke proyek sebelumnya/berikutnya serta tautan situs proyek bila diaktifkan di CMS.

### 5.7 Certificates & Awards Section (`AchievementsSection.tsx`)
- Menampilkan 14 sertifikat dan piagam penghargaan dalam kartu berasio lebar `16:9` di atas `StickyHorizontalRail`.
- Membedakan ikon dan lencana kategori secara otomatis (`Award` dengan ikon piala vs `Certificate`/`Certification` dengan ikon perisai verifikasi), menampilkan nomor urut `#01`–`#14`, tautan verifikasi eksternal (opsional), serta **Fullscreen Lightbox Modal** (`View Photo` / `Zoom Photo`) untuk memperbesar detail piagam secara penuh tanpa terpotong (`object-contain`).

### 5.8 Experience & Leadership Section (`ExperienceSection.tsx`)
- Menampilkan rekam jejak kepemimpinan dan organisasi mahasiswa di atas `StickyHorizontalRail` lengkap dengan penomoran bab (`CH.01`, `CH.02`, dst.) dan *watermark* tahun berukuran besar di latar kartu.
- **Klasifikasi Peran & Durasi Otomatis:** Mengenali tingkat jabatan secara otomatis (*Executive Board* untuk Sekretaris Umum/Ketua/Bendahara, *Division Officer* untuk Sekretaris/Koordinator Divisi, *Internship*, *School Org*, atau *Member*), menormalisasi nama bulan Bahasa Indonesia/Inggris ke format Bahasa Inggris yang seragam, serta menghitung durasi masa jabatan otomatis (`mos` / `yr`).
- **Filter & 3 Mode Urutan:** Pengunjung dapat memfilter berdasarkan `All`, `Current` (jabatan yang masih aktif dengan indikator titik berdenyut), atau tahun tertentu, serta mengganti urutan tampil antara **`Featured`** (mengikuti urutan prioritas CMS sehingga *Experience 1 & 2* tampil paling depan), **`Newest`**, dan **`Oldest`**.

### 5.9 Contact Section & Footer (`ContactSection.tsx` & `Footer.tsx`)
- Menyediakan tombol kirim email langsung (`mailto:`), tombol **One-Click Copy Email** ke *clipboard* dengan konfirmasi visual instan, lokasi, daftar kartu sosial media, informasi hak cipta dinamis, petunjuk pintasan `Ctrl K`, dan tombol *Back to Top*.

---

## 6. Rincian Lengkap Animasi, Fisika Gerak & Interaksi Mikro

Seluruh animasi dirancang agar terasa responsif (60–120 fps), berbasis akselerasi GPU (`transform` & `opacity`), dan **100% menghormati pengaturan aksesibilitas `prefers-reduced-motion`**:

1. **Scroll-Linked Horizontal Glide (`StickyHorizontalRail.tsx`):**
   - Di layar desktop (`>= 1024px`), tinggi pembungkus `<section>` dihitung secara dinamis sebesar `calc(100vh + overflowPx)` menggunakan `ResizeObserver`.
   - Saat pengguna menggulir vertikal melewati seksi tersebut, `useScroll({ target: outerRef, offset: ['start start', 'end end'] })` menghasilkan `scrollYProgress` (`0` → `1`) yang dipetakan oleh `useTransform` menjadi geseran horizontal `x: [0, -overflowPx]` dan indikator progres `scaleX: [0.06, 1]`.
   - Setiap kartu di dalam rel (`HorizontalRailCard`) menghitung rasio keterlihatannya di dalam *viewport* dan menerapkan kurva *smoothstep* kubik Hermite ($e = v^2(3 - 2v)$) pada `opacity` (`0.32` → `1`), `scale` (`0.94` → `1`), dan `y` (`16px` → `0px`).
   - Di layar mobile/tablet (`< 1024px`), sistem otomatis beralih ke *native horizontal touch scroll* (`overflow-x-auto snap-x snap-mandatory`) lengkap dengan tombol geser kiri/kanan dan bilah indikator geser.

2. **Custom `requestAnimationFrame` Smooth Scroll Engine (`src/lib/utils/smooth-scroll.ts`):**
   - Menggantikan *native CSS smooth anchor jump* yang sering tersendat pada halaman dengan banyak kontainer *sticky* panjang.
   - Menggunakan fungsi kurva *cubic ease-in-out*:
     $$f(t) = \begin{cases} 4t^3 & t < 0.5 \\ 1 - \frac{(-2t + 2)^3}{2} & t \ge 0.5 \end{cases}$$
   - Durasi dihitung secara adaptif berdasarkan akar kuadrat jarak tempuh ($\text{clamp}(340 + 5.2\sqrt{d},\, 460\text{ ms},\, 920\text{ ms})$) sehingga perpindahan jarak dekat maupun lintas seluruh halaman tetap terasa cepat dan mulus.
   - Mengevaluasi ulang posisi `getBoundingClientRect()` elemen target pada setiap *frame* untuk mengantisipasi perubahan tinggi elemen *sticky*, langsung memperbarui URL satu kali di awal (`history.pushState`) tanpa mengacak hash selama perjalanan, serta langsung berhenti seketika bila pengguna memutar *mouse wheel* atau menyentuh layar.

3. **Interactive Spring Mouse Parallax (`HeroSection.tsx` & `ContactSection.tsx`):**
   - Pergerakan kursor di atas Hero dan Contact diubah menjadi koordinat ternormalisasi (`-0.5` s.d. `0.5`) lalu dihaluskan memakai pegas fisika Framer Motion (`useSpring` dengan `stiffness: 75–90, damping: 24`) untuk menggerakkan *glow* latar dan *watermark* tipografi secara halus tanpa jeda.

4. **3-Card Fanned Deck Spring Physics (`HeroSection.tsx`):**
   - Pergantian kartu foto depan menggunakan animasi pegas `type: 'spring', stiffness: 220, damping: 24` yang mengatur `x`, `y`, `rotate` (`-7°` / `0°` / `+7°`, melebar menjadi `-10°` / `+10°` saat *hover*), `scale` (`0.85` vs `1.0`), dan `zIndex` secara simultan.

5. **Zero-Rerender Cursor Spotlight (`SpotlightCard.tsx`):**
   - Setiap kartu Bento memiliki lapisan gradien radial `radial-gradient(380px circle at var(--spot-x) var(--spot-y), var(--pub-spotlight), transparent 65%)`. Koordinat `--spot-x` dan `--spot-y` diperbarui langsung pada DOM node melalui `el.style.setProperty(...)` saat `onMouseMove`, menghasilkan efek kilau pencahayaan halus dengan **0 React re-render**.

6. **Smart Reload vs Hash Scroll Restoration (`ScrollRestoration.tsx`):**
   - Membedakan antara *browser reload* (`PerformanceNavigationTiming.type === 'reload'`) dan kunjungan URL ber-hash langsung (mis. `/#experience`). Saat *reload*, posisi gulir dikembalikan ke puncak cover dengan mulus setelah tirai `PageLoader` terangkat; sedangkan saat membuka URL `/#experience` secara langsung, halaman otomatis meluncur tepat ke seksi `#experience` setelah ukuran rel *sticky* selesai dihitung.

---

## 7. Fitur Admin Studio CMS (`/admin/*`), API & Keamanan

### 7.1 Sistem Keamanan Berlapis
1. **Hidden Login Endpoint (`/adalah/login`):** Halaman masuk admin tidak diletakkan di `/login` atau `/admin-login`, melainkan di rute khusus `/adalah/login` dengan header `X-Robots-Tag: noindex, nofollow, noarchive` serta aturan `Disallow` pada `src/app/robots.ts`.
2. **Stealth 404 Server Proxy Guard (`src/proxy.ts`):** Setiap permintaan ke `/admin/*` atau `/adalah/*` diperiksa sesi Supabase Auth-nya di sisi server menggunakan `@supabase/ssr`. Pengunjung tanpa sesi valid tidak di-*redirect* ke halaman login (agar keberadaan rute admin tidak bocor), melainkan menerima halaman **404 Not Found** lewat `NextResponse.rewrite('/_not-found', { status: 404 })`.
3. **15-Minute Inactivity Auto-Logout (`src/lib/auth/auth-context.tsx`):** Memantau aktivitas admin (`mousemove`, `keydown`, `click`, `scroll`, `touchstart`, `visibilitychange`). Jika tidak ada aktivitas selama **15 menit**, sistem otomatis memutus sesi Supabase Auth, membersihkan penyimpanan lokal, dan mengarahkan kembali ke halaman login.
4. **PostgreSQL Row Level Security (`supabase/migrations/20261018000000_initial_schema.sql`):** Seluruh 12 tabel mengaktifkan RLS — publik (`anon`) hanya diizinkan melakukan `SELECT` pada baris yang berstatus `published` dan `is_visible = true`, sedangkan operasi tulis dibatasi untuk peran terautentikasi / *service role* pada API server.

### 7.2 Daftar Modul Halaman Admin (`/admin`)
- **`/admin` (Overview):** Kartu metrik waktu nyata, status koneksi Supabase, tombol *Quick Publish*, dan daftar *Activity Logs* terbaru.
- **`/admin/profile` (Profile & Hero):** Pengaturan nama, *headline*, bio singkat, foto avatar utama, **Editor 3 Foto Cover Depan** beserta *caption*-nya, serta label & target tombol CTA.
- **`/admin/about` (About & Fun Facts):** Editor teks profil lengkap, kartu *highlights*, dan daftar kartu **Fun Facts**.
- **`/admin/skills` (Skills):** CRUD keahlian teknis, pemilihan ikon, kategori, label kemahiran, dan sakelar visibilitas.
- **`/admin/projects` (Projects):** CRUD proyek studi kasus, *slug* otomatis, input teknologi, unggah *cover image*, manajemen multi-gambar *carousel* beserta *caption*, duplikasi proyek sekali klik, serta status publikasi (*Draft / Published*).
- **`/admin/achievements` (Achievements):** CRUD sertifikat & piagam penghargaan dengan pratinjau *thumbnail*, indikator pengingat foto yang belum diunggah, *upload* langsung ke Supabase Storage, pengaturan urutan tampil (`sort_order`), kategori (`Award`, `Certificate`, `Certification`, `Workshop`), dan penghapusan atomik ke Supabase melalui `/api/achievements`.
- **`/admin/experiences` (Experience):** CRUD pengalaman kepengurusan organisasi, pemilih bulan & tahun mulai/selesai, sakelar *Current Position*, dan daftar poin kontribusi utama.
- **`/admin/contact` (Contact & Socials):** Pengaturan alamat email utama, lokasi, teks ajakan kolaborasi, teks *copyright footer*, dan tautan sosial media.
- **`/admin/sections` (Section Management):** Mengubah judul, subjudul, label menu Navbar, urutan seksi, serta menyembunyikan/menampilkan seksi tertentu tanpa menghapus datanya.
- **`/admin/appearance` (Website Appearance):** Mengunggah logo situs kustom, memilih bentuk logo (*Rounded* / *Circle*), inisial cadangan, *favicon* dinamis, serta preferensi tampilan default.
- **`/admin/seo` (SEO Settings):** Mengatur *Site Title*, *Meta Description*, *Canonical URL*, *Open Graph Image/Title/Description*, dan arahan *robots* (`src/app/sitemap.ts` & `src/app/robots.ts`).
- **`/admin/activity-logs` & `/admin/security`:** Riwayat audit perubahan konten dan pengelolaan keamanan sesi akun.
- **`/preview` (Draft Preview Mode):** Halaman pratinjau penuh dengan bilah kontrol melayang untuk memeriksa tampilan draft sebelum dipublikasikan.

### 7.3 Pipeline Upload Gambar (`ImageUploadField.tsx` + `/api/upload` + `SafeImage.tsx`)
- Mendukung *klik pilih file*, *drag-and-drop*, maupun tempel URL manual dengan validasi ekstensi & ukuran (maks. 8 MB, serta deteksi peringatan khusus bila pengguna memilih file `.pdf`).
- `/api/upload` menormalisasi `Content-Type` dan mengunggah file ke bucket publik Supabase Storage **`portfolio-assets`** (otomatis membuat bucket bila belum tersedia), dengan *fallback* penyimpanan lokal `public/uploads/` saat pengembangan offline dan kompresi Canvas client-side bila diperlukan.
- Seluruh gambar ditampilkan menggunakan komponen **`SafeImage.tsx`** yang otomatis memilih optimasi `next/image` untuk domain lokal & `*.supabase.co`, serta menampilkan *fallback placeholder* rapi apabila URL gambar gagal dimuat.

---

## 8. Skema Database & Struktur Direktori

### 8.1 Tabel Database Supabase (`public.*`)
1. `profiles` — Identitas utama, bio, avatar, dan CTA Hero.
2. `skills` — Katalog keahlian teknis, kategori, ikon, dan label penguasaan.
3. `projects` — Data proyek, *slug*, teknologi (`TEXT[]`), *cover*, dan status publikasi.
4. `project_images` — Galeri gambar *carousel* berelasi *foreign key* (`ON DELETE CASCADE`) ke `projects`.
5. `achievements` — Daftar sertifikat & penghargaan beserta `image_path` dan `verification_url`.
6. `experiences` — Riwayat jabatan organisasi, periode, status aktif, dan poin kontribusi (`TEXT[]`).
7. `social_links` — Tautan platform sosial media & kontak.
8. `section_settings` — Konfigurasi judul, label navigasi, urutan, dan visibilitas tiap seksi halaman.
9. `site_settings` — Pengaturan JSONB untuk `appearance`, `seo`, dan `contact_info`.
10. `content_versions` — Riwayat *snapshot* versi publikasi konten.
11. `activity_logs` — Catatan audit aksi administrator.
12. `admin_roles` — Pemetaan otorisasi peran pengguna admin.

### 8.2 Struktur Folder Utama
```text
Personal Portofolio/
├── data/
│   └── published-content.json       # Snapshot JSON lokal yang tersinkron dengan Supabase
├── public/
│   └── images/                      # Aset statis (foto cover, proyek, sertifikat, logo SVG)
├── supabase/
│   ├── migrations/                  # Skema SQL PostgreSQL, indeks, dan kebijakan RLS
│   └── seed.sql                     # Data awal (seed) terstruktur
└── src/
    ├── proxy.ts                     # Server-side Auth Guard (Stealth 404 untuk /admin & /adalah)
    ├── app/
    │   ├── layout.tsx               # Root layout, Google Fonts, Anti-FOUC theme script
    │   ├── page.tsx                 # Halaman utama publik (SSR dynamic rendering)
    │   ├── globals.css              # Token warna Ink & Signal Light/Dark & utilitas CSS
    │   ├── projects/[slug]/page.tsx # Halaman detail studi kasus proyek & ImageCarousel
    │   ├── preview/page.tsx         # Mode pratinjau draft privat
    │   ├── adalah/login/            # Halaman login admin tersembunyi
    │   ├── admin/                   # 13 halaman modul CMS Ink & Signal Studio
    │   └── api/                     # Route Handlers (content, achievements, profile, settings, upload, publish, admin/supabase)
    ├── components/
    │   ├── admin/                   # Komponen khusus admin (SupabaseSyncModal)
    │   ├── feedback/                # Sistem notifikasi Toast (ToastContext)
    │   ├── layout/                  # Navbar, CommandPalette, PageLoader, ScrollRestoration, Footer
    │   ├── projects/                # ProjectCard, ProjectModal, ImageCarousel
    │   ├── public/                  # HeroSection, AboutSection, SkillsSection, ProjectsSection, AchievementsSection, ExperienceSection, ContactSection
    │   └── ui/                      # Button, Input, Textarea, Switch, Modal, Badge, SafeImage, ImageUploadField, SpotlightCard, StickyHorizontalRail, SocialIcons
    ├── lib/
    │   ├── auth/                    # AuthContext + 15-minute idle timeout
    │   ├── supabase/                # Client, Server SSR, dan Service-Role Admin Supabase clients
    │   ├── theme/                   # ThemeContext independen Public vs Admin
    │   ├── utils/                   # cn, formatting, dan smooth-scroll engine
    │   └── validation/              # Skema validasi Zod
    ├── services/
    │   ├── data-service.ts          # Manajemen state CMS client/memory & operasi CRUD draft
    │   └── server-data-service.ts   # Pengambil data SSR 3-lapis (Supabase -> JSON -> Memory)
    └── types/
        ├── content.ts               # Tipe agregat WebsiteContent & statistik CMS
        └── database.ts              # Kontrak tipe TypeScript untuk seluruh tabel database
```

