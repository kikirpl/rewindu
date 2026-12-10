# Open-source technical stack and license compliance for a 3-day multiplayer 3D Semeru eruption-replay web app (MAGMA API Hackathon 2026)

Research date: 2026-12-10. Package versions and licenses come from the live npm registry (`https://registry.npmjs.org/<pkg>/latest`) and PyPI (`https://pypi.org/pypi/<pkg>/json`), both queried on 2026-12-10. GitHub API access was blocked in this session, so repository licenses were read from raw LICENSE files on raw.githubusercontent.com. The proxy blocked these hosts for direct checks: overpass-api.de, s3.amazonaws.com, docs.protomaps.com (curl), www.openstreetmap.org (curl) and cesium.com (curl). Some of those pages were still read through WebFetch.

Local rule sources: `docs/referensi/peraturan-hackathon.md` (cited as RULES, with line numbers) and `docs/referensi/klinik-qa-ringkas.md` (cited as CHAT, with line numbers).

---

## Q0 (context): Which hackathon rules constrain the stack

### Takeaway
Every runtime component counts: library, framework, SDK, runtime service, database and dataset. Each one needs an open-source license that is clear and identifiable, and the license must let PVMBG keep maintaining and developing the app, because the economic rights transfer to PVMBG. A proprietary runtime service is allowed only when an open-source alternative is documented. The MAGMA API must be called from the backend only, with no more than 1 login per hour, mandatory caching and no polling faster than every 3 s.

### Cited Findings
- Runtime components, "termasuk library, framework, SDK, layanan runtime, basis data, dan dataset", must be open source "serta memiliki lisensi yang jelas dan dapat diidentifikasi" — [RULES §10.1, line 365](../peraturan-hackathon.md)
- Teams must follow each license's attribution and license-inclusion terms, and must make sure the license lets PVMBG maintain and further develop the app — [RULES §10.2, line 367](../peraturan-hackathon.md)
- Dev-only tools (editor, IDE, compiler, design tools, AI assistant, OS) are exempt — [RULES §10.3, line 369](../peraturan-hackathon.md)
- Proprietary runtime services "seperti layanan peta dan notifikasi" are allowed only if an open-source alternative can be integrated as a replacement, or with written approval from the organizers — [RULES §10.5, line 373](../peraturan-hackathon.md)
- Organizer Q&A: "Boleh, asalkan ada alternatif open source." For documentation, it is enough to give "referensi alternatif open source, perbedaan yang berpengaruh. Alasan kenapa pakai closed source." — [CHAT lines 217–218](../klinik-qa-ringkas.md). The question at [CHAT line 200](../klinik-qa-ringkas.md) asked about cloud satellite-imagery and SMS services.
- Organizer, on n8n (Sustainable Use License) and proprietary LLM APIs: open source is mandatory "untuk hasil akhir (termasuk runtime), jika komponen pendukung tidak menyebutkan dengan jelas lisensi/alternatif open source lainnya maka tidak diperkenankan" — [CHAT line 191](../klinik-qa-ringkas.md)
- PVMBG cannot grant permission for third-party data or services. Teams must comply with each provider's terms themselves — [CHAT lines 275–279](../klinik-qa-ringkas.md)
- The component list must give name, version, source and license type — [RULES §10.7, line 377](../peraturan-hackathon.md); also [RULES §6.5, line 107](../peraturan-hackathon.md), which covers library, framework, SDK, dataset and external API
- Economic rights to the code transfer to PVMBG (Badan Geologi, Kementerian ESDM). Third-party components remain under their own licenses — [RULES §9.1, 9.5, lines 163, 171](../peraturan-hackathon.md)
- Secret Key and token: never in source, the repo, or client-side code. They go in env vars on the server, and all MAGMA calls go through the team's backend — [RULES §2.5–2.6, lines 251–253](../peraturan-hackathon.md). The token is reused until the credentials are deactivated — [RULES §2.3, line 247](../peraturan-hackathon.md)
- Login is limited to 1 per hour per credential. Caching is mandatory, and polling at intervals under 3 s is forbidden — [RULES §3.2, 3.4, lines 267, 271](../peraturan-hackathon.md)
- Security requirements: no credentials in the code or the git history; include `.env.example`; HTTPS for online demos; validate all input and uploads; "Tidak menyediakan fungsi unggah berkas maupun fungsi administrasi tanpa autentikasi"; attach dependency-scan results (npm audit / pip-audit / OWASP DC) — [RULES §7.1–7.2, lines 313–323](../peraturan-hackathon.md). Security counts for 7 of the 20 points of "Fungsionalitas dan kualitas implementasi teknis" — [RULES §7.5, line 329](../peraturan-hackathon.md)
- Every hazard display must show the source "MAGMA Indonesia, PVMBG", the publish or update time, and a note that the app is not an official PVMBG warning channel. Cached data must carry its update time and must not be shown as current once expired. Status must not be reinterpreted or forecast and then presented as official — [RULES §8.1–8.4, lines 333–345](../peraturan-hackathon.md). Derived information is allowed as long as the MAGMA information itself is not changed — [CHAT line 359](../klinik-qa-ringkas.md)
- Git is mandatory and the `.git` folder is submitted with the code — [CHAT line 148](../klinik-qa-ringkas.md). Commit history counts as valid from 6 Dec — [CHAT line 174](../klinik-qa-ringkas.md). A short demo video is mandatory — [CHAT line 151](../klinik-qa-ringkas.md), [RULES §6.4, line 105](../peraturan-hackathon.md). AI-assistant use must be disclosed — [RULES §9, lines 351–361](../peraturan-hackathon.md)
- Credentials are emailed only after the NDA is submitted — [CHAT lines 228, 286](../klinik-qa-ringkas.md). The WMS layer list was still "akan diinformasikan" on 10 Dec — [CHAT line 364](../klinik-qa-ringkas.md). API docs: https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW — [CHAT line 135](../klinik-qa-ringkas.md)

### Inferences
- The facilitator controls (create room, advance stage, reveal results) are administrative functions under §7.1, so they need authentication. A per-room facilitator secret or PIN issued when the room is created, kept in an httpOnly cookie, is enough. Participants can stay anonymous.
- Leave out any file-upload feature entirely. That removes a whole §7.1 obligation.
- §10.2 ("memungkinkan … dikembangkan lebih lanjut oleh PVMBG") together with the transfer of economic rights to a government agency makes non-commercial (NC) and source-available licenses risky. Examples are EOX CC BY-NC-SA imagery, Cesium ion's free tier and Redis 8's RSAL/SSPL options.

### Gaps
- The MAGMA API's per-minute and per-day limits are in the Postman docs, which were not read for this note ([RULES §3.1](../peraturan-hackathon.md)).
- Whether MAGMA provides KRB (hazard-zone) polygons as GeoJSON or WMS was unresolved on 10 Dec ([CHAT line 364](../klinik-qa-ringkas.md)).

---

## Q1: 3D terrain rendering options and licenses (CesiumJS, MapLibre, deck.gl, three.js), speed to a good-looking scene, and mobile performance

### Takeaway
For a 3-day build, MapLibre GL JS (BSD-3-Clause, v6.22.0) is the fastest compliant route. It reads Terrarium/Terrain-RGB `raster-dem` tiles natively, drapes GeoJSON overlays and has built-in camera animation. CesiumJS (Apache-2.0, v1.148.1) is open source, but the defaults most tutorials rely on (World Terrain and imagery) come through Cesium ion. Ion is a hosted service whose free tier is "Personal and non-commercial use" and does not cover government projects, so the team would have to self-host terrain through `CustomHeightmapTerrainProvider` or quantized-mesh. deck.gl (MIT) and three.js (MIT) work but need more custom code. Keep the phones on a plain 2D voting UI so mobile 3D performance does not matter.

### Cited Findings
**Versions and licenses (npm registry, 2026-12-10):**
- `cesium` 1.148.1, Apache-2.0 — [npm](https://registry.npmjs.org/cesium/latest). The ref-doc pages also show 1.148.1 — [Cesium docs](https://cesium.com/learn/cesiumjs/ref-doc/CustomHeightmapTerrainProvider.html)
- `maplibre-gl` 6.22.0, BSD-3-Clause — [npm](https://registry.npmjs.org/maplibre-gl/latest)
- `deck.gl` and `@deck.gl/geo-layers` 9.4.2, MIT — [npm](https://registry.npmjs.org/deck.gl/latest)
- `three` 0.187.0, MIT — [npm](https://registry.npmjs.org/three/latest)
- Helpers: `react-map-gl` 8.1.3 MIT; `resium` (React wrapper for Cesium) 1.29.0 MIT; `pmtiles` 4.5.0 BSD-3-Clause; `@protomaps/basemaps` 5.7.2 BSD-3-Clause; `maplibre-contour` 0.2.0 BSD-3-Clause (client-side contour lines from a DEM); `@turf/turf` 7.5.1 MIT; `vite` 8.4.2 MIT — [npm registry](https://registry.npmjs.org/)

**CesiumJS and Cesium ion:**
- Cesium ion plans: Community is $0 with 10 GB storage and 15 GB/month streaming, labeled "Personal and non-commercial use". A paid commercial license is required for, among other cases, "government projects, funded educational research", or when free limits are exceeded. Commercial costs $149/month (individual) or $524/month (team). Ion also meters Bing/Google imagery and Google Photorealistic 3D Tiles — [Cesium ion pricing](https://cesium.com/platform/cesium-ion/pricing/)
- The pricing page does not say whether ion is closed source. It describes ion as a hosted account service and mentions an enterprise "Cesium ion Self-Hosted" option — [Cesium ion pricing](https://cesium.com/platform/cesium-ion/pricing/)
- Community forum (2021): CesiumJS can run without ion "if you can host all data such as images, terrain in yourself". The examples use `imageryProvider: false` and `baseLayerPicker: false`. One user reported token warnings even with ion unused, but this was never resolved in the thread — [Cesium community forum](https://community.cesium.com/t/is-it-possible-to-use-cesiumjs-without-cesiumion/13587)
- `CustomHeightmapTerrainProvider` gets heights from a callback `(x, y, level)` that returns a row-major height array or a promise of one. It needs `width` and `height` and uses `GeographicTilingScheme` by default. It has no water mask, vertex normals or availability support, so "a full `TerrainProvider` subclass" suits more advanced needs. The page does not mark it experimental — [CesiumJS ref-doc](https://cesium.com/learn/cesiumjs/ref-doc/CustomHeightmapTerrainProvider.html)

**MapLibre GL JS:**
- `raster-dem` sources support `encoding` values `terrarium`, `mapbox` and `custom`. `custom` uses red/green/blue factors plus `baseShift` and has been supported since MapLibre GL JS 3.4.0. Defaults are `tileSize` 512 and `maxzoom` 22, and the source has an `attribution` property — [MapLibre Style Spec – Sources](https://maplibre.org/maplibre-style-spec/sources/)
- MapLibre has an official "3D Terrain" example ("Go beyond hillshade and show elevation in actual 3D"), created 2023-06-27 — [MapLibre example](https://maplibre.org/maplibre-gl-js/docs/examples/3d-terrain/). The example's code was not visible to the fetch tool.
- OpenFreeMap's ready-made styles (Liberty, Positron, Bright, Dark, Fiord, "3D") target MapLibre, and "MapLibre adds [attribution] automatically" — [OpenFreeMap](https://openfreemap.org/)

**deck.gl TerrainLayer:**
- It "reconstructs mesh surfaces from height map images". `elevationData` takes a tile URL template (`{x}`, `{y}`) or a single image with `bounds`. `texture` drapes an image. `elevationDecoder` sets `rScaler/gScaler/bScaler/offset`, and the documented Terrain-RGB example is `{rScaler: 6553.6, gScaler: 25.6, bScaler: 0.1, offset: -10000}`. `meshMaxError` (default 4.0 m) is the "Martini error tolerance" — [deck.gl TerrainLayer docs](https://deck.gl/docs/api-reference/geo-layers/terrain-layer)
- "By default, the `TerrainLoader` parses data using web workers, with code loaded from a CDN" — [deck.gl TerrainLayer docs](https://deck.gl/docs/api-reference/geo-layers/terrain-layer)
- Terrarium decode formula: `(red * 256 + green + blue / 256) - 32768`. In deck.gl terms that is `{rScaler: 256, gScaler: 1, bScaler: 1/256, offset: -32768}` — [joerd formats.md](https://github.com/tilezen/joerd/blob/master/docs/formats.md)

### Inferences
- **Fastest good-looking route (recommended): MapLibre GL JS + Terrarium `raster-dem` + hillshade + an OpenFreeMap or Protomaps vector basemap.**
  - Terrain: a `raster-dem` source drives both `terrain` and a `hillshade` layer.
  - Hazard zones and runout: GeoJSON `fill` and `line` layers drape over the terrain.
  - Hamlets: `symbol` and `circle` layers.
  - Ash column: stacked `fill-extrusion` rings, or optionally a three.js custom layer for a particle plume.
  - Stage fly-throughs: `flyTo` and `easeTo` with pitch and bearing.
  - Contours: `maplibre-contour`, also BSD-3.

  The parts of this that the sources above do not show (overlay draping, `flyTo`, fill-extrusion and custom layers) come from general MapLibre knowledge and were not checked in this session.
- **CesiumJS** is the better choice only if a team member already knows it. It gives true-globe 3D, time-dynamic entities (CZML) and polished camera flights. The cost is that ion must be stripped out by explicitly setting `baseLayer`/imagery and `terrainProvider`. Self-hosted terrain then comes from either (a) `CustomHeightmapTerrainProvider` decoding Terrarium PNGs or a bundled DEM grid (simple, but no vertex normals, so lighting and shading are flatter) or (b) quantized-mesh tiles produced with an offline tool. Using ion's free tier is hard to defend here: the economic rights go to a government agency, and the pricing page says "government projects" need a commercial license.
- **deck.gl TerrainLayer** works well when combined with MapLibre (react-map-gl). However, its default loader pulls worker code from a CDN at runtime. For a self-contained, auditable deployment, bundle the workers locally and list them in the SBOM.
- **three.js** gives the most cinematic "diorama" look: a displaced `PlaneGeometry` from a single DEM heightmap plus particle ash. But geo-referencing, overlay projection and labels are all hand-built. Use it as an optional custom layer inside MapLibre, not as the base.
- **Mobile:** participants only vote, so the phone view should be a plain HTML voting page with no WebGL. Only the facilitator screen (a laptop or projector) renders 3D. That removes mobile GPU risk entirely. If a mini-map is wanted on phones, use a 2D static image or an unpitched MapLibre view.

### Gaps
- No primary benchmark was found comparing MapLibre, Cesium and deck.gl terrain on mobile GPUs. Bundle sizes were not checked either.
- The MapLibre 3D-terrain example code (DEM source URL, exaggeration value) could not be read through the fetch tool.
- Whether recent CesiumJS versions still warn about a missing ion token when ion is unused could not be verified. The forum evidence is from 2021.

---

## Q2: Open elevation data covering Semeru and its licenses (DEMNAS, Copernicus GLO-30, SRTM/NASADEM, AWS Terrain Tiles/Terrarium): which can be redistributed or served as tiles?

### Takeaway
Copernicus DEM GLO-30 has the clearest license for redistribution. It is free for "any natural or legal person", explicitly allows reproduction, distribution and adaptation (so derived Terrarium tiles can be bundled in the repo), and requires fixed attribution and liability notices. AWS Terrain Tiles (Terrarium; SRTM-based over Indonesia at z7+) are the quickest zero-preprocessing option, with "SRTM … courtesy of the U.S. Geological Survey" attribution. DEMNAS (BIG, about 8 m) has the best resolution, but no explicit license or redistribution statement was found. It needs a registered login on tanahair.indonesia.go.id, which makes it risky under the "lisensi yang jelas dan dapat diidentifikasi" rule.

### Cited Findings
**AWS Terrain Tiles (Mapzen/Tilezen "joerd"):**
- Managed by "Mapzen, a Linux Foundation project". The registry page links to the joerd attribution doc for license terms. Suggested citation: "Terrain Tiles was accessed on `DATE` from https://registry.opendata.aws/terrain-tiles." Buckets: `arn:aws:s3:::elevation-tiles-prod` (us-east-1) and `elevation-tiles-prod-eu` (eu-central-1) — [AWS Open Data Registry](https://registry.opendata.aws/terrain-tiles/)
- Formats: `terrarium` PNG (Web Mercator; 256/260/512/516 px), `normal` PNG, `geotiff` (512 px), and `skadi` (1°×1° HGT) — [joerd formats.md](https://github.com/tilezen/joerd/blob/master/docs/formats.md)
- Source by zoom: ETOPO1 at z0–3, GMTED on land at z4–6, SRTM on land at z7–15 (outside the specially listed countries, which do not include Indonesia). "most elevation values at zoom 15 … will actually be showing an oversampled zoom 12 `SRTM` value (nominally 30 meters)" — [joerd data-sources.md](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md)
- Required attribution lines that apply to Indonesia: "Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration" and "…global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey." The doc adds "you are responsible for researching each project to follow their license terms" — [joerd attribution.md](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)

**Copernicus DEM GLO-30:**
- License audience: "General Public", meaning "any natural or legal person". "The use rights granted under this licence are free of charge" (Art. 5). Granted rights include reproduction, distribution, communication to the public, and "adaptation, modification and combination with other data and information" (Art. 4). Higher-resolution DEMs are excluded — [COPDEM-30 License PDF](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf)
- Required notices:
  - Art. 6(a): "© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved"
  - Art. 6(b), for modified data: "produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved"
  - Art. 6(c): a liability sentence for redistributors ("The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30")

  Users must not imply endorsement. Breach terminates the license — [COPDEM-30 License PDF](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf)
- On AWS: bucket `copernicus-dem-30m` (eu-central-1), served as Cloud Optimized GeoTIFFs and managed by Sinergise. "a small subset of tiles covering specific countries are not yet released to the public". A list of non-released tiles is linked from the page — [AWS Open Data Registry – Copernicus DEM](https://registry.opendata.aws/copernicus-dem/)

**DEMNAS (BIG):**
- Resolution "0.27-arcsecond, using the EGM2008 vertical datum". Built from "IFSAR data (5m resolution), TERRASAR-X (5m resolution) and ALOS PALSAR (11.25m resolution)". The product page has no license, terms, redistribution or cost statement — [BIG DEMNAS product page](https://big.go.id/en/content/produk/demnas)
- Access goes through `https://tanahair.indonesia.go.id/portal-web/`. You register with name, email, WhatsApp number and password, then confirm by OTP and email activation, then use "Unduh Data → Data DEMNAS" and pick a blue box. Downloads are `.tiff` files. The guide says nothing about license, terms or redistribution, and its author and date are not shown — [DEMNAS access guide (PDF hosted by The Conversation)](https://cdn.theconversation.com/static_files/files/4029/Cara_mengakses_data_DEMNAS.pdf)
- data.go.id lists a DEMNAS index dataset (publisher BIG) with access label "Terbuka". It has no named license field and notes the data is "masih dalam proses pemenuhan Prinsip SDI". The resource is a WMS, not a DEM download — [data.go.id – Indeks DEM Nasional](https://data.go.id/dataset/dataset/indeks_dem_nasional)
- Context on Indonesian government geospatial-data restrictions (a different agency and dataset): in October 2026 the Ministry of Forestry restricted SHP downloads on SIGAP, citing the ITE Law and later the 2011 Geospatial Act — [Mongabay, 6 Oct 2026, updated 26 Oct 2026](https://news.mongabay.com/2026/10/indonesia-threatens-prison-time-for-unauthorized-downloads-of-forest-data/)

**NASADEM:**
- 1 arc-second (about 30 m), 3601×3601 tiles of 1°×1°, covering land between 60° N and 56° S. The fetched product page showed no license or reuse statement — [LP DAAC NASADEM_HGT v001](https://lpdaac.usgs.gov/products/nasadem_hgtv001/)

### Inferences
- **Recommendation:**
  1. Fastest: point MapLibre `raster-dem` (`encoding: "terrarium"`) straight at AWS Terrain Tiles. Show the SRTM/USGS and ETOPO1/NOAA attribution and list "AWS Terrain Tiles (Mapzen/Linux Foundation), SRTM/GMTED/ETOPO1" in the SBOM. It is a public S3 bucket, so it is open data, not a proprietary map API.
  2. Most robust: download the single Copernicus GLO-30 tile covering Semeru. Semeru sits at about 8.108° S, 112.922° E, so the tile is probably `Copernicus_DSM_COG_10_S09_00_E112_00_DEM`. Convert it to Terrarium PNG tiles or a PMTiles file for a small bbox (for example Semeru ±25 km, z8–z14), commit it to the repo and serve it statically, with the Art. 6(b) and 6(c) notices in the UI credits and in a `DATA_LICENSES.md`. This removes the runtime dependency on an external tile host, so the demo works offline.
- Copernicus DEM is a surface model (DSM, as the "DSM" in the file names indicates). That is fine for a 30 m volcano visualization, but forest canopy is included.
- DEMNAS has the best detail (about 8 m), but a login-gated portal and no explicit license fail the "lisensi yang jelas dan dapat diidentifikasi" test. Use it only if the team finds explicit terms on tanahair. Even then, do not bundle raw DEMNAS in a public repo without explicit redistribution permission. Mention it in the documentation as the "national higher-resolution alternative".
- Terrarium tiles at z12 have a ground resolution of about 38 m at Semeru's latitude. SRTM is about 30 m native, so higher zooms are oversampled. That is enough for a recognizable Semeru cone, the Besuk Kobokan valley and the 2021 runout path, but not for individual houses.

### Gaps
- The availability of the specific tiles for Semeru could not be checked, because direct S3 access was blocked by the proxy. Verify:
  - Terrarium z12 tile `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/3332/2140.png` (computed for 8.108° S, 112.922° E)
  - Copernicus tile `copernicus-dem-30m/Copernicus_DSM_COG_10_S09_00_E112_00_DEM/…`
  - whether Indonesia appears in the GLO-30 "non-released tiles" list (from memory only, those tiles are limited to a few countries such as Armenia and Azerbaijan; unverified)
- No primary source was found for DEMNAS license or terms of use. The tanahair portal's own terms page was not reached. Teams should screenshot whatever terms they accept at registration.
- NASADEM and SRTM public-domain status was not confirmed from a primary page in this session. It is commonly understood that NASA/USGS data has no reuse restrictions, but that is unverified here.
- The Mapzen "rights" page (mapzen.com/rights) mentioned in attribution.md was not checked. Mapzen as a company shut down years ago, and the project is now under the Linux Foundation.

---

## Q3: Open basemap and imagery options (OSM tiles and policy, OpenFreeMap, Protomaps PMTiles, EOX Sentinel-2 cloudless) and OSM data for dusun/desa near Semeru

### Takeaway
Use OpenFreeMap (MIT software, OSM/ODbL data, no API key, self-hostable) or a self-hosted Protomaps PMTiles extract (BSD-3 tooling, ODbL "Produced Work") for the vector basemap, with OSM attribution. Avoid `tile.openstreetmap.org` for anything beyond light use: it is best-effort, bans offline use and prefetching, and requires strict User-Agent and Referer headers. Avoid EOX Sentinel-2 cloudless imagery. It is CC BY-NC-SA 4.0 for non-commercial use, needs a paid EOX license for commercial use, and forbids sub-licensing, which conflicts with the transfer to PVMBG and rule §10.2. Hillshade from the DEM plus the vector basemap is the compliant "satellite-like" look. OSM hamlet coverage near Semeru could not be measured in this session (Overpass was blocked).

### Cited Findings
**OSM standard tiles (tile.openstreetmap.org):**
- Best-effort with "no SLA or guarantee", and access can be blocked without notice. Attribution must be clearly visible ("© OpenStreetMap contributors") and not hidden. Requests need a unique, stable User-Agent, and web clients must send a valid Referer; generic library User-Agents are blocked. Clients must honor cache headers or cache tiles for at least 7 days. Bulk downloading, pre-seeding, "Offline use is not permitted", and prefetching beyond modest look-ahead are prohibited. If you cannot comply, use an OSM-derived alternative or self-host. The policy covers only the raster tiles; vector.openstreetmap.org has its own policy — [OSMF Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/)

**OSM data license:**
- Data is under the Open Data Commons Open Database License (ODbL). You must "Provide credit to OpenStreetMap by displaying our attribution notice" and "Make clear that the data is available under the Open Database License". "If you alter or build upon our data, you may distribute the result only under the same license." Documentation is CC BY-SA 2.0 — [OSM copyright page](https://www.openstreetmap.org/copyright)

**OpenFreeMap:**
- "The license of this project is MIT". Map data is from OpenStreetMap in the OpenMapTiles schema. Attribution is required (OpenMapTiles plus OpenStreetMap); MapLibre adds it automatically, and the OpenFreeMap credit is optional. The public instance has "no limits on the number of map views or requests" and "no registration, no user database, no API keys, and no cookies". Offline downloads are capped at 3,000 tiles and 50 MB each. Self-hosting is supported, with weekly planet files in Btrfs, MBTiles and PMTiles. Styles: Positron, Bright, Liberty, Dark, Fiord, 3D. Commercial use is allowed. "I don't offer SLA guarantees" — [openfreemap.org](https://openfreemap.org/) (stored copy retrieved 2026-12-09)

**Protomaps:**
- The basemap is "distributed as an Open Database License Produced Work (OpenStreetMap attribution required)". Daily v4 builds are at maps.protomaps.com/builds. "hotlinking to these downloads are discouraged. Instead, you should copy the tileset to your own Cloud Storage". Use `pmtiles extract` with `--maxzoom` for a regional cutout — [Protomaps docs – Downloads](https://docs.protomaps.com/basemaps/downloads)
- `go-pmtiles` (CLI): BSD-3-Clause, © 2021 Protomaps LLC — [LICENSE](https://raw.githubusercontent.com/protomaps/go-pmtiles/main/LICENSE). JS `pmtiles` 4.5.0 is BSD-3-Clause — [npm](https://registry.npmjs.org/pmtiles/latest)

**EOX Sentinel-2 cloudless ("EOxCloudless"):**
- Non-commercial use is under CC BY-NC-SA 4.0. Commercial use requires an "EOX Commercial Attribution-RestrictedUse 1.2 License". "Sub-licensing or any kind of direct resale is not permitted by default." Required attribution: "EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data "year")", which must be visible in the map interface. This unified attribution applies as of June 2026 — [EOX license summary](https://cloudless.eox.at/documentation/license)
- The product list (Viewing Basic/Ready, Exploitation Starter/Ready, all 10 m) gives no per-year license — [EOX product list](https://cloudless.eox.at/documentation/product-list)

### Inferences
- **Recommended basemap:**
  - Primary: an OpenFreeMap style URL (Liberty or Positron) in MapLibre. It needs no key, and the software and data are open.
  - Offline-robust alternative: `pmtiles extract` of a Semeru bbox from a Protomaps daily build, served from the team's own server, with the `pmtiles` JS protocol.

  Either way the OSM data is ODbL, so show "© OpenMapTiles © OpenStreetMap contributors" and link the ODbL. If the team edits OSM-derived data (for example a hamlet list) and redistributes it, that derived database must stay ODbL.
- Glyph and sprite fonts loaded by these styles are separate assets that should also go in the SBOM (see Gaps).
- **Imagery:** EOX NC-SA is incompatible with a hand-over to a government agency for further development, and its "no sub-licensing" term is a further problem. If imagery is essential, the open alternative is raw Copernicus Sentinel-2 L2A scenes (Copernicus data is free and open). Rendering a cloud-free composite of Semeru, which is often cloudy, is outside a 3-day scope. Hillshade plus a coloured hypsometric tint gives a convincing volcano look without imagery.
- **Hamlets (dusun):** Even if OSM has `place=hamlet` nodes around Semeru, coverage of Indonesian dusun is typically uneven. Plan to hand-curate a small GeoJSON of affected hamlets, for example from 2021-eruption reporting, with a stated source for each point. Mark it "ilustratif / bukan data resmi PVMBG" unless MAGMA supplies the data. If the points come from OSM, keep the ODbL attribution.

### Gaps
- **OSM hamlet coverage near Semeru was not measured**, because overpass-api.de was blocked by the proxy. Query for the team to run:
  `[out:json][timeout:60];node(around:20000,-8.108,112.922)[place~"^(hamlet|village|isolated_dwelling)$"];out tags;`
  Run it on overpass-turbo.eu and also check `boundary=administrative` + `admin_level=9/10` relations for desa and dusun.
- Whether earlier EOX vintages (for example the 2016 mosaic, historically CC BY 4.0) are still offered under CC BY was not confirmed. The current license summary describes one unified NC-SA/commercial framework.
- Licenses of the fonts and glyphs served by the OpenFreeMap and Protomaps styles were not checked.
- vector.openstreetmap.org has a separate usage policy that was not read.

---

## Q4: Real-time session and voting (Socket.IO, ws, SSE, Colyseus, Yjs, self-hosted only) for about 5–50 phones per room, with reconnection and QR codes

### Takeaway
Socket.IO 4.8.4 (MIT, server and client) is the simplest reliable choice. It has built-in rooms, acknowledgements, automatic reconnection and HTTP long-polling fallback, plus opt-in "connection state recovery" that replays missed events after short drops. Even so, the server should be the source of truth and re-send the full room snapshot on every (re)connect, because Socket.IO says recovery "will not always be successful". With 5–50 clients per room, one Node process with the in-memory adapter is plenty. Show the room QR code with `qrcode` (MIT). Phones scan it with their native camera app, so no scanner library is needed.

### Cited Findings
- `socket.io` and `socket.io-client` 4.8.4, MIT — [npm](https://registry.npmjs.org/socket.io/latest). Python server alternative: `python-socketio` 5.19.0, MIT — [PyPI](https://pypi.org/pypi/python-socketio/json)
- `ws` 8.23.2 MIT; `colyseus` 0.18.12 MIT; `yjs` 13.6.33 MIT — [npm registry](https://registry.npmjs.org/)
- QR: `qrcode` 1.5.4 MIT; `qrcode.react` 4.2.0 ISC — [npm registry](https://registry.npmjs.org/)
- Socket.IO connection state recovery:
  - Off by default. Enable it with `connectionStateRecovery: { maxDisconnectionDuration, skipMiddlewares }`; the example uses 2 minutes.
  - The server stores the socket `id`, rooms and `data` only on unexpected disconnects.
  - `socket.recovered` tells both sides whether recovery succeeded, and missed events are delivered afterwards.
  - Supported adapters: the in-memory adapter, the Redis Streams adapter and MongoDB ≥0.3.0. The Redis (pub/sub) adapter is not supported, and Postgres and Cluster are WIP.
  - "the recovery will not always be successful", so the app must handle out-of-sync state.
  - `skipMiddlewares: true` can let blocked users back in without validation.

  — [Socket.IO docs – Connection state recovery](https://socket.io/docs/v4/connection-state-recovery)

### Inferences
- **Suggested design:**
  - Room code: 4–6 characters, Crockford base32, no ambiguous characters.
  - QR content: `https://<host>/j/<code>`.
  - On join, a participant gets an anonymous `participantId` stored in `localStorage`, so a reload or reconnection maps back to the same voter and prevents double votes.
  - The server keeps `{stageIndex, phase: voting|locked|revealed, votes: Map<participantId, optionId>}` per room in memory and writes votes through to SQLite, so a server restart does not lose results.
  - On every `connect`, the server emits a full `room:state` snapshot, whether or not `socket.recovered` is true.
  - Facilitator actions (`stage:next`, `vote:open`, `vote:reveal`) require the facilitator token and are checked in a middleware. Keep `skipMiddlewares` false.
- **Validation:** validate every inbound socket payload with zod (option ID in the current stage's option set, nickname length and characters). Rate-limit votes per socket. This covers §7.1 input validation on the real-time channel too.
- **Why not the others:**
  - Plain `ws` means writing your own rooms, heartbeat and reconnection.
  - SSE plus POST also works (one-way push plus REST votes) and is simplest to reason about. But iOS Safari backgrounding and mobile-network drops still need custom resync, and there are two channels to secure.
  - Colyseus is a full game-state framework; it is MIT but overkill for voting and adds a learning curve.
  - Yjs (CRDT) is built for collaborative documents, not authoritative vote tallies.
- **Rule 3.4 (no polling under 3 s)** concerns MAGMA API requests ([RULES line 271](../peraturan-hackathon.md)). Client-to-own-server WebSocket traffic is not MAGMA polling. Still, the backend should refresh MAGMA data on a schedule (for example every 5–15 min, or on demand behind the cache) and push updates to clients. Clients must never trigger MAGMA calls directly. Socket.IO's long-polling transport fallback is a connection to the team's own server and should be described that way in the documentation, to avoid confusion.

### Gaps
- No primary source was checked for Socket.IO capacity figures. 50 connections per room is far below typical limits, but no benchmark is cited here.
- Browser SSE limits and iOS background behaviour were not researched from primary sources.

---

## Q5: Backend and cache (Node Fastify/Express/Hono or Python FastAPI; SQLite/Postgres/Redis versus Valkey), snapshotting API responses with timestamps, and compliance tooling

### Takeaway
Use a single Node.js backend: Fastify 5.12.8 (MIT) plus Socket.IO, with SQLite through `better-sqlite3` 13.2.0 (MIT) for both the MAGMA response snapshot cache and session or vote persistence. This is one process and one file, with nothing extra to license or operate. Skip Redis. Redis 8+ is tri-licensed RSALv2/SSPLv1/AGPLv3, and only Redis ≤7.2 is BSD-3. If a separate cache server is ever needed, use Valkey (BSD-3). FastAPI 0.166.0 (MIT) is an equally valid choice if the team is stronger in Python, using python-socketio for real-time and pip-audit for scanning.

### Cited Findings
- Node frameworks: `fastify` 5.12.8 MIT; `express` 5.3.0 MIT; `hono` 5.0.1 MIT; `zod` 4.6.7 MIT (validation) — [npm registry](https://registry.npmjs.org/)
- Python: `fastapi` 0.166.0 MIT; `uvicorn` 0.56.0 BSD-3-Clause; `httpx` 0.29.0 BSD-3-Clause; `pydantic` 2.14.4 MIT; `pip-audit` 2.10.1 Apache-2.0 — [PyPI JSON API](https://pypi.org/pypi/fastapi/json)
- DB clients: `better-sqlite3` 13.2.0 MIT; `pg` 8.23.1 MIT; `ioredis` 6.1.1 MIT; `redis` (Python) 8.2.0 MIT; `valkey` (Python) 6.2.0 MIT — [npm registry](https://registry.npmjs.org/), [PyPI](https://pypi.org/pypi/valkey/json)
- Redis server license: "Starting with Redis 8, Redis Open Source is moving to a tri-licensing model … (a) the Redis Source Available License v2 (RSALv2); or (b) the Server Side Public License v1 (SSPLv1); or (c) the GNU Affero General Public License v3 (AGPLv3). Redis Open Source 7.2 and prior releases remain subject to the BSDv3 clause license". The RSALv2 text shows "Last Update: December 30, 2023" — [Redis LICENSE.txt](https://raw.githubusercontent.com/redis/redis/unstable/LICENSE.txt)
- Valkey: "BSD 3-Clause License, Copyright (c) 2024-present, Valkey contributors, Copyright (c) 2006-2020, Redis Ltd." — [Valkey COPYING](https://raw.githubusercontent.com/valkey-io/valkey/unstable/COPYING)
- `npm sbom` "generates a Software Bill of Materials (SBOM) listing the dependencies for the current project" in `cyclonedx` or `spdx` format (`--sbom-format`). It supports `--omit dev` and `--package-lock-only`. The examples show per-component license IDs (CycloneDX) and `licenseDeclared` (SPDX) — [npm docs – npm sbom](https://docs.npmjs.com/cli/v11/commands/npm-sbom)

### Inferences
- **Redis 7.4:** the Redis LICENSE file names only ≤7.2 (BSD) and 8+ (tri-license). From general knowledge, 7.4.x was RSALv2/SSPLv1 only, which is not OSI open source; this is unverified here. Either way, "Redis ≥7.4" is a weak fit for "open source with a clear license". Redis 8 under AGPLv3 is OSI open source, but it brings network-copyleft obligations. Valkey (BSD-3) avoids the question.
- **MAGMA client design (compliance-critical):**
  - `TokenManager`: keeps the bearer token in server memory and persists it, encrypted or at least file-permission protected, in SQLite or a file outside the repo. The token is valid until the credentials are deactivated ([RULES §2.3](../peraturan-hackathon.md)), so restarts should reuse it instead of logging in again. A hard guard records `last_login_at` and refuses another login if fewer than 60 minutes have passed ([RULES §3.2](../peraturan-hackathon.md)), and a 401 response raises an alert instead of a login loop.
  - `magma_snapshots` table: `id, endpoint, params_hash, params_json, retrieved_at (UTC), source_updated_at (from payload if present), http_status, etag/hash, payload_json`. Reads go through a TTL cache, for example 5–15 min for status or VONA and 24 h for static volcano metadata, with single-flight deduplication so concurrent requests cause at most one upstream call.
  - The UI always shows "Sumber: MAGMA Indonesia, PVMBG · diperbarui <source time> · diambil <retrieved_at>". When `now - retrieved_at > TTL`, it shows a "data mungkin kedaluwarsa" badge ([RULES §8.4](../peraturan-hackathon.md)).
  - Replay mode reads only stored snapshots, so the demo never depends on live calls.
  - `.env.example` contains `MAGMA_APP_ID=`, `MAGMA_SECRET_KEY=`, `MAGMA_BASE_URL=`, `FACILITATOR_ADMIN_KEY=`, `PUBLIC_BASE_URL=` and `DB_PATH=`. Add `.gitignore` entries for `.env` and `*.db`, and run a pre-commit secret scan (for example gitleaks; its license was not checked).
- **Compliance artifacts:**
  - `npm audit --omit=dev` (or `--json`) output saved to `docs/security/npm-audit.txt`
  - `npm sbom --sbom-format cyclonedx --omit dev > docs/sbom.cdx.json`
  - a human-readable `docs/KOMPONEN.md` table with name, version, source URL and license for every library, plus the non-npm items: DEM dataset, basemap service, OSM data, MAGMA API, Caddy, Node.js, SQLite, the VPS or PaaS, and font assets
  - for Python, `pip-audit -r requirements.txt` and a CycloneDX export (the CycloneDX Python tool license was not checked)
- **Postgres** is unnecessary for 3 days and adds an operational component. SQLite's single-writer model easily handles votes from 50 phones.

### Gaps
- The SQLite license (public domain) and PostgreSQL License were not fetched from primary pages in this session.
- The Node.js runtime license (MIT) and the current Node LTS version were not checked.
- The exact Redis 7.4 license text was not retrieved.

---

## Q6: Hosting with HTTPS that fits the rules (self-hosted VPS plus Caddy, or a PaaS), open alternatives, and cost

### Takeaway
A small VPS running Docker Compose (app + Caddy) is the cleanest compliant option. Caddy (Apache-2.0) obtains and renews Let's Encrypt or ZeroSSL certificates automatically and redirects HTTP to HTTPS, as long as a DNS name points at the server and ports 80 and 443 are open. With no domain to buy, `<ip>.nip.io` or `sslip.io` hostnames work with the HTTP-01 challenge, and since 15 Jan 2026 Let's Encrypt has also issued short-lived (160 h) IP-address certificates. A proprietary PaaS is allowed under the organizer's clarification if an open alternative is documented. Self-hosted Coolify (Apache-2.0) and Dokku (MIT) are the natural "open alternative" to cite.

### Cited Findings
- Caddy is licensed under Apache License 2.0 — [Caddy LICENSE](https://raw.githubusercontent.com/caddyserver/caddy/master/LICENSE)
- Caddy "provisions TLS certificates for all your sites and keeps them renewed. It also redirects HTTP to HTTPS". Requirements: A/AAAA records pointing to the server, ports 80 and 443 reachable, a writable persistent data directory, and the domain present in the config. Default CAs are Let's Encrypt and ZeroSSL, with fallback — [Caddy docs – Automatic HTTPS](https://caddyserver.com/docs/automatic-https)
- Let's Encrypt: "Short-lived and IP address certificates are now generally available" (15 Jan 2026). They are "valid for 160 hours". "IP address certificates must be short-lived certificates", and you select the "shortlived" profile in the ACME client. IPv4 and IPv6 are supported — [Let's Encrypt blog, 2026-01-15](https://letsencrypt.org/2026/01/15/6day-and-ip-general-availability.html)
- Caddy users report that the profile can be set with an `issuer acme { profile shortlived }` block, but this is "not documented in the TLS directive docs". The issue proposes making `shortlived` the default — [caddy issue #7441](https://github.com/caddyserver/caddy/issues/7441)
- nip.io/sslip.io: "when queried with a hostname with an embedded IP address, returns that IP address" (for example `www-10-9-8-1.nip.io`). You can get certificates for such hosts with HTTP-01, but "nip.io & sslip.io do not support wildcard certificates". Let's Encrypt raised the service's limit to 250,000 certificates. Operated by Brian Cunnie and Kenneth Lakin. The page states no software license. sslip.io now redirects to nip.io — [nip.io](https://nip.io/)
- Coolify: Apache-2.0 — [Coolify LICENSE](https://raw.githubusercontent.com/coollabsio/coolify/main/LICENSE). Dokku: MIT ("Copyright (C) 2014 Jeff Lindsay") — [Dokku LICENSE](https://raw.githubusercontent.com/dokku/dokku/master/LICENSE)
- Hetzner Cloud prices after the 2026 adjustment, for new orders from 15 June 2026, excluding VAT and IPv4: Singapore CPX12 is €15.49 / $17.99 per month (previously €7.99 / $9.49) and CPX22 is €26.49 / $30.99. CX23 in Germany or Finland is €5.49 / $6.49 per month (previously €3.99 / $4.99). CX23 and CAX11 are not offered in Singapore — [Hetzner Docs – Price adjustment](https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/)

### Inferences
- **Is a PaaS a "runtime service"?** Rule §10.1 lists "layanan runtime" as a component that must be open source, and §10.5 lets proprietary runtime services through if an open alternative can be integrated ([RULES lines 365, 373](../peraturan-hackathon.md)). A hosting platform that only runs the team's container is arguably infrastructure, like the OS, rather than an application component, but the rules do not say so. The safe approach:
  - ship a `Dockerfile` and `docker-compose.yml` (app + Caddy) so the app runs on any Linux host
  - if a PaaS (Render, Railway, Fly.io, etc.) is used for the demo, state in the documentation, per the organizer's three-part format: "Alternatif open source: Coolify (Apache-2.0) / Dokku (MIT) / docker compose + Caddy (Apache-2.0) on any VPS. Perbedaan: managed TLS, autoscaling, and dashboard vs self-managed. Alasan: speed of deployment during the 3-day window."
  - avoid PaaS-specific proprietary runtime APIs (KV stores, queues) inside the app
- **WebSocket caveat:** some free PaaS tiers sleep idle apps or limit long-lived connections. A VPS avoids that. This is general knowledge, unverified for specific providers.
- **Cost:** for a 3-day build plus judging, a Germany/Finland Hetzner CX23 (about €5.49/month) or a comparable small VPS is enough. Singapore is about 3× the price after the June 2026 increase but has much lower latency to Indonesia. For a projector demo, latency to a European server is acceptable for voting. Indonesian VPS providers were not priced in this session.
- **No-domain HTTPS:** a `<server-ip>.nip.io` hostname in the Caddyfile is the quickest route. Caddy's HTTP-01 works out of the box, and Let's Encrypt has raised nip.io's limit. nip.io itself is a third-party DNS service with no stated software license. It is a runtime dependency only for name resolution, and the documented alternative is a real domain (any registrar) or a Let's Encrypt IP certificate via the `shortlived` profile.
- **Avoid Cloudflare Tunnel or ngrok** for the official demo URL. They are proprietary runtime services and would need the alternative-documentation treatment.

### Gaps
- No primary source compares free PaaS tiers' WebSocket support or sleep policies as of December 2026.
- Hetzner's Singapore included-traffic allowance was not stated in the fetched page.
- Whether the judges treat IaaS/VPS providers (Hetzner, DigitalOcean, etc.) as "layanan runtime" is not addressed in the rules or the Q&A. It is worth a one-line confirmation from the organizers.
- The nip.io/sslip.io software license is not given on the site; the source is said to be on GitHub, but the repo was not checked.

---

## Q7: A realistic 3-day MVP cut, what to fake or skip, and the biggest technical risks

### Takeaway
Build a scripted, data-backed replay of one historical Semeru scenario (for example the December 2021 Besuk Kobokan event) as 4–6 fixed stages. Each stage is a JSON "scenario file" that references cached MAGMA snapshots for the status, VONA and activity text, plus hand-authored GeoJSON overlays clearly labeled as illustrative. Add one facilitator screen (MapLibre 3D), one mobile voting page (plain HTML) and a reveal screen showing the official recommendation text from MAGMA. Skip physics simulation, accounts, file upload, push notifications and live polling. The biggest risks are: (1) late credentials or unclear KRB/WMS data, (2) the accuracy rule (§8) for any overlay that looks official, (3) login-rate and token handling, and (4) HTTPS/WebSocket deployment on the last day.

### Cited Findings
- Credentials are sent by email after the NDA is uploaded, "secara berkala" — [CHAT lines 228, 241, 286](../klinik-qa-ringkas.md). Teams were told to build the app skeleton from the API docs first — [CHAT line 195](../klinik-qa-ringkas.md)
- The WMS layer list is "akan diinformasikan secepat nya" — [CHAT line 364](../klinik-qa-ringkas.md)
- The development window is 10–13 Dec 2026, with submission before 14 Dec — [RULES §5.2, 5.4, lines 73, 77](../peraturan-hackathon.md). The submission hour was not yet announced on 10 Dec — [CHAT line 194](../klinik-qa-ringkas.md)
- Status and activity level must match MAGMA, and must not be reinterpreted or forecast and presented as official — [RULES §8.2–8.3, lines 341–343](../peraturan-hackathon.md). Misleading hazard information is forbidden — [RULES Peraturan §10 "Etika dan Larangan" no. 6, line 195](../peraturan-hackathon.md)
- Judging weights: relevance and impact 25%, innovation 20%, MAGMA API use 20%, functionality and technical quality 20%, sustainability 15% — [RULES §7, lines 115–128](../peraturan-hackathon.md)

### Inferences
**Recommended stack (summary):**

| Layer | Choice | Version (2026-12-10) | License |
|---|---|---|---|
| Frontend build | Vite (+ optional React) | vite 8.4.2 | MIT |
| 3D map | MapLibre GL JS | 6.22.0 | BSD-3-Clause |
| Terrain data | Copernicus GLO-30 tile → Terrarium PNG/PMTiles (bundled); fallback AWS Terrain Tiles (SRTM) | GLO-30 | Copernicus DEM licence (free, redistribution OK with notices); SRTM attribution "courtesy of USGS" |
| Basemap | OpenFreeMap style (or self-hosted Protomaps PMTiles extract) | n/a; pmtiles 4.5.0 | MIT software / ODbL data; BSD-3 |
| Geo utils | @turf/turf, maplibre-contour | 7.5.1, 0.2.0 | MIT, BSD-3 |
| Optional VFX | three.js custom layer for ash plume | 0.187.0 | MIT |
| Backend | Node.js + Fastify + zod | 5.12.8, 4.6.7 | MIT |
| Realtime | Socket.IO server/client | 4.8.4 | MIT |
| Storage/cache | SQLite via better-sqlite3 | 13.2.0 | MIT (SQLite public domain; unverified here) |
| QR | qrcode | 1.5.4 | MIT |
| HTTPS / proxy | Caddy | (latest; not checked) | Apache-2.0 |
| Deploy | Docker Compose on a VPS; documented alt Coolify/Dokku | n/a | Apache-2.0 / MIT |
| Scans/SBOM | npm audit, npm sbom (CycloneDX) | npm CLI | Artistic-2.0 (npm CLI license not verified here; dev tool, exempt per §10.3) |

**Alternatives:**
- CesiumJS 1.148.1 (Apache-2.0) with `CustomHeightmapTerrainProvider` and no ion
- deck.gl 9.4.2 TerrainLayer (MIT) over MapLibre
- FastAPI 0.166.0 + python-socketio 5.19.0 + uvicorn 0.56.0
- Valkey (BSD-3) only if a cache server is truly needed

**3-day plan (team of 3–5):**
- **Day 1 (10–11 Dec):**
  - repo with commits from day 1, `.env.example`, `.gitignore`, a CI or pre-commit secret scan
  - Fastify skeleton, MAGMA client with TokenManager (1 login/hour guard) and SQLite snapshot cache, using mock fixtures from the Postman examples until credentials arrive
  - MapLibre facilitator scene: Semeru terrain + hillshade + basemap + `flyTo` presets per stage
  - Socket.IO rooms with join by code, a QR on screen, and the phone voting page
- **Day 2 (12 Dec):**
  - scenario JSON format: stage → camera, overlays, question, options, official-recommendation text and source
  - overlays: hazard-zone polygons (MAGMA KRB if available, otherwise hand-digitized and labeled "ilustrasi"), runout line or polygon, ash column (fill-extrusion), hamlet points
  - vote open/lock/reveal flow with a results bar chart; facilitator auth; zod validation; rate limits; attribution footer (MAGMA Indonesia, PVMBG + time + "bukan kanal peringatan resmi")
  - deploy to a VPS with Caddy HTTPS early, and test on 3–5 real phones over mobile data
- **Day 3 (13 Dec):**
  - polish (stage transitions, sound or particles optional), a stale-data badge, reconnection test (airplane-mode toggle), a projector-resolution test
  - `npm audit` and `npm sbom` output; `KOMPONEN.md` (including datasets and map services with licenses and attribution); `DATA_LICENSES.md` with the Copernicus/OSM notices
  - AI-assistant disclosure, README with install steps, a 2–3 minute demo video, final submission before the deadline

**Fake or skip:**
- no real eruption physics; the ash column and runout are scripted geometry per stage, labeled as an illustrative scenario
- no user accounts for participants
- no file upload
- no push notifications (FCM would be a proprietary runtime service)
- no live MAGMA polling; scheduled refresh plus cached snapshots only
- no AR or mobile 3D
- no multi-volcano support; design the scenario format generically but ship only Semeru

**Biggest technical risks and mitigations:**
1. **Credentials or API surprises.** Build against mock fixtures and switch to live calls behind the cache once the credentials arrive. Snapshot everything needed for the replay early, and only once.
2. **Accuracy and attribution (§8).** Never render a stage's "status" from anything but a stored MAGMA snapshot with its timestamp. Label scenario overlays as illustrative or educational. Show the "bukan kanal peringatan resmi" disclaimer on the facilitator screen and the phones. Do not use PVMBG or ESDM logos.
3. **Login rate limit.** A restart loop or the dev machines of several teammates could each log in. Keep one shared server-side token store (or one designated dev proxy), with the 60-minute guard persisted to disk.
4. **Deployment.** WebSockets through Caddy work with plain `reverse_proxy`. Test HTTPS plus WebSocket on day 2, not day 3. Keep a local-network fallback (a laptop hotspot) for the live demo.
5. **Data licensing.** Avoid EOX imagery, Cesium ion, Redis ≥7.4 and DEMNAS redistribution unless explicit terms are found. Keep every attribution string visible in the map UI.
6. **Mobile network reliability at the venue.** Socket.IO reconnection plus a full-state resync on connect, and a `participantId` in localStorage to avoid double votes.

### Gaps
- Whether MAGMA offers historical Semeru data (for example December 2021 VONA, status changes and KRB) through the documented endpoints, which determines how "real" the replay can be, was not researched here. It falls under the MAGMA-API research thread.
- No source was gathered on 2021 Semeru affected hamlets or official runout extents; a separate research thread should cover this.
- The submission-hour cutoff on 13 Dec had not been announced as of the chat log ([CHAT line 194](../klinik-qa-ringkas.md)).
- Caddy's current version and the npm CLI license were not verified in this session.
