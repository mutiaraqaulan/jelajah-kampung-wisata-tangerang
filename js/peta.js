(function () {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
/* ===== KONFIGURASI ===== */
const KC = { 'Pertanian & Ketahanan Pangan': '#16A34A', 'Perikanan': '#0EA5E9', 'Edukasi & Literasi': '#7C3AED', 'Seni, Mural & Kerajinan': '#EC4899', 'UMKM & Kuliner': '#EAB308', 'Tematik Lainnya': '#F97316' };
const WR = { Orange: '#F97316', Biru: '#2563EB', Hijau: '#16A34A', Merah: '#DC2626', Kuning: '#EAB308', Ungu: '#7C3AED' };
const FOTO = 'assets/foto/'; // taruh foto di sini, nama file sesuai kolom "foto" (mis. 2.JPG)
const fmt = (n, d = 0) => (+n).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const mob = () => matchMedia('(max-width:860px)').matches;
/* ===== DATA ===== */
const KAM = DATA_KAMPUNG.features.map(f => Object.assign({ lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }, f.properties));
const KEC = DATA_KEC.features.map(f => f.properties);
const TRY = {}; DATA_BENTENG.features.forEach(f => { const p = f.properties, t = TRY[p.trayek] || (TRY[p.trayek] = { n: p.trayek, rute: p.rute, tujuan: p.tujuan, jam: p.jam, warna: p.warna, km: 0 }); t.km += p.km; });
const KMT = Object.values(TRY).reduce((a, t) => a + t.km, 0), LUAS = KEC.reduce((a, k) => a + k.luas, 0);
const kamIn = n => KAM.filter(k => k.kc === n);
/* ===== PETA & BASEMAP ===== */
const map = L.map('map', { zoomControl: false, zoomSnap: .5, minZoom: 10, maxZoom: 19, preferCanvas: true }).setView([-6.18, 106.64], 12);
// OSM standar memblokir halaman yang dibuka langsung dari file (tanpa Referer); saat file:// dipakai server OSM Jerman (data OSM yang sama)
const OSM = location.protocol === 'file:' ? 'https://tile.openstreetmap.de/{z}/{x}/{y}.png' : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const BM = [L.tileLayer(OSM, { maxZoom: 18 }), L.tileLayer('https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', { subdomains: '0123', maxZoom: 20 })];
const ATTR = ['© OpenStreetMap contributors', 'Imagery © Google'];
BM[0].addTo(map); $('#attr').textContent = ATTR[0];
let sat = false;
/* ===== LAYER ===== */
const kst = () => ({ color: sat ? '#fff' : '#2563EB', weight: 1.6, dashArray: '6 5', fillColor: '#2563EB', fillOpacity: sat ? .05 : .1 });
function ctr(g) { const ps = g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]; let b = ps[0], m = 0;
  ps.forEach(p => { const r = p[0], xs = r.map(c => c[0]), ys = r.map(c => c[1]), a = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)); if (a > m) { m = a; b = p; } });
  let A = 0, x = 0, y = 0; const r = b[0]; for (let i = 0; i < r.length - 1; i++) { const q = r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; A += q; x += (r[i][0] + r[i + 1][0]) * q; y += (r[i][1] + r[i + 1][1]) * q; }
  A *= .5; return [y / (6 * A), x / (6 * A)]; }
const labL = L.layerGroup().addTo(map), kecLy = {};
const kecL = L.geoJSON(DATA_KEC, { style: kst, onEachFeature: (f, l) => { const n = f.properties.nama; kecLy[n] = l;
  l.on({ mouseover: e => e.target.setStyle({ fillOpacity: .25, weight: 2.4 }), mouseout: e => kecL.resetStyle(e.target), click: e => { L.DomEvent.stop(e); showKec(n); } });
  l.bindTooltip('Kecamatan ' + n, { sticky: true });
  L.marker(ctr(f.geometry), { icon: L.divIcon({ className: 'kl', html: '<span>' + n + '</span>', iconSize: [0, 0] }), interactive: false }).addTo(labL); } }).addTo(map);
const bL = L.layerGroup().addTo(map);
L.geoJSON(DATA_BENTENG, { style: { color: '#fff', weight: 8, opacity: .95 }, interactive: false }).addTo(bL);
const bLine = L.geoJSON(DATA_BENTENG, { style: f => ({ color: WR[f.properties.warna] || '#2563EB', weight: 4, opacity: .95 }),
  onEachFeature: (f, l) => { l.bindTooltip(f.properties.trayek + ' · ' + f.properties.rute, { sticky: true }); l.on('click', e => { L.DomEvent.stop(e); showTrayek(f.properties.trayek); }); } }).addTo(bL);
const cg = L.markerClusterGroup({ maxClusterRadius: 42, showCoverageOnHover: false, iconCreateFunction: c => L.divIcon({ html: '<div class="cc">' + c.getChildCount() + '</div>', className: '', iconSize: [40, 40] }) }).addTo(map);
const pin = c => L.divIcon({ className: '', iconSize: [30, 38], iconAnchor: [15, 37], html: '<svg class="pin" width="30" height="38" viewBox="0 0 30 38"><path d="M15 37C15 37 2 23 2 14a13 13 0 0126 0c0 9-13 23-13 23z" fill="' + c + '" stroke="#fff" stroke-width="2"/><circle cx="15" cy="14" r="5" fill="#fff"/></svg>' });
const M = {};
KAM.forEach(k => { const m = L.marker([k.lat, k.lon], { icon: pin(KC[k.kat]) }); m.bindTooltip(k.n, { direction: 'top', offset: [0, -34] }); m.on('click', e => { L.DomEvent.stop(e); select(k); }); M[k.id] = m; });
const ring = L.circleMarker([0, 0], { radius: 24, color: '#F97316', weight: 3, fillColor: '#F97316', fillOpacity: .15, interactive: false });
/* ===== PANEL ===== */
const P = $('#panel'); let lastList = null, curId = null;
function showPanel(h) { P.innerHTML = h; P.classList.add('show'); P.scrollTop = 0; }
function closePanel() { P.classList.remove('show'); lastList = null; curId = null; ring.remove(); $$('#sb [data-act]').forEach(b => b.classList.remove('on')); }
P.addEventListener('click', e => {
  const storyLink=e.target.closest('[data-story]'); if(storyLink && parent!==window){e.preventDefault();parent.postMessage({type:'story-open',id:storyLink.dataset.story},'*');return;}
  const t = e.target.closest('[data-x],[data-id],[data-k],[data-t],[data-back],[data-dl]'); if (!t) return;
  if (t.dataset.x !== undefined) closePanel();
  else if (t.dataset.back !== undefined) { ring.remove(); curId = null; lastList ? lastList() : closePanel(); }
  else if (t.dataset.id) select(KAM.find(k => k.id == t.dataset.id));
  else if (t.dataset.t) showTrayek(t.dataset.t);
  else if (t.dataset.k) { zoomKec(t.dataset.k); }
  else if (t.dataset.dl) download(t.dataset.dl);
});
const row = (i, k, v) => v ? '<tr><th><i class="fa-solid fa-' + i + '"></i>' + k + '</th><td>' + v + '</td></tr>' : '';
const dhead = (t, c, back) => '<div class="dh" style="background:' + c + '">' + (back ? '<button data-back title="Kembali"><i class="fa-solid fa-arrow-left"></i></button>' : '') + '<span>' + esc(t) + '</span><button data-x title="Tutup"><i class="fa-solid fa-xmark"></i></button></div>';
function detail(k) {
  const c = KC[k.kat];
  const story=window.STORY_FEATURED[String(k.id)];
  const intro=story ? '<img class="story-photo" src="'+FOTO+story.images[0]+'" alt="'+esc(story.title)+'" onerror="this.remove()"><p>'+esc(story.story)+'</p>' : '<p>'+esc(k.tm||k.kat||'Kampung wisata')+'</p>';
  return dhead(k.n, '#245b43', !!lastList) + '<div class="map-story">'+intro+'<a class="story-link" data-story="'+esc(k.id)+'" href="index.html?cerita='+encodeURIComponent(k.id)+'#pilihan"><i class="fa-solid fa-book-open"></i> Baca cerita kampung</a></div><table class="dt">' 
    + row('map', 'Kecamatan', esc(k.kc)) + row('location-dot', 'Kelurahan', esc(k.kl) + (k.rw ? ' (RW ' + k.rw + ')' : '')) + row('tag', 'Kategori', '<span class="chip" style="background:' + c + '">' + esc(k.kat) + '</span>')
    + row('layer-group', 'Jenis data', esc(k.tp)) + row('circle-info', 'Tema', esc(k.tm)) + row('user', 'Pengurus', esc(k.pg))
    + row('phone', 'Telepon', k.ph ? '<a href="tel:' + esc(k.ph.replace(/[^\d+]/g, '')) + '">' + esc(k.ph) + '</a>' : '') + row('calendar', 'Dibentuk', esc(k.tb)) + row('flag', 'Diresmikan', esc(k.ps))
    + '</table><a class="rt" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + k.lat + ',' + k.lon + '"><i class="fa-solid fa-route"></i> Dapatkan rute</a>';

}
/* panel tidak menutupi titik: peta digeser agar titik terpilih berada di area bebas di luar panel */
const pads = () => { const W = innerWidth, H = innerHeight; if(document.body.classList.contains('map-embed')) return {tl:[20,85],br:[20,100]}; if (mob()) return { tl: [20, 150], br: [20, 90] };
  const lc = P.classList.contains('show') ? P.getBoundingClientRect().right + 20 : $('#sb').getBoundingClientRect().right + 80;
  return { tl: [lc, 160], br: [W - $('#rc').getBoundingClientRect().left + 20, 35] }; };
function focus(ll, z) { const W = innerWidth, H = innerHeight; let dx = 0, dy = 0;
  if (document.body.classList.contains('map-embed')) {dy=P.classList.contains('show')?-Math.min(P.getBoundingClientRect().height/2,H*.23):0;} else if (mob()) { const ph = P.classList.contains('show') ? P.getBoundingClientRect().height : 0; dy = ((150 + (H - ph)) / 2) - H / 2; }
  else { const lc = P.classList.contains('show') ? P.getBoundingClientRect().right : $('#sb').getBoundingClientRect().right + 60; dx = ((lc + $('#rc').getBoundingClientRect().left) / 2) - W / 2; }
  const c = map.unproject(map.project(ll, z).subtract([dx, dy]), z); map.flyTo(c, z, { duration: .8 }); }
const fitB = b => { const p = pads(); map.flyToBounds(b, { paddingTopLeft: p.tl, paddingBottomRight: p.br, duration: .8 }); };
function select(k, fly = true) {
  curId = k.id; ring.setLatLng([k.lat, k.lon]).addTo(map); showPanel(detail(k));
  const go = () => focus([k.lat, k.lon], Math.max(map.getZoom(), 16.5)); if (!cg.hasLayer(M[k.id])) cg.addLayer(M[k.id]); fly ? cg.zoomToShowLayer(M[k.id], go) : 0;
}
function showKec(n) {
  lastList = null; const k = KEC.find(x => x.nama === n), l = kamIn(n);
  showPanel(dhead('Kecamatan ' + n, '#2563EB') + '<div class="pp"><table class="dt" style="margin:-4px 0 8px">' + row('vector-square', 'Luas', fmt(k.luas, 2) + ' km²') + row('location-dot', 'Kampung wisata', l.length + ' lokasi')
    + row('chart-area', 'Kepadatan', fmt(l.length / k.luas, 2) + ' per km²') + '</table><h4>Kampung wisata di kecamatan ini</h4>' + (l.map(x => item(x)).join('') || '<p class="nt">Belum ada data.</p>') + '</div>');
  fitB(kecLy[n].getBounds());
}
function showTrayek(t) {
  lastList = null; const x = TRY[t], c = WR[x.warna] || '#2563EB';
  showPanel(dhead('Trayek ' + t, c) + '<table class="dt">' + row('route', 'Rute', esc(x.rute)) + row('signs-post', 'Tujuan', esc(x.tujuan)) + row('clock', 'Jam operasi', esc(x.jam)) + row('palette', 'Warna', esc(x.warna))
    + row('ruler', 'Panjang ruas', fmt(x.km, 1) + ' km') + '</table>');
  const b = L.latLngBounds([]); bLine.eachLayer(l => { if (l.feature.properties.trayek === t) b.extend(l.getBounds()); }); fitB(b);
}
const item = k => '<div class="li" data-id="' + k.id + '"><span class="dot" style="background:' + KC[k.kat] + '"></span>' + esc(k.n) + '<small>' + esc(k.kc) + '</small></div>';
/* ===== FILTER DAN STATISTIK ===== */
const F = { kat: '', kec: '', tp: '' };
const vis = () => KAM.filter(k => (!F.kat || k.kat === F.kat) && (!F.kec || k.kc === F.kec) && (!F.tp || k.tp === F.tp));
function apply() {
  const v = vis(); cg.clearLayers(); cg.addLayers(v.map(k => M[k.id]));
  const ks = new Set(v.map(k => k.kc)); $('#s1').textContent = fmt(v.length); $('#s2').textContent = F.kec ? (v.length ? 1 : 0) : ks.size; $('#s2u').textContent = F.kec ? 'kecamatan' : 'dari ' + KEC.length;
  $('#s3').textContent = fmt(KMT, 1); $('#s4').textContent = fmt(F.kec ? KEC.find(k => k.nama === F.kec).luas : LUAS, 1);
  $('#btnFilter').classList.toggle('on', !!(F.kat || F.kec || F.tp)); if (lastList && curId == null && P.classList.contains('show')) lastList();
}
const opts = (id, lb, a) => { $(id).innerHTML = '<option value="">' + lb + '</option>' + a.map(x => '<option>' + esc(x) + '</option>').join(''); };
opts('#fkat', 'Semua kategori', Object.keys(KC)); opts('#fkec', 'Semua kecamatan', KEC.map(k => k.nama).sort()); opts('#ftp', 'Semua jenis data', [...new Set(KAM.map(k => k.tp))]);
[['#fkat', 'kat'], ['#fkec', 'kec'], ['#ftp', 'tp']].forEach(([id, key]) => $(id).onchange = e => { F[key] = e.target.value; apply(); if (key === 'kec') F.kec ? zoomKec(F.kec) : home(); });
$('#reset').onclick = () => { F.kat = F.kec = F.tp = ''; $$('#filt select').forEach(s => s.value = ''); apply(); home(); };
$('#btnFilter').onclick = () => { $('#filt').classList.toggle('show'); $('#sug').style.display = 'none'; };
/* ===== PENCARIAN ===== */
const q = $('#q'), sug = $('#sug');
q.addEventListener('input', () => {
  const t = q.value.trim().toLowerCase(); $('#filt').classList.remove('show'); if (!t) { sug.style.display = 'none'; return; }
  const ks = KEC.filter(k => k.nama.toLowerCase().includes(t)).slice(0, 3), gs = vis().filter(k => (k.n + ' ' + (k.kl || '') + ' ' + k.kc + ' ' + k.kat).toLowerCase().includes(t)).slice(0, 8);
  sug.innerHTML = ks.map(k => '<a data-k="' + esc(k.nama) + '"><i class="fa-regular fa-map"></i>Kecamatan ' + esc(k.nama) + '</a>').concat(gs.map(k => '<a data-id="' + k.id + '"><i class="fa-solid fa-location-dot" style="color:' + KC[k.kat] + '"></i>' + esc(k.n) + '<small>' + esc(k.kc) + '</small></a>')).join('') || '<p>Tidak ditemukan. Coba kata kunci lain.</p>';
  sug.style.display = 'block';
});
q.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = sug.querySelector('a'); if (a) a.click(); } });
sug.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; lastList = null;
  if (a.dataset.k) showKec(a.dataset.k); else select(KAM.find(k => k.id == a.dataset.id)); sug.style.display = 'none'; });
document.addEventListener('click', e => { if (!e.target.closest('#search')) { sug.style.display = 'none'; } });
/* ===== SIDEBAR ===== */
const bars = (a, c) => { const m = Math.max(...a.map(x => x[1]), 1); return a.map(x => '<div class="br"><span>' + esc(x[0]) + '</span><div><i style="width:' + x[1] / m * 100 + '%;background:' + (x[2] || c) + '"></i></div><b>' + x[1] + '</b></div>').join(''); };
const DR = {
  kampung: () => { const v = vis(); return dhead('Kampung Wisata (' + v.length + ')', '#F97316') + '<div class="pp">' + v.slice().sort((a, b) => a.n.localeCompare(b.n)).map(item).join('') + '</div>'; },
  beng: () => dhead('Trayek Si Benteng', '#2563EB') + '<div class="pp">' + Object.values(TRY).map(t => '<div class="li" data-t="' + esc(t.n) + '"><span class="dot" style="background:' + (WR[t.warna] || '#2563EB') + '"></span><div><b>' + esc(t.n) + '</b><br><small style="margin:0">' + esc(t.rute) + '</small></div><small>' + fmt(t.km, 1) + ' km</small></div>').join('') + '<p class="nt">Panjang = jumlah panjang seluruh ruas trayek (dihitung dari geometri). Jam operasi umumnya 06.00–18.00.</p></div>',
  kec: () => dhead('Wilayah Administrasi', '#16A34A') + '<div class="pp"><table><tr><th>Kecamatan</th><th>Kampung</th><th>Luas km²</th><th>per km²</th></tr>' + KEC.slice().sort((a, b) => kamIn(b.nama).length - kamIn(a.nama).length).map(k => '<tr data-k="' + esc(k.nama) + '"><td>' + esc(k.nama) + '</td><td>' + kamIn(k.nama).length + '</td><td>' + fmt(k.luas, 1) + '</td><td>' + fmt(kamIn(k.nama).length / k.luas, 2) + '</td></tr>').join('') + '</table><p class="nt">Luas dihitung dari poligon batas kecamatan. Klik baris untuk zoom.</p></div>',
  stat: () => { const v = vis(), ck = {}, kt = {}; v.forEach(k => { ck[k.kc] = (ck[k.kc] || 0) + 1; kt[k.kat] = (kt[k.kat] || 0) + 1; });
    return dhead('Analisis & Statistik', '#0F766E') + '<div class="pp"><h4>Per kategori (' + v.length + ' lokasi)</h4>' + bars(Object.keys(kt).sort((a, b) => kt[b] - kt[a]).map(k => [k, kt[k], KC[k]])) + '<h4>Per kecamatan</h4>' + bars(Object.keys(ck).sort((a, b) => ck[b] - ck[a]).map(k => [k, ck[k]]), '#2563EB')
      + '<p class="nt">Kategori diturunkan dari kata kunci pada kolom tema kegiatan.</p></div>'; },
  unduh: () => dhead('Unduh Data', '#14532D') + '<div class="pp"><p class="nt" style="margin-top:0">Mengunduh data kampung wisata sesuai filter yang sedang aktif (' + vis().length + ' lokasi).</p><button class="dl" data-dl="geojson"><i class="fa-solid fa-file-code"></i> Unduh GeoJSON</button><button class="dl" data-dl="csv"><i class="fa-solid fa-file-csv"></i> Unduh CSV</button></div>'
};
function nav(a) {
  document.body.classList.remove('sb-open'); $$('#sb [data-act]').forEach(b => b.classList.toggle('on', b.dataset.act === a));
  if (curId) { ring.remove(); curId = null; }
  const f = () => showPanel(DR[a]()); f(); lastList = f;
}
$$('#sb [data-act]').forEach(b => b.onclick = () => (P.classList.contains('show') && lastList && b.classList.contains('on')) ? closePanel() : nav(b.dataset.act));
$('#btnMenu').onclick = () => document.body.classList.toggle('sb-open');
function download(t) {
  const v = vis(); let blob, name;
  if (t === 'geojson') { blob = new Blob([JSON.stringify({ type: 'FeatureCollection', features: v.map(k => { const { lat, lon, ...p } = k; return { type: 'Feature', properties: p, geometry: { type: 'Point', coordinates: [lon, lat] } }; }) })], { type: 'application/geo+json' }); name = 'kampung_wisata.geojson'; }
  else { const c = ['id', 'n', 'kc', 'kl', 'rw', 'kat', 'tp', 'tm', 'pg', 'ph', 'tb', 'ps', 'lat', 'lon']; blob = new Blob(['\ufeff' + c.join(',') + '\n' + v.map(k => c.map(x => '"' + String(k[x] == null ? '' : k[x]).replace(/"/g, '""') + '"').join(',')).join('\n')], { type: 'text/csv' }); name = 'kampung_wisata.csv'; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
/* ===== LAYER, BASEMAP, LEGENDA ===== */
const tog = (c, ls) => c.onchange = () => ls.forEach(l => c.checked ? l.addTo(map) : map.removeLayer(l));
tog($('#chkG'), [cg]); tog($('#chkB'), [bL]); tog($('#chkK'), [kecL, labL]);
$$('[name=bm]').forEach(r => r.onchange = () => { const i = +r.value; BM.forEach((b, j) => j === i ? b.addTo(map).bringToBack() : map.removeLayer(b)); sat = i === 1; document.body.classList.toggle('sat', sat); kecL.setStyle(kst); $('#attr').textContent = ATTR[i]; });
$$('.tg').forEach(b => b.onclick = () => b.closest('.pn').classList.toggle('min'));
$('#fL').onclick = () => { $('#layers').classList.toggle('open'); $('#legend').classList.remove('open'); };
$('#fG').onclick = () => { $('#legend').classList.toggle('open'); $('#layers').classList.remove('open'); };
$('#lgBody').innerHTML = '<h4 style="margin-top:0">Kampung Wisata</h4>' + Object.keys(KC).map(k => '<div class="lg"><span class="dot" style="background:' + KC[k] + '"></span>' + k + '</div>').join('')
  + '<h4>Trayek Si Benteng</h4>' + Object.values(TRY).map(t => '<div class="lg"><span class="ln" style="border-color:' + (WR[t.warna] || '#2563EB') + '"></span>' + esc(t.n) + '</div>').join('')
  + '<h4>Batas Wilayah</h4><div class="lg"><span class="bx"></span>Batas Kecamatan</div>';
const sc = L.control.scale({ imperial: false, maxWidth: 90 }).addTo(map); $('#scale').appendChild(sc.getContainer());
/* ===== TOMBOL PETA ===== */
const zoomKec = n => showKec(n);
const home = () => { const p = pads(); map.flyToBounds(kecL.getBounds(), { paddingTopLeft: [mob() ? 20 : $('#sb').getBoundingClientRect().right + 80, 160], paddingBottomRight: [mob() ? 20 : p.br[0], mob() ? 90 : 35], duration: .8 }); };
$('#tIn').onclick = () => map.zoomIn(); $('#tOut').onclick = () => map.zoomOut();
$('#tHome').onclick = () => { closePanel(); home(); };
$('#tFs').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
let me = null;
$('#tLoc').onclick = () => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => { const ll = [p.coords.latitude, p.coords.longitude]; me && me.remove(); me = L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#2563EB', fillOpacity: 1 }).addTo(map); map.flyTo(ll, 15); }, () => alert('Lokasi tidak dapat diakses. Izinkan akses lokasi pada browser Anda.')) : 0;
map.on('click', () => { if (P.classList.contains('show') && curId) { closePanel(); } });
/* ===== MODAL ===== */
const MOD = {
  tentang: () => '<h2>Tentang</h2><p>WebGIS ini memetakan kampung wisata di Kota Tangerang beserta trayek angkutan Si Benteng dan batas 13 kecamatan, untuk membantu masyarakat, wisatawan, dan peneliti menemukan lokasi serta menilai aksesibilitasnya.</p>',
  data: () => '<h2>Data &amp; Sumber</h2><table><tr><th>Layer</th><th>Isi</th></tr><tr><td>Kampung Wisata (titik)</td><td>' + KAM.length + ' lokasi</td></tr><tr><td>Trayek Si Benteng (garis)</td><td>' + Object.keys(TRY).length + ' trayek · ' + fmt(KMT, 1) + ' km</td></tr><tr><td>Batas Kecamatan (poligon)</td><td>' + KEC.length + ' kecamatan · ' + fmt(LUAS, 1) + ' km²</td></tr></table><p>Sumber: Tangerang Satu Peta – Pemerintah Kota Tangerang. Data ganda (nama sama dalam radius 150 m) digabung, kecamatan ditentukan lewat analisis spasial, dan kategori diturunkan dari kolom tema. Basemap: © OpenStreetMap contributors dan Google.</p>',
  bantuan: () => '<h2>Bantuan</h2><ul><li>Klik pin untuk melihat informasi lengkap dan rute. Panel info tidak menutupi pin lain karena peta otomatis bergeser.</li><li>Angka pada lingkaran oranye = gugus titik; klik untuk memperbesar.</li><li>Pakai ikon filter di kotak pencarian untuk menyaring kategori dan kecamatan.</li><li>Klik kecamatan atau garis trayek untuk info ringkas.</li><li>Tombol “Beranda” membawa Anda kembali ke Landing Page.</li></ul>'
};
$$('[data-modal]').forEach(a => a.onclick = e => { e.preventDefault(); $('#mc').innerHTML = MOD[a.dataset.modal](); $('#modal').classList.add('show'); });
$('#modal').onclick = e => { if (e.target.id === 'modal' || e.target.closest('.x2')) $('#modal').classList.remove('show'); };
/* ===== MULAI ===== */
apply();
const embedded = document.body.classList.contains('map-embed');
map.fitBounds(kecL.getBounds(), {
  paddingTopLeft: embedded ? [20, 45] : [mob() ? 20 : 300, 160],
  paddingBottomRight: embedded ? [mob() ? 20 : 280, mob() ? 210 : 35] : [mob() ? 20 : 320, mob() ? 90 : 35]
});
setTimeout(() => $('#loader').classList.add('off'), 600);
const requestedLocation = new URLSearchParams(location.search).get('lokasi');
if (requestedLocation) {
  const target = KAM.find(k => String(k.id) === String(requestedLocation));
  if (target) setTimeout(() => select(target, true), 850);
}
})();
