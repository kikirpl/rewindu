# MAGMA OPEN API v2 (PVMBG): endpoint inventory and feasibility for a historical eruption replay app (Semeru, 4 Dec 2021)

Method note: everything here comes from the official Postman documentation "MAGMA - OPEN API v2 (Public)" at https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW, read on 10 Dec 2026 in the built-in browser. All 59 doc sections (15 folders + 44 requests) were rendered and their text captured. Local copies: (salinan lokal riset, tidak disertakan) (full text, example bodies cut at about 12k chars), (salinan lokal riset, tidak disertakan) (descriptions only), (salinan lokal riset, tidak disertakan) (earlier VAR dump). The MAGMA API itself was NOT called. Citations use the doc URL plus the section anchor. Abbreviation used below: DOC = https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW. All example responses in the docs carry 2026 dates. They show the response format, not real historical records.

## 1. Complete endpoint inventory (method, path, purpose, params, auth, key fields)

### Takeaway
The docs list 44 requests. 43 are GET. The only POST is Login. Every `https://vsi.esdm.go.id/data/api/v2/...` endpoint needs a Bearer token. The Geospatial (`/data/api/public/geohazard/...`) and CAP (`/data/api/public/cap/...`) endpoints need no token. Date-range search (`/filter`) exists for VAR, VEN, VONA, ground movement and earthquakes, and press releases take `start_date`/`end_date`/`volcode`. Activity level, CCTV, helicorder, Highlights and dashboard endpoints are current-state only.

### Cited Findings
General rules
- Auth model, verbatim: "Start at Authentication > Login to get a Bearer token — required for every hazard-domain endpoint under Geohazard API. Geospatial API and Common Alerting Protocol (CAP) need no token." — [DOC intro](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#intro)
- Geohazard API folder: endpoints follow four shapes (Index, Show, Latest, Search/filter). Search/filter uses "date range, start_date/end_date as YYYY-MM-DD, both bounded in UTC — not the volcano's local WIB/WITA". It adds that Geospatial and CAP "need no token — the server ignores it there even though Postman still attaches one by inheritance." — [DOC Geohazard API](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#d6554c46-3430-4996-a51d-05f4b9d64060)
- Paginated list endpoints return `data`, `links` (first/last/prev/next) and `meta` (current_page, from, last_page, path, per_page, to, total). VAR "Cari Laporan" is the exception: it "keeps the legacy flat pagination format", with current_page, from/to, last_page, per_page, total, path, first_page_url/last_page_url and prev_page_url/next_page_url at the top level. — [DOC Daftar Kejadian Letusan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#71a34bde-3ee7-40e1-a8fe-91bba87281a0); [DOC Cari Laporan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#af53849d-f291-4594-a091-799a973aa249)

Inventory. Base `https://vsi.esdm.go.id/data/api`. "Auth": B = Bearer required, none = public. Each row cites its doc section.

| # | Folder | Name | Method + URL (verbatim from docs) | Params | Auth | Key response fields | Source |
|---|---|---|---|---|---|---|---|
| 1 | Authentication | Login | POST `https://vsi.esdm.go.id/data/api/login/stakeholder?app_id={{app-id}}&secret_key={{app-secret}}` | query `app_id` (uuid), `secret_key` | n/a | `token`, `type` ("Bearer"), `days_remaining`, `expired_at` | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#7a1031ed-7f31-43c3-90c3-21c727b5b94f) |
| 2 | Status dan Informasi | Daftar Laporan Khusus (press releases) | GET `/v2/press-release?page=1&limit=10&volcode=KRA&end_date=2026-07-25` | `search` (title), `page`, `limit` (default 15, max 100), `volcode`, `start_date`, `end_date` (publication date, inclusive, YYYY-MM-DD) | B | `id`, `title`, `route`, `letter_number`, `date` (publication, UTC ISO 8601), `author`, `volcano.code/name`, `thumbnail`, `detail_url` (metadata only, no HTML) | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#8cbeb73b-851e-4f28-b7b5-f0cbb955c47d) |
| 3 | Status dan Informasi | Detail Laporan Khusus | GET `/v2/press-release/:route` | path `route` | B | `content` (HTML), `date`, `letter_number`, `status`, `hit`, `categories[]`, `tags[]`, `documents[]`, `maps[]`, `images[]` (`name/url/caption`), `thumbnail`, `detail_url`. Each call increments `hit`. 404 if not found | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#d4acff64-cf04-44d7-8cb0-6f5f3cfcbf0d) |
| 4 | Status dan Informasi | Daftar Gunung Api Aktif | GET `/v2/volcano/list` | none (plain array, no pagination) | B | `ga_code`, `ga_nama_gapi`, `ga_kab_gapi`, `ga_prov_gapi`, `ga_koter_gapi`, `ga_elev_gapi`, `ga_lat_gapi`, `ga_lon_gapi`, `ga_status`, `has_vona`, `url`, `smithsonian_id`, `since.date/timezone_type/timezone` | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#89216802-b925-4206-8a0a-c5153cd5172d) |
| 5 | Status dan Informasi | Tingkat Aktivitas Gunung Api | GET `/v2/volcano/list/status` | none | B | `url`, `latest[].level/status/jumlah/daftar_gunungapi[]` (names) | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#ec57b5aa-0f7e-45e1-95ab-7b8b5023e599) |
| 6 | Status dan Informasi | Tingkat Aktivitas Gunung Api dan Tanggal Berlaku | GET `/v2/volcano/list/status-date` | none | B | `latest[].level/status/jumlah`, `latest[].daftar_gunungapi[].name/.date` (date the current level took effect) | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#ebee2efa-1f31-4458-8c28-16542e8eadd2) |
| 7 | Status dan Informasi | Highlights | GET `/v2/home/esdm` | none | B | `gunung_api.original[]` (level, status, jumlah, daftar_gunungapi[].name/.date as d-m-Y), `gerakan_tanah` (lokasi, date, url, zone), `gempa_bumi` (lokasi, date, url, zone) | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#660398f6-dcdd-463d-a3d3-a543d192009b) |
| 8 | Gunung Api > VAR | Daftar Laporan | GET `/v2/volcano/var` | none (plain array, latest report per volcano) | B | `gunung_api.code/nama/deskripsi/status/koordinat/elevation`, `laporan_terakhir.noticenumber/tanggal/dibuat_oleh/visual.deskripsi/visual.lainnya/visual.foto/klimatologi.deskripsi/gempa.deskripsi[]/gempa.grafik/rekomendasi`, `url`, `share.url/description/photo` | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#12e43816-6732-46de-aeb6-070239bbbe99) |
| 9 | VAR | Laporan Aktivitas per Gunung Api | GET `/v2/volcano/var/:code` | path `code`, query `page` | B | same item shape, paginated, newest first | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#4063f7f3-d41d-49bf-8685-2d5389556c86) |
| 10 | VAR | Laporan Aktivitas by Code dan Noticenumber | GET `/v2/volcano/var/:code/:noticenumber` | path `code`, `noticenumber` | B | single item. 404 if not found | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#c8c5242f-ebe8-4aaa-ad1b-36609fc6b081) |
| 11 | VAR | Cari Laporan | GET `/v2/volcano/var/filter?code=KRA&start_date=2026-07-01&end_date=2026-07-13` | `code` (required), `start_date`, `end_date`, `page` (15/page) | B | same item shape, flat legacy pagination | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#af53849d-f291-4594-a091-799a973aa249) |
| 12 | Gunung Api > VEN | Daftar Kejadian Letusan | GET `/v2/volcano/ven?page=1` | `page` (15/page) | B | `id`, `code_ga`, `nama_gunung_api`, `latitude/longitude/elevation`, `local_date/local_time`, `local_datetime`, `time_zone`, `iso_datetime`, `foto`, `tingkat_aktivitas`, `rekomendasi`, `deskripsi.visual`, `deskripsi.instrumental`, `pelapor`, `share.*` | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#71a34bde-3ee7-40e1-a8fe-91bba87281a0) |
| 13 | VEN | Data per Kejadian Letusan | GET `/v2/volcano/ven/:id` | path `id` (uuid) | B | same shape. 404 if not found | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#e0a8023b-20fa-42ab-8a93-bc270a8163c3) |
| 14 | VEN | Kejadian Letusan Terkini | GET `/v2/volcano/ven/latest` | none | B | same shape | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#196fd971-c2d3-44f2-afe3-376237bceff3) |
| 15 | VEN | Cari Kejadian Letusan | GET `/v2/volcano/ven/filter?code=KRA&start_date=2026-07-01&end_date=2026-07-13` | `code` (required), `start_date`, `end_date`, `page` | B | same shape, paginated | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#78b3ec36-b746-442d-9ea6-782cf8e2fdb9) |
| 16 | Gunung Api > VONA | Daftar VONA | GET `/v2/volcano/vona` | `page` (15/page) | B | `uuid`, `noticenumber`, `issued`, `issued_utc`, `code_id`, `smithsonian_id`, `volcano`, `cu_code`, `prev_code`, `location`, `vas`, `vch_summit`, `vch_asl`, `vch_other`, `remarks`, `type`, `sent`, `volcano_information.*`, `description`, `share.*` | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#61dd2040-a642-4e73-be61-0d6289c044e0) |
| 17 | VONA | VONA by ID | GET `/v2/volcano/vona/:uuid` | path `uuid` | B | same shape. 404 | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#879ecaf5-1221-4bbf-a8d8-80696d0f9671) |
| 18 | VONA | VONA Terkini | GET `/v2/volcano/vona/latest` | none | B | same shape | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#caeca982-1b4d-4739-93be-ab0ab3997f5c) |
| 19 | VONA | Cari VONA | GET `/v2/volcano/vona/filter?code=KRA&start_date=2026-07-01&end_date=2026-07-13` | `code` (required), `start_date`, `end_date`, `page` | B | same shape, paginated | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#2ff30842-cdc9-4b4b-9b71-faa48ab24500) |
| 20 | Gunung Api > Visual | Visual Monitoring (CCTV/IRCAM/Thermal) | GET `/v2/volcano/visual` | `volcano_code`, `page` (starts at 0), `size` (default 10), `search` | B | `data.total/offset/limit`, `data.data[].id` ({volcano_code}:{station}:{sensor}:{index}), `volcano_code/name`, `station`, `sensor`, `hit`, `captured_at`, `urls[]` | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#fade935c-9e3c-429c-9db4-e40ba91105ae) |
| 21 | Visual | Visual by ID | GET `/v2/volcano/visual/:id/detail` | path `id` e.g. `KRA:LV93:CCTV:0` | B | one camera | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#dc9f6003-32e4-4356-badb-abe6b4f07fb8) |
| 22 | Gunung Api > Seismik | Helicorder | GET `/v2/volcano/helicorder` | `volcano_code`, `page` (from 0), `size`, `search` | B | `id`, `volcano_code/name`, `scnl`, `station/channel/network/location`, `hit`, `preview.url` (thumbnail), `preview.original_file_name` | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#c8e2fa42-7304-48d2-8f7b-c7dea86c2846) |
| 23 | Seismik | Render | GET `/v2/volcano/helicorder/:scnl/detail` | path `scnl` e.g. `PSAG_EHZ_VG_00` | B | same shape, `preview.url` = full-size image rendered on demand | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#bafa6151-4b5a-4aa6-ae83-d877a049787c) |
| 24 | Gerakan Tanah | Daftar Tanggapan Gerakan Tanah | GET `/v2/ground-movement` | `page` (15/page) | B | `id`, `judul`, `pelapor`, `local_datetime`, `updated_at`, `time_zone`, `iso_datetime`, `latitude/longitude`, `provinsi`, `kabupaten_kota`, `kecamatan`, `kelurahan`, `deskripsi`/`kerentanan`/`rekomendasi` (300-char excerpts), `url`, `thumbnail`, `share.*` | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#25861291-46a0-4597-9154-6030b2d1ba28) |
| 25 | Gerakan Tanah | Gerakan Tanah by ID | GET `/v2/ground-movement/{id}` | path `id` | B | `laporan.*` (peta = always null, judul, local_date/time, iso_datetime, updated_at, tingkat_kerentanan = always [], deskripsi HTML, foto_sosialisasi, foto_kejadian[]), `rekomendasi[]` (HTML fragments), `share.*` | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#8cf7daa4-7e92-4cbe-a780-5d9a2f6ea5c2) |
| 26 | Gerakan Tanah | Tanggapan Kejadian Terkini | GET `/v2/ground-movement/latest` | none | B | same as by ID | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#5f28ea87-a727-4be6-961b-31ffdb2fb5fb) |
| 27 | Gerakan Tanah | Cari Tanggapan Kejadian | GET `/v2/ground-movement/filter?start_date=2026-01-01&end_date=2026-07-13&search=&province_id=&city_id=&page=1` | `start_date`, `end_date`, `search`, `province_id`, `city_id`, `page` | B | list shape | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#42eae658-7fcc-47ba-939e-5f325cf37255) |
| 28 | Gempa Bumi | Daftar Kajian Gempa Bumi | GET `/v2/earthquake-tsunami` | `page` (15/page) | B | `id`, `judul`, `deskripsi` (HTML), `rekomendasi` (HTML), `date`, `local_datetime`, `time_zone`, `magnitude`, `kedalaman`, `latitude/longitude`, `lokasi`, `kota_terdekat`, `zone`, `intensitas`, `berpotensi_tsunami`, `url`, `thumbnail`, `share.*` | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#a528f04e-d5c3-43d1-9303-cade185d7201) |
| 29 | Gempa Bumi | Gempa by ID | GET `/v2/earthquake-tsunami/{id}` | path `id` | B | same item | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#ded09a65-cb21-4ca8-9bbd-360b507732e4) |
| 30 | Gempa Bumi | Kejadian Gempa Bumi Terkini | GET `/v2/earthquake-tsunami/latest` | none | B | same item | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#b8f43f02-96ef-4028-9283-ebbf120ad413) |
| 31 | Gempa Bumi | Cari Kejadian Gempa Bumi | GET `/v2/earthquake-tsunami/filter?start_date=2026-10-01&end_date=2026-10-31&search=&page=1` | `start_date`, `end_date` ("in WIB"), `search` (area), `page` | B | list shape | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#a38695e7-2b55-4bf0-8994-c7030b99de63) |
| 32 | Geohazard Dashboard | Tingkat Aktivitas Gunung Api | GET `/v2/geohazard-dashboard/gunung-api` | none | B | `url` (always ""), `latest[].level/status/jumlah/daftar_gunungapi[]` | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#0e70ae21-64a3-473d-80d5-ac92c3711751) |
| 33 | Geohazard Dashboard | Rekomendasi Teknis | GET `/v2/geohazard-dashboard/rektek` | none | B | `lapsus.date/context/url`, `gerakan-tanah.date/context/url`, `analisis-geologi.date/context/url` (hyphenated keys) | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#7174ad11-316c-40b3-9304-1967f8d5d506) |
| 34 | Geohazard Dashboard | Statistics | GET `/v2/geohazard-dashboard/statistics?period=1` | `period` (days back, min 1) | B | `var`, `ven`, `vona` (counts) | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#b5aed282-e6a5-4e6b-8c05-1fb0d314af80) |
| 35 | Wilayah Administratif | Daftar Provinsi | GET `/v2/area/provinces` | none | B | `success`, `data[]{id,name}` (strings) | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#fe4e05f8-e0b7-4ce4-ba5b-b2c9c6b5f0d8) |
| 36 | Wilayah Administratif | Daftar Kabupaten dan Kota | GET `/v2/area/provinces/{province_id}/cities` (example `/11/cities`) | path `province_id` | B | `data[]{id,name}` | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#763d8b43-a03b-4bf7-921c-d5d7777c6dd9) |
| 37 | Wilayah Administratif | Daftar Kecamatan | GET `/v2/area/cities/{city_id}/districts` (example `/1107/districts`) | path `city_id` | B | `data[]{id,name}` | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#fe62c4a4-9958-4516-a980-f626addbbfcc) |
| 38 | Geospatial API | Geohazard Location Awareness | GET `/public/geohazard/my-location?lat=-7.542&lng=110.446` | `lat` (-11.5..6.5), `lng` (94.5..141.5), required | none | `data.provinsi`, `data.kab_kota`, `volcano` (namobj, indga, remark, ids), `volcano_advisory`, `ground_movement`, `earthquake`, `tsunami` | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#4afada14-72a0-4cc9-8d7a-d0e8d11932e0) |
| 39 | Geospatial API | WMS Layer | GET `/public/geohazard/map-layer/wms?service=WMS&request=GetMap&layers=stakeholder_pvmbg:Jabar_Zonasi&...&version=1.1.1&tiled=true&width=256&height=256&srs=EPSG:3857&bbox=...` | WMS params (GetMap / GetFeatureInfo / GetLegendGraphic) | none | raw image bytes | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#825de20e-dc63-4d36-820f-886df76a3262) |
| 40 | Geospatial API | Workspaces & Layers | GET `/public/geohazard/map-layer/layers` | none | none | `data.workspaces[]`, `data.layers[]` (always empty) | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#9390bc2c-e935-4544-85e9-948c1f811afe) |
| 41 | CAP | VONA by Notice Number | GET `/public/cap/vona/:noticeNumber` (e.g. `2026SMR1417`) | path | none | CAP 1.2 XML | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#09ccc27e-f490-41ea-848e-03fd7037de49) |
| 42 | CAP | VONA by Volcano | GET `/public/cap/vona/latest/:smithsonianId` (e.g. `264020`) | path | none | CAP 1.2 XML (latest only) | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#57345647-2542-4d1d-a9d9-2035026adcc1) |
| 43 | CAP | VEN by UUID | GET `/public/cap/ven/:uuid` | path | none | CAP 1.2 XML | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#24599674-aaed-4b5f-8061-da5772983e3a) |
| 44 | CAP | Feed | GET `/public/cap/feed` | none | none | Atom XML listing latest VONAs/VENs | [DOC](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#ff8176aa-932a-437c-9289-ff4c353bd426) |

- Login error codes: 401 (invalid app_id or secret, "same message for both: Invalid app_id or secret_key"), 403 (app_id disabled or past expired_at), 429 (login limit; `Retry-After` header). — [DOC Login](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#7a1031ed-7f31-43c3-90c3-21c727b5b94f)
- The `volcode` filter on press releases is "Same as ga_code in the response of /api/v2/volcano/list". — [DOC Daftar Laporan Khusus](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#8cbeb73b-851e-4f28-b7b5-f0cbb955c47d)
- The doc examples give Semeru's code as `SMR` and its Smithsonian ID as `263300` (Daftar VONA example: `"code_id": "SMR", "smithsonian_id": 263300`). — [DOC Daftar VONA](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#61dd2040-a642-4e73-be61-0d6289c044e0)

### Inferences
- The docs show no "Rekomendasi Teknis" request under Status dan Informasi. Rekomendasi Teknis sits under Geohazard Dashboard (`/v2/geohazard-dashboard/rektek`), and it returns only the latest press release, ground-movement and earthquake study titles and links. It does not return a volcano's recommendation text.
- No endpoint lists volcano-specific KRB polygons, villages (desa) or hamlets (dusun) per eruption (see section 5).

### Gaps
- Example `url` fields disagree with each other. One KRA item shows `https://vsi.esdm.go.id/data/api/v2/volcano/var/KRA/KRA/202612042400`, while Semeru shows `.../var/SMR/202612050600`. VAR `noticenumber` formats also vary (`202612050600` and `IBU202607032400`). The canonical noticenumber format for 2021 records could not be confirmed. [DOC Laporan Aktivitas per Gunung Api](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#4063f7f3-d41d-49bf-8685-2d5389556c86); [DOC Daftar Laporan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#12e43816-6732-46de-aeb6-070239bbbe99)
- Page size for `/v2/volcano/var/:code` is not stated. Cari Laporan, VEN and VONA lists say 15 per page.

## 2. Rate limits, login limits, token lifetime, caching guidance, legacy v1 paths

### Takeaway
Every `/api/v2` request counts against two limits per app_id: 60 requests/minute and 5,000 requests/day. The daily counter resets at 00:00 UTC (07:00 WIB). Only 1 successful login per hour per app_id is allowed, so the app must store and reuse the token. The token lasts for the whole app_id subscription period, not a fixed TTL. Public endpoints have their own caching and rate rules. v1 legacy paths are listed only for the volcano endpoints.

### Cited Findings
- Rate limits, verbatim: "Every /api/v2 request is counted per credential (app_id), not per IP: Per minute 60 requests; Per day (resets 00:00 UTC = 07:00 WIB) 5,000 requests". "Over either limit the API answers 429 with a Retry-After header (seconds until the window resets) and X-RateLimit-Limit. The request is not served and not counted. Wait Retry-After seconds before retrying; don't retry in a loop." The example body is `{ "message": "Rate limit exceeded: 60 requests per minute" }`. — [DOC Geohazard API](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#d6554c46-3430-4996-a51d-05f4b9d64060)
- Login limits are "Counted per app_id, over one hour from the first attempt": Successful logins "1 per hour" (over the limit: "Login limit reached; reuse your existing token"), Failed attempts "10 per hour". — [DOC Login](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#7a1031ed-7f31-43c3-90c3-21c727b5b94f)
- Token lifetime, verbatim: "The token is valid for the app_id's subscription period (see days_remaining), not a fixed interval. A disabled or expired app_id is rejected (403). It expires at the end of the expired_at day: 00:00 UTC (07:00 WIB) the next day. Revoking or disabling the app_id ends it at once (401)." Also: "Log in once, store the token and reuse it on every request until it expires. Don't log in before each call". The example response shows `"days_remaining": 624, "expired_at": "2028-04-09 00:00:00"`. — [DOC Login](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#7a1031ed-7f31-43c3-90c3-21c727b5b94f)
- Getting credentials: "Authentication is by app_id + secret_key — a credential pair issued by PVMBG, not a username/password." To get a pair, "submit a formal written request to PVMBG — by letter via email (pvmbg@esdm.go.id) or through the PPID ESDM (https://ppid.esdm.go.id/) channel" giving full name, email, phone, institution and purpose. — [DOC Authentication](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#4efc1028-6092-4509-9fbb-0cfb3639d742)
- Geohazard Location Awareness (public) limit: "60 requests/second per caller IP. Exceeding it returns 429" with body `{ "success": false, "message": "Too many requests, please try again shortly" }`. — [DOC Location Awareness](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#4afada14-72a0-4cc9-8d7a-d0e8d11932e0)
- WMS caching: "GetMap/GetLegendGraphic responses are cached (Cache-Control: public, max-age=3600); GetFeatureInfo is not." — [DOC WMS Layer](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#825de20e-dc63-4d36-820f-886df76a3262)
- CAP caching: VONA by Notice Number and VEN by UUID are "Immutable per notice, publicly cached for 6 hours". VONA by Volcano is "publicly cached for only 30 seconds". Feed is "publicly cached for 30 seconds". — [DOC CAP VONA by NN](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#09ccc27e-f490-41ea-848e-03fd7037de49); [DOC VONA by Volcano](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#57345647-2542-4d1d-a9d9-2035026adcc1); [DOC VEN by UUID](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#24599674-aaed-4b5f-8061-da5772983e3a); [DOC Feed](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#ff8176aa-932a-437c-9289-ff4c353bd426)
- Visual frames: "a given URL always returns the same image forever. Call this endpoint again for the latest frame." Helicorder: "don't cache this URL client-side for longer than a few minutes." — [DOC Visual Monitoring](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#fade935c-9e3c-429c-9db4-e40ba91105ae); [DOC Render](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#bafa6151-4b5a-4aa6-ae83-d877a049787c)
- Legacy paths, verbatim from each request's "Legacy path" line:
  - VAR: `/api/v1/magma-var`, `/api/v1/magma-var/{code}`, `/api/v1/magma-var/{code}/{noticenumber}`, `/api/v1/magma-var/filter`
  - VEN: `/api/v1/home/gunung-api/informasi-letusan?page=1`, `.../informasi-letusan/{id}`, `.../informasi-letusan/latest`, `.../informasi-letusan/filter`
  - VONA: `/api/v1/vona`, `/api/v1/vona/{uuid}`, `/api/v1/vona/latest`, `/api/v1/vona/filter`
  - Status: `/api/v1/home/gunung-api/status`, `/api/v1/home/gunung-api/status-date`
  - CCTV: `/api/v1/home/gunung-api/cctv`
  - Helicorder: `/api/winston/helicorder`, `/api/winston/helicorder/{scnl}`
  - No legacy path is listed for press release, volcano list, Highlights, ground movement, earthquake, dashboard, area, Geospatial or CAP.
  - Sources: [DOC VAR folder](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#ad903bc9-17cf-47ca-aa43-761e22e42158) and the individual request sections in the table above.

### Inferences
- For a replay app, the binding constraint is the 1 successful login per hour, not request volume. A month of Semeru VAR+VEN+VONA is likely tens of paginated calls, far below 60/min and 5,000/day. The backend should log in once, store the token server-side and cache all historical responses. Historical records do not change, so they can be cached indefinitely (an inference: the docs give no cache guidance for `/api/v2` JSON).
- The token lasts for the whole subscription, so it is effectively a long-lived secret. It belongs on a backend, never in a client bundle.

### Gaps
- No explicit Cache-Control guidance is documented for `/api/v2` JSON endpoints.
- The docs give legacy paths without a host. Whether they live under `https://vsi.esdm.go.id/data` or another base, and whether they still work or need the token, is not stated.
- The docs do not say whether hackathon credentials get different limits or subscription periods.

## 3. Historical depth: can VAR, VEN, VONA, press releases and level history be queried for Semeru (SMR) in Dec 2021?

### Takeaway
Yes for VAR, VEN and VONA. All three `/filter` endpoints take `code=SMR&start_date=2021-12-01&end_date=2021-12-31`, and the stated earliest allowed date is 2015-05-01. Press releases accept `volcode` plus a date range, but no earliest date is stated. There is NO level-change history endpoint. "Tingkat Aktivitas … dan Tanggal Berlaku" returns only the current level and its effective date. The level in force at a past moment has to be read from each VAR item (`gunung_api.status`, which the examples suggest is the level at report time) and each VEN item (`tingkat_aktivitas`).

### Cited Findings
- VAR Cari Laporan `start_date`, verbatim: "date:YYYY-MM-DD, optional — minimum 2015-05-01, cannot be after today". `end_date`: "optional — must be ≥ start_date, cannot be after today". `code` is "string, required". Each page "contains up to 15 reports". — [DOC Cari Laporan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#af53849d-f291-4594-a091-799a973aa249)
- VEN Cari Kejadian Letusan has the same wording: `start_date` "minimum 2015-05-01, cannot be after today", `end_date` "must be ≥ start_date, cannot be after today". — [DOC Cari Kejadian Letusan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#78b3ec36-b746-442d-9ea6-782cf8e2fdb9)
- VONA Cari VONA has the same wording: "minimum 2015-05-01, cannot be after today". — [DOC Cari VONA](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#2ff30842-cdc9-4b4b-9b71-faa48ab24500)
- VAR per-volcano history `/v2/volcano/var/:code` returns "a volcano's activity reports (VAR) by volcano code, newest first", paginated with `page`. No date limit is stated. — [DOC Laporan Aktivitas per Gunung Api](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#4063f7f3-d41d-49bf-8685-2d5389556c86)
- Press releases: `start_date` is "Start of publication date range (inclusive)" and `end_date` is "End of publication date range (inclusive)", both "date:YYYY-MM-DD, optional". No minimum date is stated. In the example (volcode=KRA, end_date=2026-07-25) `meta.total` is 4 and the oldest item is dated `2023-10-29T11:49:00Z`. — [DOC Daftar Laporan Khusus](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#8cbeb73b-851e-4f28-b7b5-f0cbb955c47d)
- Level endpoints are current-only. Status-date "Shows current volcano activity level information, with the date each volcano's level took effect", with `latest[].daftar_gunungapi[].date` = "Date this level took effect". — [DOC Tingkat Aktivitas … dan Tanggal Berlaku](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#ebee2efa-1f31-4458-8c28-16542e8eadd2). Daftar Gunung Api Aktif `since.date` = "Date this activity level was last set". — [DOC Daftar Gunung Api Aktif](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#89216802-b925-4206-8a0a-c5153cd5172d)
- VEN `tingkat_aktivitas` is explicitly historical: "Volcano activity level at the time of the event, e.g. Level III (Siaga)". — [DOC Daftar Kejadian Letusan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#71a34bde-3ee7-40e1-a8fe-91bba87281a0)
- In the VAR history example for KRA, the 6-hour reports of 26 Nov 2026 (noticenumbers `202611260600`, `202611261200`) carry `gunung_api.status: 3`. The later 24-hour reports carry `status: 2`. The `visual.lainnya` text of one report reads "Tingkat Aktivitas Gunung Api Anak Krakatau turun dari Level III (SIAGA) menjadi Level II (WASPADA) per 26 November 2026." — [DOC Laporan Aktivitas per Gunung Api](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#4063f7f3-d41d-49bf-8685-2d5389556c86)
- Report cadence: "a 24-hour report for Level I (Normal) and Level II (Waspada), a 6-hour report for Level III (Siaga) and Level IV (Awas)". — [DOC VAR folder](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#ad903bc9-17cf-47ca-aa43-761e22e42158)
- Time zone of filters. The folder says start_date/end_date are "both bounded in UTC — not the volcano's local WIB/WITA". [DOC Geohazard API](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#d6554c46-3430-4996-a51d-05f4b9d64060). The earthquake filter, however, says "First earthquake date in WIB, inclusive". [DOC Cari Kejadian Gempa Bumi](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#a38695e7-2b55-4bf0-8994-c7030b99de63). The two statements are inconsistent.
- Other hints that historical data exists: earthquake `thumbnail` is "null when the report has no map (most reports before 2026)" [DOC Daftar Kajian Gempa Bumi](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#a528f04e-d5c3-43d1-9303-cade185d7201). Ground-movement search covers "migrated reports" [DOC Cari Tanggapan Kejadian](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#42eae658-7fcc-47ba-939e-5f325cf37255).

### Inferences
- Dec 2021 is well inside the documented 2015-05-01 floor for VAR, VEN and VONA. On paper, `GET /v2/volcano/var/filter?code=SMR&start_date=2021-12-01&end_date=2021-12-31` (plus `/ven/filter` and `/vona/filter` with the same params) should return the Semeru records. The docs do not say whether every 2021 record was migrated.
- Filters may be bounded in UTC. Since 4 Dec 2021 00:00–07:00 WIB falls on 3 Dec UTC, the safest query pads the range by a day on each side and then filters client-side on `iso_datetime` / `issued_utc` / period.
- Level timeline: build it from consecutive VAR `gunung_api.status` values, VEN `tingkat_aktivitas`, a change of VAR cadence (24h → 6h), `visual.lainnya` text announcing a change, and press releases. The status=3 result on the 6-hour KRA reports suggests `gunung_api.status` in a VAR item is the level at report time, not today's level, but the field documentation does not say so explicitly.
- Press-release depth is uncertain. The KRA example returned only 4 releases in total, with the oldest from 2023. That could mean older releases were not migrated, or that a disabled `search` param was applied. Either way, PVMBG's Semeru releases from Dec 2021 cannot be assumed to be in the API.

### Gaps
- No stated retention limit or earliest date for press releases, `/var/:code` history, Gerakan Tanah or Gempa.
- No maximum date-range length is stated for `/filter` endpoints.
- Whether Dec 2021 Semeru VAR/VEN/VONA records actually exist, and how complete they are, can only be confirmed with credentials. This research made no API calls.
- No documented endpoint gives the history of level changes (e.g., the exact timestamp of a Level II→III change).

## 4. Which fields carry seismic counts/types, ash column, APG distance/direction, recommendations, timestamps and photos

### Takeaway
Most eruption content arrives as Indonesian free text, not structured numbers. VAR `gempa.deskripsi[]` holds one sentence per earthquake type with count, amplitude and duration (e.g., "22 kali gempa Letusan/Erupsi ..."). Ash-column height and direction are in VEN `deskripsi.visual` text. VONA has structured `vch_summit`/`vch_asl` plus a direction in `description`. APG (awan panas guguran) appears as a VAR seismic type ("gempa Awan Panas Guguran"), in VEN visual text ("Erupsi disertai Awan Panas Guguran jarak luncur …"), and in VAR `visual.lainnya` (avalanche runout "jarak luncur"). Recommendations are in VAR `rekomendasi`, VEN `rekomendasi`, press-release `content`, and CAP `<instruction>`. VAR has no explicit publication timestamp, only the report period.

### Cited Findings
- VAR fields: `laporan_terakhir.gempa.deskripsi` = "Seismicity descriptions" (array<string>). `gempa.grafik` = "Seismicity chart image URL; empty string "" when there is no chart (currently the case for all reports)". `visual.deskripsi` = "Visual description (visibility + smoke)". `visual.lainnya` = "Other visual information". `visual.foto` = "Visual observation photo URL". `rekomendasi` = "Recommendation". `tanggal` = "Report date" (date:Y-m-d). `dibuat_oleh` = reporter. — [DOC Daftar Laporan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#12e43816-6732-46de-aeb6-070239bbbe99)
- Example VAR seismic strings, verbatim from doc examples:
  - Semeru: "22 kali gempa Letusan/Erupsi dengan amplitudo 11.0-25.0 mm, dan lama gempa 94.0-147.0 detik." and "2 kali gempa Hembusan …".
  - Other volcanoes: "38 kali gempa Guguran …", "1 kali gempa Tremor Menerus dengan amplitudo 1.0-9.0 mm, dominan 3.0 mm.", "1 kali gempa Awan Panas Guguran dengan amplitudo 4.0 mm dan lama gempa 52.0 detik.", "1 kali gempa Hybrid/Fase Banyak …", "Vulkanik Dangkal", "Vulkanik Dalam", "Low Frequency", "Tektonik Jauh/Lokal".
  - Source: [DOC Daftar Laporan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#12e43816-6732-46de-aeb6-070239bbbe99)
- Example VAR `visual.lainnya` (Merapi): "Teramati 3 kali guguran lava ke arah Barat Daya ( Kali Sat/Putih dan Kali Bebeng) dengan jarak luncur maksimum 1500 meter." — [DOC Daftar Laporan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#12e43816-6732-46de-aeb6-070239bbbe99)
- VAR period. The Semeru example `share.description` reads "Laporan 6 Jam Aktivitas Gunung Api Semeru. Tanggal 2026-12-05 pukul 06:00-12:00 WIB." with `noticenumber` "202612050600". A 24-hour report reads "pukul 00:00-24:00" with noticenumber ending "2400". — [DOC Daftar Laporan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#12e43816-6732-46de-aeb6-070239bbbe99)
- VAR photo URL pattern in examples: `https://magma.vsi.esdm.go.id/img/ga/SMR/SMR202612050600.png`. — [DOC Daftar Laporan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#12e43816-6732-46de-aeb6-070239bbbe99)
- VEN fields:
  - `local_date / local_time` = "Event date & time (volcano's local time)", plus `local_datetime` and `time_zone` (enum WIB, WITA, WIT).
  - `iso_datetime` = "Event time, ISO 8601 (UTC)".
  - `foto` = "Event photo URL (if any)".
  - `deskripsi.visual` = "Visual description of the eruption".
  - `deskripsi.instrumental` = "Instrumental data description".
  - `rekomendasi`, `tingkat_aktivitas`, `pelapor`.
  - Source: [DOC Daftar Kejadian Letusan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#71a34bde-3ee7-40e1-a8fe-91bba87281a0)
- Example VEN `deskripsi.visual` (Semeru): "Telah terjadi erupsi G. Semeru,Jawa Timur pada hari Sabtu, 05 Desember 2026, pukul 07:25 WIB dengan tinggi kolom abu teramati ± 1000 m di atas puncak (± 4676.0 m di atas permukaan laut). Kolom abu teramati berwarna putih hingga kelabu dengan intensitas sedang ke arah timur laut. … Letusan masih berlangsung saat laporan ini dibuat." — [DOC Daftar Kejadian Letusan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#71a34bde-3ee7-40e1-a8fe-91bba87281a0)
- Example VEN-derived CAP summary (Semeru): "Erupsi disertai Awan Panas Guguran jarak luncur tidak diketahui  visual gunung tertutup kabut  Erupsi ini terekam di seismograf dengan amplitudo maksimum 22.0 mm dan durasi 187.0 detik." — [DOC CAP Feed](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#ff8176aa-932a-437c-9289-ff4c353bd426)
- VONA fields:
  - `issued / issued_utc` = "Issued time, local (Y-m-d H:i:s) / UTC (ISO 8601)".
  - `vch_summit` = "Ash column height above summit" (float); `vch_asl` = "Ash column height above sea level (masl)" (int); `vch_other`.
  - `cu_code` / `prev_code` = aviation color codes; `vas` = "Volcanic Activity Summary".
  - `description` = "Human-readable summary of the VONA (activity summary plus ash-cloud note)".
  - Source: [DOC Daftar VONA](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#61dd2040-a642-4e73-be61-0d6289c044e0)
- The CAP VONA XML adds structured parameters `ash_height_m`, `ash_color`, `ash_direction` (e.g., "Timur Laut, Timur"), `ash_intensity`, `amplitude_mm`, `duration_s`, `aviation_color_code` and `previous_color_code`. Its `<description>` reads e.g. "Best estimate of ash-cloud top is around 13363 FT (4176 M) above sea level or 1600 FT (500 M) above summit … Ash cloud moving from northeast to east." — [DOC CAP VONA by Notice Number](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#09ccc27e-f490-41ea-848e-03fd7037de49)
- The CAP VEN XML has parameters `alert_level`, `ash_height_m`, `amplitude_mm`, `duration_s`, plus `<instruction>` (the recommendation), `<effective>`/`<expires>` and `<area>` with `<polygon>`s. — [DOC CAP VEN by UUID](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#24599674-aaed-4b5f-8061-da5772983e3a)
- Example Semeru recommendation text (VAR/VEN): "1. Tidak melakukan aktivitas apapun di sektor tenggara di sepanjang Besuk Kobokan, sejauh 13 km dari puncak (pusat erupsi). … berpotensi terlanda perluasan awan panas hingga jarak 17 km dari puncak dan aliran lahar. 2. Tidak beraktivitas dalam radius 5 Km dari kawah/puncak …". — [DOC Daftar Kejadian Letusan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#71a34bde-3ee7-40e1-a8fe-91bba87281a0)
- Press-release detail: `content` = "Full report content (HTML)", `date` = "Publication date (UTC, ISO 8601)", and attachments `documents[]`, `maps[]`, `images[]` with `.name/.url/.caption`. The example `images[].caption` describes an eruption with ash height and direction, and `maps[]` contains "Peta Kawasan Rawan Bencana G. Anak Krakatau, Lampung". — [DOC Detail Laporan Khusus](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#d4acff64-cf04-44d7-8cb0-6f5f3cfcbf0d)

### Inferences
- Getting structured numbers (counts per earthquake type, ash height, APG runout and direction) means parsing Indonesian strings with regex. Examples: "(\d+) kali gempa (.+?) dengan amplitudo", "tinggi kolom abu teramati ± (\d+) m di atas puncak", "jarak luncur (maksimum )?(\d+) meter", "ke arah (\w+( \w+)?)". VONA `vch_summit`/`vch_asl` are the only documented numeric ash-height fields in JSON. Example VONAs show `0` when ash is not observed.
- Publication timestamps:
  - VAR exposes only a date plus a period ("pukul 06:00-12:00 WIB" in `share.description`, and the noticenumber suffix 0600/1200/1800?/2400). The app should label VAR as "report for period X", not "published at X".
  - VEN `iso_datetime` is the event time, not when the notice was published.
  - VONA `issued_utc` and press-release `date` are true issue/publication times.
  - Noticenumber suffix semantics are inferred from examples: 0600 → 06:00-12:00 and 1200 → 12:00-18:00.
- Photos: VAR `visual.foto`, VEN `foto` (may be null), and press-release `images[]`/`maps[]`/`thumbnail`. CCTV frames cannot be used for history (see section 6).

### Gaps
- No documented structured APG field (distance, direction or count) exists in JSON. It only appears in free text, and whether Dec 2021 records phrase it the same way is unconfirmed.
- `gempa.grafik` is empty for all reports according to the docs, so there are no seismic charts.
- Whether 2021 VEN/VAR records have non-null `foto` is unknown.

## 5. Hazard zones (KRB), WMS/GeoServer layers, geometry access, Location Awareness output, Wilayah Administratif

### Takeaway
KRB hazard zones are reachable only through (a) the WMS proxy, which serves rendered images plus GetFeatureInfo, with layer names NOT published, and (b) the point-in-polygon Location Awareness endpoint, which returns the KRB level (`indga` 1–3) and remark for one coordinate plus province and regency (kab_kota) only. No WFS/GeoJSON/vector export is documented. No endpoint returns villages (desa) or hamlets (dusun). Wilayah Administratif goes down to kecamatan only.

### Cited Findings
- Workspaces & Layers: "Lists the GeoServer workspaces this deployment allows". "GetCapabilities is disabled on the WMS Layer by default. Full layer names are provided directly to the requesting institution through a separate official channel upon request." `data.layers` is "Always an empty list on this public endpoint". Example workspaces: `"pmbgi"`, `"stakeholder_pvmbg"`. — [DOC Workspaces & Layers](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#9390bc2c-e935-4544-85e9-948c1f811afe)
- The only layer name in the docs is `stakeholder_pvmbg:Jabar_Zonasi` ("the layer captured in this collection's own WMS Layer example"). No Semeru or KRB layer name is listed. — [DOC Geospatial API](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#11c88457-8df8-42e2-b2eb-35901ccc3e14)
- WMS operations: "GeoServer WMS proxy via GeoWebCache — no auth. Single URL for GetMap, GetFeatureInfo and GetLegendGraphic". "GetFeatureInfo: same as GetMap plus query_layers, info_format, and click point i/j". The proxy requires `version=1.1.1`, `srs`, `tiled=true` and "a bbox aligned to the tile grid". "Response: Raw image bytes." A 404 "can mean an unknown layer name or a misaligned bbox/grid request". — [DOC WMS Layer](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#825de20e-dc63-4d36-820f-886df76a3262)
- The Geospatial folder describes the endpoints as "Map-facing endpoints … requiring no Bearer token". It includes Leaflet `L.tileLayer.wms` and Mapbox GL raster examples. — [DOC Geospatial API](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#11c88457-8df8-42e2-b2eb-35901ccc3e14)
- Location Awareness: "given a coordinate, returns the administrative area (province/regency) and any hazard zones (volcano, ground movement, earthquake, tsunami) it falls inside".
  - Fields: `provinsi / kab_kota` = "Province and regency/city the point falls in".
  - `volcano` = "Volcano Disaster-Prone Area (KRB). namobj = volcano name, indga = KRB level (1–3, higher is more dangerous), remark = description of the zone".
  - `volcano_advisory` = "Modelled/predicted volcano overlay that is not a KRB zone (e.g. "Pemodelan Lahar", "Prakiraan Rombakan"; indga = 0). Provisional: show its remark, which carries the "survei deliniasi akurat masih berlangsung" disclaimer, and never present it as a KRB level".
  - Also returns `ground_movement` (unsur, keterangan, wilayah/zona), `earthquake` (kelas, namobj, krbid) and `tsunami` (unsur, wilayah, tahun).
  - Example: `"provinsi": "JAWA TENGAH", "kab_kota": "MAGELANG", "volcano": {"namobj": "MERAPI", "remark": "sering terlanda aliran awan panas, aliran lava, guguran batu pijar, gas beracun, dan lontaran batu pijar", "indga": 3}`.
  - Source: [DOC Location Awareness](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#4afada14-72a0-4cc9-8d7a-d0e8d11932e0)
- Wilayah Administratif has three endpoints: provinces (`/v2/area/provinces`), cities/regencies (`/v2/area/provinces/{province_id}/cities`) and districts (`/v2/area/cities/{city_id}/districts`). Each returns `data[]{id,name}` only. — [DOC Daftar Provinsi](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#fe4e05f8-e0b7-4ce4-ba5b-b2c9c6b5f0d8); [DOC Daftar Kecamatan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#fe62c4a4-9958-4516-a980-f626addbbfcc)
- Village-level names appear only in ground-movement records (`kelurahan` = "Village/sub-district name"). Ground-movement search covers "hamlet, findings and report output on investigations". These are landslide records, not volcanic ones. — [DOC Daftar Tanggapan Gerakan Tanah](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#25861291-46a0-4597-9154-6030b2d1ba28); [DOC Cari Tanggapan Kejadian](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#42eae658-7fcc-47ba-939e-5f325cf37255)
- Press-release `maps[]` attachments can include KRB map images. The KRA example has caption "Peta Kawasan Rawan Bencana G. Anak Krakatau, Lampung", file `KRB GAK(1).png`. — [DOC Detail Laporan Khusus](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#d4acff64-cf04-44d7-8cb0-6f5f3cfcbf0d)
- CAP VONA `<area>` contains a `<circle>` such as `-8.108000,112.920000 10` for Semeru. CAP VEN `<area>` contains `<polygon>` coordinate rings (the example is for Ibu). The docs do not explain what the polygons mean. — [DOC CAP VONA by NN](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#09ccc27e-f490-41ea-848e-03fd7037de49); [DOC CAP VEN by UUID](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#24599674-aaed-4b5f-8061-da5772983e3a)

### Inferences
- A Semeru KRB overlay needs the exact layer name from PVMBG through the "separate official channel". Without it, the team can only (a) draw KRB from Location Awareness by sampling points (e.g., a grid or the river corridors), or (b) show a KRB map image attached to a Semeru press release, if one exists for Dec 2021. Sampling at up to 60 req/s/IP is technically allowed, but it is heavy and produces a coarse approximation. A modest grid with caching would be more appropriate.
- GetFeatureInfo can return attributes at a clicked point (the `info_format` options are not documented, e.g. whether `application/json` is accepted). Polygon geometry is not documented.
- The KRB layers and Location Awareness show the present-day mapped zones. The docs give no map date for volcano KRB, so the overlay cannot be claimed to be "as of Dec 2021".
- Affected villages and hamlets (e.g., those hit by the 4 Dec 2021 APG) are not in any structured field. They can only come from free text: press-release `content` HTML, VAR `visual.lainnya`, VEN `deskripsi.visual`, or recommendation text naming rivers (Besuk Kobokan etc.). Admin resolution from the API stops at kab_kota (Location Awareness) and kecamatan (Wilayah Administratif).
- The CAP VEN polygon may be a hazard or exclusion area for the event, which could serve as an official "danger area" overlay. Its meaning is unconfirmed (see Gaps).

### Gaps
- Semeru KRB layer names are not documented, and it is unknown whether `pmbgi` or `stakeholder_pvmbg` hold volcano KRB layers.
- Supported `info_format` values for GetFeatureInfo are undocumented. No WFS or GeoJSON endpoint appears in the docs (the terms "WFS" and "GeoJSON" never occur).
- The meaning of CAP VEN `<polygon>` (KRB? radius/sector exclusion zone?) is undocumented.
- No desa or dusun data appears anywhere in the volcano domain.

## 6. CAP and Highlights (plus CCTV, helicorder, dashboard): content and whether historical

### Takeaway
CAP's Feed, VONA-by-Volcano and Highlights are "latest/real-time" only. CAP VEN-by-UUID and VONA-by-Notice-Number fetch a specific notice, so they could in principle render historical VENs/VONAs as CAP XML if the ids/notice numbers are known from the `/filter` endpoints. Whether old notices are served is unconfirmed. Highlights, Rekomendasi Teknis, both "Tingkat Aktivitas" endpoints, Statistics, Visual (CCTV) and Helicorder all return current state only.

### Cited Findings
- CAP folder: "XML-formatted alerts in the Common Alerting Protocol (CAP) v1.2 standard … Feed (Atom XML) is the entry point: it lists the latest VONAs and VENs along with the Notice Number / UUID needed to fetch a single one via the other three endpoints. Content is real-time and requires no authentication." — [DOC CAP](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#68f80116-eb58-4c61-928d-70af38a81ed0)
- VEN by UUID: "UUID can be obtained from Feed or from the id field on Daftar Kejadian Letusan." — [DOC CAP VEN by UUID](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#24599674-aaed-4b5f-8061-da5772983e3a)
- VONA by Volcano "Shows the latest VONA for a single volcano" and takes the Smithsonian ID, not the PVMBG code. — [DOC VONA by Volcano](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#57345647-2542-4d1d-a9d9-2035026adcc1)
- CAP alert elements in the examples: `<identifier>`, `<sent>`, `<status>Actual`, `<msgType>Alert`, `<event>` ("Volcanic Eruption" / "Volcanic Ash"), `<urgency>`, `<severity>`, `<certainty>`, `<effective>`, `<expires>` (6 h after effective in the examples), `<senderName>PVMBG / MAGMA Indonesia`, `<headline>` (e.g., "Semeru — Volcanic Ash — ORANGE"), `<description>`, `<instruction>`, `<web>`, `<parameter>`s and `<area>` (areaDesc, polygon/circle, geocode smithsonian). — [DOC CAP VEN by UUID](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#24599674-aaed-4b5f-8061-da5772983e3a); [DOC CAP VONA by NN](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#09ccc27e-f490-41ea-848e-03fd7037de49)
- Highlights "Shows the latest geological hazard information: volcano activity levels, the latest ground-movement response and the latest earthquake". It keeps a legacy wrapper (`gunung_api.headers/original/exception`). — [DOC Highlights](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#660398f6-dcdd-463d-a3d3-a543d192009b)
- Status dan Informasi folder: Highlights "rolls up the single latest item — of any kind — from each hazard domain into one call". — [DOC Status dan Informasi](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#91c64ac1-7362-4d39-af42-e4e1009286b7)
- Statistics counts VAR/VEN/VONA "published in the last N days" (`period`, "today counts as day 1"). — [DOC Statistics](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#b5aed282-e6a5-4e6b-8c05-1fb0d314af80)
- Visual: "each call returns whatever frame was latest at that moment". The camera list exposes `captured_at` of the latest frame only, and there is no date parameter. — [DOC Visual](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#6565a7ba-433d-40cc-92dd-673d11958b91)
- Helicorder images "refresh continuously", and Render is "rendered on-demand", with no date parameter. — [DOC Seismik](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#7d5f7657-6315-487d-af93-893d13a64d0c)

### Inferences
- For the replay, CAP is useful mainly as an optional standards-based view of each historical VEN or VONA, and to get structured `ash_height_m`/`ash_direction` and area geometry. That holds only if the endpoints serve old UUIDs and notice numbers.
- Highlights, dashboard, CCTV and helicorder fit a "current conditions" side panel, not the 2021 replay.

### Gaps
- Unconfirmed whether `/public/cap/ven/:uuid` and `/public/cap/vona/:noticeNumber` resolve 2021 UUIDs and notice numbers.
- `Statistics.period` has no documented maximum.

## 7. Attribution and usage notes in the docs

### Takeaway
The docs contain no explicit license, terms-of-use or attribution clause. They name the publisher, give a display rule for provisional overlays, and give an anti-hoax/official-channel framing in example content. Hackathon or usage terms must come from PVMBG or the hackathon organisers.

### Cited Findings
- Publisher statement: the API is "published by Pusat Vulkanologi dan Mitigasi Bencana Geologi Indonesia - PVMBG (Center for Volcanology and Geological Hazard Mitigation, CVGHM), served in near real time, managed by Tim Kerja Instrumentasi, Data dan Informasi." — [DOC intro](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#intro)
- Display rule for `volcano_advisory`: "show its remark, which carries the "survei deliniasi akurat masih berlangsung" disclaimer, and never present it as a KRB level". — [DOC Location Awareness](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#4afada14-72a0-4cc9-8d7a-d0e8d11932e0)
- Access is by formal written request to PVMBG (pvmbg@esdm.go.id or PPID ESDM), stating the "Purpose of access". — [DOC Authentication](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#4efc1028-6092-4509-9fbb-0cfb3639d742)
- Each record carries a `share.url` to its MAGMA Indonesia page (e.g., `https://magma.esdm.go.id/volcano/eruption-notice/{id}/detail`), which can serve as a per-record source link. — [DOC Daftar Kejadian Letusan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#71a34bde-3ee7-40e1-a8fe-91bba87281a0)
- A search of the captured doc text for license, attribution, terms, credit and citation terms found no license or attribution clause.

### Inferences
- Good practice for the app is to credit "PVMBG / Badan Geologi – MAGMA Indonesia", link each replayed item to its `share.url`, and show the original publication or period time.

### Gaps
- No license or redistribution terms (e.g., whether cached historical data may be stored or republished) are documented.

## 8. Feasibility judgement for the Semeru 4 Dec 2021 stage-by-stage replay (documentation-based)

### Takeaway
On paper the replay is PARTIALLY feasible with MAGMA data alone:
- **Strong:** a timestamped timeline of VAR reports (seismic counts and types, visual notes, recommendation), VEN eruption notices (event time, ash column, APG text, level at event time, recommendation, photo) and VONAs (issue time, ash height, color code). All three are queryable for Dec 2021 via `/filter?code=SMR` (documented floor 2015-05-01).
- **Medium:** press releases filtered by `volcode=SMR` and date. Historical coverage is unknown.
- **Weak or missing:**
  - Level-change history (only derivable).
  - Structured APG distance and direction (free text only).
  - Semeru KRB geometry (layer names withheld, image-only WMS, point lookup only).
  - Affected villages and hamlets (no field, and admin data stops at kecamatan).
  - Historical CCTV and helicorder (none).

### Cited Findings
- VAR, VEN and VONA date-range search, each "minimum 2015-05-01": [DOC Cari Laporan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#af53849d-f291-4594-a091-799a973aa249); [DOC Cari Kejadian Letusan](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#78b3ec36-b746-442d-9ea6-782cf8e2fdb9); [DOC Cari VONA](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#2ff30842-cdc9-4b4b-9b71-faa48ab24500)
- Press releases filterable by `volcode`, `start_date`, `end_date`: [DOC Daftar Laporan Khusus](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#8cbeb73b-851e-4f28-b7b5-f0cbb955c47d)
- Level endpoints are current-only: [DOC status-date](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#ebee2efa-1f31-4458-8c28-16542e8eadd2)
- KRB layer names are withheld and GetCapabilities is disabled: [DOC Workspaces & Layers](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#9390bc2c-e935-4544-85e9-948c1f811afe)
- Location Awareness resolves admin areas to province and kab_kota only: [DOC Location Awareness](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#4afada14-72a0-4cc9-8d7a-d0e8d11932e0)
- Every `/api/v2` call needs a PVMBG-issued app_id/secret, obtained by formal request: [DOC Authentication](https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW#4efc1028-6092-4509-9fbb-0cfb3639d742)

### Inferences
- Minimal call plan once credentials exist (well under 60/min and 5,000/day; 1 login):
  1. `POST /login/stakeholder` once, then store the token.
  2. `GET /v2/volcano/list` to confirm `SMR` and `smithsonian_id`.
  3. `GET /v2/volcano/var/filter?code=SMR&start_date=2021-11-30&end_date=2021-12-31&page=n`
  4. `GET /v2/volcano/ven/filter?code=SMR&start_date=2021-11-30&end_date=2021-12-31&page=n`
  5. `GET /v2/volcano/vona/filter?code=SMR&...&page=n`
  6. `GET /v2/press-release?volcode=SMR&start_date=2021-11-30&end_date=2022-01-31&limit=100`, then `GET /v2/press-release/:route` for each.
  7. Optionally `GET /public/cap/ven/:uuid` for each VEN.
  8. Location Awareness for a few reference points (e.g., summit, river corridors) for KRB labels.
  9. Cache everything locally so the replay runs offline from a snapshot.
- Stage sequencing: order items by `iso_datetime` (VEN), `issued_utc` (VONA), press-release `date` (UTC) and VAR period start (from noticenumber or `share.description`). Show the timestamp kind explicitly ("periode laporan" vs "waktu kejadian" vs "waktu terbit").
- "Recommendations in force at the time": take the most recent `rekomendasi` from VAR or VEN at or before each replay instant. That is a reasonable documented proxy, not an official "valid-from" record.
- Biggest risks to verify on day 1 with credentials:
  - Whether Dec 2021 SMR records exist and are complete.
  - How APG and ash were phrased in the 2021 text.
  - Whether Semeru KRB layer names can be obtained quickly from PVMBG.
  - Whether 2021 press releases are present.
  Without KRB layer names and village data, the map stage would rely on Location Awareness sampling and/or press-release map images. Affected desa and dusun cannot be shown from structured MAGMA data.
- Outside-knowledge caveat (not from the docs, verify separately): Semeru was raised to Level III/IV after the 4 Dec 2021 eruption. VAR cadence (24h vs 6h) and `status` values around that date should reflect the change if the data is complete.

### Gaps
- None of the Dec 2021 data availability was verified, because no API calls were permitted (no credentials).
- The docs do not say how fast credentials are issued after a request to pvmbg@esdm.go.id or PPID. This is critical for a 10–13 Dec 2026 hackathon window.
