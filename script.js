const PUNGGELAN_CENTER = [-7.3365, 109.5950];
const map = L.map('map').setView(PUNGGELAN_CENTER, 12);

const DAFTAR_17_KELURAHAN = [
    "Badakarya",
    "Bondolharjo",
    "Danakerta",
    "Jembangan",
    "Karangsari",
    "Kecepit",
    "Kelapa",
    "Mlaya",
    "Petuguran",
    "Punggelan",
    "Purwasana",
    "Sambong",
    "Sawangan",
    "Sidarata",
    "Tanjungtirta",
    "Tlaga",
    "Tribhuana"
];

const DESA_TARGET_4 = ["Sawangan", "Karangsari", "Sambong", "Tribhuana"];
const MIN_ZOOM_DETAIL = 14;
const ZOOM_MAKS_KECAMATAN = 12; // <= 12 tampil PUNGGELAN, > 12 hilang
const ZOOM_MIN_DESA = 12;       // >= 12 tampil Desa ... (ubah ke 13 jika ingin sembunyi di zoom 12)

// Suntikkan CSS label gaya QGIS agar tidak ada kotak putih bawaan Leaflet
(function pasangStyleLabelQGIS() {
    if (document.getElementById('styleLabelQGIS')) return;
    const style = document.createElement('style');
    style.id = 'styleLabelQGIS';
    style.textContent = `
        .leaflet-tooltip.kecamatan-label-tooltip,
        .leaflet-tooltip.desa-label-tooltip {
            background: transparent !important;
            background-color: transparent !important;
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
        }
        .leaflet-tooltip.kecamatan-label-tooltip::before,
        .leaflet-tooltip.desa-label-tooltip::before {
            display: none !important;
        }
        .kecamatan-label-tooltip {
            color: #1f2937 !important;
            font-family: "Segoe UI", Arial, sans-serif !important;
            font-weight: 700 !important;
            font-size: 28px !important;
            letter-spacing: 5px !important;
            text-transform: uppercase;
            text-shadow:
                -2.5px -2.5px 0 #ffffff,
                 2.5px -2.5px 0 #ffffff,
                -2.5px  2.5px 0 #ffffff,
                 2.5px  2.5px 0 #ffffff,
                 0px    0px   8px rgba(255, 255, 255, 0.98) !important;
            pointer-events: none;
        }
        .desa-label-tooltip {
            color: #111827 !important;
            font-family: "Segoe UI", Arial, sans-serif !important;
            font-weight: 600 !important;
            font-size: 12px !important;
            letter-spacing: 0.2px;
            text-shadow:
                -1.8px -1.8px 0 #ffffff,
                 1.8px -1.8px 0 #ffffff,
                -1.8px  1.8px 0 #ffffff,
                 1.8px  1.8px 0 #ffffff,
                 0px    0px   5px rgba(255, 255, 255, 0.95) !important;
            pointer-events: none;
        }
    `;
    document.head.appendChild(style);
})();

const googleMaps = L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&hl=id&x={x}&y={y}&z={z}', {
    subdomains: '0123', maxZoom: 20, attribution: 'Map data &copy; Google'
}).addTo(map);

const googleHybrid = L.tileLayer('https://mt{s}.google.com/vt/lyrs=y&hl=id&x={x}&y={y}&z={z}', {
    subdomains: '0123', maxZoom: 20, attribution: 'Map data &copy; Google'
});

const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
});

const satelit = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri'
});

const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenTopoMap'
});

const darkMap = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; CartoDB'
});

L.control.layers({
    "Google Maps": googleMaps,
    "Google Satelit (Hybrid)": googleHybrid,
    "Peta Jalan (OSM)": osm,
    "Citra Satelit": satelit,
    "Topografi / Kontur": topo,
    "Mode Gelap": darkMap
}).addTo(map);

function samakanNamaWilayah(raw) {
    const bersih = String(raw || '')
        .replace(/^(desa|kelurahan|kel\.|ds\.)\s+/i, '')
        .replace(/[_-]+/g, ' ')
        .trim();
    const lower = bersih.toLowerCase();

    if (lower === 'klapa' || lower === 'kelapa') return 'Kelapa';
    if (lower === 'tribuana' || lower === 'tribhuana') return 'Tribhuana';

    const cocok = DAFTAR_17_KELURAHAN.find(item => item.toLowerCase() === lower);
    return cocok || bersih || 'Wilayah';
}

function ambilNamaDesa(props = {}) {
    const prioritasKeys = [
        'WILAYAH', 'Wilayah', 'wilayah',
        'KELURAHAN', 'Kelurahan', 'kelurahan', 'KELURAHAN_',
        'DESA', 'Desa', 'desa', 'NAMADESA', 'Nama_Desa',
        'NAMOBJ', 'namobj', 'WADMKD', 'wadmkd',
        'NAMA', 'Nama', 'nama'
    ];

    for (const key of prioritasKeys) {
        if (props[key] !== undefined && props[key] !== null && String(props[key]).trim() !== '') {
            const hasil = samakanNamaWilayah(props[key]);
            if (DAFTAR_17_KELURAHAN.includes(hasil)) return hasil;
        }
    }

    for (const val of Object.values(props)) {
        if (typeof val === 'string') {
            const hasil = samakanNamaWilayah(val);
            if (DAFTAR_17_KELURAHAN.includes(hasil)) return hasil;
        }
    }

    for (const key of prioritasKeys) {
        if (props[key] !== undefined && props[key] !== null && String(props[key]).trim() !== '') {
            return samakanNamaWilayah(props[key]);
        }
    }

    return 'Wilayah';
}

let geojsonDesaRaw = null;
let geojsonFasilitasRaw = null;
let geojsonGarisRaw = null;
let selectedField = "";
let fieldRange = { min: 0, max: 1 };
let daftarLayerWilayah = [];
let desaChartInstance = null;
const labelGroup = L.layerGroup().addTo(map);
const labelKecamatanGroup = L.layerGroup().addTo(map);
let labelKecamatanSudahDibuat = false;

const mobileMenuToggle = document.getElementById('mobileMenuToggle');
const topNavMenu = document.getElementById('topNavMenu');

mobileMenuToggle?.addEventListener('click', (e) => {
    e.stopPropagation();
    topNavMenu.classList.toggle('mobile-open');
});

const btnPetaKelurahan = document.getElementById('btnPetaKelurahan');
const menu17Kelurahan = document.getElementById('menu17Kelurahan');
const quickKelurahanSelect = document.getElementById('quickKelurahanSelect');

DAFTAR_17_KELURAHAN.forEach(nama => {
    const itemBtn = document.createElement('button');
    itemBtn.type = 'button';
    itemBtn.className = 'nav-drop-item';
    itemBtn.textContent = nama;
    itemBtn.addEventListener('click', () => {
        menu17Kelurahan.classList.remove('show');
        topNavMenu.classList.remove('mobile-open');
        arahkanKeKelurahan(nama);
    });
    menu17Kelurahan?.appendChild(itemBtn);

    const opt = document.createElement('option');
    opt.value = nama;
    opt.textContent = nama;
    quickKelurahanSelect?.appendChild(opt);
});

btnPetaKelurahan?.addEventListener('click', (e) => {
    e.stopPropagation();
    menu17Kelurahan?.classList.toggle('show');
});

document.addEventListener('click', () => {
    menu17Kelurahan?.classList.remove('show');
});

quickKelurahanSelect?.addEventListener('change', (e) => {
    if (e.target.value) arahkanKeKelurahan(e.target.value);
});

function cariLayerWilayah(namaTarget) {
    const targetNorm = samakanNamaWilayah(namaTarget).toLowerCase();
    for (const item of daftarLayerWilayah) {
        if (item.namaNorm === targetNorm) return item;
    }
    for (const item of daftarLayerWilayah) {
        const semuaTeks = JSON.stringify(item.feature.properties || {}).toLowerCase();
        if (semuaTeks.includes(targetNorm)) return item;
    }
    return null;
}

function buatLabelKecamatanPunggelan() {
    if (labelKecamatanSudahDibuat) return;

    let pusat = PUNGGELAN_CENTER;
    if (typeof layerDesa !== 'undefined' && layerDesa.getBounds && layerDesa.getBounds().isValid()) {
        pusat = layerDesa.getBounds().getCenter();
    }

    L.tooltip({
        permanent: true,
        direction: 'center',
        className: 'kecamatan-label-tooltip',
        interactive: false
    })
        .setContent('PUNGGELAN')
        .setLatLng(pusat)
        .addTo(labelKecamatanGroup);

    labelKecamatanSudahDibuat = true;
}

function perbaruiLabelByZoom() {
    const z = map.getZoom();
    const bolehLabelDesa = document.getElementById('toggleLabelDesa')
        ? document.getElementById('toggleLabelDesa').checked
        : true;

    if (z <= ZOOM_MAKS_KECAMATAN) {
        buatLabelKecamatanPunggelan();
        if (!map.hasLayer(labelKecamatanGroup)) {
            map.addLayer(labelKecamatanGroup);
        }
    } else if (map.hasLayer(labelKecamatanGroup)) {
        map.removeLayer(labelKecamatanGroup);
    }

    if (typeof labelGroup !== 'undefined') {
        if (z >= ZOOM_MIN_DESA && bolehLabelDesa) {
            if (!map.hasLayer(labelGroup)) {
                map.addLayer(labelGroup);
            }
        } else if (map.hasLayer(labelGroup)) {
            map.removeLayer(labelGroup);
        }
    }
}

function setModePetaKecamatan() {
    if (quickKelurahanSelect) quickKelurahanSelect.value = "";
    const judulEl = document.getElementById('judulModePeta');
    const subjudulEl = document.getElementById('subjudulModePeta');
    if (judulEl) judulEl.textContent = "Peta Kecamatan Punggelan";
    if (subjudulEl) subjudulEl.textContent = "Menampilkan seluruh wilayah kecamatan • Klik kelurahan untuk zoom & lihat detail";
    document.querySelectorAll('.desa-chip').forEach(c => c.classList.remove('active-chip'));

    setTimeout(() => {
        map.invalidateSize();
        if (layerDesa.getBounds && layerDesa.getBounds().isValid()) {
            map.fitBounds(layerDesa.getBounds());
        } else {
            map.setView(PUNGGELAN_CENTER, 12);
        }
        perbaruiVisibilitasDetailByZoom();
        perbaruiLabelByZoom();
    }, 180);
}

function arahkanKeKelurahan(namaKelurahan) {
    const petaSec = document.getElementById('peta-section');
    petaSec?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    document.querySelectorAll('.main-nav a').forEach(a => a.classList.remove('active'));
    btnPetaKelurahan?.classList.add('active');
    if (quickKelurahanSelect) quickKelurahanSelect.value = namaKelurahan;

    const judulEl = document.getElementById('judulModePeta');
    const subjudulEl = document.getElementById('subjudulModePeta');
    if (judulEl) judulEl.textContent = `Peta Kelurahan ${namaKelurahan}`;
    if (subjudulEl) subjudulEl.textContent = `Fokus peta wilayah ${namaKelurahan}, Kecamatan Punggelan`;

    document.querySelectorAll('.desa-chip').forEach(c => {
        c.classList.toggle('active-chip', c.dataset.desa === namaKelurahan);
    });

    setTimeout(() => {
        map.invalidateSize();
        const ditemukan = cariLayerWilayah(namaKelurahan);
        if (ditemukan && ditemukan.layer.getBounds && ditemukan.layer.getBounds().isValid()) {
            map.fitBounds(ditemukan.layer.getBounds(), { maxZoom: 14 });
            ditemukan.layer.openPopup();
            tampilkanDetailDiBawah(ditemukan.feature.properties, `Kelurahan ${namaKelurahan}`);
        } else if (layerDesa.getBounds && layerDesa.getBounds().isValid()) {
            map.fitBounds(layerDesa.getBounds());
            tampilkanDetailDiBawah({
                Wilayah: namaKelurahan,
                Kecamatan: "Punggelan",
                Kabupaten: "Banjarnegara",
                Keterangan: "Poligon spesifik belum cocok di file GeoJSON, menampilkan cakupan peta kecamatan."
            }, `Kelurahan ${namaKelurahan}`);
        }
        perbaruiVisibilitasDetailByZoom();
        perbaruiLabelByZoom();
    }, 250);
}

document.querySelectorAll('.main-nav a').forEach(link => {
    link.addEventListener('click', () => {
        document.querySelectorAll('.main-nav a').forEach(a => a.classList.remove('active'));
        btnPetaKelurahan?.classList.remove('active');
        link.classList.add('active');
        topNavMenu?.classList.remove('mobile-open');

        if (link.id === 'navPetaKecamatan') {
            setModePetaKecamatan();
        } else {
            setTimeout(() => map.invalidateSize(), 200);
        }
    });
});

window.addEventListener('load', () => {
    setTimeout(() => {
        map.invalidateSize();
        if (layerDesa.getBounds && layerDesa.getBounds().isValid()) map.fitBounds(layerDesa.getBounds());
        perbaruiVisibilitasDetailByZoom();
        perbaruiLabelByZoom();
    }, 250);
});

window.addEventListener('resize', () => {
    map.invalidateSize();
});

const visitToggle = document.getElementById('visitToggle');
const visitBody = document.getElementById('visitBody');
const visitChevron = document.getElementById('visitChevron');

if (visitToggle) {
    const jumlahKunjungan = Number(localStorage.getItem('punggelan_visit_count') || 0) + 1;
    localStorage.setItem('punggelan_visit_count', jumlahKunjungan);
    const visitNumEl = document.getElementById('visitNumber');
    if (visitNumEl) visitNumEl.textContent = jumlahKunjungan;

    visitToggle.addEventListener('click', () => {
        const tersembunyi = visitBody.style.display === 'none';
        visitBody.style.display = tersembunyi ? 'flex' : 'none';
        if (visitChevron) visitChevron.textContent = tersembunyi ? '⌄' : '⌃';
    });
}

function tampilkanDetailDiBawah(properties, judul) {
    const infoPanel = document.getElementById('infoPanel');
    if (!infoPanel) return;
    let html = `<h3>Detail Info — ${judul}</h3><table class="attr-table">`;
    for (const [key, value] of Object.entries(properties || {})) {
        if (key === '_idx') continue;
        html += `<tr><td>${key}</td><td>${value ?? '-'}</td></tr>`;
    }
    html += `</table>`;
    infoPanel.innerHTML = html;
    infoPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

const WARNA_DESA = {
    'Badakarya': '#a6cee3', 'Bondolharjo': '#b2df8a', 'Danakerta': '#fdbf6f',
    'Jembangan': '#cab2d6', 'Karangsari': '#fb9a99', 'Kecepit': '#ffff99',
    'Kelapa': '#8dd3c7', 'Mlaya': '#bebada', 'Petuguran': '#fccde5',
    'Punggelan': '#d9d9d9', 'Purwasana': '#ccebc5', 'Sambong': '#ffed6f',
    'Sawangan': '#e5c494', 'Sidarata': '#b3cde3', 'Tanjungtirta': '#decbe4',
    'Tlaga': '#fed9a6', 'Tribhuana': '#c7e9c0'
};

const PALET_BIRU_WILAYAH = [
    '#bfdbfe', '#93c5fd', '#60a5fa', '#3b82f6',
    '#dbeafe', '#7dd3fc', '#38bdf8', '#2563eb',
    '#bae6fd', '#6366f1'
];

const CHOROPLETH_COLORS = ['#dbeafe', '#93c5fd', '#3b82f6', '#1d4ed8', '#172554'];

function getColorByValue(val) {
    const num = Number(val);
    if (isNaN(num) || fieldRange.max === fieldRange.min) return '#2563eb';
    const ratio = (num - fieldRange.min) / (fieldRange.max - fieldRange.min);
    if (ratio > 0.8) return CHOROPLETH_COLORS[4];
    if (ratio > 0.6) return CHOROPLETH_COLORS[3];
    if (ratio > 0.4) return CHOROPLETH_COLORS[2];
    if (ratio > 0.2) return CHOROPLETH_COLORS[1];
    return CHOROPLETH_COLORS[0];
}

function updateChoroplethLegend() {
    const legendEl = document.getElementById('choroplethLegend');
    if (!legendEl) return;
    if (!selectedField) {
        legendEl.style.display = 'none';
        return;
    }
    const step = (fieldRange.max - fieldRange.min) / 5;
    let html = `<strong>${selectedField}</strong><br>`;
    for (let i = 0; i < 5; i++) {
        const from = Math.round(fieldRange.min + step * i);
        const to = Math.round(fieldRange.min + step * (i + 1));
        html += `<div><span class="legend-color-box" style="background:${CHOROPLETH_COLORS[i]}"></span>${from.toLocaleString('id-ID')} – ${to.toLocaleString('id-ID')}</div>`;
    }
    legendEl.innerHTML = html;
    legendEl.style.display = 'block';
}

function styleDesa(feature) {
    const props = feature.properties || {};
    const nama = samakanNamaWilayah(ambilNamaDesa(props));
    const idx = Number(props._idx || 0) % PALET_BIRU_WILAYAH.length;
    let warna, opa;

    if (!selectedField) {
        warna = WARNA_DESA[nama] || PALET_BIRU_WILAYAH[idx];
        opa = 0.55;
    } else {
        warna = getColorByValue(props[selectedField]);
        opa = 0.7;
    }

    if (nama === 'Sawangan') {
        return {
            stroke: true,
            color: '#e31a1c',
            weight: 3,
            opacity: 1,
            dashArray: '10, 5',
            fill: true,
            fillColor: warna,
            fillOpacity: opa
        };
    }

    return {
        stroke: true,
        color: '#1e293b',
        weight: 1.5,
        opacity: 0.85,
        fill: true,
        fillColor: warna,
        fillOpacity: opa
    };
}

function buatPopupDesa(props, nama) {
    const label = {
        NAMA: 'Nama Wilayah', KECAMATAN: 'Kecamatan', KABUPATEN: 'Kabupaten',
        KODE_KD: 'Kode Wilayah', LUAS_HA: 'Luas (Ha)', PENDUDUK: 'Penduduk (jiwa)'
    };
    let html = `<div style="min-width:180px"><strong style="font-size:0.95rem">Desa ${nama}</strong>`;
    html += `<table style="width:100%;margin-top:6px;border-collapse:collapse;font-size:0.82rem">`;
    for (const [key, teks] of Object.entries(label)) {
        const v = props[key];
        if (v === undefined || v === null || v === '') continue;
        const tampil = typeof v === 'number' ? v.toLocaleString('id-ID') : v;
        html += `<tr><td style="padding:2px 6px 2px 0;color:#475569">${teks}</td><td style="padding:2px 0;font-weight:600">${tampil}</td></tr>`;
    }
    html += `</table></div>`;
    return html;
}

let layerDesa = L.geoJSON(null, {
    style: styleDesa,
    onEachFeature: function (feature, layer) {
        const props = feature.properties || {};
        const namaWilayah = ambilNamaDesa(props);
        layer.bindPopup(buatPopupDesa(props, namaWilayah));
        daftarLayerWilayah.push({
            nama: namaWilayah,
            namaNorm: samakanNamaWilayah(namaWilayah).toLowerCase(),
            feature,
            layer
        });

        if (layer.getBounds && layer.getBounds().isValid()) {
            const center = layer.getBounds().getCenter();
            L.tooltip({
                permanent: true,
                direction: 'center',
                className: 'desa-label-tooltip',
                interactive: false
            })
                .setContent('Desa ' + namaWilayah)
                .setLatLng(center)
                .addTo(labelGroup);
        }

        layer.on('mouseover', function () {
            this.setStyle({ fillOpacity: 0.85 });
        });
        layer.on('mouseout', function () {
            layerDesa.resetStyle(this);
        });
        layer.on('click', function () {
            if (typeof measureType !== 'undefined' && measureType) return;
            if (quickKelurahanSelect) quickKelurahanSelect.value = namaWilayah;
            const judulEl = document.getElementById('judulModePeta');
            if (judulEl) judulEl.textContent = `Peta Kelurahan ${namaWilayah}`;
            tampilkanDetailDiBawah(props, `Kelurahan ${namaWilayah}`);
            if (layer.getBounds && layer.getBounds().isValid()) {
                map.fitBounds(layer.getBounds(), { maxZoom: 14 });
            }
        });
    }
}).addTo(map);

map.createPane('paneBatas');
map.getPane('paneBatas').style.zIndex = 450;
map.getPane('paneBatas').style.pointerEvents = 'none';

let layerBatas = L.geoJSON(null, {
    pane: 'paneBatas',
    interactive: false,
    style: () => ({ color: '#e31a1c', weight: 4, opacity: 1, dashArray: '16, 8' })
}).addTo(map);

map.createPane('paneBangunan');
map.getPane('paneBangunan').style.zIndex = 440;

let layerBangunan = L.geoJSON(null, {
    pane: 'paneBangunan',
    style: () => ({
        stroke: true,
        color: '#9a3412',
        weight: 1,
        opacity: 0.9,
        fill: true,
        fillColor: '#f97316',
        fillOpacity: 0.72
    }),
    onEachFeature: function (feature, layer) {
        const props = feature.properties || {};
        const namaDesa = samakanNamaWilayah(
            props.DESA ?? props.KELURAHAN ?? props.WILAYAH ?? props.WADMKD ?? ''
        );
        const label = props.NAMA || props.NAMOBJ || props.BUILDING || props.NAME || "Bangunan";
        layer.bindPopup(`<b>${label}</b><br><small>Wilayah: ${namaDesa || '-'}</small>`);
        layer.on('click', function () {
            if (typeof measureType !== 'undefined' && measureType) return;
            tampilkanDetailDiBawah(props, label);
        });
    }
});

const WARNA_JALAN = {
    kecamatan: { color: '#eab308', weight: 3.4, dashArray: null },
    desa:      { color: '#ef4444', weight: 2.6, dashArray: null },
    rw:        { color: '#22c55e', weight: 2.2, dashArray: null },
    rt:        { color: '#f472b6', weight: 1.8, dashArray: null },
    lainnya:   { color: '#94a3b8', weight: 1.7, dashArray: null }
};

function ambilJenisJalan(props = {}) {
    const kandidat = [
        props.KELAS, props.kelas,
        props.JENIS, props.jenis,
        props.REMARK, props.remark,
        props.TIPE, props.tipe,
        props.FUNGSI, props.fungsi,
        props.STATUS, props.status,
        props.NAMA, props.nama, props.NAMOBJ
    ]
        .filter(v => v !== undefined && v !== null)
        .map(v => String(v).toLowerCase().trim());

    const teks = kandidat.join(' ');

    if (teks.includes('kecamatan')) return 'kecamatan';
    if (teks.includes('desa'))      return 'desa';
    if (teks.includes('rw'))        return 'rw';
    if (teks.includes('rt'))        return 'rt';
    return 'lainnya';
}

const URUTAN_JALAN = ['lainnya', 'rt', 'rw', 'desa', 'kecamatan'];
const ZINDEX_JALAN = {
    lainnya:   456,
    rt:        457,
    rw:        458,
    desa:      459,
    kecamatan: 460
};
const subLayerGaris = {};

URUTAN_JALAN.forEach((jenis) => {
    const namaPane = `paneJalan_${jenis}`;
    map.createPane(namaPane);
    map.getPane(namaPane).style.zIndex = ZINDEX_JALAN[jenis];

    const cfg = WARNA_JALAN[jenis] || WARNA_JALAN.lainnya;
    subLayerGaris[jenis] = L.geoJSON(null, {
        pane: namaPane,
        style: () => ({
            color: cfg.color,
            weight: cfg.weight,
            dashArray: cfg.dashArray,
            opacity: 0.92
        }),
        onEachFeature: function (feature, layer) {
            const props = feature.properties || {};
            const nama = props.NAMA || props.NAMOBJ || props.JALAN || props.NAME || "Jaringan Jalan";
            const desa = samakanNamaWilayah(
                props.DESA ?? props.KELURAHAN ?? props.WILAYAH ?? props.WADMKD ?? ''
            );
            layer.bindPopup(
                `<b>${nama}</b><br><small>Jenis: ${jenis.toUpperCase()}${desa && desa !== 'Wilayah' ? ` • Desa ${desa}` : ''}</small>`
            );
            layer.on('click', function () {
                if (typeof measureType !== 'undefined' && measureType) return;
                tampilkanDetailDiBawah(props, nama);
            });
        }
    });
});

function isiLayerGaris(geojson) {
    URUTAN_JALAN.forEach((jenis) => subLayerGaris[jenis].clearLayers());
    const kelompok = { lainnya: [], rt: [], rw: [], desa: [], kecamatan: [] };

    (geojson?.features || []).forEach((feat) => {
        const jenis = ambilJenisJalan(feat.properties || {});
        (kelompok[jenis] || kelompok.lainnya).push(feat);
    });

    URUTAN_JALAN.forEach((jenis) => {
        if (kelompok[jenis].length) {
            subLayerGaris[jenis].addData({
                type: "FeatureCollection",
                features: kelompok[jenis]
            });
        }
    });
}

function perbaruiVisibilitasDetailByZoom() {
    const zoomSaatIni = map.getZoom();
    const tampilkanDetail = zoomSaatIni >= MIN_ZOOM_DETAIL;

    const cekBangunan = document.getElementById('toggleBangunan');
    const bolehBangunan = cekBangunan ? cekBangunan.checked : true;

    const cekGaris = document.getElementById('toggleGaris');
    const bolehGaris = cekGaris ? cekGaris.checked : true;

    if (tampilkanDetail && bolehBangunan) {
        if (!map.hasLayer(layerBangunan)) map.addLayer(layerBangunan);
    } else {
        if (map.hasLayer(layerBangunan)) map.removeLayer(layerBangunan);
    }

    URUTAN_JALAN.forEach((jenis) => {
        const lyr = subLayerGaris[jenis];
        if (!lyr) return;
        if (tampilkanDetail && bolehGaris) {
            if (!map.hasLayer(lyr)) map.addLayer(lyr);
            if (typeof lyr.bringToFront === 'function') lyr.bringToFront();
        } else {
            if (map.hasLayer(lyr)) map.removeLayer(lyr);
        }
    });
}

let layerFasilitas = L.geoJSON(null, {
    pointToLayer: function (feature, latlng) {
        const props = feature.properties || {};
        const kategori = (props.KATEGORI || props.Kategori || props.kategori || props.amenity || "").toLowerCase();
        let warna = "#dc2626";
        if (kategori.includes("pendidikan") || kategori.includes("sekolah") || kategori.includes("school")) warna = "#2563eb";
        if (kategori.includes("kesehatan") || kategori.includes("puskesmas") || kategori.includes("clinic") || kategori.includes("hospital")) warna = "#16a34a";

        return L.circleMarker(latlng, {
            radius: 7,
            fillColor: warna,
            color: "#ffffff",
            weight: 2,
            opacity: 1,
            fillOpacity: 0.95
        });
    },
    onEachFeature: function (feature, layer) {
        const props = feature.properties || {};
        const nama = props.NAMA || props.Nama || props.nama || props.name || "Titik Lokasi";
        const kategori = props.KATEGORI || props.Kategori || props.kategori || props.amenity || "";
        layer.bindPopup(`<b>${nama}</b><br><small>${kategori}</small>`);
        layer.on('click', function () {
            tampilkanDetailDiBawah(props, nama);
        });
    }
}).addTo(map);

function renderDaftarDesa() {
    const container = document.getElementById('daftarDesaList');
    if (!container) return;
    container.innerHTML = "";

    DAFTAR_17_KELURAHAN.forEach(nama => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'desa-chip';
        chip.dataset.desa = nama;
        chip.textContent = nama;
        chip.addEventListener('click', () => arahkanKeKelurahan(nama));
        container.appendChild(chip);
    });
}

function updateDataDanInfografis(geojson) {
    if (!geojson || !geojson.features) return;
    const total = geojson.features.length;
    const setText = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };

    setText('kpiKelurahan', total);
    setText('infoTotalWilayah', total);
    setText('statJumlahDesa', `${total} Wilayah`);

    let sumPdd = 0;
    let adaPdd = false;
    let sumLuas = 0;
    let adaLuas = false;

    geojson.features.forEach(f => {
        const p = f.properties || {};
        const pddVal = Number(p.PENDUDUK ?? p.JUMLAH_PENDUDUK ?? p.penduduk);
        if (!isNaN(pddVal) && (p.PENDUDUK !== undefined || p.JUMLAH_PENDUDUK !== undefined || p.penduduk !== undefined)) {
            sumPdd += pddVal;
            adaPdd = true;
        }
        const luasVal = Number(p.LUAS_HA ?? p.LUAS ?? p.luas);
        if (!isNaN(luasVal) && (p.LUAS_HA !== undefined || p.LUAS !== undefined || p.luas !== undefined)) {
            sumLuas += luasVal;
            adaLuas = true;
        }
    });

    const teksPdd = adaPdd ? sumPdd.toLocaleString('id-ID') : "Data QGIS";
    const teksLuas = adaLuas ? `${sumLuas.toLocaleString('id-ID')} Ha` : "Data QGIS";

    setText('kpiPenduduk', teksPdd);
    setText('kpiLuas', teksLuas);
    setText('infoTotalPenduduk', teksPdd);
    setText('infoTotalLuas', teksLuas);
}

function renderGrafikInfografis(field) {
    const canvas = document.getElementById('desaChart');
    if (!geojsonDesaRaw || !field || typeof Chart === 'undefined' || !canvas) return;
    const varEl = document.getElementById('infoVariabelAktif');
    if (varEl) varEl.textContent = field;

    const labels = geojsonDesaRaw.features.map(f => ambilNamaDesa(f.properties));
    const values = geojsonDesaRaw.features.map(f => Number(f.properties[field]) || 0);

    const ctx = canvas.getContext('2d');
    if (desaChartInstance) desaChartInstance.destroy();

    desaChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: field,
                data: values,
                backgroundColor: '#1d4ed8',
                borderRadius: 4
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { font: { size: 10 } } },
                y: { ticks: { font: { size: 11 } } }
            }
        }
    });
}

document.getElementById('chartFieldSelect')?.addEventListener('change', (e) => {
    renderGrafikInfografis(e.target.value);
});

function isiDropdownKolomAngka(geojson) {
    const attrSelect = document.getElementById('attrSelect');
    const chartSelect = document.getElementById('chartFieldSelect');
    if (!attrSelect || !chartSelect) return;

    attrSelect.innerHTML = '<option value="">-- Warna Standar --</option>';
    chartSelect.innerHTML = '';

    if (!geojson || !geojson.features || !geojson.features.length) return;
    const sampleProps = geojson.features[0].properties || {};
    const numericKeys = [];

    Object.keys(sampleProps).forEach(key => {
        if (key === '_idx') return;
        const hasNumeric = geojson.features.some(f => f.properties && !isNaN(Number(f.properties[key])) && f.properties[key] !== "" && f.properties[key] !== null);
        if (hasNumeric) {
            numericKeys.push(key);
            attrSelect.innerHTML += `<option value="${key}">${key}</option>`;
            chartSelect.innerHTML += `<option value="${key}">${key}</option>`;
        }
    });

    if (numericKeys.length > 0) {
        renderGrafikInfografis(numericKeys[0]);
    }
}

document.getElementById('attrSelect')?.addEventListener('change', (e) => {
    selectedField = e.target.value;
    if (selectedField && geojsonDesaRaw) {
        const values = geojsonDesaRaw.features
            .map(f => Number(f.properties ? f.properties[selectedField] : NaN))
            .filter(v => !isNaN(v));
        fieldRange = {
            min: values.length ? Math.min(...values) : 0,
            max: values.length ? Math.max(...values) : 1
        };
    }
    layerDesa.setStyle(styleDesa);
    updateChoroplethLegend();
});

document.getElementById('kategoriFilter')?.addEventListener('change', (e) => {
    const val = e.target.value;
    layerFasilitas.clearLayers();
    if (!geojsonFasilitasRaw) return;

    const filtered = {
        type: "FeatureCollection",
        features: geojsonFasilitasRaw.features.filter(f => {
            if (val === 'all') return true;
            const kat = (f.properties.KATEGORI || f.properties.Kategori || f.properties.kategori || f.properties.amenity || "").toLowerCase();
            return kat.includes(val);
        })
    };
    layerFasilitas.addData(filtered);
});

function buatPreview17Wilayah() {
    const layoutCoords = {
        Badakarya: { pdd: 4790, luas: 405, coords: [[109.596, -7.346], [109.622, -7.344], [109.624, -7.368], [109.598, -7.364]] },
        Bondolharjo: { pdd: 5640, luas: 475, coords: [[109.622, -7.338], [109.646, -7.346], [109.644, -7.372], [109.624, -7.368]] },
        Danakerta: { pdd: 5230, luas: 430, coords: [[109.522, -7.345], [109.550, -7.342], [109.554, -7.368], [109.525, -7.370]] },
        Jembangan: { pdd: 4560, luas: 380, coords: [[109.552, -7.302], [109.586, -7.298], [109.592, -7.320], [109.564, -7.328], [109.546, -7.318]] },
        Karangsari: { pdd: 4870, luas: 390, coords: [[109.546, -7.324], [109.576, -7.324], [109.580, -7.344], [109.550, -7.342]] },
        Kecepit: { pdd: 4410, luas: 370, coords: [[109.550, -7.342], [109.574, -7.344], [109.576, -7.366], [109.554, -7.368]] },
     const PUNGGELAN_CENTER = [-7.3365, 109.5950];
const map = L.map('map').setView(PUNGGELAN_CENTER, 12);

const DAFTAR_17_KELURAHAN = [
    "Badakarya",
    "Bondolharjo",
    "Danakerta",
    "Jembangan",
    "Karangsari",
    "Kecepit",
    "Kelapa",
    "Mlaya",
    "Petuguran",
    "Punggelan",
    "Purwasana",
    "Sambong",
    "Sawangan",
    "Sidarata",
    "Tanjungtirta",
    "Tlaga",
    "Tribhuana"
];

const DESA_TARGET_4 = ["Sawangan", "Karangsari", "Sambong", "Tribhuana"];
const MIN_ZOOM_DETAIL = 14;
const ZOOM_MAKS_KECAMATAN = 12; // <= 12 tampil PUNGGELAN, > 12 hilang
const ZOOM_MIN_DESA = 13;       // >= 13 tampil Desa ..., < 13 hilang (ubah ke 12 jika ingin tampil sejak zoom 12)

// Suntikkan CSS label gaya QGIS agar tidak ada kotak putih bawaan Leaflet
(function pasangStyleLabelQGIS() {
    if (document.getElementById('styleLabelQGIS')) return;
    const style = document.createElement('style');
    style.id = 'styleLabelQGIS';
    style.textContent = `
        .leaflet-tooltip.kecamatan-label-tooltip,
        .leaflet-tooltip.desa-label-tooltip {
            background: transparent !important;
            background-color: transparent !important;
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
        }
        .leaflet-tooltip.kecamatan-label-tooltip::before,
        .leaflet-tooltip.desa-label-tooltip::before {
            display: none !important;
        }
        .kecamatan-label-tooltip {
            color: #1f2937 !important;
            font-family: "Segoe UI", Arial, sans-serif !important;
            font-weight: 700 !important;
            font-size: 28px !important;
            letter-spacing: 5px !important;
            text-transform: uppercase;
            text-shadow:
                -2.5px -2.5px 0 #ffffff,
                 2.5px -2.5px 0 #ffffff,
                -2.5px  2.5px 0 #ffffff,
                 2.5px  2.5px 0 #ffffff,
                 0px    0px   8px rgba(255, 255, 255, 0.98) !important;
            pointer-events: none;
        }
        .desa-label-tooltip {
            color: #111827 !important;
            font-family: "Segoe UI", Arial, sans-serif !important;
            font-weight: 600 !important;
            font-size: 12px !important;
            letter-spacing: 0.2px;
            text-shadow:
                -1.8px -1.8px 0 #ffffff,
                 1.8px -1.8px 0 #ffffff,
                -1.8px  1.8px 0 #ffffff,
                 1.8px  1.8px 0 #ffffff,
                 0px    0px   5px rgba(255, 255, 255, 0.95) !important;
            pointer-events: none;
        }
    `;
    document.head.appendChild(style);
})();

const googleMaps = L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&hl=id&x={x}&y={y}&z={z}', {
    subdomains: '0123', maxZoom: 20, attribution: 'Map data &copy; Google'
}).addTo(map);

const googleHybrid = L.tileLayer('https://mt{s}.google.com/vt/lyrs=y&hl=id&x={x}&y={y}&z={z}', {
    subdomains: '0123', maxZoom: 20, attribution: 'Map data &copy; Google'
});

const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
});

const satelit = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri'
});

const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenTopoMap'
});

const darkMap = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; CartoDB'
});

L.control.layers({
    "Google Maps": googleMaps,
    "Google Satelit (Hybrid)": googleHybrid,
    "Peta Jalan (OSM)": osm,
    "Citra Satelit": satelit,
    "Topografi / Kontur": topo,
    "Mode Gelap": darkMap
}).addTo(map);

function samakanNamaWilayah(raw) {
    const bersih = String(raw || '')
        .replace(/^(desa|kelurahan|kel\.|ds\.)\s+/i, '')
        .replace(/[_-]+/g, ' ')
        .trim();
    const lower = bersih.toLowerCase();

    if (lower === 'klapa' || lower === 'kelapa') return 'Kelapa';
    if (lower === 'tribuana' || lower === 'tribhuana') return 'Tribhuana';

    const cocok = DAFTAR_17_KELURAHAN.find(item => item.toLowerCase() === lower);
    return cocok || bersih || 'Wilayah';
}

function ambilNamaDesa(props = {}) {
    const prioritasKeys = [
        'WILAYAH', 'Wilayah', 'wilayah',
        'KELURAHAN', 'Kelurahan', 'kelurahan', 'KELURAHAN_',
        'DESA', 'Desa', 'desa', 'NAMADESA', 'Nama_Desa',
        'NAMOBJ', 'namobj', 'WADMKD', 'wadmkd',
        'NAMA', 'Nama', 'nama'
    ];

    for (const key of prioritasKeys) {
        if (props[key] !== undefined && props[key] !== null && String(props[key]).trim() !== '') {
            const hasil = samakanNamaWilayah(props[key]);
            if (DAFTAR_17_KELURAHAN.includes(hasil)) return hasil;
        }
    }

    for (const val of Object.values(props)) {
        if (typeof val === 'string') {
            const hasil = samakanNamaWilayah(val);
            if (DAFTAR_17_KELURAHAN.includes(hasil)) return hasil;
        }
    }

    for (const key of prioritasKeys) {
        if (props[key] !== undefined && props[key] !== null && String(props[key]).trim() !== '') {
            return samakanNamaWilayah(props[key]);
        }
    }

    return 'Wilayah';
}

let geojsonDesaRaw = null;
let geojsonFasilitasRaw = null;
let geojsonGarisRaw = null;
let selectedField = "";
let fieldRange = { min: 0, max: 1 };
let daftarLayerWilayah = [];
let desaChartInstance = null;
const labelGroup = L.layerGroup().addTo(map);
const labelKecamatanGroup = L.layerGroup().addTo(map);
let labelKecamatanSudahDibuat = false;

const mobileMenuToggle = document.getElementById('mobileMenuToggle');
const topNavMenu = document.getElementById('topNavMenu');

mobileMenuToggle?.addEventListener('click', (e) => {
    e.stopPropagation();
    topNavMenu.classList.toggle('mobile-open');
});

const btnPetaKelurahan = document.getElementById('btnPetaKelurahan');
const menu17Kelurahan = document.getElementById('menu17Kelurahan');
const quickKelurahanSelect = document.getElementById('quickKelurahanSelect');

DAFTAR_17_KELURAHAN.forEach(nama => {
    const itemBtn = document.createElement('button');
    itemBtn.type = 'button';
    itemBtn.className = 'nav-drop-item';
    itemBtn.textContent = nama;
    itemBtn.addEventListener('click', () => {
        menu17Kelurahan.classList.remove('show');
        topNavMenu.classList.remove('mobile-open');
        arahkanKeKelurahan(nama);
    });
    menu17Kelurahan?.appendChild(itemBtn);

    const opt = document.createElement('option');
    opt.value = nama;
    opt.textContent = nama;
    quickKelurahanSelect?.appendChild(opt);
});

btnPetaKelurahan?.addEventListener('click', (e) => {
    e.stopPropagation();
    menu17Kelurahan?.classList.toggle('show');
});

document.addEventListener('click', () => {
    menu17Kelurahan?.classList.remove('show');
});

quickKelurahanSelect?.addEventListener('change', (e) => {
    if (e.target.value) arahkanKeKelurahan(e.target.value);
});

function cariLayerWilayah(namaTarget) {
    const targetNorm = samakanNamaWilayah(namaTarget).toLowerCase();
    for (const item of daftarLayerWilayah) {
        if (item.namaNorm === targetNorm) return item;
    }
    for (const item of daftarLayerWilayah) {
        const semuaTeks = JSON.stringify(item.feature.properties || {}).toLowerCase();
        if (semuaTeks.includes(targetNorm)) return item;
    }
    return null;
}

function buatLabelKecamatanPunggelan() {
    if (labelKecamatanSudahDibuat) return;

    let pusat = PUNGGELAN_CENTER;
    if (typeof layerDesa !== 'undefined' && layerDesa.getBounds && layerDesa.getBounds().isValid()) {
        pusat = layerDesa.getBounds().getCenter();
    }

    L.tooltip({
        permanent: true,
        direction: 'center',
        className: 'kecamatan-label-tooltip',
        interactive: false
    })
        .setContent('PUNGGELAN')
        .setLatLng(pusat)
        .addTo(labelKecamatanGroup);

    labelKecamatanSudahDibuat = true;
}

function perbaruiLabelByZoom() {
    const z = map.getZoom();
    const bolehLabelDesa = document.getElementById('toggleLabelDesa')
        ? document.getElementById('toggleLabelDesa').checked
        : true;

    if (z <= ZOOM_MAKS_KECAMATAN) {
        buatLabelKecamatanPunggelan();
        if (!map.hasLayer(labelKecamatanGroup)) {
            map.addLayer(labelKecamatanGroup);
        }
    } else if (map.hasLayer(labelKecamatanGroup)) {
        map.removeLayer(labelKecamatanGroup);
    }

    if (typeof labelGroup !== 'undefined') {
        if (z >= ZOOM_MIN_DESA && bolehLabelDesa) {
            if (!map.hasLayer(labelGroup)) {
                map.addLayer(labelGroup);
            }
        } else if (map.hasLayer(labelGroup)) {
            map.removeLayer(labelGroup);
        }
    }
}

function setModePetaKecamatan() {
    if (quickKelurahanSelect) quickKelurahanSelect.value = "";
    const judulEl = document.getElementById('judulModePeta');
    const subjudulEl = document.getElementById('subjudulModePeta');
    if (judulEl) judulEl.textContent = "Peta Kecamatan Punggelan";
    if (subjudulEl) subjudulEl.textContent = "Menampilkan seluruh wilayah kecamatan • Klik kelurahan untuk zoom & lihat detail";
    document.querySelectorAll('.desa-chip').forEach(c => c.classList.remove('active-chip'));

    setTimeout(() => {
        map.invalidateSize();
        if (layerDesa.getBounds && layerDesa.getBounds().isValid()) {
            map.fitBounds(layerDesa.getBounds());
        } else {
            map.setView(PUNGGELAN_CENTER, 12);
        }
        perbaruiVisibilitasDetailByZoom();
        perbaruiLabelByZoom();
    }, 180);
}

function arahkanKeKelurahan(namaKelurahan) {
    const petaSec = document.getElementById('peta-section');
    petaSec?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    document.querySelectorAll('.main-nav a').forEach(a => a.classList.remove('active'));
    btnPetaKelurahan?.classList.add('active');
    if (quickKelurahanSelect) quickKelurahanSelect.value = namaKelurahan;

    const judulEl = document.getElementById('judulModePeta');
    const subjudulEl = document.getElementById('subjudulModePeta');
    if (judulEl) judulEl.textContent = `Peta Kelurahan ${namaKelurahan}`;
    if (subjudulEl) subjudulEl.textContent = `Fokus peta wilayah ${namaKelurahan}, Kecamatan Punggelan`;

    document.querySelectorAll('.desa-chip').forEach(c => {
        c.classList.toggle('active-chip', c.dataset.desa === namaKelurahan);
    });

    setTimeout(() => {
        map.invalidateSize();
        const ditemukan = cariLayerWilayah(namaKelurahan);
        if (ditemukan && ditemukan.layer.getBounds && ditemukan.layer.getBounds().isValid()) {
            map.fitBounds(ditemukan.layer.getBounds(), { maxZoom: 14 });
            ditemukan.layer.openPopup();
            tampilkanDetailDiBawah(ditemukan.feature.properties, `Kelurahan ${namaKelurahan}`);
        } else if (layerDesa.getBounds && layerDesa.getBounds().isValid()) {
            map.fitBounds(layerDesa.getBounds());
            tampilkanDetailDiBawah({
                Wilayah: namaKelurahan,
                Kecamatan: "Punggelan",
                Kabupaten: "Banjarnegara",
                Keterangan: "Poligon spesifik belum cocok di file GeoJSON, menampilkan cakupan peta kecamatan."
            }, `Kelurahan ${namaKelurahan}`);
        }
        perbaruiVisibilitasDetailByZoom();
        perbaruiLabelByZoom();
    }, 250);
}

document.querySelectorAll('.main-nav a').forEach(link => {
    link.addEventListener('click', () => {
        document.querySelectorAll('.main-nav a').forEach(a => a.classList.remove('active'));
        btnPetaKelurahan?.classList.remove('active');
        link.classList.add('active');
        topNavMenu?.classList.remove('mobile-open');

        if (link.id === 'navPetaKecamatan') {
            setModePetaKecamatan();
        } else {
            setTimeout(() => map.invalidateSize(), 200);
        }
    });
});

window.addEventListener('load', () => {
    setTimeout(() => {
        map.invalidateSize();
        if (layerDesa.getBounds && layerDesa.getBounds().isValid()) map.fitBounds(layerDesa.getBounds());
        perbaruiVisibilitasDetailByZoom();
        perbaruiLabelByZoom();
    }, 250);
});

window.addEventListener('resize', () => {
    map.invalidateSize();
});

const visitToggle = document.getElementById('visitToggle');
const visitBody = document.getElementById('visitBody');
const visitChevron = document.getElementById('visitChevron');

if (visitToggle) {
    const jumlahKunjungan = Number(localStorage.getItem('punggelan_visit_count') || 0) + 1;
    localStorage.setItem('punggelan_visit_count', jumlahKunjungan);
    const visitNumEl = document.getElementById('visitNumber');
    if (visitNumEl) visitNumEl.textContent = jumlahKunjungan;

    visitToggle.addEventListener('click', () => {
        const tersembunyi = visitBody.style.display === 'none';
        visitBody.style.display = tersembunyi ? 'flex' : 'none';
        if (visitChevron) visitChevron.textContent = tersembunyi ? '⌄' : '⌃';
    });
}

function tampilkanDetailDiBawah(properties, judul) {
    const infoPanel = document.getElementById('infoPanel');
    if (!infoPanel) return;
    let html = `<h3>Detail Info — ${judul}</h3><table class="attr-table">`;
    for (const [key, value] of Object.entries(properties || {})) {
        if (key === '_idx') continue;
        html += `<tr><td>${key}</td><td>${value ?? '-'}</td></tr>`;
    }
    html += `</table>`;
    infoPanel.innerHTML = html;
    infoPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

const WARNA_DESA = {
    'Badakarya': '#a6cee3', 'Bondolharjo': '#b2df8a', 'Danakerta': '#fdbf6f',
    'Jembangan': '#cab2d6', 'Karangsari': '#fb9a99', 'Kecepit': '#ffff99',
    'Kelapa': '#8dd3c7', 'Mlaya': '#bebada', 'Petuguran': '#fccde5',
    'Punggelan': '#d9d9d9', 'Purwasana': '#ccebc5', 'Sambong': '#ffed6f',
    'Sawangan': '#e5c494', 'Sidarata': '#b3cde3', 'Tanjungtirta': '#decbe4',
    'Tlaga': '#fed9a6', 'Tribhuana': '#c7e9c0'
};

const PALET_BIRU_WILAYAH = [
    '#bfdbfe', '#93c5fd', '#60a5fa', '#3b82f6',
    '#dbeafe', '#7dd3fc', '#38bdf8', '#2563eb',
    '#bae6fd', '#6366f1'
];

const CHOROPLETH_COLORS = ['#dbeafe', '#93c5fd', '#3b82f6', '#1d4ed8', '#172554'];

function getColorByValue(val) {
    const num = Number(val);
    if (isNaN(num) || fieldRange.max === fieldRange.min) return '#2563eb';
    const ratio = (num - fieldRange.min) / (fieldRange.max - fieldRange.min);
    if (ratio > 0.8) return CHOROPLETH_COLORS[4];
    if (ratio > 0.6) return CHOROPLETH_COLORS[3];
    if (ratio > 0.4) return CHOROPLETH_COLORS[2];
    if (ratio > 0.2) return CHOROPLETH_COLORS[1];
    return CHOROPLETH_COLORS[0];
}

function updateChoroplethLegend() {
    const legendEl = document.getElementById('choroplethLegend');
    if (!legendEl) return;
    if (!selectedField) {
        legendEl.style.display = 'none';
        return;
    }
    const step = (fieldRange.max - fieldRange.min) / 5;
    let html = `<strong>${selectedField}</strong><br>`;
    for (let i = 0; i < 5; i++) {
        const from = Math.round(fieldRange.min + step * i);
        const to = Math.round(fieldRange.min + step * (i + 1));
        html += `<div><span class="legend-color-box" style="background:${CHOROPLETH_COLORS[i]}"></span>${from.toLocaleString('id-ID')} – ${to.toLocaleString('id-ID')}</div>`;
    }
    legendEl.innerHTML = html;
    legendEl.style.display = 'block';
}

function styleDesa(feature) {
    const props = feature.properties || {};
    const nama = samakanNamaWilayah(ambilNamaDesa(props));
    const idx = Number(props._idx || 0) % PALET_BIRU_WILAYAH.length;
    let warna, opa;

    if (!selectedField) {
        warna = WARNA_DESA[nama] || PALET_BIRU_WILAYAH[idx];
        opa = 0.55;
    } else {
        warna = getColorByValue(props[selectedField]);
        opa = 0.7;
    }

    if (nama === 'Sawangan') {
        return {
            stroke: true,
            color: '#e31a1c',
            weight: 3,
            opacity: 1,
            dashArray: '10, 5',
            fill: true,
            fillColor: warna,
            fillOpacity: opa
        };
    }

    return {
        stroke: true,
        color: '#1e293b',
        weight: 1.5,
        opacity: 0.85,
        fill: true,
        fillColor: warna,
        fillOpacity: opa
    };
}

function buatPopupDesa(props, nama) {
    const label = {
        NAMA: 'Nama Wilayah', KECAMATAN: 'Kecamatan', KABUPATEN: 'Kabupaten',
        KODE_KD: 'Kode Wilayah', LUAS_HA: 'Luas (Ha)', PENDUDUK: 'Penduduk (jiwa)'
    };
    let html = `<div style="min-width:180px"><strong style="font-size:0.95rem">Desa ${nama}</strong>`;
    html += `<table style="width:100%;margin-top:6px;border-collapse:collapse;font-size:0.82rem">`;
    for (const [key, teks] of Object.entries(label)) {
        const v = props[key];
        if (v === undefined || v === null || v === '') continue;
        const tampil = typeof v === 'number' ? v.toLocaleString('id-ID') : v;
        html += `<tr><td style="padding:2px 6px 2px 0;color:#475569">${teks}</td><td style="padding:2px 0;font-weight:600">${tampil}</td></tr>`;
    }
    html += `</table></div>`;
    return html;
}

let layerDesa = L.geoJSON(null, {
    style: styleDesa,
    onEachFeature: function (feature, layer) {
        const props = feature.properties || {};
        const namaWilayah = ambilNamaDesa(props);
        layer.bindPopup(buatPopupDesa(props, namaWilayah));
        daftarLayerWilayah.push({
            nama: namaWilayah,
            namaNorm: samakanNamaWilayah(namaWilayah).toLowerCase(),
            feature,
            layer
        });

        if (layer.getBounds && layer.getBounds().isValid()) {
            const center = layer.getBounds().getCenter();
            L.tooltip({
                permanent: true,
                direction: 'center',
                className: 'desa-label-tooltip',
                interactive: false
            })
                .setContent('Desa ' + namaWilayah)
                .setLatLng(center)
                .addTo(labelGroup);
        }

        layer.on('mouseover', function () {
            this.setStyle({ fillOpacity: 0.85 });
        });
        layer.on('mouseout', function () {
            layerDesa.resetStyle(this);
        });
        layer.on('click', function () {
            if (typeof measureType !== 'undefined' && measureType) return;
            if (quickKelurahanSelect) quickKelurahanSelect.value = namaWilayah;
            const judulEl = document.getElementById('judulModePeta');
            if (judulEl) judulEl.textContent = `Peta Kelurahan ${namaWilayah}`;
            tampilkanDetailDiBawah(props, `Kelurahan ${namaWilayah}`);
            if (layer.getBounds && layer.getBounds().isValid()) {
                map.fitBounds(layer.getBounds(), { maxZoom: 14 });
            }
        });
    }
}).addTo(map);

map.createPane('paneBatas');
map.getPane('paneBatas').style.zIndex = 450;
map.getPane('paneBatas').style.pointerEvents = 'none';

let layerBatas = L.geoJSON(null, {
    pane: 'paneBatas',
    interactive: false,
    style: () => ({ color: '#e31a1c', weight: 4, opacity: 1, dashArray: '16, 8' })
}).addTo(map);

map.createPane('paneBangunan');
map.getPane('paneBangunan').style.zIndex = 440;

let layerBangunan = L.geoJSON(null, {
    pane: 'paneBangunan',
    style: () => ({
        stroke: true,
        color: '#9a3412',
        weight: 1,
        opacity: 0.9,
        fill: true,
        fillColor: '#f97316',
        fillOpacity: 0.72
    }),
    onEachFeature: function (feature, layer) {
        const props = feature.properties || {};
        const namaDesa = samakanNamaWilayah(
            props.DESA ?? props.KELURAHAN ?? props.WILAYAH ?? props.WADMKD ?? ''
        );
        const label = props.NAMA || props.NAMOBJ || props.BUILDING || props.NAME || "Bangunan";
        layer.bindPopup(`<b>${label}</b><br><small>Wilayah: ${namaDesa || '-'}</small>`);
        layer.on('click', function () {
            if (typeof measureType !== 'undefined' && measureType) return;
            tampilkanDetailDiBawah(props, label);
        });
    }
});

const WARNA_JALAN = {
    kecamatan: { color: '#eab308', weight: 3.4, dashArray: null },
    desa:      { color: '#ef4444', weight: 2.6, dashArray: null },
    rw:        { color: '#22c55e', weight: 2.2, dashArray: null },
    rt:        { color: '#f472b6', weight: 1.8, dashArray: null },
    lainnya:   { color: '#94a3b8', weight: 1.7, dashArray: null }
};

function ambilJenisJalan(props = {}) {
    const kandidat = [
        props.KELAS, props.kelas,
        props.JENIS, props.jenis,
        props.REMARK, props.remark,
        props.TIPE, props.tipe,
        props.FUNGSI, props.fungsi,
        props.STATUS, props.status,
        props.NAMA, props.nama, props.NAMOBJ
    ]
        .filter(v => v !== undefined && v !== null)
        .map(v => String(v).toLowerCase().trim());

    const teks = kandidat.join(' ');

    if (teks.includes('kecamatan')) return 'kecamatan';
    if (teks.includes('desa'))      return 'desa';
    if (teks.includes('rw'))        return 'rw';
    if (teks.includes('rt'))        return 'rt';
    return 'lainnya';
}

const URUTAN_JALAN = ['lainnya', 'rt', 'rw', 'desa', 'kecamatan'];
const ZINDEX_JALAN = {
    lainnya:   456,
    rt:        457,
    rw:        458,
    desa:      459,
    kecamatan: 460
};
const subLayerGaris = {};

URUTAN_JALAN.forEach((jenis) => {
    const namaPane = `paneJalan_${jenis}`;
    map.createPane(namaPane);
    map.getPane(namaPane).style.zIndex = ZINDEX_JALAN[jenis];

    const cfg = WARNA_JALAN[jenis] || WARNA_JALAN.lainnya;
    subLayerGaris[jenis] = L.geoJSON(null, {
        pane: namaPane,
        style: () => ({
            color: cfg.color,
            weight: cfg.weight,
            dashArray: cfg.dashArray,
            opacity: 0.92
        }),
        onEachFeature: function (feature, layer) {
            const props = feature.properties || {};
            const nama = props.NAMA || props.NAMOBJ || props.JALAN || props.NAME || "Jaringan Jalan";
            const desa = samakanNamaWilayah(
                props.DESA ?? props.KELURAHAN ?? props.WILAYAH ?? props.WADMKD ?? ''
            );
            layer.bindPopup(
                `<b>${nama}</b><br><small>Jenis: ${jenis.toUpperCase()}${desa && desa !== 'Wilayah' ? ` • Desa ${desa}` : ''}</small>`
            );
            layer.on('click', function () {
                if (typeof measureType !== 'undefined' && measureType) return;
                tampilkanDetailDiBawah(props, nama);
            });
        }
    });
});

function isiLayerGaris(geojson) {
    URUTAN_JALAN.forEach((jenis) => subLayerGaris[jenis].clearLayers());
    const kelompok = { lainnya: [], rt: [], rw: [], desa: [], kecamatan: [] };

    (geojson?.features || []).forEach((feat) => {
        const jenis = ambilJenisJalan(feat.properties || {});
        (kelompok[jenis] || kelompok.lainnya).push(feat);
    });

    URUTAN_JALAN.forEach((jenis) => {
        if (kelompok[jenis].length) {
            subLayerGaris[jenis].addData({
                type: "FeatureCollection",
                features: kelompok[jenis]
            });
        }
    });
}

function perbaruiVisibilitasDetailByZoom() {
    const zoomSaatIni = map.getZoom();
    const tampilkanDetail = zoomSaatIni >= MIN_ZOOM_DETAIL;

    const cekBangunan = document.getElementById('toggleBangunan');
    const bolehBangunan = cekBangunan ? cekBangunan.checked : true;

    const cekGaris = document.getElementById('toggleGaris');
    const bolehGaris = cekGaris ? cekGaris.checked : true;

    if (tampilkanDetail && bolehBangunan) {
        if (!map.hasLayer(layerBangunan)) map.addLayer(layerBangunan);
    } else {
        if (map.hasLayer(layerBangunan)) map.removeLayer(layerBangunan);
    }

    URUTAN_JALAN.forEach((jenis) => {
        const lyr = subLayerGaris[jenis];
        if (!lyr) return;
        if (tampilkanDetail && bolehGaris) {
            if (!map.hasLayer(lyr)) map.addLayer(lyr);
            if (typeof lyr.bringToFront === 'function') lyr.bringToFront();
        } else {
            if (map.hasLayer(lyr)) map.removeLayer(lyr);
        }
    });
}

let layerFasilitas = L.geoJSON(null, {
    pointToLayer: function (feature, latlng) {
        const props = feature.properties || {};
        const kategori = (props.KATEGORI || props.Kategori || props.kategori || props.amenity || "").toLowerCase();
        let warna = "#dc2626";
        if (kategori.includes("pendidikan") || kategori.includes("sekolah") || kategori.includes("school")) warna = "#2563eb";
        if (kategori.includes("kesehatan") || kategori.includes("puskesmas") || kategori.includes("clinic") || kategori.includes("hospital")) warna = "#16a34a";

        return L.circleMarker(latlng, {
            radius: 7,
            fillColor: warna,
            color: "#ffffff",
            weight: 2,
            opacity: 1,
            fillOpacity: 0.95
        });
    },
    onEachFeature: function (feature, layer) {
        const props = feature.properties || {};
        const nama = props.NAMA || props.Nama || props.nama || props.name || "Titik Lokasi";
        const kategori = props.KATEGORI || props.Kategori || props.kategori || props.amenity || "";
        layer.bindPopup(`<b>${nama}</b><br><small>${kategori}</small>`);
        layer.on('click', function () {
            tampilkanDetailDiBawah(props, nama);
        });
    }
}).addTo(map);

function renderDaftarDesa() {
    const container = document.getElementById('daftarDesaList');
    if (!container) return;
    container.innerHTML = "";

    DAFTAR_17_KELURAHAN.forEach(nama => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'desa-chip';
        chip.dataset.desa = nama;
        chip.textContent = nama;
        chip.addEventListener('click', () => arahkanKeKelurahan(nama));
        container.appendChild(chip);
    });
}

function updateDataDanInfografis(geojson) {
    if (!geojson || !geojson.features) return;
    const total = geojson.features.length;
    const setText = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };

    setText('kpiKelurahan', total);
    setText('infoTotalWilayah', total);
    setText('statJumlahDesa', `${total} Wilayah`);

    let sumPdd = 0;
    let adaPdd = false;
    let sumLuas = 0;
    let adaLuas = false;

    geojson.features.forEach(f => {
        const p = f.properties || {};
        const pddVal = Number(p.PENDUDUK ?? p.JUMLAH_PENDUDUK ?? p.penduduk);
        if (!isNaN(pddVal) && (p.PENDUDUK !== undefined || p.JUMLAH_PENDUDUK !== undefined || p.penduduk !== undefined)) {
            sumPdd += pddVal;
            adaPdd = true;
        }
        const luasVal = Number(p.LUAS_HA ?? p.LUAS ?? p.luas);
        if (!isNaN(luasVal) && (p.LUAS_HA !== undefined || p.LUAS !== undefined || p.luas !== undefined)) {
            sumLuas += luasVal;
            adaLuas = true;
        }
    });

    const teksPdd = adaPdd ? sumPdd.toLocaleString('id-ID') : "Data QGIS";
    const teksLuas = adaLuas ? `${sumLuas.toLocaleString('id-ID')} Ha` : "Data QGIS";

    setText('kpiPenduduk', teksPdd);
    setText('kpiLuas', teksLuas);
    setText('infoTotalPenduduk', teksPdd);
    setText('infoTotalLuas', teksLuas);

    // Sinkronkan ringkasan di strip hero depan
    setText('heroKpiKelurahan', total);
    setText('heroKpiPenduduk', teksPdd);
    setText('heroKpiLuas', teksLuas);
}

function renderGrafikInfografis(field) {
    const canvas = document.getElementById('desaChart');
    if (!geojsonDesaRaw || !field || typeof Chart === 'undefined' || !canvas) return;
    const varEl = document.getElementById('infoVariabelAktif');
    if (varEl) varEl.textContent = field;

    const labels = geojsonDesaRaw.features.map(f => ambilNamaDesa(f.properties));
    const values = geojsonDesaRaw.features.map(f => Number(f.properties[field]) || 0);

    const ctx = canvas.getContext('2d');
    if (desaChartInstance) desaChartInstance.destroy();

    desaChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: field,
                data: values,
                backgroundColor: '#1d4ed8',
                borderRadius: 4
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { font: { size: 10 } } },
                y: { ticks: { font: { size: 11 } } }
            }
        }
    });
}

document.getElementById('chartFieldSelect')?.addEventListener('change', (e) => {
    renderGrafikInfografis(e.target.value);
});

function isiDropdownKolomAngka(geojson) {
    const attrSelect = document.getElementById('attrSelect');
    const chartSelect = document.getElementById('chartFieldSelect');
    if (!attrSelect || !chartSelect) return;

    attrSelect.innerHTML = '<option value="">-- Warna Standar --</option>';
    chartSelect.innerHTML = '';

    if (!geojson || !geojson.features || !geojson.features.length) return;
    const sampleProps = geojson.features[0].properties || {};
    const numericKeys = [];

    Object.keys(sampleProps).forEach(key => {
        if (key === '_idx') return;
        const hasNumeric = geojson.features.some(f => f.properties && !isNaN(Number(f.properties[key])) && f.properties[key] !== "" && f.properties[key] !== null);
        if (hasNumeric) {
            numericKeys.push(key);
            attrSelect.innerHTML += `<option value="${key}">${key}</option>`;
            chartSelect.innerHTML += `<option value="${key}">${key}</option>`;
        }
    });

    if (numericKeys.length > 0) {
        renderGrafikInfografis(numericKeys[0]);
    }
}

document.getElementById('attrSelect')?.addEventListener('change', (e) => {
    selectedField = e.target.value;
    if (selectedField && geojsonDesaRaw) {
        const values = geojsonDesaRaw.features
            .map(f => Number(f.properties ? f.properties[selectedField] : NaN))
            .filter(v => !isNaN(v));
        fieldRange = {
            min: values.length ? Math.min(...values) : 0,
            max: values.length ? Math.max(...values) : 1
        };
    }
    layerDesa.setStyle(styleDesa);
    updateChoroplethLegend();
});

document.getElementById('kategoriFilter')?.addEventListener('change', (e) => {
    const val = e.target.value;
    layerFasilitas.clearLayers();
    if (!geojsonFasilitasRaw) return;

    const filtered = {
        type: "FeatureCollection",
        features: geojsonFasilitasRaw.features.filter(f => {
            if (val === 'all') return true;
            const kat = (f.properties.KATEGORI || f.properties.Kategori || f.properties.kategori || f.properties.amenity || "").toLowerCase();
            return kat.includes(val);
        })
    };
    layerFasilitas.addData(filtered);
});

function buatPreview17Wilayah() {
    const layoutCoords = {
        Badakarya: { pdd: 4790, luas: 405, coords: [[109.596, -7.346], [109.622, -7.344], [109.624, -7.368], [109.598, -7.364]] },
        Bondolharjo: { pdd: 5640, luas: 475, coords: [[109.622, -7.338], [109.646, -7.346], [109.644, -7.372], [109.624, -7.368]] },
        Danakerta: { pdd: 5230, luas: 430, coords: [[109.522, -7.345], [109.550, -7.342], [109.554, -7.368], [109.525, -7.370]] },
        Jembangan: { pdd: 4560, luas: 380, coords: [[109.552, -7.302], [109.586, -7.298], [109.592, -7.320], [109.564, -7.328], [109.546, -7.318]] },
        Karangsari: { pdd: 4870, luas: 390, coords: [[109.546, -7.324], [109.576, -7.324], [109.580, -7.344], [109.550, -7.342]] },
        Kecepit: { pdd: 4410, luas: 370, coords: [[109.550, -7.342], [109.574, -7.344], [109.576, -7.366], [109.554, -7.368]] },
        Kelapa: { pdd: 5190, luas: 450, coords: [[109.520, -7.322], [109.546, -7.318], [109.550, -7.342], [109.522, -7.345]] },
        Mlaya: { pdd: 3980, luas: 350, coords: [[109.602, -7.270], [109.622, -7.270], [109.625, -7.292], [109.612, -7.303], [109.598, -7.295]] },
        Petuguran: { pdd: 4950, luas: 425, coords: [[109.612, -7.308], [109.624, -7.320], [109.634, -7.338], [109.612, -7.342], [109.605, -7.325]] },
        Punggelan: { pdd: 7388, luas: 510, coords: [[109.576, -7.328], [109.605, -7.325], [109.612, -7.346], [109.580, -7.348]] },
        Purwasana: { pdd: 5410, luas: 440, coords: [[109.586, -7.312], [109.612, -7.308], [109.615, -7.330], [109.585, -7.332]] },
        Sambong: { pdd: 4290, luas: 360, coords: [[109.526, -7.370], [109.556, -7.368], [109.560, -7.392], [109.532, -7.392]] },
        Sawangan: { pdd: 5120, luas: 460, coords: [[109.554, -7.366], [109.584, -7.364], [109.586, -7.380], [109.556, -7.382]] },
        Sidarata: { pdd: 4680, luas: 395, coords: [[109.574, -7.346], [109.596, -7.346], [109.598, -7.364], [109.576, -7.366]] },
        Tanjungtirta: { pdd: 4320, luas: 410, coords: [[109.624, -7.320], [109.645, -7.322], [109.647, -7.346], [109.634, -7.338]] },
        Tlaga: { pdd: 3890, luas: 385, coords: [[109.622, -7.292], [109.640, -7.290], [109.642, -7.315], [109.624, -7.320], [109.612, -7.303]] },
        Tribhuana: { pdd: 4620, luas: 415, coords: [[109.584, -7.364], [109.608, -7.364], [109.608, -7.382], [109.586, -7.380]] }
    };

    return {
        type: "FeatureCollection",
        features: DAFTAR_17_KELURAHAN.map((nama, index) => {
            const item = layoutCoords[nama];
            const ring = [...item.coords, item.coords[0]];
            return {
                type: "Feature",
                properties: {
                    _idx: index,
                    WILAYAH: nama,
                    KECAMATAN: "Punggelan",
                    KABUPATEN: "Banjarnegara",
                    PENDUDUK: item.pdd,
                    LUAS_HA: item.luas,
                    SUMBER: "Preview Bentuk Peta (Siap Diganti QGIS)"
                },
                geometry: {
                    type: "Polygon",
                    coordinates: [ring]
                }
            };
        })
    };
}

function terapkanDataWilayah(data, dariQGIS) {
    geojsonDesaRaw = data;
    layerDesa.clearLayers();
    labelGroup.clearLayers();
    daftarLayerWilayah = [];
    labelKecamatanSudahDibuat = false;
    labelKecamatanGroup.clearLayers();

    layerDesa.addData(data);
    isiDropdownKolomAngka(data);
    renderDaftarDesa();
    updateDataDanInfografis(data);

    const statusEl = document.getElementById('statusSumber');
    if (dariQGIS && statusEl) {
        statusEl.textContent = "Data QGIS Aktif";
    }

    setModePetaKecamatan();
}

function muatDataQGIS() {
    const previewFasilitas = {
        type: "FeatureCollection",
        features: [
            { type: "Feature", properties: { NAMA: "Kantor Kecamatan Punggelan", KATEGORI: "Pemerintahan", WILAYAH: "Punggelan" }, geometry: { type: "Point", coordinates: [109.592, -7.336] } },
            { type: "Feature", properties: { NAMA: "Puskesmas Punggelan 1", KATEGORI: "Kesehatan", WILAYAH: "Punggelan" }, geometry: { type: "Point", coordinates: [109.588, -7.333] } },
            { type: "Feature", properties: { NAMA: "SMP Negeri 1 Punggelan", KATEGORI: "Pendidikan", WILAYAH: "Punggelan" }, geometry: { type: "Point", coordinates: [109.596, -7.339] } }
        ]
    };

    fetch('data/batas_desa.geojson')
        .then(res => { if (!res.ok) throw new Error(); return res.json(); })
        .then(data => terapkanDataWilayah(data, true))
        .catch(() => terapkanDataWilayah(buatPreview17Wilayah(), false));

    fetch('data/batas_garis.geojson')
        .then(res => { if (!res.ok) throw new Error(); return res.json(); })
        .then(data => layerBatas.addData(data))
        .catch(() => {});

    const fileBangunan = [
        'data/bangunanswg.geojson',
        'data/bangunanKR.geojson',
        'data/bangunanSBNG.geojson',
        'data/bangunanTrb.geojson'
    ];

    layerBangunan.clearLayers();
    fileBangunan.forEach(pathFile => {
        fetch(pathFile)
            .then(res => {
                if (!res.ok) throw new Error("Gagal memuat " + pathFile + ": " + res.status);
                return res.json();
            })
            .then(data => {
                layerBangunan.addData(data);
                perbaruiVisibilitasDetailByZoom();
            })
            .catch(err => console.warn(err.message));
    });

    fetch('data/fasilitas.geojson')
        .then(res => { if (!res.ok) throw new Error(); return res.json(); })
        .then(data => {
            const existing = Array.isArray(geojsonFasilitasRaw?.features) ? geojsonFasilitasRaw.features : [];
            const incoming = Array.isArray(data?.features) ? data.features : [];
            geojsonFasilitasRaw = { type: "FeatureCollection", features: [...existing, ...incoming] };
            layerFasilitas.addData(data);
        })
        .catch(() => {
            if (!geojsonFasilitasRaw || !Array.isArray(geojsonFasilitasRaw.features)) {
                geojsonFasilitasRaw = previewFasilitas;
                layerFasilitas.addData(previewFasilitas);
            }
        });

    // --- Tambahan: muat GeoJSON point Karangsari, Tribhuana, dan Sambong ---
    const filePoint = [
        'data/Point_kr.geojson',
        'data/Point_trb.geojson',
        'data/Point_sbng.geojson'
    ];

    if (typeof layerFasilitas !== 'undefined') {
        if (!geojsonFasilitasRaw || !Array.isArray(geojsonFasilitasRaw.features)) {
            geojsonFasilitasRaw = { type: "FeatureCollection", features: [] };
        }

        filePoint.forEach((pathPoint) => {
            fetch(pathPoint)
                .then((res) => {
                    if (!res.ok) throw new Error("Gagal memuat " + pathPoint + ": " + res.status);
                    return res.json();
                })
                .then((data) => {
                    if (!data || !Array.isArray(data.features)) return;
                    const validFeatures = data.features.filter(
                        (f) => f && f.geometry && Array.isArray(f.geometry.coordinates)
                    );
                    if (!validFeatures.length) return;
                    geojsonFasilitasRaw.features.push(...validFeatures);
                    layerFasilitas.addData({
                        type: "FeatureCollection",
                        features: validFeatures
                    });
                })
                .catch((err) => console.warn(err.message));
        });
    }

    fetch('data/jalan.geojson')
        .then(res => {
            if (!res.ok) throw new Error("Gagal memuat data/jalan.geojson: " + res.status);
            return res.json();
        })
        .then(data => {
            geojsonGarisRaw = data;
            isiLayerGaris(data);
            perbaruiVisibilitasDetailByZoom();
        })
        .catch(err => {
            console.warn(err.message);
            perbaruiVisibilitasDetailByZoom();
        });
}

muatDataQGIS();
map.on('zoomend', () => {
    perbaruiVisibilitasDetailByZoom();
    perbaruiLabelByZoom();
});
map.whenReady(() => {
    perbaruiVisibilitasDetailByZoom();
    setTimeout(perbaruiLabelByZoom, 400);
});

map.on('mousemove', (e) => {
    const coordEl = document.getElementById('coordBar');
    if (coordEl) {
        coordEl.textContent = `Lat: ${e.latlng.lat.toFixed(5)} | Lng: ${e.latlng.lng.toFixed(5)}`;
    }
});

let measureType = null;
let measurePoints = [];
let measureShape = null;

function hitungLuasMeterPersegi(latlngs) {
    if (latlngs.length < 3) return 0;
    const rad = Math.PI / 180;
    const R = 6378137;
    let area = 0;
    for (let i = 0; i < latlngs.length; i++) {
        const p1 = latlngs[i];
        const p2 = latlngs[(i + 1) % latlngs.length];
        area += (p2.lng - p1.lng) * rad * (2 + Math.sin(p1.lat * rad) + Math.sin(p2.lat * rad));
    }
    return Math.abs(area * R * R / 2);
}

document.getElementById('measureDistBtn')?.addEventListener('click', function () {
    measureType = measureType === 'dist' ? null : 'dist';
    measurePoints = [];
    if (measureShape) map.removeLayer(measureShape);
    this.classList.toggle('active', measureType === 'dist');
    document.getElementById('measureAreaBtn')?.classList.remove('active');
    const resEl = document.getElementById('measureResult');
    if (resEl) resEl.textContent = measureType ? "Klik titik-titik jalur di peta." : "Mode ukur dimatikan.";
});

document.getElementById('measureAreaBtn')?.addEventListener('click', function () {
    measureType = measureType === 'area' ? null : 'area';
    measurePoints = [];
    if (measureShape) map.removeLayer(measureShape);
    this.classList.toggle('active', measureType === 'area');
    document.getElementById('measureDistBtn')?.classList.remove('active');
    const resEl = document.getElementById('measureResult');
    if (resEl) resEl.textContent = measureType ? "Klik minimal 3 titik area di peta." : "Mode ukur dimatikan.";
});

document.getElementById('clearMeasureBtn')?.addEventListener('click', () => {
    measureType = null;
    measurePoints = [];
    if (measureShape) map.removeLayer(measureShape);
    document.getElementById('measureDistBtn')?.classList.remove('active');
    document.getElementById('measureAreaBtn')?.classList.remove('active');
    const resEl = document.getElementById('measureResult');
    if (resEl) resEl.textContent = "Hasil pengukuran dihapus.";
});

map.on('click', (e) => {
    if (!measureType) return;
    measurePoints.push(e.latlng);
    if (measureShape) map.removeLayer(measureShape);

    const resEl = document.getElementById('measureResult');
    if (measureType === 'dist') {
        measureShape = L.polyline(measurePoints, { color: '#dc2626', weight: 3 }).addTo(map);
        let total = 0;
        for (let i = 1; i < measurePoints.length; i++) total += measurePoints[i - 1].distanceTo(measurePoints[i]);
        const teks = `${total.toFixed(0)} m (${(total / 1000).toFixed(2)} km)`;
        if (resEl) resEl.textContent = `Jarak: ${teks}`;
        tampilkanDetailDiBawah({ Mode: "Ukur Jarak", "Jumlah Titik": measurePoints.length, "Total Jarak": teks }, "Pengukuran Jarak");
    } else if (measureType === 'area') {
        measureShape = L.polygon(measurePoints, { color: '#16a34a', fillOpacity: 0.25 }).addTo(map);
        const m2 = hitungLuasMeterPersegi(measurePoints);
        const teks = `${m2.toFixed(0)} m² (${(m2 / 10000).toFixed(2)} Ha)`;
        if (resEl) resEl.textContent = `Luas: ${teks}`;
        tampilkanDetailDiBawah({ Mode: "Ukur Luas", "Jumlah Titik": measurePoints.length, "Total Luas": teks }, "Pengukuran Luas");
    }
});

document.getElementById('toggleDesa')?.addEventListener('change', e => {
    if (e.target.checked) { map.addLayer(layerDesa); map.addLayer(layerBatas); }
    else { map.removeLayer(layerDesa); map.removeLayer(layerBatas); }
});
document.getElementById('toggleLabelDesa')?.addEventListener('change', () => {
    perbaruiLabelByZoom();
});
document.getElementById('toggleFasilitas')?.addEventListener('change', e => e.target.checked ? map.addLayer(layerFasilitas) : map.removeLayer(layerFasilitas));
document.getElementById('toggleBangunan')?.addEventListener('change', perbaruiVisibilitasDetailByZoom);
document.getElementById('toggleGaris')?.addEventListener('change', perbaruiVisibilitasDetailByZoom);

document.getElementById('resetBtn')?.addEventListener('click', setModePetaKecamatan);
document.getElementById('myLocBtn')?.addEventListener('click', () => map.locate({ setView: true, maxZoom: 15 }));
document.getElementById('printBtn')?.addEventListener('click', () => window.print());
document.getElementById('fullscreenBtn')?.addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen();
    else document.exitFullscreen();
});

document.getElementById('searchBtn')?.addEventListener('click', cariLokasi);
document.getElementById('searchInput')?.addEventListener('keypress', e => { if (e.key === 'Enter') cariLokasi(); });

function cariLokasi() {
    const keyword = document.getElementById('searchInput')?.value.toLowerCase().trim();
    if (!keyword) return;

    let ditemukan = false;
    for (const item of daftarLayerWilayah) {
        if (JSON.stringify(item.feature.properties || {}).toLowerCase().includes(keyword)) {
            arahkanKeKelurahan(item.nama);
            ditemukan = true;
            break;
        }
    }

    if (!ditemukan) {
        layerFasilitas.eachLayer(layer => {
            if (JSON.stringify(layer.feature.properties).toLowerCase().includes(keyword) && !ditemukan) {
                map.setView(layer.getLatLng(), 16);
                layer.openPopup();
                tampilkanDetailDiBawah(layer.feature.properties, layer.feature.properties.NAMA || "Fasilitas");
                ditemukan = true;
            }
        });
    }

    if (!ditemukan) alert("Data '" + keyword + "' tidak ditemukan.");
}
