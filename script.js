/**
 * AeroPass Studio — Live 3D Global Digital Identity Card (ID EDITION)
 * 100% Vanilla Modern ES6+ JavaScript • Zero External Dependencies • Offline-Ready
 */

(() => {
  'use strict';

  // ============================================================================
  // 1. CONSTANTS & REFERENCE DATA
  // ============================================================================

  const STORAGE_KEY = 'aeropass_studio_id_wallet_v4';
  const MAX_WALLET_CARDS = 4;

  // Exact 72x36 continental dot-matrix map
  const WORLD_MAP_72x36 = [
    "........................................................................",
    "..........................########......................................",
    "............####..####....########....##................................",
    ".....####..##########.....######..........######....##############......",
    "...####################....####......#######..########################..",
    "....##################...............#################################..",
    ".....################.............##..################################..",
    "......##############.............###.################################...",
    ".......############...............##################################....",
    ".......###########................##############.################.##....",
    "........#########..................############..###############..##....",
    ".........#######..................##############.##############..##.....",
    "..........#####..................################.############..........",
    "...........###...................################..##########...........",
    "............##..................#################..###..####............",
    ".............##.................################....#...###.............",
    "..............###...............###############.........##.##..#........",
    "..............######.............#############..........##.###.#........",
    ".............#########...........############............#.###.###......",
    ".............###########.........###########................#..###......",
    "..............##########.........##########..#.............####.........",
    "...............#########..........########...#............#######.......",
    "...............#######............#######....#...........#########......",
    "...............#####...............#####.................#########......",
    "...............####.................###...................#######.......",
    "...............###.........................................#...##.......",
    "...............##..............................................##.......",
    "...............##.......................................................",
    "................#.......................................................",
    "........................................................................",
    "................##......................................................",
    "...............####...................##########################........",
    ".............########..............################################.....",
    "..........##########################################################....",
    "......################################################################..",
    "...##################################################################..."
  ];

  const CITY_CONFIG = {
    makassar: { name: 'Makassar', tz: 'Asia/Makassar', tzShort: 'WITA', lat: -5.1477, lon: 119.4327, code: 'MKS', country: 'IDN' },
    tokyo: { name: 'Tokyo', tz: 'Asia/Tokyo', tzShort: 'JST', lat: 35.6762, lon: 139.6503, code: 'TYO', country: 'JPN' },
    london: { name: 'London', tz: 'Europe/London', tzShort: 'GMT', lat: 51.5072, lon: -0.1276, code: 'LDN', country: 'GBR' },
    newyork: { name: 'New York', tz: 'America/New_York', tzShort: 'EST', lat: 40.7128, lon: -74.006, code: 'NYC', country: 'USA' },
    sanfrancisco: { name: 'San Francisco', tz: 'America/Los_Angeles', tzShort: 'PST', lat: 37.7749, lon: -122.4194, code: 'SFO', country: 'USA' },
    dubai: { name: 'Dubai', tz: 'Asia/Dubai', tzShort: 'GST', lat: 25.2048, lon: 55.2708, code: 'DXB', country: 'ARE' }
  };

  const MATERIAL_THEMES = {
    obsidian: {
      accent: '#E2C07D',
      accentRgb: '226, 192, 125',
      bgTop: '#0D0F14',
      bgMid: '#151922',
      bgBottom: '#090B0E',
      border: 'rgba(212, 175, 55, 0.35)',
      glow: 'rgba(212, 175, 55, 0.22)',
      dayDot: '#E2C07D',
      nightDot: '#262934',
      beacon: '#F8FAFC'
    },
    titanium: {
      accent: '#E2E8F0',
      accentRgb: '226, 232, 240',
      bgTop: '#252932',
      bgMid: '#383E4C',
      bgBottom: '#1E222A',
      border: 'rgba(255, 255, 255, 0.25)',
      glow: 'rgba(226, 232, 240, 0.16)',
      dayDot: '#E2E8F0',
      nightDot: '#475569',
      beacon: '#38BDF8'
    },
    prism: {
      accent: '#A5F3FC',
      accentRgb: '165, 243, 252',
      bgTop: '#0F131E',
      bgMid: '#151A2A',
      bgBottom: '#0C101A',
      border: 'rgba(255, 255, 255, 0.22)',
      glow: 'rgba(129, 140, 248, 0.22)',
      dayDot: '#A5F3FC',
      nightDot: '#252E46',
      beacon: '#F472B6'
    }
  };

  function normalizeHexColor(val) {
    if (typeof val !== 'string') return '';
    const trimmed = val.trim().toUpperCase();
    return /^#[0-9A-F]{6}$/.test(trimmed) ? trimmed : '';
  }

  function hexToRgb(hex) {
    const norm = normalizeHexColor(hex);
    if (!norm) return null;
    return {
      r: parseInt(norm.slice(1, 3), 16),
      g: parseInt(norm.slice(3, 5), 16),
      b: parseInt(norm.slice(5, 7), 16)
    };
  }

  function rgbToHex({ r, g, b }) {
    const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
    return (
      '#' +
      [clamp(r), clamp(g), clamp(b)]
        .map((n) => n.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    );
  }

  function mixRgb(c1, c2, t) {
    return {
      r: c1.r + (c2.r - c1.r) * t,
      g: c1.g + (c2.g - c1.g) * t,
      b: c1.b + (c2.b - c1.b) * t
    };
  }

  function relativeLuminance({ r, g, b }) {
    const [lr, lg, lb] = [r, g, b].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
  }

  function getEffectiveTheme(material, customColor) {
    const base = MATERIAL_THEMES[material] || MATERIAL_THEMES.prism;
    const hex = normalizeHexColor(customColor);
    const rgb = hexToRgb(hex);
    if (!rgb) {
      return {
        ...base,
        isCustom: false,
        isLight: false,
        hex: ''
      };
    }

    const lum = relativeLuminance(rgb);
    const isLight = (lum + 0.05) / 0.05 >= 1.05 / (lum + 0.05);
    const white = { r: 255, g: 255, b: 255 };
    const dark = { r: 8, g: 11, b: 18 };
    const deep = { r: 4, g: 6, b: 10 };

    if (isLight) {
      const topRgb = mixRgb(rgb, white, 0.25);
      const botRgb = mixRgb(rgb, { r: 15, g: 23, b: 42 }, 0.14);
      const accRgb = mixRgb(rgb, { r: 15, g: 23, b: 42 }, 0.56);
      const accStr = `${Math.round(accRgb.r)}, ${Math.round(accRgb.g)}, ${Math.round(accRgb.b)}`;
      const midStr = `${rgb.r}, ${rgb.g}, ${rgb.b}`;
      return {
        isCustom: true,
        isLight: true,
        hex,
        accent: rgbToHex(accRgb),
        accentRgb: accStr,
        rawRgb: midStr,
        bgTop: rgbToHex(topRgb),
        bgMid: hex,
        bgBottom: rgbToHex(botRgb),
        glassTop: `rgba(${Math.round(topRgb.r)}, ${Math.round(topRgb.g)}, ${Math.round(topRgb.b)}, 0.88)`,
        glassBottom: `rgba(${Math.round(botRgb.r)}, ${Math.round(botRgb.g)}, ${Math.round(botRgb.b)}, 0.92)`,
        border: 'rgba(15, 23, 42, 0.3)',
        glow: `rgba(${midStr}, 0.32)`,
        accentSoft: `rgba(${accStr}, 0.16)`,
        dayDot: hex,
        nightDot: rgbToHex(mixRgb(rgb, dark, 0.72)),
        beacon: '#FFFFFF'
      };
    }

    const topRgb = mixRgb(rgb, white, lum < 0.04 ? 0.1 : 0.16);
    const midRgb = mixRgb(rgb, dark, lum < 0.04 ? 0.06 : 0.34);
    const botRgb = mixRgb(rgb, deep, lum < 0.04 ? 0.14 : 0.58);
    const accRgb = mixRgb(rgb, white, lum < 0.16 ? 0.44 : 0.26);
    const accStr = `${Math.round(accRgb.r)}, ${Math.round(accRgb.g)}, ${Math.round(accRgb.b)}`;
    return {
      isCustom: true,
      isLight: false,
      hex,
      accent: rgbToHex(accRgb),
      accentRgb: accStr,
      rawRgb: `${rgb.r}, ${rgb.g}, ${rgb.b}`,
      bgTop: rgbToHex(topRgb),
      bgMid: rgbToHex(midRgb),
      bgBottom: rgbToHex(botRgb),
      glassTop: `rgba(${Math.round(topRgb.r)}, ${Math.round(topRgb.g)}, ${Math.round(topRgb.b)}, 0.78)`,
      glassBottom: `rgba(${Math.round(botRgb.r)}, ${Math.round(botRgb.g)}, ${Math.round(botRgb.b)}, 0.9)`,
      border: `rgba(${accStr}, 0.54)`,
      glow: `rgba(${accStr}, 0.34)`,
      accentSoft: `rgba(${accStr}, 0.2)`,
      dayDot: rgbToHex(accRgb),
      nightDot: rgbToHex(mixRgb(rgb, deep, 0.72)),
      beacon: '#FFFFFF'
    };
  }

  const INK_PALETTES = {
    gold: { labelKey: 'inkTagGold', stops: ['#FDE68A', '#F59E0B', '#FEF3C7', '#D97706'], glow: 'rgba(251, 191, 36, 0.45)' },
    cyan: { labelKey: 'inkTagCyan', stops: ['#A5F3FC', '#22D3EE', '#818CF8', '#06B6D4'], glow: 'rgba(34, 211, 238, 0.45)' },
    chrome: { labelKey: 'inkTagChrome', stops: ['#FFFFFF', '#CBD5E1', '#F8FAFC', '#64748B'], glow: 'rgba(226, 232, 240, 0.4)' }
  };

  // Smooth default signature strokes in normalized coordinates [0..1]
  const DEFAULT_SIGNATURE_STROKES = [
    [
      { x: 0.14, y: 0.68 }, { x: 0.19, y: 0.45 }, { x: 0.24, y: 0.26 },
      { x: 0.27, y: 0.48 }, { x: 0.29, y: 0.68 }, { x: 0.22, y: 0.56 }, { x: 0.34, y: 0.49 }
    ],
    [
      { x: 0.36, y: 0.62 }, { x: 0.39, y: 0.32 }, { x: 0.45, y: 0.26 },
      { x: 0.48, y: 0.36 }, { x: 0.41, y: 0.46 }, { x: 0.49, y: 0.63 }, { x: 0.56, y: 0.52 }
    ],
    [
      { x: 0.57, y: 0.54 }, { x: 0.63, y: 0.46 }, { x: 0.69, y: 0.55 },
      { x: 0.76, y: 0.47 }, { x: 0.85, y: 0.42 }
    ],
    [
      { x: 0.22, y: 0.77 }, { x: 0.46, y: 0.73 }, { x: 0.74, y: 0.72 }, { x: 0.84, y: 0.71 }
    ]
  ];

  // ============================================================================
  // 2. TRANSLATION DICTIONARY (EN / ID / JP)
  // ============================================================================

  const I18N = {
    en: {
      pageTitle: 'AeroPass Studio — Global Digital Identity Card',
      statusActive: 'ACTIVE',
      stageEnter: 'Stage Mode',
      stageExit: 'Exit Stage',
      copyLink: 'Copy ID Link',
      saveVcf: 'Save Contact (.vcf)',
      exportPngFront: 'Export Front 4K',
      exportPngBack: 'Export Back 4K',
      mod01: 'Card Material Finish',
      matTitanium: 'Brushed Titanium',
      matObsidian: 'Obsidian & Gold',
      matPrism: 'Smoked Glass',
      cardColor: 'Card Color',
      pickColor: 'Pick Color',
      resetColor: 'Default',
      colorAuto: 'Auto',
      mod02: 'Holder Identity Details',
      sideTabFront: 'Front Side',
      sideTabBack: 'Back Side',
      labelQrMode: 'QR Code Payload Mode',
      qrModeLive: 'Live 3D Card',
      qrModeContact: 'WhatsApp Chat',
      qrModeUrl: 'URL Link',
      labelShareBase: 'Share Base URL (optional)',
      labelPhotoUrl: 'Shared Portrait URL / File',
      photoShareHint: 'Place foto.jpg beside index.html on GitHub Pages to show the portrait on phones scanning the QR.',
      btnUploadPhoto: 'Upload Portrait',
      btnResetAvatar: 'Reset Avatar',
      lblPhoto: 'Biometric Portrait',
      lblName: 'Full Name',
      lblRole: 'Role / Title',
      lblId: 'Identity Number',
      lblOrigin: 'Origin / Base',
      lblPhone: 'Phone / WA',
      lblEmail: 'Email',
      lblDob: 'Date of Birth',
      lblBlood: 'Blood Type',
      lblExpiry: 'Valid Thru',
      lblEmergency: 'Emergency Contact',
      lblAddress: 'Residence Address',
      lblUrl: 'QR Destination Link (URL)',
      mod03: 'Live Location & Solar Timezone',
      lblCity: 'Anchor City',
      lblScrubber: '24-Hour Solar Scrubber',
      btnLiveSync: 'Live Sync',
      mod04: 'Foil Signature & Hardware Optics',
      lblSignature: 'Holder Foil Signature',
      btnClearSig: 'Clear',
      inkTagGold: 'GOLD FOIL INK',
      inkTagCyan: 'HOLO CYAN INK',
      inkTagChrome: 'CHROME FOIL INK',
      btnInkGold: 'Gold Foil',
      btnInkCyan: 'Holo Cyan',
      btnInkChrome: 'Silver',
      lblDepth: '3D Depth',
      lblShimmer: 'Holo Glare',
      camInteractive: 'Interactive',
      camFlat: 'Flat Scan',
      btnGyro: 'Enable Gyro 3D',
      btnFlipFront: 'Flip Card',
      btnFlipBack: 'Front Side',
      cardHeader: 'AEROPASS // EXECUTIVE IDENTITY',
      portraitVerified: 'VERIFIED',
      frontSigLabel: 'SIGNATURE',
      skyDaylight: 'DAYLIGHT',
      skyTwilight: 'TWILIGHT',
      skyNight: 'NIGHT',
      cardBadgeLive: 'LIVE',
      cardBadgeScrub: 'SCRUBBED',
      bioFullName: 'FULL NAME',
      bioRole: 'DESIGNATION / ROLE',
      bioIdNum: 'ID NUMBER',
      bioPhone: 'PHONE / WA',
      bioEmail: 'EMAIL',
      bioOrigin: 'ORIGIN / BASE',
      bioDob: 'DATE OF BIRTH',
      bioBlood: 'BLOOD TYPE',
      bioEmergency: 'EMERGENCY CONTACT',
      bioAddress: 'ADDRESS',
      bioExpiry: 'VALID THRU',
      stageHint: 'MOVE POINTER TO TILT • [F] FLIP CARD • [H] STAGE VIEW',
      qrScanUrl: 'SCAN LINK',
      qrHintContact: 'WhatsApp chat link • {bytes}/520 UTF-8 bytes • V{version}-L',
      qrHintContactTrimmed: 'WhatsApp chat link • {bytes}/520 UTF-8 bytes • V{version}-L',
      qrHintPhone: 'Enter a WhatsApp number with country code (8–15 digits) in Phone / WA.',
      qrHintUrl: 'URL Link mode • {bytes}/520 UTF-8 bytes • V{version}-L',
      qrHintLive: 'Live 3D card link • {bytes}/520 UTF-8 bytes • V{version}-L',
      qrHintNeedsHosting: 'Local preview only: set a public HTTP(S) Share Base URL before scanning from another device.',
      qrEnlargeLabel: 'Enlarge QR for scanning',
      qrDialogTitle: 'Scan QR code',
      qrDialogHint: 'Use this larger QR at high screen brightness; keep the whole code visible to the other camera.',
      qrDialogClose: 'Close',
      qrHintOverflow: 'Payload exceeds the 520-byte Version 15-L limit; shorten the link or shared details.',
      qrHintInvalid: 'Check the share base or destination URL; use a valid HTTP(S) URL.',
      qrHintEmpty: 'Link empty — using default https://mpyrahmad.my.id',
      backHeader: 'AEROPASS ENCLAVE // CRYPTOGRAPHIC SIGNATURE',
      backSigLabel: 'AUTHORIZED HOLDER SIGNATURE',
      chipTitle: 'BIOMETRIC ENCLAVE',
      backHashLabel: 'LIVE SHA-256 ID HASH',
      backMrzLabel: 'ICAO 9303 MACHINE READABLE ZONE',
      walletTitle: 'IDENTITY WALLET',
      btnNewId: 'New ID',
      btnDeleteId: 'Delete',
      toastLinkCopied: 'ID verification link copied to clipboard.',
      toastCopyFailed: 'The ID link could not be copied. Copy it from the browser address bar.',
      toastVcfSaved: 'Contact (.vcf) downloaded.',
      toastPngSaved: '4K Ultra HD PNG (3840×2415) exported.',
      toastPhotoUploaded: 'Biometric portrait updated.',
      toastPhotoReset: 'Default biometric avatar restored.',
      toastPhotoError: 'The portrait could not be read. Choose a valid image file.',
      toastSigCleared: 'Signature pad cleared.',
      toastWalletAdded: 'New identity card added to Wallet Deck.',
      toastWalletLimit: 'Wallet Deck limit reached (max 4 cards).',
      toastWalletDeleted: 'Active card removed from Wallet Deck.',
      toastWalletMin: 'At least 1 identity card must remain in the deck.',
      toastIdGenerationError: 'Could not generate a unique ID. Please try again.',
      toastGyroOn: 'Device gyroscope tilt enabled.',
      toastGyroUnsupported: 'Gyroscope requires a mobile touch device.',
      defaultNewLabel: 'Custom ID'
    },
    id: {
      pageTitle: 'AeroPass Studio — Kartu Identitas Digital Global',
      statusActive: 'AKTIF',
      stageEnter: 'Mode Panggung',
      stageExit: 'Keluar Panggung',
      copyLink: 'Salin Tautan ID',
      saveVcf: 'Simpan Kontak (.vcf)',
      exportPngFront: 'Ekspor Depan 4K',
      exportPngBack: 'Ekspor Belakang 4K',
      mod01: 'Material Kartu',
      matTitanium: 'Titanium Sikat',
      matObsidian: 'Obsidian & Emas',
      matPrism: 'Kaca Smoked',
      cardColor: 'Warna Kartu',
      pickColor: 'Pilih Warna',
      resetColor: 'Standar',
      colorAuto: 'Otomatis',
      mod02: 'Detail Identitas Pemegang',
      sideTabFront: 'Sisi Depan',
      sideTabBack: 'Sisi Belakang',
      labelQrMode: 'Mode Isi QR Code',
      qrModeLive: 'Kartu 3D Langsung',
      qrModeContact: 'Chat WhatsApp',
      qrModeUrl: 'Tautan URL',
      labelShareBase: 'URL Dasar Berbagi (opsional)',
      labelPhotoUrl: 'URL / File Foto Bersama',
      photoShareHint: 'Letakkan foto.jpg satu folder dengan index.html di GitHub Pages agar foto tampil di HP saat QR dipindai.',
      btnUploadPhoto: 'Unggah Foto',
      btnResetAvatar: 'Reset Foto',
      lblPhoto: 'Potret Biometrik',
      lblName: 'Nama Lengkap',
      lblRole: 'Jabatan / Peran',
      lblId: 'Nomor Identitas',
      lblOrigin: 'Asal / Domisili',
      lblPhone: 'Telepon / WA',
      lblEmail: 'Email',
      lblDob: 'Tanggal Lahir',
      lblBlood: 'Gol. Darah',
      lblExpiry: 'Berlaku Hingga',
      lblEmergency: 'Kontak Darurat',
      lblAddress: 'Alamat Domisili',
      lblUrl: 'Link / URL Tujuan QR Code',
      mod03: 'Lokasi & Zona Waktu Solar',
      lblCity: 'Kota Jangkar',
      lblScrubber: 'Penggeser Siang-Malam 24 Jam',
      btnLiveSync: 'Sinkron Langsung',
      mod04: 'Tanda Tangan Foil & Optik Kartu',
      lblSignature: 'Tanda Tangan Foil Pemegang',
      btnClearSig: 'Hapus',
      inkTagGold: 'TINTA FOIL EMAS',
      inkTagCyan: 'TINTA CYAN HOLO',
      inkTagChrome: 'TINTA FOIL PERAK',
      btnInkGold: 'Foil Emas',
      btnInkCyan: 'Cyan Holo',
      btnInkChrome: 'Perak',
      lblDepth: 'Kedalaman 3D',
      lblShimmer: 'Kilau Holo',
      camInteractive: 'Interaktif',
      camFlat: 'Scan Datar',
      btnGyro: 'Aktifkan Giro 3D',
      btnFlipFront: 'Balik Kartu',
      btnFlipBack: 'Sisi Depan',
      cardHeader: 'AEROPASS // IDENTITAS EKSEKUTIF',
      portraitVerified: 'VERIFIED',
      frontSigLabel: 'TANDA TANGAN',
      skyDaylight: 'SIANG',
      skyTwilight: 'SENJA',
      skyNight: 'MALAM',
      cardBadgeLive: 'LANGSUNG',
      cardBadgeScrub: 'SIMULASI',
      bioFullName: 'NAMA LENGKAP',
      bioRole: 'JABATAN / PERAN',
      bioIdNum: 'NOMOR ID',
      bioPhone: 'TELEPON / WA',
      bioEmail: 'EMAIL',
      bioOrigin: 'ASAL / DOMISILI',
      bioDob: 'TANGGAL LAHIR',
      bioBlood: 'GOL. DARAH',
      bioEmergency: 'KONTAK DARURAT',
      bioAddress: 'ALAMAT',
      bioExpiry: 'BERLAKU HINGGA',
      stageHint: 'GERAKKAN KURSOR UNTUK MIRING • [F] BALIK KARTU • [H] MODE PANGGUNG',
      qrScanUrl: 'PINDAI LINK',
      qrHintContact: 'Tautan chat WhatsApp • {bytes}/520 byte UTF-8 • V{version}-L',
      qrHintContactTrimmed: 'Tautan chat WhatsApp • {bytes}/520 byte UTF-8 • V{version}-L',
      qrHintPhone: 'Masukkan nomor WhatsApp dengan kode negara (8–15 digit) pada Telepon / WA.',
      qrHintUrl: 'Mode Tautan URL • {bytes}/520 byte UTF-8 • V{version}-L',
      qrHintLive: 'Tautan kartu 3D langsung • {bytes}/520 byte UTF-8 • V{version}-L',
      qrHintNeedsHosting: 'Pratinjau lokal: isi URL Dasar Berbagi publik HTTP(S) agar bisa dipindai perangkat lain.',
      qrEnlargeLabel: 'Perbesar QR untuk dipindai',
      qrDialogTitle: 'Pindai Kode QR',
      qrDialogHint: 'Gunakan QR besar ini dengan kecerahan layar tinggi; pastikan seluruh kode terlihat oleh kamera lain.',
      qrDialogClose: 'Tutup',
      qrHintOverflow: 'Payload melebihi batas 520 byte Versi 15-L; persingkat tautan atau detail berbagi.',
      qrHintInvalid: 'Periksa URL dasar berbagi atau tujuan; gunakan URL HTTP(S) yang valid.',
      qrHintEmpty: 'Link kosong — memakai bawaan https://mpyrahmad.my.id',
      backHeader: 'ENKLAVE AEROPASS // TANDA TANGAN KRIPTOGRAFI',
      backSigLabel: 'TANDA TANGAN RESMI PEMEGANG',
      chipTitle: 'ENKLAVE BIOMETRIK',
      backHashLabel: 'HASH ID SHA-256 LANGSUNG',
      backMrzLabel: 'ZONA BACA MESIN ICAO 9303',
      walletTitle: 'DOMPET IDENTITAS',
      btnNewId: 'ID Baru',
      btnDeleteId: 'Hapus',
      toastLinkCopied: 'Tautan verifikasi ID disalin ke papan klip.',
      toastCopyFailed: 'Tautan ID tidak dapat disalin. Salin dari bilah alamat browser.',
      toastVcfSaved: 'File kontak (.vcf) berhasil diunduh.',
      toastPngSaved: 'Gambar PNG 4K (3840×2415) berhasil diekspor.',
      toastPhotoUploaded: 'Foto potret biometrik diperbarui.',
      toastPhotoReset: 'Avatar biometrik bawaan dipulihkan.',
      toastPhotoError: 'Foto tidak dapat dibaca. Pilih file gambar yang valid.',
      toastSigCleared: 'Papan tanda tangan dikosongkan.',
      toastWalletAdded: 'Kartu identitas baru ditambahkan ke dompet.',
      toastWalletLimit: 'Batas Dompet Identitas tercapai (maks 4 kartu).',
      toastWalletDeleted: 'Kartu aktif dihapus dari Dompet Identitas.',
      toastWalletMin: 'Minimal 1 kartu identitas harus tersimpan.',
      toastIdGenerationError: 'ID unik tidak dapat dibuat. Silakan coba lagi.',
      toastGyroOn: 'Sensor kemiringan giroskop diaktifkan.',
      toastGyroUnsupported: 'Giroskop hanya tersedia di perangkat sentuh seluler.',
      defaultNewLabel: 'ID Kustom'
    },
    jp: {
      pageTitle: 'AeroPass Studio — グローバルデジタルIDカード',
      statusActive: '稼働中',
      stageEnter: 'ステージ表示',
      stageExit: '通常表示',
      copyLink: 'IDリンクコピー',
      saveVcf: '連絡先保存 (.vcf)',
      exportPngFront: '表面 4K出力',
      exportPngBack: '裏面 4K出力',
      mod01: 'カード素材仕上げ',
      matTitanium: 'ブラッシュチタン',
      matObsidian: '黒曜石・シャンパン金',
      matPrism: 'スモークグラス',
      cardColor: 'カードカラー',
      pickColor: '色を選択',
      resetColor: '標準',
      colorAuto: '自動',
      mod02: '所有者ID詳細',
      sideTabFront: '表面',
      sideTabBack: '裏面',
      labelQrMode: 'QRコードモード',
      qrModeLive: 'ライブ3Dカード',
      qrModeContact: 'WhatsAppチャット',
      qrModeUrl: 'URLリンク',
      labelShareBase: '共有ベースURL（任意）',
      labelPhotoUrl: '共有ポートレートURL / ファイル',
      photoShareHint: 'GitHub Pagesでindex.htmlと同じ場所にfoto.jpgを置くと、QRを読み取ったスマートフォンにも写真が表示されます。',
      btnUploadPhoto: '写真アップロード',
      btnResetAvatar: 'アバター初期化',
      lblPhoto: '生体認証ポートレート',
      lblName: '氏名',
      lblRole: '役職・肩書き',
      lblId: 'ID番号',
      lblOrigin: '発行拠点',
      lblPhone: '電話番号 / WA',
      lblEmail: 'メール',
      lblDob: '生年月日',
      lblBlood: '血液型',
      lblExpiry: '有効期限',
      lblEmergency: '緊急連絡先',
      lblAddress: '居住住所',
      lblUrl: 'QRリンクURL',
      mod03: '現在地・太陽光タイムゾーン',
      lblCity: '基準都市',
      lblScrubber: '24時間太陽光スクラバー',
      btnLiveSync: '現在時刻同期',
      mod04: '箔押し署名・光学設定',
      lblSignature: '所有者箔押し署名',
      btnClearSig: '消去',
      inkTagGold: 'ゴールド箔インク',
      inkTagCyan: 'ホロシアンインク',
      inkTagChrome: 'シルバー箔インク',
      btnInkGold: 'ゴールド箔',
      btnInkCyan: 'ホロシアン',
      btnInkChrome: 'シルバー',
      lblDepth: '3D深度',
      lblShimmer: 'ホロ輝き',
      camInteractive: 'インタラクティブ',
      camFlat: 'スキャン平面',
      btnGyro: 'ジャイロ3D有効',
      btnFlipFront: 'カード反転',
      btnFlipBack: '表面へ戻る',
      cardHeader: 'AEROPASS // エグゼクティブID',
      portraitVerified: '認証済',
      frontSigLabel: '署名',
      skyDaylight: '昼間',
      skyTwilight: '薄明',
      skyNight: '夜間',
      cardBadgeLive: 'ライブ',
      cardBadgeScrub: '時刻調整',
      bioFullName: '氏名',
      bioRole: '役職・肩書き',
      bioIdNum: 'ID番号',
      bioPhone: '電話番号 / WA',
      bioEmail: 'メール',
      bioOrigin: '発行拠点',
      bioDob: '生年月日',
      bioBlood: '血液型',
      bioEmergency: '緊急連絡先',
      bioAddress: '住所',
      bioExpiry: '有効期限',
      stageHint: 'ポインターで傾き操作 • [F] カード反転 • [H] ステージ表示',
      qrScanUrl: 'リンク読取',
      qrHintContact: 'WhatsAppチャットリンク • {bytes}/520 UTF-8バイト • V{version}-L',
      qrHintContactTrimmed: 'WhatsAppチャットリンク • {bytes}/520 UTF-8バイト • V{version}-L',
      qrHintPhone: '電話 / WA に国番号付きWhatsApp番号（8～15桁）を入力してください。',
      qrHintUrl: 'URLリンク • {bytes}/520 UTF-8バイト • V{version}-L',
      qrHintLive: 'ライブ3Dカードリンク • {bytes}/520 UTF-8バイト • V{version}-L',
      qrHintNeedsHosting: 'ローカルプレビューです。他の端末でスキャンするには公開HTTP(S)共有URLを設定してください。',
      qrEnlargeLabel: 'スキャン用にQRを拡大',
      qrDialogTitle: 'QRコードをスキャン',
      qrDialogHint: '画面の明るさを上げ、QR全体を別の端末のカメラに見せてください。',
      qrDialogClose: '閉じる',
      qrHintOverflow: 'ペイロードがバージョン15-Lの上限520バイトを超えています。リンクまたは共有情報を短くしてください。',
      qrHintInvalid: '共有ベースURLまたはリンク先を確認し、有効なHTTP(S) URLを入力してください。',
      qrHintEmpty: 'URL未入力 — https://mpyrahmad.my.id を使用',
      backHeader: 'AEROPASS エンクレーブ // 暗号署名',
      backSigLabel: '所有者公式署名',
      chipTitle: '生体認証エンクレーブ',
      backHashLabel: 'ライブ SHA-256 IDハッシュ',
      backMrzLabel: 'ICAO 9303 機械読取領域',
      walletTitle: 'IDウォレット',
      btnNewId: '新規ID',
      btnDeleteId: '削除',
      toastLinkCopied: 'ID検証リンクをコピーしました。',
      toastCopyFailed: 'IDリンクをコピーできませんでした。ブラウザーのアドレスバーからコピーしてください。',
      toastVcfSaved: '連絡先 (.vcf) をダウンロードしました。',
      toastPngSaved: '4K高解像度PNG (3840×2415) を出力しました。',
      toastPhotoUploaded: '顔写真を更新しました。',
      toastPhotoReset: '標準アバターに戻しました。',
      toastPhotoError: '写真を読み込めませんでした。有効な画像ファイルを選択してください。',
      toastSigCleared: '署名パッドを消去しました。',
      toastWalletAdded: '新しいIDカードをウォレットに追加しました。',
      toastWalletLimit: 'ウォレットの上限 (最大4枚) に達しました。',
      toastWalletDeleted: '選択中のIDカードを削除しました。',
      toastWalletMin: '最低1枚のIDカードが必要です。',
      toastIdGenerationError: '一意のIDを生成できませんでした。もう一度お試しください。',
      toastGyroOn: 'ジャイロセンサーが有効になりました。',
      toastGyroUnsupported: 'ジャイロはモバイル端末でご利用いただけます。',
      defaultNewLabel: 'カスタムID'
    }
  };

  // ============================================================================
  // 3. STATE MANAGEMENT & PRESET DECK
  // ============================================================================

  function cloneStrokes(strokes) {
    if (!Array.isArray(strokes)) return [];
    return strokes.map((s) => s.map((pt) => ({ x: Number(pt.x), y: Number(pt.y) })));
  }

  function createDefaultDeck() {
    return [
      {
        uid: 'id-card-01',
        label: 'Personal Global ID',
        name: 'Abd. Rahmad',
        role: 'Software Engineer & Architect',
        idNumber: '',
        origin: 'IDN • MAKASSAR',
        phone: '+62 811-4409-2030',
        email: 'rahmad@aeropass.studio',
        dob: '14 AUG 1998',
        bloodType: 'O+',
        expiry: '11 / 2030',
        emergency: '+62 812-4100-9988',
        address: 'Jl. Perintis Kemerdekaan KM.10, Makassar',
        url: 'https://mpyrahmad.my.id',
        qrMode: 'live',
        shareBase: '',
        material: 'obsidian',
        customColor: '',
        city: 'makassar',
        ink: 'gold',
        photoDataUrl: '',
        photoUrl: '',
        signatureStrokes: cloneStrokes(DEFAULT_SIGNATURE_STROKES)
      },
      {
        uid: 'id-card-02',
        label: 'Demo Day Speaker ID',
        name: 'Speaker #01 • Key Note',
        role: 'Principal Hardware Architect',
        idNumber: 'SPK-20260001088',
        origin: 'JPN • TOKYO',
        phone: '+81 90-8812-4020',
        email: 'speaker01@aeropass.studio',
        dob: '03 MAR 1992',
        bloodType: 'A+',
        expiry: '12 / 2026',
        emergency: '+81 3-5550-0192',
        address: 'Minato-ku Roppongi Hills 6-10-1, Tokyo',
        url: 'https://mpyrahmad.my.id',
        qrMode: 'live',
        shareBase: '',
        material: 'titanium',
        customColor: '',
        city: 'tokyo',
        ink: 'cyan',
        photoDataUrl: '',
        photoUrl: '',
        signatureStrokes: cloneStrokes(DEFAULT_SIGNATURE_STROKES)
      },
      {
        uid: 'id-card-03',
        label: 'University Student Pass',
        name: 'Arif Pratama',
        role: 'Informatics Engineering • Batch 2025',
        idNumber: 'STU-20250410992',
        origin: 'GBR • LONDON',
        phone: '+44 7700 900412',
        email: 'arif.pratama@aeropass.studio',
        dob: '21 NOV 2003',
        bloodType: 'B+',
        expiry: '09 / 2029',
        emergency: '+44 20 7946 0821',
        address: '18 Bloomsbury Square, London WC1A',
        url: 'https://mpyrahmad.my.id',
        qrMode: 'live',
        shareBase: '',
        material: 'prism',
        customColor: '',
        city: 'london',
        ink: 'chrome',
        photoDataUrl: '',
        photoUrl: '',
        signatureStrokes: cloneStrokes(DEFAULT_SIGNATURE_STROKES)
      }
    ];
  }

  const state = {
    lang: 'en',
    deck: [],
    activeIndex: 0,
    isSharedView: false,
    isLiveSync: true,
    scrubMinutes: 0,
    isFlipped: false,
    camPreset: 'interactive',
    stageMode: false,
    depth: 13,
    shimmer: 75,
    gyroEnabled: false,
    // Interactive 3D tilt physics
    pointerNormX: 0,
    pointerNormY: 0,
    gyroNormX: 0,
    gyroNormY: 0,
    currentRotX: 0,
    currentRotY: 0,
    targetRotX: 0,
    targetRotY: 0,
    lastQrMatrix: null,
    lastShaHex: '',
    lastMrz1: '',
    lastMrz2: '',
    isDrawingSig: false,
    currentStroke: null,
    avatarCache: new Map(),
    toastTimer: null,
    identityGenerationFailed: false
  };

  function activeCard() {
    return state.deck[state.activeIndex] || state.deck[0];
  }

  const GENERATED_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  function generateUniqueIdentityNumber() {
    if (!window.crypto || typeof window.crypto.getRandomValues !== 'function') return '';

    const existingIds = new Set(state.deck.map((card) => card.idNumber.toUpperCase()));
    const randomBytes = new Uint8Array(8);

    for (let attempt = 0; attempt < 32; attempt += 1) {
      window.crypto.getRandomValues(randomBytes);
      const suffix = Array.from(randomBytes, (value) => GENERATED_ID_ALPHABET[value & 31]).join('');
      if (/[A-Z]/.test(suffix) && /\d/.test(suffix)) {
        const candidate = `AP-${suffix}`;
        if (!existingIds.has(candidate)) return candidate;
      }
    }

    return '';
  }

  function migrateIdentityNumbers() {
    let changed = false;
    let failed = false;

    state.deck.forEach((card) => {
      if (card.idNumber.trim() && !/^IDN-\d{11}$/i.test(card.idNumber)) return;

      card.idNumber = '';
      const generatedId = generateUniqueIdentityNumber();
      if (generatedId) {
        card.idNumber = generatedId;
      } else {
        failed = true;
      }
      changed = true;
    });

    if (changed) saveDeckToStorage();
    return failed;
  }

  function sanitizeCard(raw, idx) {
    const def = createDefaultDeck()[0];
    return {
      uid: typeof raw?.uid === 'string' && raw.uid ? raw.uid : `id-card-${Date.now()}-${idx}`,
      label: typeof raw?.label === 'string' ? raw.label : `ID Card 0${idx + 1}`,
      name: typeof raw?.name === 'string' ? raw.name : def.name,
      role: typeof raw?.role === 'string' ? raw.role : '',
      idNumber: typeof raw?.idNumber === 'string' ? raw.idNumber.trim() : '',
      origin: typeof raw?.origin === 'string' ? raw.origin : '',
      phone: typeof raw?.phone === 'string' ? raw.phone : def.phone,
      email: typeof raw?.email === 'string' ? raw.email : def.email,
      dob: typeof raw?.dob === 'string' ? raw.dob : def.dob,
      bloodType: typeof raw?.bloodType === 'string' ? raw.bloodType : def.bloodType,
      expiry: typeof raw?.expiry === 'string' ? raw.expiry : '',
      emergency: typeof raw?.emergency === 'string' ? raw.emergency : def.emergency,
      address: typeof raw?.address === 'string' ? raw.address : def.address,
      url: typeof raw?.url === 'string' ? raw.url : def.url,
      qrMode: ['live', 'contact', 'url'].includes(raw?.qrMode) ? raw.qrMode : 'live',
      shareBase: typeof raw?.shareBase === 'string' ? raw.shareBase : '',
      material: MATERIAL_THEMES[raw?.material] ? raw.material : 'obsidian',
      customColor: normalizeHexColor(raw?.customColor),
      city: CITY_CONFIG[raw?.city] ? raw.city : 'makassar',
      ink: INK_PALETTES[raw?.ink] ? raw.ink : 'gold',
      photoDataUrl: typeof raw?.photoDataUrl === 'string' ? raw.photoDataUrl : '',
      photoUrl: typeof raw?.photoUrl === 'string' ? raw.photoUrl : '',
      signatureStrokes: Array.isArray(raw?.signatureStrokes)
        ? cloneStrokes(raw.signatureStrokes)
        : cloneStrokes(DEFAULT_SIGNATURE_STROKES)
    };
  }

  function saveDeckToStorage() {
    try {
      const payload = {
        lang: state.lang,
        activeIndex: state.activeIndex,
        depth: state.depth,
        shimmer: state.shimmer,
        deck: state.deck
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_err) {
      // Ignore quota errors cleanly
    }
  }

  function loadInitialState() {
    // Check shared URL link parameters (?p= or #p=) first
    let sharedParam = '';
    try {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.has('p')) {
        sharedParam = urlParams.get('p') || '';
      } else if (window.location.hash.startsWith('#p=')) {
        sharedParam = window.location.hash.slice(3);
      }
    } catch (_e) {
      sharedParam = '';
    }

    let restoredFromStorage = false;
    let sharedCardLoaded = false;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.deck) && parsed.deck.length > 0) {
          state.deck = parsed.deck.slice(0, MAX_WALLET_CARDS).map(sanitizeCard);
          state.activeIndex = Math.min(Math.max(0, Number(parsed.activeIndex) || 0), state.deck.length - 1);
          if (I18N[parsed.lang]) state.lang = parsed.lang;
          if (typeof parsed.depth === 'number') state.depth = Math.min(24, Math.max(0, parsed.depth));
          if (typeof parsed.shimmer === 'number') state.shimmer = Math.min(100, Math.max(0, parsed.shimmer));
          restoredFromStorage = true;
        }
      }
    } catch (_e) {
      restoredFromStorage = false;
    }

    if (!restoredFromStorage) {
      state.deck = createDefaultDeck();
      state.activeIndex = 0;
    }

    if (sharedParam) {
      try {
        const shared = decodeSharedPayload(sharedParam);
        if (shared && typeof shared.n === 'string') {
          sharedCardLoaded = true;
          const card = activeCard();
          if (typeof shared.n === 'string') card.name = shared.n;
          if (typeof shared.r === 'string') card.role = shared.r;
          if (typeof shared.i === 'string') card.idNumber = shared.i;
          if (typeof shared.o === 'string') card.origin = shared.o;
          if (typeof shared.ph === 'string') card.phone = shared.ph;
          if (typeof shared.em === 'string') card.email = shared.em;
          if (typeof shared.db === 'string') card.dob = shared.db;
          if (typeof shared.bl === 'string') card.bloodType = shared.bl;
          if (typeof shared.eg === 'string') card.emergency = shared.eg;
          if (typeof shared.ad === 'string') card.address = shared.ad;
          if (typeof shared.e === 'string') card.expiry = shared.e;
          if (typeof shared.u === 'string') card.url = shared.u;
          if (typeof shared.sb === 'string') card.shareBase = shared.sb;
          if (typeof shared.p === 'string') card.photoUrl = shared.p;
          if (shared.qm === 'live' || shared.qm === 'url' || shared.qm === 'contact') card.qrMode = shared.qm;
          if (MATERIAL_THEMES[shared.m]) card.material = shared.m;
          if (typeof shared.col === 'string') card.customColor = normalizeHexColor(shared.col);
          if (CITY_CONFIG[shared.c]) card.city = shared.c;
          if (INK_PALETTES[shared.k]) card.ink = shared.k;
          card.label = card.name ? card.name.slice(0, 22) : 'Shared ID';
        }
      } catch (_e) {
        // Ignore invalid shared links
      }
    }

    state.isSharedView = sharedCardLoaded;
    state.identityGenerationFailed = migrateIdentityNumbers();
  }

  function encodeSharedPayload(card) {
    const compact = [
      card.name, card.role, card.idNumber, card.origin, card.phone, card.email,
      card.dob, card.bloodType, card.emergency, card.address, card.expiry, card.url,
      card.qrMode, card.material, card.customColor, card.city, card.ink, card.photoUrl
    ];
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 1) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeSharedPayload(token) {
    const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64 + '==='.slice((b64.length + 3) % 4);
    const bin = atob(pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const decoded = JSON.parse(json);
    if (!Array.isArray(decoded)) return decoded;
    const [n, r, i, o, ph, em, db, bl, eg, ad, e, u, qm, m, col, c, k, p, sb] = decoded;
    return { n, r, i, o, ph, em, db, bl, eg, ad, e, u, qm, m, col, c, k, p, sb };
  }

  // ============================================================================
  // 4. DOM ELEMENT REFERENCES
  // ============================================================================

  const el = {
    langButtons: Array.from(document.querySelectorAll('#lang-switcher .lang-btn')),
    btnStageMode: document.getElementById('btn-stage-mode'),
    stageModeLabel: document.getElementById('stage-mode-label'),
    btnCopyLink: document.getElementById('btn-copy-link'),
    btnExportVcf: document.getElementById('btn-export-vcf'),
    btnExportPng: document.getElementById('btn-export-png'),
    toast: document.getElementById('toast-notification'),

    materialButtons: Array.from(document.querySelectorAll('.material-btn')),
    inputCardColor: document.getElementById('input-card-color'),
    colorPickerPill: document.querySelector('.color-picker-pill'),
    colorPickerPreview: document.getElementById('color-picker-preview'),
    valCardColor: document.getElementById('val-card-color'),
    btnResetColor: document.getElementById('btn-reset-color'),
    colorPresetDots: Array.from(document.querySelectorAll('.color-preset-dot')),
    inputPhoto: document.getElementById('input-photo'),
    inputPhotoUrl: document.getElementById('input-photo-url'),
    btnUploadPhoto: document.getElementById('btn-upload-photo'),
    btnResetAvatar: document.getElementById('btn-reset-avatar'),
    tabBtnFront: document.getElementById('tab-btn-front'),
    tabBtnBack: document.getElementById('tab-btn-back'),
    tabPanelFront: document.getElementById('tab-panel-front'),
    tabPanelBack: document.getElementById('tab-panel-back'),

    inputName: document.getElementById('input-name'),
    inputRole: document.getElementById('input-role'),
    inputId: document.getElementById('input-id'),
    inputOrigin: document.getElementById('input-origin'),
    inputPhone: document.getElementById('input-phone'),
    inputEmail: document.getElementById('input-email'),
    inputDob: document.getElementById('input-dob'),
    inputBlood: document.getElementById('input-blood'),
    inputExpiry: document.getElementById('input-expiry'),
    inputEmergency: document.getElementById('input-emergency'),
    inputAddress: document.getElementById('input-address'),
    qrModeButtons: Array.from(document.querySelectorAll('.qr-mode-btn')),
    qrShareBaseFieldWrap: document.getElementById('qr-share-base-field-wrap'),
    inputShareBase: document.getElementById('input-share-base'),
    qrUrlFieldWrap: document.getElementById('qr-url-field-wrap'),
    inputUrl: document.getElementById('input-url'),
    qrPayloadHint: document.getElementById('qr-payload-hint'),
    btnEnlargeQr: document.getElementById('btn-enlarge-qr'),
    qrPanel: document.getElementById('qr-panel'),
    qrDialog: document.getElementById('qr-enlarge-dialog'),
    qrEnlargeCanvas: document.getElementById('qr-enlarge-canvas'),
    btnCloseQr: document.getElementById('btn-close-qr'),

    selectCity: document.getElementById('select-city'),
    displayScrubberTime: document.getElementById('display-scrubber-time'),
    sliderTime: document.getElementById('slider-time'),
    btnLiveSync: document.getElementById('btn-live-sync'),

    signaturePad: document.getElementById('signature-pad'),
    inkButtons: Array.from(document.querySelectorAll('.ink-btn')),
    btnClearSignature: document.getElementById('btn-clear-signature'),
    sliderDepth: document.getElementById('slider-depth'),
    valDepth: document.getElementById('val-depth'),
    sliderShimmer: document.getElementById('slider-shimmer'),
    valShimmer: document.getElementById('val-shimmer'),

    hudAngles: document.getElementById('hud-angles'),
    btnGyro: document.getElementById('btn-gyro'),
    camPresetButtons: Array.from(document.querySelectorAll('.cam-preset-btn')),
    btnFlipCard: document.getElementById('btn-flip-card'),
    flipCardLabel: document.getElementById('flip-card-label'),

    perspectiveShell: document.querySelector('.card-perspective-shell'),
    cardTiltWrapper: document.getElementById('card-tilt-wrapper'),
    cardFlipper: document.getElementById('card-flipper'),
    card3d: document.getElementById('card-3d'),
    cardBack: document.getElementById('card-back'),
    cardGlare: document.getElementById('card-glare'),

    cardStatusBadge: document.getElementById('card-status-badge'),
    cardPortraitImg: document.getElementById('card-portrait-img'),
    cardCountryCode: document.getElementById('card-country-code'),
    cardFrontSignature: document.getElementById('card-front-signature'),
    cardDisplayName: document.getElementById('card-display-name'),
    cardDisplayRole: document.getElementById('card-display-role'),
    cardDisplayId: document.getElementById('card-display-id'),
    cardDisplayPhone: document.getElementById('card-display-phone'),
    cardDisplayEmail: document.getElementById('card-display-email'),
    cardDisplayOrigin: document.getElementById('card-display-origin'),
    cardDisplayExpiry: document.getElementById('card-display-expiry'),
    cardBackDob: document.getElementById('card-back-dob'),
    cardBackBlood: document.getElementById('card-back-blood'),
    cardBackEmergency: document.getElementById('card-back-emergency'),
    cardBackAddress: document.getElementById('card-back-address'),
    cardTzLabel: document.getElementById('card-tz-label'),
    cardLocalTime: document.getElementById('card-local-time'),
    solarMapCanvas: document.getElementById('solar-map-canvas'),
    qrCanvas: document.getElementById('qr-canvas'),

    backInkTag: document.getElementById('back-ink-tag'),
    cardBackSignature: document.getElementById('card-back-signature'),
    backOwnerMeta: document.getElementById('back-owner-meta'),
    backIdMeta: document.getElementById('back-id-meta'),
    cardShaHash: document.getElementById('card-sha-hash'),
    cardMrzBox: document.getElementById('card-mrz-box'),
    mrzLine1: document.getElementById('mrz-line-1'),
    mrzLine2: document.getElementById('mrz-line-2'),

    walletDeckBar: document.getElementById('wallet-deck-bar'),
    walletCardsList: document.getElementById('wallet-cards-list'),
    btnWalletAdd: document.getElementById('btn-wallet-add'),
    btnWalletDelete: document.getElementById('btn-wallet-delete')
  };

  // ============================================================================
  // 5. QR AUTO GENERATOR (ISO/IEC 18004, VERSIONS 5-15, LEVEL L)
  // ============================================================================

  const QR_SPECS_L = [
    { v: 5, size: 37, maxBytes: 106, countBits: 8, align: [6, 30], blocks: [[1, 108, 26]], rem: 7, verInfo: 0 },
    { v: 6, size: 41, maxBytes: 134, countBits: 8, align: [6, 34], blocks: [[2, 68, 18]], rem: 7, verInfo: 0 },
    { v: 7, size: 45, maxBytes: 154, countBits: 8, align: [6, 22, 38], blocks: [[2, 78, 20]], rem: 0, verInfo: 0x07C94 },
    { v: 8, size: 49, maxBytes: 192, countBits: 8, align: [6, 24, 42], blocks: [[2, 97, 24]], rem: 0, verInfo: 0x085BC },
    { v: 9, size: 53, maxBytes: 230, countBits: 8, align: [6, 26, 46], blocks: [[2, 116, 30]], rem: 0, verInfo: 0x09A99 },
    { v: 10, size: 57, maxBytes: 271, countBits: 16, align: [6, 28, 50], blocks: [[2, 68, 18], [2, 69, 18]], rem: 0, verInfo: 0x0A4D3 },
    { v: 11, size: 61, maxBytes: 321, countBits: 16, align: [6, 30, 54], blocks: [[4, 81, 20]], rem: 0, verInfo: 0x0BBF6 },
    { v: 12, size: 65, maxBytes: 367, countBits: 16, align: [6, 32, 58], blocks: [[2, 92, 24], [2, 93, 24]], rem: 0, verInfo: 0x0C762 },
    { v: 13, size: 69, maxBytes: 425, countBits: 16, align: [6, 34, 62], blocks: [[4, 107, 26]], rem: 0, verInfo: 0x0D847 },
    { v: 14, size: 73, maxBytes: 458, countBits: 16, align: [6, 26, 46, 66], blocks: [[3, 115, 30], [1, 116, 30]], rem: 3, verInfo: 0x0E60D },
    { v: 15, size: 77, maxBytes: 520, countBits: 16, align: [6, 26, 48, 70], blocks: [[5, 87, 22], [1, 88, 22]], rem: 3, verInfo: 0x0F928 }
  ];

  const QR_AUTO = (() => {
    const GF_EXP = new Uint8Array(512);
    const GF_LOG = new Uint8Array(256);
    {
      let x = 1;
      for (let i = 0; i < 255; i += 1) {
        GF_EXP[i] = x;
        GF_LOG[x] = i;
        x <<= 1;
        if (x & 0x100) x ^= 0x11D;
      }
      for (let i = 255; i < GF_EXP.length; i += 1) GF_EXP[i] = GF_EXP[i - 255];
    }

    const gfMul = (a, b) => a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
    const generatorCache = new Map();

    function generatorPolynomial(degree) {
      if (generatorCache.has(degree)) return generatorCache.get(degree);
      let polynomial = new Uint8Array([1]);
      for (let i = 0; i < degree; i += 1) {
        const next = new Uint8Array(polynomial.length + 1);
        for (let j = 0; j < polynomial.length; j += 1) {
          next[j] ^= polynomial[j];
          next[j + 1] ^= gfMul(polynomial[j], GF_EXP[i]);
        }
        polynomial = next;
      }
      generatorCache.set(degree, polynomial);
      return polynomial;
    }

    function reedSolomonRemainder(data, degree) {
      const generator = generatorPolynomial(degree);
      const remainder = new Uint8Array(data.length + degree);
      remainder.set(data);
      for (let i = 0; i < data.length; i += 1) {
        const factor = remainder[i];
        if (factor === 0) continue;
        for (let j = 0; j < generator.length; j += 1) {
          remainder[i + j] ^= gfMul(generator[j], factor);
        }
      }
      return remainder.slice(data.length);
    }

    function encodeDataCodewords(payload, spec) {
      const dataCount = spec.blocks.reduce((sum, [count, dataLength]) => sum + count * dataLength, 0);
      const bits = [];
      const pushBits = (value, width) => {
        for (let bit = width - 1; bit >= 0; bit -= 1) bits.push((value >>> bit) & 1);
      };

      pushBits(0b0100, 4);
      pushBits(payload.length, spec.countBits);
      for (const byte of payload) pushBits(byte, 8);

      const capacityBits = dataCount * 8;
      for (let i = 0, count = Math.min(4, capacityBits - bits.length); i < count; i += 1) bits.push(0);
      while (bits.length % 8 !== 0) bits.push(0);

      const data = new Uint8Array(dataCount);
      for (let i = 0; i < bits.length; i += 8) {
        let value = 0;
        for (let bit = 0; bit < 8; bit += 1) value = (value << 1) | bits[i + bit];
        data[i / 8] = value;
      }

      let offset = bits.length / 8;
      for (let pad = 0; offset < data.length; pad += 1) data[offset++] = pad % 2 === 0 ? 0xEC : 0x11;

      const dataBlocks = [];
      const eccBlocks = [];
      offset = 0;
      for (const [count, dataLength, eccLength] of spec.blocks) {
        for (let block = 0; block < count; block += 1) {
          const blockData = data.slice(offset, offset + dataLength);
          offset += dataLength;
          dataBlocks.push(blockData);
          eccBlocks.push(reedSolomonRemainder(blockData, eccLength));
        }
      }

      const codewords = [];
      const maxDataLength = Math.max(...dataBlocks.map((block) => block.length));
      const maxEccLength = Math.max(...eccBlocks.map((block) => block.length));
      for (let i = 0; i < maxDataLength; i += 1) {
        for (const block of dataBlocks) if (i < block.length) codewords.push(block[i]);
      }
      for (let i = 0; i < maxEccLength; i += 1) {
        for (const block of eccBlocks) if (i < block.length) codewords.push(block[i]);
      }
      return codewords;
    }

    function generateMatrix(payloadText, spec) {
      const size = spec.size;
      const modules = Array.from({ length: size }, () => new Uint8Array(size));
      const reserved = Array.from({ length: size }, () => new Uint8Array(size));
      const setMod = (row, col, value, lock = true) => {
        if (row < 0 || row >= size || col < 0 || col >= size) return;
        modules[row][col] = value ? 1 : 0;
        if (lock) reserved[row][col] = 1;
      };

      const drawFinder = (top, left) => {
        for (let dy = -1; dy <= 7; dy += 1) {
          for (let dx = -1; dx <= 7; dx += 1) {
            const row = top + dy;
            const col = left + dx;
            if (row < 0 || row >= size || col < 0 || col >= size) continue;
            const dark = dy >= 0 && dy <= 6 && dx >= 0 && dx <= 6 &&
              (dy === 0 || dy === 6 || dx === 0 || dx === 6 ||
                (dy >= 2 && dy <= 4 && dx >= 2 && dx <= 4));
            setMod(row, col, dark ? 1 : 0);
          }
        }
      };

      drawFinder(0, 0);
      drawFinder(0, size - 7);
      drawFinder(size - 7, 0);

      for (const row of spec.align) {
        for (const col of spec.align) {
          if (reserved[row][col]) continue;
          for (let dy = -2; dy <= 2; dy += 1) {
            for (let dx = -2; dx <= 2; dx += 1) {
              const dark = Math.max(Math.abs(dx), Math.abs(dy)) !== 1;
              setMod(row + dy, col + dx, dark ? 1 : 0);
            }
          }
        }
      }

      for (let i = 8; i <= size - 9; i += 1) {
        const dark = i % 2 === 0 ? 1 : 0;
        if (!reserved[6][i]) setMod(6, i, dark);
        if (!reserved[i][6]) setMod(i, 6, dark);
      }

      setMod(4 * spec.v + 9, 8, 1);
      for (let i = 0; i < 15; i += 1) {
        const bit = (0x77C4 >>> i) & 1;
        if (i < 6) setMod(i, 8, bit);
        else if (i < 8) setMod(i + 1, 8, bit);
        else if (i === 8) setMod(8, 7, bit);
        else setMod(8, 14 - i, bit);
        if (i < 8) setMod(8, size - 1 - i, bit);
        else setMod(size - 15 + i, 8, bit);
      }

      if (spec.verInfo) {
        for (let i = 0; i < 18; i += 1) {
          const bit = (spec.verInfo >>> i) & 1;
          const row = Math.floor(i / 3);
          const col = size - 11 + (i % 3);
          setMod(row, col, bit);
          setMod(col, row, bit);
        }
      }

      const data = encodeDataCodewords(QR_UTF8_ENCODER.encode(payloadText), spec);
      const stream = [];
      for (const byte of data) {
        for (let bit = 7; bit >= 0; bit -= 1) stream.push((byte >>> bit) & 1);
      }
      while (stream.length < data.length * 8 + spec.rem) stream.push(0);

      let bitIndex = 0;
      let upward = true;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col -= 1;
        for (let step = 0; step < size; step += 1) {
          const row = upward ? size - 1 - step : step;
          for (let offset = 0; offset < 2; offset += 1) {
            const currentCol = col - offset;
            if (reserved[row][currentCol]) continue;
            let bit = bitIndex < stream.length ? stream[bitIndex++] : 0;
            if ((row + currentCol) % 2 === 0) bit ^= 1;
            modules[row][currentCol] = bit;
          }
        }
        upward = !upward;
      }
      return modules;
    }

    function generate(payloadText) {
      const payload = QR_UTF8_ENCODER.encode(payloadText);
      const spec = QR_SPECS_L.find((entry) => payload.length <= entry.maxBytes);
      if (!spec) throw new RangeError('QR payload exceeds 520 UTF-8 bytes (Version 15-L).');
      return { version: spec.v, matrix: generateMatrix(payloadText, spec), byteCount: payload.length };
    }

    return { generate, specs: QR_SPECS_L };
  })();

  const QR_UTF8_ENCODER = new TextEncoder();

  function getWhatsAppNumberDigits(value) {
    const digits = String(value || '').replace(/\D/g, '');
    return /^[1-9]\d{7,14}$/.test(digits) ? digits : '';
  }

  function buildShareUrl(card) {
    const rawBase = (card.shareBase || '').trim();
    if (!rawBase && !['http:', 'https:'].includes(window.location.protocol)) {
      throw new TypeError('A public HTTP(S) Share Base URL is required when the app is opened locally.');
    }
    const base = new URL(rawBase || window.location.href, window.location.href);
    if (base.protocol !== 'https:' && base.protocol !== 'http:') {
      throw new TypeError('Share base must use HTTP or HTTPS.');
    }
    base.search = '';
    base.hash = '';
    const token = encodeSharedPayload(card);
    base.searchParams.set('p', token);
    return base.href;
  }

  function resolvePortraitUrl(card) {
    const raw = (card.photoUrl || '').trim();
    if (!raw) return '';
    const url = new URL(raw, card.shareBase || window.location.href);
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new TypeError('Shared portrait must use an HTTP or HTTPS URL.');
    }
    return url.href;
  }

  // Three QR modes: shareable live identity URL, WhatsApp chat, or a destination URL.
  function buildQrPayloadDetails(card) {
    const mode = ['live', 'url'].includes(card?.qrMode) ? card.qrMode : 'contact';
    if (mode === 'live') {
      const payload = buildShareUrl(card);
      return { mode, payload, byteCount: QR_UTF8_ENCODER.encode(payload).length };
    }
    if (mode === 'url') {
      const cleaned = (card?.url || '').trim();
      const isEmptyUrl = cleaned.length === 0;
      const payload = cleaned || 'https://mpyrahmad.my.id';
      const parsed = new URL(payload, window.location.href);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new TypeError('QR destination must use HTTP or HTTPS.');
      }
      const normalizedPayload = parsed.href;
      return {
        mode: 'url',
        payload: normalizedPayload,
        byteCount: QR_UTF8_ENCODER.encode(normalizedPayload).length,
        isEmptyUrl
      };
    }

    const phoneDigits = getWhatsAppNumberDigits(card?.phone);
    if (!phoneDigits) {
      throw new TypeError('WhatsApp number must include its country code and contain 8–15 digits.');
    }
    const payload = `https://wa.me/${phoneDigits}`;

    return {
      mode: 'contact',
      payload,
      byteCount: QR_UTF8_ENCODER.encode(payload).length
    };
  }

  function buildQrPayload(card) {
    return buildQrPayloadDetails(card).payload;
  }

  function drawQrOnCanvas(canvas, matrix, paddingRatio = 0.08) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    if (!matrix) return;
    const count = matrix.length;
    const quietModules = 4;
    const totalModules = count + quietModules * 2;
    const drawSize = Math.min(w, h) * (1 - paddingRatio * 0.25);
    const modPx = Math.floor(drawSize / totalModules) || 2;
    const qrPixelSize = totalModules * modPx;
    const offsetX = Math.floor((w - qrPixelSize) / 2);
    const offsetY = Math.floor((h - qrPixelSize) / 2);

    ctx.fillStyle = '#000000';
    for (let r = 0; r < count; r += 1) {
      const row = matrix[r];
      const py = offsetY + (r + quietModules) * modPx;
      let runStart = -1;
      for (let c = 0; c <= count; c += 1) {
        const dark = c < count && row[c] === 1;
        if (dark && runStart === -1) {
          runStart = c;
        } else if (!dark && runStart !== -1) {
          const px = offsetX + (runStart + quietModules) * modPx;
          ctx.fillRect(px, py, (c - runStart) * modPx, modPx);
          runStart = -1;
        }
      }
    }
  }

  // ============================================================================
  // 6. CRYPTOGRAPHIC ENCLAVE (SHA-256) & ICAO 9303 2-LINE 44-CHAR MRZ
  // ============================================================================

  function syncSha256Fallback(asciiText) {
    // Minimal RFC 6234 SHA-256 for insecure contexts lacking subtle.digest
    const bytes = new TextEncoder().encode(asciiText);
    const bitLen = bytes.length * 8;
    const padLen = ((56 - ((bytes.length + 1) % 64)) + 64) % 64;
    const buf = new Uint8Array(bytes.length + 1 + padLen + 8);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const view = new DataView(buf.buffer);
    view.setUint32(buf.length - 4, bitLen >>> 0, false);
    view.setUint32(buf.length - 8, Math.floor(bitLen / 0x100000000), false);

    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const W = new Uint32Array(64);
    const rotr = (n, x) => (x >>> n) | (x << (32 - n));

    for (let off = 0; off < buf.length; off += 64) {
      for (let i = 0; i < 16; i += 1) W[i] = view.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i += 1) {
        const s0 = rotr(7, W[i - 15]) ^ rotr(18, W[i - 15]) ^ (W[i - 15] >>> 3);
        const s1 = rotr(17, W[i - 2]) ^ rotr(19, W[i - 2]) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i += 1) {
        const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
        const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      H = H.map((v, i) => (v + [a, b, c, d, e, f, g, h][i]) >>> 0);
    }
    return H.map((v) => v.toString(16).padStart(8, '0')).join('').toUpperCase();
  }

  async function computeSha256Hex(card) {
    const cityInfo = CITY_CONFIG[card.city] || CITY_CONFIG.makassar;
    const raw = [
      card.name,
      card.role,
      card.idNumber,
      card.origin,
      card.phone,
      card.email,
      card.dob,
      card.bloodType,
      card.expiry,
      card.emergency,
      card.address,
      cityInfo.tz,
      card.url,
      card.material,
      card.customColor
    ].join('|');

    if (window.crypto && window.crypto.subtle && typeof window.crypto.subtle.digest === 'function') {
      try {
        const data = new TextEncoder().encode(raw);
        const digest = await window.crypto.subtle.digest('SHA-256', data);
        const arr = Array.from(new Uint8Array(digest));
        return arr.map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
      } catch (_e) {
        return syncSha256Fallback(raw);
      }
    }
    return syncSha256Fallback(raw);
  }

  function extractCountryCode(origin, cityKey) {
    const clean = (origin || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (clean.length >= 3) return clean.slice(0, 3);
    if (clean.length > 0) return clean.padEnd(3, '<');
    const cfg = CITY_CONFIG[cityKey];
    return cfg ? cfg.country : 'IDN';
  }

  function mrzSanitize(str) {
    return (str || '')
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Z0-9]+/g, '<')
      .replace(/^<+|<+$/g, '');
  }

  function mrzCheckDigit(str) {
    const weights = [7, 3, 1];
    let total = 0;
    for (let i = 0; i < str.length; i += 1) {
      const ch = str[i];
      let val = 0;
      if (ch >= '0' && ch <= '9') {
        val = ch.charCodeAt(0) - 48;
      } else if (ch >= 'A' && ch <= 'Z') {
        val = ch.charCodeAt(0) - 55; // A=10 .. Z=35
      }
      total += val * weights[i % 3];
    }
    return String(total % 10);
  }

  const MRZ_MONTHS = {
    JAN: '01', JANUARI: '01', JANUARY: '01',
    FEB: '02', FEBRUARI: '02', FEBRUARY: '02',
    MAR: '03', MARET: '03', MARCH: '03',
    APR: '04', APRIL: '04',
    MAY: '05', MEI: '05',
    JUN: '06', JUNI: '06', JUNE: '06',
    JUL: '07', JULI: '07', JULY: '07',
    AUG: '08', AGU: '08', AGT: '08', AGUSTUS: '08', AUGUST: '08',
    SEP: '09', SEPT: '09', SEPTEMBER: '09',
    OCT: '10', OKT: '10', OKTOBER: '10', OCTOBER: '10',
    NOV: '11', NOVEMBER: '11', NOP: '11',
    DEC: '12', DES: '12', DESEMBER: '12', DECEMBER: '12'
  };

  function formatMrzDate6(yearNum, monthNum, dayNum) {
    if (!Number.isInteger(yearNum) || !Number.isInteger(monthNum) || !Number.isInteger(dayNum)) return '<<<<<<';
    if (monthNum < 1 || monthNum > 12 || dayNum < 1 || dayNum > 31) return '<<<<<<';
    const yy = String(yearNum).slice(-2).padStart(2, '0');
    const mm = String(monthNum).padStart(2, '0');
    const dd = String(dayNum).padStart(2, '0');
    return `${yy}${mm}${dd}`;
  }

  function parseDobToMrz(dob) {
    const raw = (dob || '').trim().toUpperCase();
    if (!raw) return '<<<<<<';

    // ISO date: YYYY-MM-DD or YYYY/MM/DD
    const isoMatch = raw.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
    if (isoMatch) {
      return formatMrzDate6(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
    }

    // Numeric: DD/MM/YYYY or DD-MM-YYYY (with MM/DD fallback when day slot exceeds 12)
    const slashMatch = raw.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
    if (slashMatch) {
      let d = Number(slashMatch[1]);
      let m = Number(slashMatch[2]);
      const y = Number(slashMatch[3]);
      if (m > 12 && d >= 1 && d <= 12) {
        [m, d] = [d, m];
      }
      return formatMrzDate6(y, m, d);
    }

    // Textual: "14 AUG 1998", "14 AGU 1998", "AUG 14 1998", "AUG 14, 1998"
    const tokens = raw.replace(/[,]+/g, ' ').split(/\s+/).filter(Boolean);
    if (tokens.length >= 3) {
      const monthFromToken = (tok) => MRZ_MONTHS[tok] || MRZ_MONTHS[tok.slice(0, 3)] || '';
      const monMid = monthFromToken(tokens[1]);
      if (monMid && /^\d{1,2}$/.test(tokens[0]) && /^\d{2,4}$/.test(tokens[2])) {
        return formatMrzDate6(Number(tokens[2]), Number(monMid), Number(tokens[0]));
      }
      const monFirst = monthFromToken(tokens[0]);
      if (monFirst && /^\d{1,2}$/.test(tokens[1]) && /^\d{2,4}$/.test(tokens[2])) {
        return formatMrzDate6(Number(tokens[2]), Number(monFirst), Number(tokens[1]));
      }
    }

    return '<<<<<<';
  }

  function parseExpiryToMrz(expiry) {
    const nums = (expiry || '').match(/\d+/g) || [];
    if (nums.length >= 2) {
      const mm = nums[0].padStart(2, '0').slice(-2);
      const yy = nums[1].padStart(2, '0').slice(-2);
      return `${yy}${mm}01`;
    }
    if (nums.length === 1 && nums[0].length >= 4) {
      return `${nums[0].slice(-2)}0101`;
    }
    return '<<<<<<';
  }

  function buildMrzLines(card) {
    const country = extractCountryCode(card.origin, card.city).padEnd(3, '<').slice(0, 3);
    const words = (card.name || '')
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Z0-9\s]+/g, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    let nameSection = '';
    if (words.length >= 2) {
      const surname = words[words.length - 1];
      const given = words.slice(0, -1).join('<');
      nameSection = `${surname}<<${given}`;
    } else if (words.length === 1) {
      nameSection = words[0];
    } else {
      nameSection = 'UNSPECIFIED';
    }
    const line1 = (`ID${country}${nameSection}`).padEnd(44, '<').slice(0, 44);

    const idClean = mrzSanitize(card.idNumber);
    const docNum = idClean.slice(0, 9).padEnd(9, '<');
    const docChk = mrzCheckDigit(docNum);

    const dobLike = parseDobToMrz(card.dob);
    const dobChk = mrzCheckDigit(dobLike);
    const exp = parseExpiryToMrz(card.expiry);
    const expChk = mrzCheckDigit(exp);

    const tailSource = idClean.length > 9 ? idClean.slice(9) : mrzSanitize(card.role).slice(0, 14);
    const optionalField = tailSource.slice(0, 14).padEnd(14, '<');
    const optChk = mrzCheckDigit(optionalField);

    const compositeSrc = `${docNum}${docChk}${dobLike}${dobChk}${exp}${expChk}${optionalField}${optChk}`;
    const compositeChk = mrzCheckDigit(compositeSrc);

    const line2 = (`${docNum}${docChk}${country}${dobLike}${dobChk}X${exp}${expChk}${optionalField}${optChk}${compositeChk}`)
      .padEnd(44, '<')
      .slice(0, 44);

    return { line1, line2 };
  }

  // ============================================================================
  // 7. PROCEDURAL BIOMETRIC AVATAR DATAURL & PHOTO UPLOAD
  // ============================================================================

  function computeInitials(name) {
    const clean = (name || '').replace(/[^A-Za-z0-9\s]/g, ' ').trim();
    if (!clean) return 'AP';
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function renderDefaultAvatarDataUrl(name, material, customColor = '') {
    const initials = computeInitials(name);
    const normColor = normalizeHexColor(customColor);
    const key = `${material}:${normColor}:${initials}`;
    if (state.avatarCache.has(key)) {
      return state.avatarCache.get(key);
    }

    const theme = getEffectiveTheme(material, normColor);
    const c = document.createElement('canvas');
    // Render crisp 4K-grade 3:4 portrait silhouette (720x960 = 3x logical 240x320)
    c.width = 720;
    c.height = 960;
    const ctx = c.getContext('2d');
    ctx.scale(3, 3);

    // Deep studio gradient backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 240, 320);
    bgGrad.addColorStop(0, theme.bgTop);
    bgGrad.addColorStop(0.55, theme.bgMid);
    bgGrad.addColorStop(1, '#07090F');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 240, 320);

    // Subtle holographic radial halo behind silhouette
    const halo = ctx.createRadialGradient(120, 128, 12, 120, 128, 120);
    halo.addColorStop(0, `rgba(${theme.accentRgb}, 0.42)`);
    halo.addColorStop(0.55, `rgba(${theme.accentRgb}, 0.10)`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 240, 320);

    // Micro biometric calibration grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 24; x < 240; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 320);
      ctx.stroke();
    }
    for (let y = 24; y < 320; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(240, y);
      ctx.stroke();
    }

    // Shoulders silhouette
    const bodyGrad = ctx.createLinearGradient(40, 195, 200, 320);
    bodyGrad.addColorStop(0, 'rgba(226, 232, 240, 0.28)');
    bodyGrad.addColorStop(1, 'rgba(15, 23, 42, 0.85)');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(22, 320);
    ctx.bezierCurveTo(28, 222, 74, 204, 120, 204);
    ctx.bezierCurveTo(166, 204, 212, 222, 218, 320);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = `rgba(${theme.accentRgb}, 0.65)`;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Head silhouette
    const headGrad = ctx.createLinearGradient(85, 76, 155, 184);
    headGrad.addColorStop(0, 'rgba(241, 245, 249, 0.34)');
    headGrad.addColorStop(1, 'rgba(30, 41, 59, 0.82)');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(120, 130, 44, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(${theme.accentRgb}, 0.72)`;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Biometric reticle brackets
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 2;
    const bLen = 14;
    const corners = [
      [16, 16, 1, 1],
      [224, 16, -1, 1],
      [16, 304, 1, -1],
      [224, 304, -1, -1]
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * bLen, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * bLen);
      ctx.stroke();
    }

    // Subtle monogram stamp positioned bottom-left clear of the VERIFIED pill
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials, 72, 272);

    const dataUrl = c.toDataURL('image/png');
    state.avatarCache.set(key, dataUrl);
    return dataUrl;
  }

  function resizeAndReadPortrait(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('FileReader failed'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(String(reader.result));
        img.onload = () => {
          // Crop center to 4K-grade 3:4 (720x960) so live card & 4K PNG export stay crisp
          const targetW = 720;
          const targetH = 960;
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          const srcAspect = img.width / img.height;
          const dstAspect = targetW / targetH;
          let sx = 0;
          let sy = 0;
          let sw = img.width;
          let sh = img.height;

          if (srcAspect > dstAspect) {
            sw = img.height * dstAspect;
            sx = (img.width - sw) / 2;
          } else {
            sh = img.width / dstAspect;
            sy = (img.height - sh) / 2;
          }

          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
          resolve(canvas.toDataURL('image/jpeg', 0.94));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  // ============================================================================
  // 8. SOLAR TERMINATOR MAP & TIMEZONE ENGINE
  // ============================================================================

  function getActiveInstant() {
    if (state.isLiveSync) return new Date();
    const min = Number(el.sliderTime?.min ?? 0);
    const max = Number(el.sliderTime?.max ?? 1440);
    if (min < 0) {
      return new Date(Date.now() + state.scrubMinutes * 60 * 1000);
    }
    const base = new Date();
    const utcMidnight = Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), 0, 0, 0);
    const clamped = Math.max(0, Math.min(max, state.scrubMinutes));
    return new Date(utcMidnight + clamped * 60 * 1000);
  }

  function formatLocalClock(date, timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).formatToParts(date);
      const map = {};
      for (const p of parts) map[p.type] = p.value;
      return `${map.hour || '00'}:${map.minute || '00'}:${map.second || '00'}`;
    } catch (_e) {
      return date.toISOString().slice(11, 19);
    }
  }

  function formatUtcOffset(date, timeZone) {
    try {
      const fmt = new Intl.DateTimeFormat('en-US', {
        timeZone,
        timeZoneName: 'shortOffset'
      });
      const part = fmt.formatToParts(date).find((p) => p.type === 'timeZoneName');
      return part ? part.value.replace('GMT', 'UTC') : 'UTC';
    } catch (_e) {
      return 'UTC';
    }
  }

  function isDaylightAt(latDeg, lonDeg, instant) {
    const startOfYear = Date.UTC(instant.getUTCFullYear(), 0, 1);
    const dayOfYear = Math.floor((instant.getTime() - startOfYear) / 86400000) + 1;
    const declDeg = 23.44 * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81));
    const declRad = (declDeg * Math.PI) / 180;
    const latRad = (latDeg * Math.PI) / 180;

    const utcHours = instant.getUTCHours() + instant.getUTCMinutes() / 60 + instant.getUTCSeconds() / 3600;
    const subsolarLon = (12 - utcHours) * 15;
    const hourAngleRad = ((lonDeg - subsolarLon) * Math.PI) / 180;

    const sinElev =
      Math.sin(latRad) * Math.sin(declRad) +
      Math.cos(latRad) * Math.cos(declRad) * Math.cos(hourAngleRad);
    return sinElev;
  }

  function drawSolarMapOnCanvas(canvas, instant, cityInfo, _material, _customColor = '') {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Centered proportional equirectangular projection with high projector readability
    const mapH = h * 0.94;
    const mapW = Math.min(w * 0.92, mapH * 3.15);
    const offsetX = (w - mapW) / 2;
    const offsetY = (h - mapH) / 2;

    const cols = 72;
    const rows = 36;
    const cellW = mapW / cols;
    const cellH = mapH / rows;
    const dotRadius = Math.max(1.05, Math.min(cellW, cellH) * 0.42);

    // Atmospheric backdrop behind the projection frame
    const bgGrad = ctx.createLinearGradient(0, offsetY, 0, offsetY + mapH);
    bgGrad.addColorStop(0, 'rgba(6, 10, 18, 0.72)');
    bgGrad.addColorStop(0.5, 'rgba(13, 21, 38, 0.82)');
    bgGrad.addColorStop(1, 'rgba(6, 10, 18, 0.72)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(offsetX, offsetY, mapW, mapH);

    // Subtle ocean daylight wash & amber twilight terminator ribbon + high-contrast land dots
    for (let r = 0; r < rows; r += 1) {
      const lat = 90 - ((r + 0.5) / rows) * 180;
      const line = WORLD_MAP_72x36[r];
      for (let c = 0; c < cols; c += 1) {
        const lon = -180 + ((c + 0.5) / cols) * 360;
        const elev = isDaylightAt(lat, lon, instant);
        const cellX = offsetX + c * cellW;
        const cellY = offsetY + r * cellH;
        const cx = cellX + cellW * 0.5;
        const cy = cellY + cellH * 0.5;
        const isLand = line[c] === '#';

        if (!isLand) {
          if (elev > 0.06) {
            ctx.fillStyle = 'rgba(248, 250, 252, 0.045)';
            ctx.fillRect(cellX, cellY, cellW + 0.35, cellH + 0.35);
          } else if (elev > -0.08) {
            ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
            ctx.fillRect(cellX, cellY, cellW + 0.35, cellH + 0.35);
          }
          continue;
        }

        if (elev > 0.06) {
          ctx.fillStyle = '#F8FAFC';
        } else if (elev > -0.08) {
          ctx.fillStyle = '#F59E0B';
        } else {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.36)';
        }

        ctx.beginPath();
        ctx.arc(cx, cy, dotRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Thin cartographic graticule (tropics, equator, and prime meridians)
    ctx.save();
    const lwBase = Math.max(0.75, mapH / 160);
    ctx.lineWidth = lwBase;
    [-120, -60, 0, 60, 120].forEach((lonLine) => {
      const gx = offsetX + ((lonLine + 180) / 360) * mapW;
      ctx.strokeStyle = lonLine === 0 ? 'rgba(148, 163, 184, 0.22)' : 'rgba(148, 163, 184, 0.12)';
      ctx.beginPath();
      ctx.moveTo(gx, offsetY);
      ctx.lineTo(gx, offsetY + mapH);
      ctx.stroke();
    });
    [23.436, 0, -23.436].forEach((latLine) => {
      const gy = offsetY + ((90 - latLine) / 180) * mapH;
      ctx.strokeStyle = latLine === 0 ? 'rgba(148, 163, 184, 0.26)' : 'rgba(148, 163, 184, 0.13)';
      ctx.beginPath();
      ctx.moveTo(offsetX, gy);
      ctx.lineTo(offsetX + mapW, gy);
      ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.strokeRect(offsetX, offsetY, mapW, mapH);
    ctx.restore();

    // High-contrast gold halo + crisp white ring city beacon
    if (cityInfo) {
      const bx = offsetX + ((cityInfo.lon + 180) / 360) * mapW;
      const by = offsetY + ((90 - cityInfo.lat) / 180) * mapH;
      const haloRadius = Math.max(11, mapH * 0.19);

      const glow = ctx.createRadialGradient(bx, by, 1, bx, by, haloRadius);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.85)');
      glow.addColorStop(0.45, 'rgba(245, 158, 11, 0.34)');
      glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bx, by, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(1.5, mapH / 52);
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(3.2, dotRadius * 2.05), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(2.1, dotRadius * 1.25), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ============================================================================
  // 9. FOIL SIGNATURE PAD & METALLIC BACK CARD RENDERER
  // ============================================================================

  function renderSignaturePadCanvas() {
    const canvas = el.signaturePad;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const padScale = Math.max(1, w / 320);

    ctx.clearRect(0, 0, w, h);

    // Subtle drafting guide lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.lineWidth = Math.max(1, padScale);
    ctx.setLineDash([4 * padScale, 4 * padScale]);
    ctx.beginPath();
    ctx.moveTo(14 * padScale, h * 0.72);
    ctx.lineTo(w - 14 * padScale, h * 0.72);
    ctx.stroke();
    ctx.setLineDash([]);

    const card = activeCard();
    const ink = INK_PALETTES[card.ink] || INK_PALETTES.gold;
    drawStrokesSmooth(ctx, card.signatureStrokes, w, h, ink, 2.4 * padScale);
  }

  function renderFrontSignatureCanvas() {
    const canvas = el.cardFrontSignature;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const sigScale = Math.max(1, w / 116);
    ctx.clearRect(0, 0, w, h);

    const card = activeCard();
    const ink = INK_PALETTES[card.ink] || INK_PALETTES.gold;
    drawStrokesSmooth(ctx, card.signatureStrokes, w, h, ink, 1.8 * sigScale);
  }

  function renderBackSignatureCanvas() {
    const canvas = el.cardBackSignature;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const sigScale = Math.max(1, w / 260);
    ctx.clearRect(0, 0, w, h);

    const card = activeCard();
    const ink = INK_PALETTES[card.ink] || INK_PALETTES.gold;
    drawStrokesSmooth(ctx, card.signatureStrokes, w, h, ink, 2.6 * sigScale);
  }

  function drawStrokesSmooth(ctx, strokes, w, h, ink, lineWidth) {
    if (!strokes || strokes.length === 0) return;

    const grad = ctx.createLinearGradient(0, 0, w, h * 0.6);
    grad.addColorStop(0, ink.stops[0]);
    grad.addColorStop(0.35, ink.stops[1]);
    grad.addColorStop(0.7, ink.stops[2]);
    grad.addColorStop(1, ink.stops[3]);

    ctx.save();
    ctx.strokeStyle = grad;
    ctx.fillStyle = ink.stops[1];
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = ink.glow;
    ctx.shadowBlur = Math.max(7, lineWidth * 2.5);

    for (const stroke of strokes) {
      if (!stroke || stroke.length === 0) continue;
      if (stroke.length === 1) {
        ctx.beginPath();
        ctx.arc(stroke[0].x * w, stroke[0].y * h, lineWidth * 0.55, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      ctx.beginPath();
      ctx.moveTo(stroke[0].x * w, stroke[0].y * h);
      for (let i = 1; i < stroke.length - 1; i += 1) {
        const mx = ((stroke[i].x + stroke[i + 1].x) / 2) * w;
        const my = ((stroke[i].y + stroke[i + 1].y) / 2) * h;
        ctx.quadraticCurveTo(stroke[i].x * w, stroke[i].y * h, mx, my);
      }
      const last = stroke[stroke.length - 1];
      ctx.lineTo(last.x * w, last.y * h);
      ctx.stroke();
    }
    ctx.restore();
  }

  function bindSignaturePadEvents() {
    const pad = el.signaturePad;
    if (!pad) return;

    const getNormPos = (evt) => {
      const rect = pad.getBoundingClientRect();
      const clientX = evt.clientX ?? (evt.touches && evt.touches[0]?.clientX) ?? 0;
      const clientY = evt.clientY ?? (evt.touches && evt.touches[0]?.clientY) ?? 0;
      return {
        x: Math.min(0.98, Math.max(0.02, (clientX - rect.left) / Math.max(1, rect.width))),
        y: Math.min(0.94, Math.max(0.06, (clientY - rect.top) / Math.max(1, rect.height)))
      };
    };

    const startStroke = (evt) => {
      evt.preventDefault();
      state.isDrawingSig = true;
      if (pad.setPointerCapture && evt.pointerId !== undefined) {
        try { pad.setPointerCapture(evt.pointerId); } catch (_e) {}
      }
      const pt = getNormPos(evt);
      const card = activeCard();
      state.currentStroke = [pt];
      card.signatureStrokes.push(state.currentStroke);
      renderSignaturePadCanvas();
      renderFrontSignatureCanvas();
      renderBackSignatureCanvas();
    };

    const moveStroke = (evt) => {
      if (!state.isDrawingSig || !state.currentStroke) return;
      evt.preventDefault();
      const pt = getNormPos(evt);
      const prev = state.currentStroke[state.currentStroke.length - 1];
      const dx = pt.x - prev.x;
      const dy = pt.y - prev.y;
      if (dx * dx + dy * dy >= 0.00012) {
        state.currentStroke.push(pt);
        renderSignaturePadCanvas();
        renderFrontSignatureCanvas();
        renderBackSignatureCanvas();
      }
    };

    const endStroke = () => {
      if (!state.isDrawingSig) return;
      state.isDrawingSig = false;
      state.currentStroke = null;
      saveDeckToStorage();
    };

    pad.addEventListener('pointerdown', startStroke);
    pad.addEventListener('pointermove', moveStroke);
    pad.addEventListener('pointerup', endStroke);
    pad.addEventListener('pointercancel', endStroke);
  }

  // ============================================================================
  // 10. UI SYNCHRONIZATION, I18N, WALLET DECK & LIVE RENDERING
  // ============================================================================

  function showToast(message) {
    if (!el.toast) return;
    el.toast.textContent = message;
    el.toast.classList.add('show', 'visible');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.toast.classList.remove('show', 'visible');
    }, 2600);
  }

  function applyTranslations() {
    const t = I18N[state.lang] || I18N.en;
    document.title = t.pageTitle;
    document.documentElement.lang = state.lang === 'jp' ? 'ja' : state.lang;

    // Flexible [data-i18n] map matching exact HTML attributes across EN / ID / JP
    const exportLabel = state.isFlipped ? t.exportPngBack : t.exportPngFront;
    const keyMap = {
      'btn.stage': state.stageMode ? t.stageExit : t.stageEnter,
      'btn.copyLink': t.copyLink,
      'btn.exportVcf': t.saveVcf,
      exportPng: exportLabel,
      'btn.exportPng': exportLabel,
      mod1Title: t.mod01,
      'mod01.title': t.mod01,
      matTitanium: t.matTitanium,
      'mat.titanium': t.matTitanium,
      matObsidian: t.matObsidian,
      'mat.obsidian': t.matObsidian,
      matPrism: t.matPrism,
      'mat.prism': t.matPrism,
      cardColor: t.cardColor,
      pickColor: t.pickColor,
      resetColor: t.resetColor,
      mod2Title: t.mod02,
      'mod02.title': t.mod02,
      sideTabFront: t.sideTabFront,
      sideTabBack: t.sideTabBack,
      labelQrMode: t.labelQrMode,
      qrModeContact: t.qrModeContact,
      qrModeUrl: t.qrModeUrl,
      uploadPhoto: t.btnUploadPhoto,
      uploadPortrait: t.btnUploadPhoto,
      'btn.uploadPhoto': t.btnUploadPhoto,
      resetAvatar: t.btnResetAvatar,
      'btn.resetAvatar': t.btnResetAvatar,
      'lbl.photo': t.lblPhoto,
      labelName: t.lblName,
      'lbl.name': t.lblName,
      labelRole: t.lblRole,
      'lbl.role': t.lblRole,
      labelId: t.lblId,
      'lbl.id': t.lblId,
      labelOrigin: t.lblOrigin,
      'lbl.origin': t.lblOrigin,
      labelPhone: t.lblPhone,
      labelEmail: t.lblEmail,
      labelDob: t.lblDob,
      labelBlood: t.lblBlood,
      labelExpiry: t.lblExpiry,
      'lbl.expiry': t.lblExpiry,
      labelEmergency: t.lblEmergency,
      labelAddress: t.lblAddress,
      labelUrl: t.lblUrl,
      'lbl.url': t.lblUrl,
      scanId: t.qrScanUrl,
      mod3Title: t.mod03,
      'mod03.title': t.mod03,
      labelCity: t.lblCity,
      'lbl.city': t.lblCity,
      labelSolarTime: t.lblScrubber,
      'lbl.scrubber': t.lblScrubber,
      'btn.liveSync': t.btnLiveSync,
      mod4Title: t.mod04,
      'mod04.title': t.mod04,
      'lbl.signature': t.lblSignature,
      'btn.clearSig': t.btnClearSig,
      inkGold: t.btnInkGold,
      'ink.gold': t.btnInkGold,
      inkCyan: t.btnInkCyan,
      'ink.cyan': t.btnInkCyan,
      inkChrome: t.btnInkChrome,
      'ink.chrome': t.btnInkChrome,
      labelDepth: t.lblDepth,
      'lbl.depth': t.lblDepth,
      labelShimmer: t.lblShimmer,
      'lbl.shimmer': t.lblShimmer,
      'cam.interactive': t.camInteractive,
      'cam.flat': t.camFlat,
      enableGyro: t.btnGyro,
      'btn.gyro': t.btnGyro,
      frontBrandTag: t.cardHeader,
      'card.header': t.cardHeader,
      portraitVerified: t.portraitVerified,
      frontSigLabel: t.frontSigLabel,
      'card.verifiedSeal': t.portraitVerified,
      bioFullName: t.bioFullName,
      bioRole: t.bioRole,
      bioIdNum: t.bioIdNum,
      bioPhone: t.bioPhone,
      bioEmail: t.bioEmail,
      bioOrigin: t.bioOrigin,
      bioDob: t.bioDob,
      bioBlood: t.bioBlood,
      bioEmergency: t.bioEmergency,
      bioAddress: t.bioAddress,
      bioExpiry: t.bioExpiry,
      stageHint: t.stageHint,
      backSigLabel: t.backSigLabel,
      chipTitle: t.chipTitle,
      shaLabel: t.backHashLabel,
      'back.header': t.backHeader,
      'back.hashLabel': t.backHashLabel,
      'back.mrzLabel': t.backMrzLabel,
      'wallet.title': t.walletTitle,
      newPass: t.btnNewId,
      'wallet.add': t.btnNewId,
      'wallet.delete': t.btnDeleteId
    };

    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const k = node.getAttribute('data-i18n');
      if (k && keyMap[k] !== undefined) {
        node.textContent = keyMap[k];
      } else if (k && t[k] !== undefined) {
        node.textContent = t[k];
      }
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach((node) => {
      const key = node.getAttribute('data-i18n-aria-label');
      if (key && t[key] !== undefined) node.setAttribute('aria-label', t[key]);
    });

    if (el.stageModeLabel) {
      el.stageModeLabel.textContent = state.stageMode ? t.stageExit : t.stageEnter;
    }
    if (el.flipCardLabel) {
      el.flipCardLabel.textContent = state.isFlipped ? t.btnFlipBack : t.btnFlipFront;
    }
    updateSmartButtonText(el.btnCopyLink, t.copyLink);
    updateSmartButtonText(el.btnExportVcf, t.saveVcf);
    updateSmartButtonText(el.btnExportPng, exportLabel);
    updateSmartButtonText(el.btnUploadPhoto, t.btnUploadPhoto);
    updateSmartButtonText(el.btnResetAvatar, t.btnResetAvatar);
    updateSmartButtonText(el.btnLiveSync, t.btnLiveSync);
    updateSmartButtonText(el.btnClearSignature, t.btnClearSig);
    updateSmartButtonText(el.btnWalletDelete, t.btnDeleteId);
  }

  function updateSmartButtonText(btn, label) {
    if (!btn || !label) return;
    const span = btn.querySelector('span:last-child, .btn-label');
    if (span && !span.classList.contains('kbd-hint') && !span.classList.contains('hotkey')) {
      span.textContent = label;
      return;
    }
    // Preserve SVG icon / kbd child elements by updating existing non-empty text node if present
    for (const node of btn.childNodes) {
      if (node.nodeType === Node.TEXT_NODE && node.textContent.trim().length > 0) {
        node.textContent = ` ${label} `;
        return;
      }
    }
  }

  function syncControlsFromActiveCard() {
    const card = activeCard();
    if (!card) return;

    if (el.inputName) el.inputName.value = card.name;
    if (el.inputRole) el.inputRole.value = card.role;
    if (el.inputId) el.inputId.value = card.idNumber;
    if (el.inputOrigin) el.inputOrigin.value = card.origin;
    if (el.inputPhone) el.inputPhone.value = card.phone;
    if (el.inputEmail) el.inputEmail.value = card.email;
    if (el.inputPhotoUrl) el.inputPhotoUrl.value = card.photoUrl;
    if (el.inputDob) el.inputDob.value = card.dob;
    if (el.inputBlood) el.inputBlood.value = card.bloodType;
    if (el.inputExpiry) el.inputExpiry.value = card.expiry;
    if (el.inputEmergency) el.inputEmergency.value = card.emergency;
    if (el.inputAddress) el.inputAddress.value = card.address;
    if (el.inputUrl) el.inputUrl.value = card.url;
    if (el.inputShareBase) el.inputShareBase.value = card.shareBase;
    if (el.selectCity) el.selectCity.value = card.city;

    if (el.sliderDepth) el.sliderDepth.value = String(state.depth);
    if (el.valDepth) el.valDepth.textContent = `${state.depth}°`;
    if (el.sliderShimmer) el.sliderShimmer.value = String(state.shimmer);
    if (el.valShimmer) el.valShimmer.textContent = `${state.shimmer}%`;

    el.materialButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.material === card.material);
    });

    const activeHex = normalizeHexColor(card.customColor);
    const t = I18N[state.lang] || I18N.en;
    if (el.valCardColor) {
      if (activeHex) {
        const color = hexToRgb(activeHex);
        const luminance = relativeLuminance(color);
        const darkContrast = (luminance + 0.05) / 0.05;
        const whiteContrast = 1.05 / (luminance + 0.05);
        const contrast = Math.max(darkContrast, whiteContrast);
        el.valCardColor.textContent = `${activeHex} · ${contrast.toFixed(1)}:1`;
        el.valCardColor.title = `WCAG contrast ratio: ${contrast.toFixed(2)}:1`;
      } else {
        el.valCardColor.textContent = t.colorAuto;
        el.valCardColor.title = '';
      }
    }
    if (el.inputCardColor && activeHex) {
      el.inputCardColor.value = activeHex;
    }
    if (el.colorPickerPreview) {
      el.colorPickerPreview.style.background = activeHex || '';
    }
    if (el.colorPickerPill) {
      el.colorPickerPill.classList.toggle('active', Boolean(activeHex));
    }
    el.colorPresetDots.forEach((btn) => {
      btn.classList.toggle('active', normalizeHexColor(btn.dataset.color) === activeHex && Boolean(activeHex));
    });

    el.inkButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.ink === card.ink);
    });

    el.langButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === state.lang);
    });

    const activeQrMode = ['live', 'url'].includes(card.qrMode) ? card.qrMode : 'contact';
    el.qrModeButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.qrMode === activeQrMode);
    });
    el.qrShareBaseFieldWrap?.classList.toggle('hidden', activeQrMode !== 'live');
    el.qrUrlFieldWrap?.classList.toggle('hidden', activeQrMode !== 'url');
    syncSideTabWithFlip();

    el.camPresetButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cam === state.camPreset);
    });
  }

  function applyMaterialClasses(material, customColor = '') {
    document.body.dataset.material = material;
    document.body.classList.remove('material-theme-titanium', 'material-theme-obsidian', 'material-theme-prism');
    document.body.classList.add(`material-theme-${material}`);

    const theme = getEffectiveTheme(material, customColor);
    if (theme.isCustom) {
      document.body.style.setProperty('--ambient-a', `rgba(${theme.accentRgb}, 0.26)`);
      document.body.style.setProperty('--ambient-b', `rgba(${theme.rawRgb}, 0.22)`);
      document.body.style.setProperty('--ambient-c', `rgba(${theme.accentRgb}, 0.14)`);
    } else {
      document.body.style.removeProperty('--ambient-a');
      document.body.style.removeProperty('--ambient-b');
      document.body.style.removeProperty('--ambient-c');
    }

    const shimmerNorm = (state.shimmer / 100).toFixed(2);
    const targets = [el.card3d, el.cardBack].filter(Boolean);
    for (const target of targets) {
      target.classList.remove('material-titanium', 'material-obsidian', 'material-prism');
      target.classList.add(`material-${material}`);
      target.dataset.material = material;
      target.style.setProperty('--shimmer-opacity', shimmerNorm);

      target.classList.toggle('has-custom-color', theme.isCustom);
      target.classList.toggle('custom-light', theme.isCustom && theme.isLight);

      if (theme.isCustom) {
        target.style.setProperty('--custom-bg-top', theme.bgTop);
        target.style.setProperty('--custom-bg-mid', theme.bgMid);
        target.style.setProperty('--custom-bg-bottom', theme.bgBottom);
        target.style.setProperty('--custom-glass-top', theme.glassTop);
        target.style.setProperty('--custom-glass-bottom', theme.glassBottom);
        target.style.setProperty('--custom-border', theme.border);
        target.style.setProperty('--custom-glow', theme.glow);
        target.style.setProperty('--custom-accent-soft', theme.accentSoft);
      } else {
        target.style.removeProperty('--custom-bg-top');
        target.style.removeProperty('--custom-bg-mid');
        target.style.removeProperty('--custom-bg-bottom');
        target.style.removeProperty('--custom-glass-top');
        target.style.removeProperty('--custom-glass-bottom');
        target.style.removeProperty('--custom-border');
        target.style.removeProperty('--custom-glow');
        target.style.removeProperty('--custom-accent-soft');
      }
    }
    if (el.cardTiltWrapper) {
      el.cardTiltWrapper.style.setProperty('--shimmer-opacity', shimmerNorm);
      el.cardTiltWrapper.style.setProperty('--shimmer-intensity', shimmerNorm);
    }
    document.documentElement.style.setProperty('--shimmer-opacity', shimmerNorm);
    document.documentElement.style.setProperty('--shimmer-intensity', shimmerNorm);
  }

  function renderWalletDeck() {
    if (!el.walletCardsList) return;
    el.walletCardsList.innerHTML = '';

    state.deck.forEach((card, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `wallet-card-chip${idx === state.activeIndex ? ' active' : ''}${card.customColor ? ' has-custom-color' : ''}`;
      btn.dataset.index = String(idx);
      btn.dataset.material = card.material;
      if (card.customColor) {
        btn.style.setProperty('--chip-custom-color', card.customColor);
      }

      const stripe = document.createElement('span');
      stripe.className = `wallet-chip-stripe stripe-${card.material}`;

      const meta = document.createElement('span');
      meta.className = 'wallet-chip-meta';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'wallet-chip-title';
      titleSpan.textContent = `${String(idx + 1).padStart(2, '0')} • ${card.label || card.name || `ID 0${idx + 1}`}`;

      const subSpan = document.createElement('span');
      subSpan.className = 'wallet-chip-sub';
      const cityInfo = CITY_CONFIG[card.city] || CITY_CONFIG.makassar;
      subSpan.textContent = `${card.name || '—'} · ${cityInfo.code}`;

      meta.appendChild(titleSpan);
      meta.appendChild(subSpan);
      btn.appendChild(stripe);
      btn.appendChild(meta);
      btn.addEventListener('click', () => {
        if (state.activeIndex === idx) return;
        state.activeIndex = idx;
        saveDeckToStorage();
        syncControlsFromActiveCard();
        renderCardAll();
      });

      el.walletCardsList.appendChild(btn);
    });

    if (el.btnWalletAdd) {
      el.btnWalletAdd.disabled = state.deck.length >= MAX_WALLET_CARDS;
    }
    if (el.btnWalletDelete) {
      el.btnWalletDelete.disabled = state.deck.length <= 1;
    }
  }

  function renderDynamicClockAndSolar() {
    const card = activeCard();
    if (!card) return;
    const cityInfo = CITY_CONFIG[card.city] || CITY_CONFIG.makassar;
    const instant = getActiveInstant();
    const clock = formatLocalClock(instant, cityInfo.tz);
    const utcOffset = formatUtcOffset(instant, cityInfo.tz);
    const t = I18N[state.lang] || I18N.en;

    if (el.cardLocalTime) {
      el.cardLocalTime.textContent = `${clock} ${state.isLiveSync ? '' : `• ${t.cardBadgeScrub}`}`.trim();
    }
    if (el.cardTzLabel) el.cardTzLabel.textContent = `${cityInfo.name.toUpperCase()} • ${utcOffset}`;
    if (el.displayScrubberTime) {
      el.displayScrubberTime.textContent = state.isLiveSync
        ? `${clock.slice(0, 5)} (${t.cardBadgeLive})`
        : `${clock.slice(0, 5)} (${t.cardBadgeScrub})`;
    }
    if (el.cardStatusBadge) {
      const sunElev = isDaylightAt(cityInfo.lat, cityInfo.lon, instant);
      const isDay = sunElev > 0.06;
      const isTwilight = sunElev <= 0.06 && sunElev > -0.08;
      const skyIcon = isDay ? '☀️' : isTwilight ? '🌅' : '🌙';
      const skyText = isDay ? t.skyDaylight : isTwilight ? t.skyTwilight : t.skyNight;
      const tzTag = cityInfo.tzShort || cityInfo.code;
      el.cardStatusBadge.textContent = `${skyIcon} ${skyText} • ${clock.slice(0, 5)} ${tzTag}`;
      el.cardStatusBadge.classList.toggle('status-twilight', isTwilight);
      el.cardStatusBadge.classList.toggle('status-night', !isDay && !isTwilight);
    }

    drawSolarMapOnCanvas(el.solarMapCanvas, instant, cityInfo, card.material, card.customColor);
  }

  function renderCardAll() {
    const card = activeCard();
    if (!card) return;
    const t = I18N[state.lang] || I18N.en;

    applyMaterialClasses(card.material, card.customColor);

    // Front & Back biodata — preserve exact empty string when user clears a field
    if (el.cardDisplayName) el.cardDisplayName.textContent = card.name;
    if (el.cardDisplayRole) el.cardDisplayRole.textContent = card.role;
    if (el.cardDisplayId) el.cardDisplayId.textContent = card.idNumber;
    if (el.cardDisplayPhone) el.cardDisplayPhone.textContent = card.phone;
    if (el.cardDisplayEmail) el.cardDisplayEmail.textContent = card.email;
    if (el.cardDisplayOrigin) el.cardDisplayOrigin.textContent = card.origin;
    if (el.cardDisplayExpiry) el.cardDisplayExpiry.textContent = card.expiry;
    if (el.cardBackDob) el.cardBackDob.textContent = card.dob;
    if (el.cardBackBlood) el.cardBackBlood.textContent = card.bloodType;
    if (el.cardBackEmergency) el.cardBackEmergency.textContent = card.emergency;
    if (el.cardBackAddress) el.cardBackAddress.textContent = card.address;

    const countryCode = card.origin.trim() === ''
      ? '---'
      : extractCountryCode(card.origin, card.city);
    if (el.cardCountryCode) el.cardCountryCode.textContent = countryCode;

    // Shared URL takes precedence over a local upload so shared scans use the same portrait.
    if (el.cardPortraitImg) {
      let src = card.photoDataUrl || renderDefaultAvatarDataUrl(card.name, card.material, card.customColor);
      if (card.photoUrl) {
        try {
          src = resolvePortraitUrl(card);
        } catch (_error) {
          src = renderDefaultAvatarDataUrl(card.name, card.material, card.customColor);
        }
      }
      if (el.cardPortraitImg.src !== src) {
        el.cardPortraitImg.src = src;
      }
    }

    let qrDetails;
    let qrError = '';
    try {
      qrDetails = buildQrPayloadDetails(card);
      const generated = QR_AUTO.generate(qrDetails.payload);
      qrDetails.version = generated.version;
      state.lastQrMatrix = generated.matrix;
    } catch (error) {
      qrError = error instanceof RangeError
        ? 'overflow'
        : card.qrMode === 'contact' && !getWhatsAppNumberDigits(card.phone)
          ? 'phone'
          : window.location.protocol === 'file:' && !card.shareBase.trim()
          ? 'hosting'
          : 'invalid';
      state.lastQrMatrix = null;
    }
    drawQrOnCanvas(el.qrCanvas, state.lastQrMatrix);
    if (el.qrPanel) el.qrPanel.disabled = !state.lastQrMatrix;
    if (el.btnEnlargeQr) el.btnEnlargeQr.disabled = !state.lastQrMatrix;
    if (el.qrPayloadHint) {
      let hintTemplate;
      if (qrError === 'hosting') {
        hintTemplate = t.qrHintNeedsHosting;
      } else if (qrError === 'overflow') {
        hintTemplate = t.qrHintOverflow;
      } else if (qrError === 'phone') {
        hintTemplate = t.qrHintPhone;
      } else if (qrError) {
        hintTemplate = t.qrHintInvalid;
      } else if (qrDetails.mode === 'live') {
        hintTemplate = t.qrHintLive;
      } else if (qrDetails.mode === 'url') {
        hintTemplate = qrDetails.isEmptyUrl ? t.qrHintEmpty : t.qrHintUrl;
      } else {
        hintTemplate = t.qrHintContact;
      }
      el.qrPayloadHint.textContent = hintTemplate
        .replace('{bytes}', String(qrDetails?.byteCount ?? 0))
        .replace('{version}', String(qrDetails?.version ?? '—'));
      el.qrPayloadHint.classList.toggle('warn', Boolean(qrError));
    }

    // Back Card Metadata + Foil Ink Label
    const ink = INK_PALETTES[card.ink] || INK_PALETTES.gold;
    if (el.backInkTag) el.backInkTag.textContent = t[ink.labelKey] || 'FOIL INK';
    if (el.backOwnerMeta) el.backOwnerMeta.textContent = card.name || '—';
    if (el.backIdMeta) el.backIdMeta.textContent = card.idNumber || '—';

    // Machine Readable Zone (exact 2 lines x 44 chars)
    const { line1, line2 } = buildMrzLines(card);
    state.lastMrz1 = line1;
    state.lastMrz2 = line2;
    if (el.mrzLine1) el.mrzLine1.textContent = line1;
    if (el.mrzLine2) el.mrzLine2.textContent = line2;

    // Live SHA-256 Enclave Hash
    computeSha256Hex(card).then((hex) => {
      if (card !== activeCard()) return;
      state.lastShaHex = hex;
      if (el.cardShaHash) {
        el.cardShaHash.textContent = `${hex.slice(0, 16)}…${hex.slice(-8)}`;
        el.cardShaHash.title = hex;
      }
    });

    // Signatures, Solar Map & Wallet Deck
    renderSignaturePadCanvas();
    renderFrontSignatureCanvas();
    renderBackSignatureCanvas();
    renderDynamicClockAndSolar();
    renderWalletDeck();
    applyTranslations();
    syncControlsFromActiveCard();
  }

  // ============================================================================
  // 12. 3D TILT PHYSICS, FLIP ARCHITECTURE & GYROSCOPE
  // ============================================================================

  function updateTiltAnimationLoop() {
    state.depth = Math.max(0, Math.min(24, Number(state.depth) || 0));
    if (state.camPreset === 'flat') {
      state.targetRotX = 0;
      state.targetRotY = 0;
    } else if (state.gyroEnabled) {
      state.targetRotX = state.gyroNormY * state.depth;
      state.targetRotY = state.gyroNormX * state.depth;
    } else {
      state.targetRotX = -state.pointerNormY * state.depth;
      state.targetRotY = state.pointerNormX * state.depth;
    }

    // Smooth Lerp interpolation
    state.currentRotX += (state.targetRotX - state.currentRotX) * 0.14;
    state.currentRotY += (state.targetRotY - state.currentRotY) * 0.14;

    if (el.cardTiltWrapper) {
      const isTilting = Math.abs(state.currentRotX) > 0.01 || Math.abs(state.currentRotY) > 0.01;
      el.cardTiltWrapper.classList.toggle('is-tilting', isTilting);
      el.cardTiltWrapper.style.transform = isTilting
        ? `rotateX(${state.currentRotX.toFixed(2)}deg) rotateY(${state.currentRotY.toFixed(2)}deg)`
        : 'none';
    }

    const gx = 50 + state.pointerNormX * 42;
    const gy = 50 + state.pointerNormY * 42;
    const gxStr = `${gx.toFixed(1)}%`;
    const gyStr = `${gy.toFixed(1)}%`;

    if (el.cardTiltWrapper) {
      el.cardTiltWrapper.style.setProperty('--glare-x', gxStr);
      el.cardTiltWrapper.style.setProperty('--glare-y', gyStr);
      el.cardTiltWrapper.style.setProperty('--mx', gxStr);
      el.cardTiltWrapper.style.setProperty('--my', gyStr);
    }

    if (el.cardGlare) {
      el.cardGlare.style.setProperty('--glare-x', gxStr);
      el.cardGlare.style.setProperty('--glare-y', gyStr);
      el.cardGlare.style.setProperty('--mx', gxStr);
      el.cardGlare.style.setProperty('--my', gyStr);
    }

    document.documentElement.style.setProperty(
      '--tilt-x',
      `${state.currentRotX.toFixed(2)}deg`
    );
    document.documentElement.style.setProperty(
      '--tilt-y',
      `${state.currentRotY.toFixed(2)}deg`
    );

    if (el.hudAngles) {
      const rx = state.currentRotX >= 0 ? `+${state.currentRotX.toFixed(1)}` : state.currentRotX.toFixed(1);
      const ry = state.currentRotY >= 0 ? `+${state.currentRotY.toFixed(1)}` : state.currentRotY.toFixed(1);
      const flipDeg = state.isFlipped ? '180' : '0';
      el.hudAngles.textContent = `PITCH ${rx}° // YAW ${ry}° // FLIP ${flipDeg}°`;
    }

    window.requestAnimationFrame(updateTiltAnimationLoop);
  }

  function syncSideTabWithFlip() {
    const isBack = Boolean(state.isFlipped);
    if (el.tabBtnFront) {
      el.tabBtnFront.classList.toggle('active', !isBack);
      el.tabBtnFront.setAttribute('aria-selected', String(!isBack));
    }
    if (el.tabBtnBack) {
      el.tabBtnBack.classList.toggle('active', isBack);
      el.tabBtnBack.setAttribute('aria-selected', String(isBack));
    }
    el.tabPanelFront?.classList.toggle('hidden', isBack);
    el.tabPanelBack?.classList.toggle('hidden', !isBack);
  }

  function toggleCardFlip(forceFlip) {
    state.isFlipped = typeof forceFlip === 'boolean' ? forceFlip : !state.isFlipped;
    if (el.cardFlipper) {
      el.cardFlipper.classList.toggle('is-flipped', state.isFlipped);
    }
    syncSideTabWithFlip();
    const t = I18N[state.lang] || I18N.en;
    if (el.flipCardLabel) {
      el.flipCardLabel.textContent = state.isFlipped ? t.btnFlipBack : t.btnFlipFront;
    }
    updateSmartButtonText(el.btnExportPng, state.isFlipped ? t.exportPngBack : t.exportPngFront);
  }

  function toggleStageMode(forceVal) {
    state.stageMode = typeof forceVal === 'boolean' ? forceVal : !state.stageMode;
    document.body.classList.toggle('stage-mode-active', state.stageMode);
    const t = I18N[state.lang] || I18N.en;
    if (el.stageModeLabel) {
      el.stageModeLabel.textContent = state.stageMode ? t.stageExit : t.stageEnter;
    }
  }

  function setupGyroscopeAvailability() {
    if (!el.btnGyro) return;
    const isMobileTouch =
      (navigator.maxTouchPoints > 0 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) &&
      typeof window.DeviceOrientationEvent !== 'undefined';

    // Hide on desktop browsers so Chromium DevTools doesn't show non-functional gyro button
    el.btnGyro.hidden = !isMobileTouch;
    el.btnGyro.style.display = isMobileTouch ? '' : 'none';
  }

  async function handleGyroToggle() {
    const t = I18N[state.lang] || I18N.en;
    const DevOrient = window.DeviceOrientationEvent;
    if (!DevOrient) {
      showToast(t.toastGyroUnsupported);
      return;
    }

    if (typeof DevOrient.requestPermission === 'function') {
      try {
        const res = await DevOrient.requestPermission();
        if (res !== 'granted') {
          showToast(t.toastGyroUnsupported);
          return;
        }
      } catch (_e) {
        showToast(t.toastGyroUnsupported);
        return;
      }
    }

    state.gyroEnabled = !state.gyroEnabled;
    el.btnGyro?.classList.toggle('active', state.gyroEnabled);
    if (state.gyroEnabled) {
      showToast(t.toastGyroOn);
    }
  }

  // ============================================================================
  // 13. EXPORTERS: COPY LINK, VCARD (.vcf), AND HIGH-RES PNG (1200x750)
  // ============================================================================

  async function handleCopyIdLink() {
    const card = activeCard();
    let shareUrl;
    try {
      shareUrl = buildShareUrl(card);
      if (window.location.protocol !== 'file:') window.history.replaceState(null, '', shareUrl);
    } catch (error) {
      showToast(error.message);
      return;
    }

    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      } else {
        const tmp = document.createElement('textarea');
        tmp.value = shareUrl;
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        copied = document.execCommand('copy');
        tmp.remove();
      }
    } catch (_error) {}

    const t = I18N[state.lang] || I18N.en;
    showToast(copied ? t.toastLinkCopied : t.toastCopyFailed);
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function slugify(str) {
    return (str || 'aeropass-id')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'aeropass-id';
  }

  function handleExportVcf() {
    const card = activeCard();
    const clean = (s) => (s || '').replace(/[\r\n]/g, ' ').trim();
    const name = clean(card.name) || 'AeroPass Holder';
    const nameParts = name.split(/\s+/);
    const last = nameParts.length > 1 ? nameParts.slice(-1)[0] : name;
    const first = nameParts.length > 1 ? nameParts.slice(0, -1).join(' ') : '';

    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${last};${first};;;`,
      `FN:${name}`,
      card.role ? `TITLE:${clean(card.role)}` : null,
      card.origin ? `ORG:${clean(card.origin)}` : null,
      card.phone ? `TEL;TYPE=CELL:${clean(card.phone)}` : null,
      card.email ? `EMAIL;TYPE=INTERNET:${clean(card.email)}` : null,
      card.address ? `ADR;TYPE=HOME:;;${clean(card.address)};;;;` : null,
      `NOTE:ID ${clean(card.idNumber)} | Valid Thru ${clean(card.expiry)}`,
      card.url ? `URL:${clean(card.url)}` : null
    ].filter(Boolean);

    // Embed biometric portrait if custom DataURL or procedural PNG exists
    const imgDataUrl = card.photoDataUrl || renderDefaultAvatarDataUrl(card.name, card.material, card.customColor);
    const m = imgDataUrl.match(/^data:image\/(png|jpeg|jpg);base64,(.+)$/i);
    if (m) {
      const fmt = m[1].toUpperCase() === 'PNG' ? 'PNG' : 'JPEG';
      const b64 = m[2];
      // Fold base64 cleanly at 72 chars per RFC 2426
      const folded = [`PHOTO;ENCODING=b;TYPE=${fmt}:${b64.slice(0, 48)}`];
      for (let i = 48; i < b64.length; i += 72) {
        folded.push(` ${b64.slice(i, i + 72)}`);
      }
      lines.push(folded.join('\r\n'));
    }

    lines.push('END:VCARD');
    const blob = new Blob([`${lines.join('\r\n')}\r\n`], { type: 'text/vcard;charset=utf-8' });
    triggerBlobDownload(blob, `${slugify(card.name)}.vcf`);

    showToast((I18N[state.lang] || I18N.en).toastVcfSaved);
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function loadImageSafe(src) {
    return new Promise((resolve) => {
      if (!src) { resolve(null); return; }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      try {
        if (new URL(src, window.location.href).origin !== window.location.origin) {
          img.crossOrigin = 'anonymous';
        }
      } catch (_error) {
        resolve(null);
        return;
      }
      img.src = src;
    });
  }

  async function handleExportPng() {
    const card = activeCard();
    const t = I18N[state.lang] || I18N.en;
    const theme = getEffectiveTheme(card.material, card.customColor);

    // Executive Luxury 4K Export (3840x2415 native pixels over 1240x780 logical layout, ratio 620:390)
    const W = 1240;
    const H = 780;
    const EXPORT_W = 3840;
    const EXPORT_H = 2415;
    const SCALE = EXPORT_W / W;

    const canvas = document.createElement('canvas');
    canvas.width = EXPORT_W;
    canvas.height = EXPORT_H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.scale(SCALE, SCALE);

    const isLight = Boolean(theme.isCustom && theme.isLight);
    const fgPrimary = isLight ? '#0F172A' : '#F8FAFC';
    const fgMuted = isLight ? '#334155' : 'rgba(226, 232, 240, 0.56)';
    const hairlineColor = isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.09)';

    // Outer deep obsidian studio framing
    ctx.fillStyle = '#090B10';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    drawRoundedRectPath(ctx, 18, 18, W - 36, H - 36, 44);
    ctx.clip();

    // Base card gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, theme.bgTop);
    bgGrad.addColorStop(0.5, theme.bgMid);
    bgGrad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Finish shader details
    if (card.material === 'obsidian' && !theme.isCustom) {
      const goldHalo = ctx.createRadialGradient(220, 125, 10, 220, 125, 540);
      goldHalo.addColorStop(0, 'rgba(212, 175, 55, 0.13)');
      goldHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = goldHalo;
      ctx.fillRect(0, 0, W, H);
    } else if (card.material === 'prism') {
      const holo1 = ctx.createRadialGradient(260, 140, 20, 260, 140, 520);
      holo1.addColorStop(0, 'rgba(34, 211, 238, 0.16)');
      holo1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = holo1;
      ctx.fillRect(0, 0, W, H);

      const holo2 = ctx.createRadialGradient(980, 610, 20, 980, 610, 500);
      holo2.addColorStop(0, 'rgba(129, 140, 248, 0.18)');
      holo2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = holo2;
      ctx.fillRect(0, 0, W, H);
    } else if (card.material === 'titanium') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
      for (let x = 18; x < W - 18; x += 4) {
        ctx.fillRect(x, 18, 1, H - 36);
      }
    }

    // Inner subtle hairline bezel
    drawRoundedRectPath(ctx, 34, 34, W - 68, H - 68, 30);
    ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const cityInfo = CITY_CONFIG[card.city] || CITY_CONFIG.makassar;
    const instant = getActiveInstant();
    const clock = formatLocalClock(instant, cityInfo.tz);
    const ink = INK_PALETTES[card.ink] || INK_PALETTES.gold;

    if (!state.isFlipped) {
      // ===== FRONT SIDE (1240x780 Executive Layout at 4K) =====
      // Baris 1: Minimalist Executive Header
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      const ex = 80;
      const ey = 72;
      const er = 14;
      for (let k = 0; k < 6; k += 1) {
        const ang = (Math.PI / 3) * k - Math.PI / 2;
        const hx = ex + er * Math.cos(ang);
        const hy = ey + er * Math.sin(ang);
        if (k === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = isLight ? '#0F172A' : 'rgba(248, 250, 252, 0.78)';
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(t.cardHeader, 110, 78);

      // Sky Status Pill Top Right
      const sunElev = isDaylightAt(cityInfo.lat, cityInfo.lon, instant);
      const isDay = sunElev > 0.06;
      const isTwilight = sunElev <= 0.06 && sunElev > -0.08;
      const skyIcon = isDay ? '☀' : isTwilight ? '◐' : '☾';
      const skyText = isDay ? t.skyDaylight : isTwilight ? t.skyTwilight : t.skyNight;
      const skyStr = `${skyIcon} ${skyText} • ${clock.slice(0, 5)} ${cityInfo.tzShort || cityInfo.code}`;

      ctx.font = '700 16px "JetBrains Mono", monospace';
      const pillW = Math.max(220, ctx.measureText(skyStr).width + 44);
      drawRoundedRectPath(ctx, W - 66 - pillW, 50, pillW, 42, 21);
      ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.88)' : 'rgba(0, 0, 0, 0.42)';
      ctx.fill();
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.45)' : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = isLight ? '#F8FAFC' : theme.accent;
      ctx.textAlign = 'center';
      ctx.fillText(skyStr, W - 66 - pillW / 2, 77);
      ctx.textAlign = 'left';

      // Baris 2 Left: 3:4 Portrait (232x296) + Embossed Signature
      const px = 66;
      const py = 130;
      const pw = 232;
      const ph = 296;
      const portraitSrc = card.photoDataUrl || renderDefaultAvatarDataUrl(card.name, card.material, card.customColor);
      const portraitImg = await loadImageSafe(portraitSrc);

      ctx.save();
      drawRoundedRectPath(ctx, px, py, pw, ph, 26);
      ctx.clip();
      if (portraitImg) {
        ctx.drawImage(portraitImg, px, py, pw, ph);
      } else {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(px, py, pw, ph);
      }
      ctx.restore();

      drawRoundedRectPath(ctx, px, py, pw, ph, 26);
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.25)' : 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Top-left Country Tag on portrait
      const countryCode = card.origin.trim() === '' ? '---' : extractCountryCode(card.origin, card.city);
      drawRoundedRectPath(ctx, px + 14, py + 14, 54, 28, 8);
      ctx.fillStyle = 'rgba(9, 11, 16, 0.8)';
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(countryCode, px + 41, py + 33);

      // Bottom-right VERIFIED badge inside portrait
      drawRoundedRectPath(ctx, px + pw - 102, py + ph - 38, 88, 24, 12);
      ctx.fillStyle = 'rgba(9, 11, 16, 0.85)';
      ctx.fill();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = theme.accent;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(t.portraitVerified, px + pw - 58, py + ph - 22);
      ctx.textAlign = 'left';

      // Front Signature below portrait
      const fsigTmp = document.createElement('canvas');
      fsigTmp.width = Math.round(pw * SCALE);
      fsigTmp.height = Math.round(72 * SCALE);
      drawStrokesSmooth(fsigTmp.getContext('2d'), card.signatureStrokes, fsigTmp.width, fsigTmp.height, ink, 3.4 * SCALE);
      ctx.drawImage(fsigTmp, px, py + ph + 12, pw, 72);

      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.24)' : 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, py + ph + 86);
      ctx.lineTo(px + pw, py + ph + 86);
      ctx.stroke();

      ctx.fillStyle = fgMuted;
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(t.frontSigLabel, px + pw / 2, py + ph + 106);
      ctx.textAlign = 'left';

      // Baris 2 Right: Precision Biodata Typography
      const bx = 344;
      const bw = W - 66 - bx;
      ctx.fillStyle = fgPrimary;
      ctx.font = '700 50px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(card.name || '', bx, 186, bw);

      ctx.fillStyle = isLight ? '#1E293B' : theme.accent;
      ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(card.role || '', bx, 228, bw);

      ctx.strokeStyle = hairlineColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx, 256);
      ctx.lineTo(W - 66, 256);
      ctx.stroke();

      const drawMeta2x2 = (label, value, x, y, maxW) => {
        ctx.fillStyle = fgMuted;
        ctx.font = '600 15px "JetBrains Mono", monospace';
        ctx.fillText(label.toUpperCase(), x, y);
        ctx.fillStyle = fgPrimary;
        ctx.font = '600 22px "JetBrains Mono", monospace';
        ctx.fillText(value || '', x, y + 32, maxW);
      };

      const colW = (bw - 32) / 2;
      drawMeta2x2(t.bioIdNum, card.idNumber, bx, 298, colW);
      drawMeta2x2(t.bioPhone, card.phone, bx + colW + 32, 298, colW);
      drawMeta2x2(t.bioEmail, card.email, bx, 404, colW);
      drawMeta2x2(t.bioOrigin, card.origin, bx + colW + 32, 404, colW);

      // Baris 3: Bottom Telemetry & Precision QR Viewfinder (172px height)
      const qSize = 172;
      const qx = W - 66 - qSize;
      const qy = 556;
      const mx = 66;
      const my = 556;
      const mw = qx - 28 - mx;
      const mh = 172;

      drawRoundedRectPath(ctx, mx, my, mw, mh, 24);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.fill();
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.25)' : 'rgba(255, 255, 255, 0.09)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = 'rgba(203, 213, 225, 0.8)';
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.fillText(`${cityInfo.name.toUpperCase()} • ${formatUtcOffset(instant, cityInfo.tz)}`, mx + 22, my + 30);

      ctx.fillStyle = theme.accent;
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${clock}${state.isLiveSync ? '' : ` • ${t.cardBadgeScrub}`}`, mx + mw - 22, my + 30);
      ctx.textAlign = 'left';

      const solarTmp = document.createElement('canvas');
      solarTmp.width = Math.round((mw - 44) * SCALE);
      solarTmp.height = Math.round(108 * SCALE);
      drawSolarMapOnCanvas(solarTmp, instant, cityInfo, card.material, card.customColor);
      ctx.drawImage(solarTmp, mx + 22, my + 48, mw - 44, 108);

      // Precision QR Viewfinder Box
      drawRoundedRectPath(ctx, qx, qy, qSize, qSize, 22);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();

      if (state.lastQrMatrix) {
        const qrTmp = document.createElement('canvas');
        qrTmp.width = Math.round((qSize - 20) * SCALE);
        qrTmp.height = Math.round((qSize - 20) * SCALE);
        drawQrOnCanvas(qrTmp, state.lastQrMatrix, 0.04);
        ctx.drawImage(qrTmp, qx + 10, qy + 10, qSize - 20, qSize - 20);
      }

      // Corner Viewfinder Reticles inside outer margin
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 3;
      const bOff = 8;
      const bLen = 14;
      const drawCorner = (cx0, cy0, dx, dy) => {
        ctx.beginPath();
        ctx.moveTo(cx0 + dx * bLen, cy0);
        ctx.lineTo(cx0, cy0);
        ctx.lineTo(cx0, cy0 + dy * bLen);
        ctx.stroke();
      };
      drawCorner(qx + bOff, qy + bOff, 1, 1);
      drawCorner(qx + qSize - bOff, qy + bOff, -1, 1);
      drawCorner(qx + bOff, qy + qSize - bOff, 1, -1);
      drawCorner(qx + qSize - bOff, qy + qSize - bOff, -1, -1);
    } else {
      // ===== BACK SIDE (1240x780 Executive Layout at 4K) =====
      // Top Metallic Magnetic Security Stripe
      const stripeGrad = ctx.createLinearGradient(0, 44, W, 114);
      stripeGrad.addColorStop(0, '#07090E');
      stripeGrad.addColorStop(0.5, '#1C222E');
      stripeGrad.addColorStop(1, '#05070B');
      ctx.fillStyle = stripeGrad;
      ctx.fillRect(18, 44, W - 36, 70);

      ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText('AEROPASS ISO/IEC 7810 • ICAO 9303 EXECUTIVE CREDENTIAL', W - 64, 84);
      ctx.textAlign = 'left';

      // Official Holder Records Band
      drawRoundedRectPath(ctx, 64, 134, W - 128, 152, 20);
      ctx.fillStyle = isLight ? 'rgba(9, 13, 24, 0.88)' : 'rgba(0, 0, 0, 0.3)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const drawRec = (label, val, x, y, maxW) => {
        ctx.fillStyle = 'rgba(203, 213, 225, 0.65)';
        ctx.font = '600 13px "JetBrains Mono", monospace';
        ctx.fillText(label.toUpperCase(), x, y);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '600 19px "JetBrains Mono", monospace';
        ctx.fillText(val || '', x, y + 28, maxW);
      };

      drawRec(t.bioDob, card.dob, 88, 162, 340);
      drawRec(t.bioBlood, card.bloodType, 490, 162, 240);
      drawRec(t.bioExpiry, card.expiry, 790, 162, 340);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.moveTo(88, 210);
      ctx.lineTo(W - 88, 210);
      ctx.stroke();

      drawRec(t.bioEmergency, card.emergency, 88, 236, 400);
      drawRec(t.bioAddress, card.address, 520, 236, 620);

      // Verification Row: Large Foil Signature + EMV Chip & SHA-256
      drawRoundedRectPath(ctx, 64, 306, 636, 278, 22);
      ctx.fillStyle = isLight ? 'rgba(9, 13, 24, 0.88)' : 'rgba(0, 0, 0, 0.36)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.stroke();

      ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillText(t.backSigLabel, 88, 338);

      ctx.fillStyle = theme.accent;
      ctx.textAlign = 'right';
      ctx.fillText(t[ink.labelKey] || 'FOIL INK', 676, 338);
      ctx.textAlign = 'left';

      const sigTmp = document.createElement('canvas');
      sigTmp.width = Math.round(588 * SCALE);
      sigTmp.height = Math.round(170 * SCALE);
      drawStrokesSmooth(sigTmp.getContext('2d'), card.signatureStrokes, sigTmp.width, sigTmp.height, ink, 4.2 * SCALE);
      ctx.drawImage(sigTmp, 88, 360, 588, 170);

      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.fillText(card.name || '—', 88, 566, 320);
      ctx.textAlign = 'right';
      ctx.fillText(card.idNumber || '—', 676, 566, 260);
      ctx.textAlign = 'left';

      // Right Panel: Biometric EMV Chip + Live SHA-256
      drawRoundedRectPath(ctx, 724, 306, W - 788, 278, 22);
      ctx.fillStyle = isLight ? 'rgba(9, 13, 24, 0.88)' : 'rgba(0, 0, 0, 0.36)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.stroke();

      const cx = 752;
      const cy = 334;
      drawRoundedRectPath(ctx, cx, cy, 108, 82, 14);
      const chipGrad = ctx.createLinearGradient(cx, cy, cx + 108, cy + 82);
      chipGrad.addColorStop(0, '#FDE68A');
      chipGrad.addColorStop(0.5, '#D97706');
      chipGrad.addColorStop(1, '#FEF3C7');
      ctx.fillStyle = chipGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx + 26, cy + 16, 56, 50);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.fillText(t.chipTitle, cx + 130, cy + 36, 260);
      ctx.fillStyle = theme.accent;
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.fillText('CRYPTO SHA-256', cx + 130, cy + 62);

      drawRoundedRectPath(ctx, 752, 444, W - 844, 114, 14);
      ctx.fillStyle = 'rgba(3, 5, 10, 0.78)';
      ctx.fill();
      ctx.fillStyle = theme.accent;
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText(t.backHashLabel, 772, 474);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '600 17px "JetBrains Mono", monospace';
      const hex = state.lastShaHex || 'COMPUTING';
      ctx.fillText(hex.slice(0, 20), 772, 508);
      ctx.fillText(hex.slice(20, 40), 772, 536);

      // Machine Readable Zone (Justified 44-char ICAO MRZ)
      drawRoundedRectPath(ctx, 64, 606, W - 128, 122, 20);
      ctx.fillStyle = isLight ? 'rgba(9, 13, 24, 0.9)' : 'rgba(0, 0, 0, 0.4)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.stroke();

      ctx.fillStyle = card.material === 'obsidian' && !theme.isCustom ? 'rgba(226, 192, 125, 0.85)' : 'rgba(226, 232, 240, 0.82)';
      ctx.font = '600 26px "JetBrains Mono", monospace';
      const mrzLeft = 96;
      const mrzSpan = W - 192;
      const drawSpreadLine = (text, yPos) => {
        const chars = Array.from(text || '');
        if (chars.length <= 1) return;
        const step = mrzSpan / chars.length;
        chars.forEach((ch, idx) => {
          ctx.fillText(ch, mrzLeft + idx * step, yPos);
        });
      };
      drawSpreadLine(state.lastMrz1, 656);
      drawSpreadLine(state.lastMrz2, 700);
    }

    ctx.restore();

    // Metallic Rim Highlight & Border
    drawRoundedRectPath(ctx, 18, 18, W - 36, H - 36, 44);
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    canvas.toBlob((blob) => {
      if (!blob) return;
      triggerBlobDownload(blob, `${slugify(card.name)}-aeropass-4k.png`);
      showToast(t.toastPngSaved);
    }, 'image/png');
  }

  // ============================================================================
  // 14. EVENT BINDINGS & INITIALIZATION
  // ============================================================================

  function bindAllEvents() {
    // Language Switcher
    el.langButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const lang = btn.dataset.lang;
        if (!I18N[lang]) return;
        state.lang = lang;
        el.langButtons.forEach((b) => b.classList.toggle('active', b === btn));
        saveDeckToStorage();
        renderCardAll();
      });
    });

    // Topbar actions
    el.btnStageMode?.addEventListener('click', () => toggleStageMode());
    el.btnCopyLink?.addEventListener('click', handleCopyIdLink);
    el.btnExportVcf?.addEventListener('click', handleExportVcf);
    el.btnExportPng?.addEventListener('click', handleExportPng);

    // Materials & Custom Card Colors
    el.materialButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mat = btn.dataset.material;
        if (!MATERIAL_THEMES[mat]) return;
        activeCard().material = mat;
        saveDeckToStorage();
        syncControlsFromActiveCard();
        renderCardAll();
      });
    });

    const applyCustomColor = (hexStr) => {
      activeCard().customColor = normalizeHexColor(hexStr);
      saveDeckToStorage();
      syncControlsFromActiveCard();
      renderCardAll();
    };

    el.inputCardColor?.addEventListener('input', () => applyCustomColor(el.inputCardColor.value));
    el.inputCardColor?.addEventListener('change', () => applyCustomColor(el.inputCardColor.value));

    el.colorPresetDots.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyCustomColor(btn.dataset.color || '');
      });
    });

    el.btnResetColor?.addEventListener('click', () => {
      applyCustomColor('');
    });

    // Photo Upload & Reset
    el.btnUploadPhoto?.addEventListener('click', () => {
      el.inputPhoto?.click();
    });

    el.inputPhoto?.addEventListener('change', async (evt) => {
      const file = evt.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await resizeAndReadPortrait(file);
        activeCard().photoDataUrl = dataUrl;
        saveDeckToStorage();
        renderCardAll();
        showToast((I18N[state.lang] || I18N.en).toastPhotoUploaded);
      } catch (_e) {
        showToast((I18N[state.lang] || I18N.en).toastPhotoError);
      } finally {
        el.inputPhoto.value = '';
      }
    });

    el.inputPhotoUrl?.addEventListener('input', () => {
      const card = activeCard();
      card.photoUrl = el.inputPhotoUrl.value.trim();
      if (card.photoUrl) card.photoDataUrl = '';
      saveDeckToStorage();
      renderCardAll();
    });

    el.btnResetAvatar?.addEventListener('click', () => {
      activeCard().photoDataUrl = '';
      activeCard().photoUrl = '';
      if (el.inputPhotoUrl) el.inputPhotoUrl.value = '';
      saveDeckToStorage();
      renderCardAll();
      showToast((I18N[state.lang] || I18N.en).toastPhotoReset);
    });

    // Identity Details — bind BOTH input & change, allow complete clearing (no sticky fallback)
    const bindField = (inputEl, key, syncLabel) => {
      if (!inputEl) return;
      const onUpdate = () => {
        const card = activeCard();
        card[key] = inputEl.value;
        if (syncLabel && state.activeIndex >= 3) {
          card.label = inputEl.value.trim() || (I18N[state.lang] || I18N.en).defaultNewLabel;
        }
        saveDeckToStorage();
        renderCardAll();
      };
      inputEl.addEventListener('input', onUpdate);
      inputEl.addEventListener('change', onUpdate);
    };

    bindField(el.inputName, 'name', true);
    bindField(el.inputRole, 'role', false);
    bindField(el.inputOrigin, 'origin', false);
    bindField(el.inputPhone, 'phone', false);
    bindField(el.inputEmail, 'email', false);
    bindField(el.inputDob, 'dob', false);
    bindField(el.inputBlood, 'bloodType', false);
    bindField(el.inputExpiry, 'expiry', false);
    bindField(el.inputEmergency, 'emergency', false);
    bindField(el.inputAddress, 'address', false);
    bindField(el.inputUrl, 'url', false);

    el.inputShareBase?.addEventListener('input', () => {
      activeCard().shareBase = el.inputShareBase.value.trim();
      saveDeckToStorage();
      renderCardAll();
    });

    // Module 02 Side Tabs (Front Side | Back Side) synchronized bidirectionally with 3D Flip
    el.tabBtnFront?.addEventListener('click', () => toggleCardFlip(false));
    el.tabBtnBack?.addEventListener('click', () => toggleCardFlip(true));

    // QR Code Mode Toggle (WhatsApp Chat | URL Link)
    el.qrModeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = ['live', 'url'].includes(btn.dataset.qrMode) ? btn.dataset.qrMode : 'contact';
        activeCard().qrMode = nextMode;
        saveDeckToStorage();
        syncControlsFromActiveCard();
        renderCardAll();
      });
    });
    const openQrDialog = () => {
      if (!state.lastQrMatrix || !el.qrEnlargeCanvas || !el.qrDialog) return;
      drawQrOnCanvas(el.qrEnlargeCanvas, state.lastQrMatrix);
      el.qrDialog.showModal();
    };
    el.btnEnlargeQr?.addEventListener('click', openQrDialog);
    el.qrPanel?.addEventListener('click', openQrDialog);
    el.btnCloseQr?.addEventListener('click', () => el.qrDialog?.close());
    el.qrDialog?.addEventListener('cancel', (evt) => {
      evt.preventDefault();
      el.qrDialog.close();
    });
    el.qrDialog?.addEventListener('click', (evt) => {
      if (evt.target === el.qrDialog) el.qrDialog.close();
    });

    // City / Timezone & Solar Scrubber
    el.selectCity?.addEventListener('change', () => {
      activeCard().city = el.selectCity.value;
      saveDeckToStorage();
      renderCardAll();
    });

    el.sliderTime?.addEventListener('input', () => {
      state.isLiveSync = false;
      state.scrubMinutes = Number(el.sliderTime.value) || 0;
      renderDynamicClockAndSolar();
    });

    el.btnLiveSync?.addEventListener('click', () => {
      state.isLiveSync = true;
      const now = new Date();
      const min = Number(el.sliderTime?.min ?? 0);
      const val = min < 0 ? 0 : now.getUTCHours() * 60 + now.getUTCMinutes();
      state.scrubMinutes = val;
      if (el.sliderTime) el.sliderTime.value = String(val);
      renderDynamicClockAndSolar();
    });

    // Signature Inks & Clear
    el.inkButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const ink = btn.dataset.ink;
        if (!INK_PALETTES[ink]) return;
        activeCard().ink = ink;
        el.inkButtons.forEach((b) => b.classList.toggle('active', b === btn));
        saveDeckToStorage();
        renderCardAll();
      });
    });

    el.btnClearSignature?.addEventListener('click', () => {
      activeCard().signatureStrokes = [];
      saveDeckToStorage();
      renderSignaturePadCanvas();
      renderFrontSignatureCanvas();
      renderBackSignatureCanvas();
      showToast((I18N[state.lang] || I18N.en).toastSigCleared);
    });

    // Optics Controls
    el.sliderDepth?.addEventListener('input', () => {
      state.depth = Math.max(0, Math.min(24, Number(el.sliderDepth.value) || 0));
      if (el.valDepth) el.valDepth.textContent = `${state.depth}°`;
      saveDeckToStorage();
    });

    el.sliderShimmer?.addEventListener('input', () => {
      state.shimmer = Number(el.sliderShimmer.value) || 0;
      if (el.valShimmer) el.valShimmer.textContent = `${state.shimmer}%`;
      applyMaterialClasses(activeCard().material, activeCard().customColor);
      saveDeckToStorage();
    });

    // Camera presets, Flip & Gyroscope
    el.camPresetButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.camPreset = btn.dataset.cam || 'interactive';
        el.camPresetButtons.forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    el.btnFlipCard?.addEventListener('click', () => toggleCardFlip());
    el.btnGyro?.addEventListener('click', handleGyroToggle);

    el.cardFlipper?.addEventListener('dblclick', (evt) => {
      if (evt.target.closest('button, input, select, textarea')) return;
      toggleCardFlip();
    });

    // Smooth pointer tracking across stage/viewport
    const stageArea = el.perspectiveShell?.parentElement || document.body;
    stageArea.addEventListener('pointermove', (evt) => {
      const target = el.perspectiveShell || stageArea;
      const rect = target.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((evt.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((evt.clientY - rect.top) / rect.height) * 2 - 1;
      state.pointerNormX = Math.max(-1.15, Math.min(1.15, nx));
      state.pointerNormY = Math.max(-1.15, Math.min(1.15, ny));
    });

    stageArea.addEventListener('pointerleave', () => {
      state.pointerNormX = 0;
      state.pointerNormY = 0;
    });

    // DeviceOrientation telemetry listener
    window.addEventListener('deviceorientation', (evt) => {
      if (!state.gyroEnabled) return;
      const gamma = typeof evt.gamma === 'number' ? evt.gamma : 0; // left-right [-90..90]
      const beta = typeof evt.beta === 'number' ? evt.beta : 0;    // front-back [-180..180]
      state.gyroNormX = Math.max(-1, Math.min(1, gamma / 35));
      state.gyroNormY = Math.max(-1, Math.min(1, (beta - 40) / 35));
    });

    // Global keyboard shortcuts (disabled while typing inside inputs/selects/textareas)
    window.addEventListener('keydown', (evt) => {
      if (evt.key === 'Escape' && el.qrDialog?.open) {
        evt.preventDefault();
        el.qrDialog.close();
        return;
      }

      const active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT' || active.isContentEditable)) {
        return;
      }
      if (evt.ctrlKey || evt.metaKey || evt.altKey) return;

      const key = evt.key.toLowerCase();
      if (key === 'f') {
        evt.preventDefault();
        toggleCardFlip();
      } else if (key === 'h') {
        evt.preventDefault();
        toggleStageMode();
      } else if (key === 'escape' && state.stageMode) {
        toggleStageMode(false);
      }
    });

    // Wallet Deck Add / Delete
    el.btnWalletAdd?.addEventListener('click', () => {
      const t = I18N[state.lang] || I18N.en;
      if (state.deck.length >= MAX_WALLET_CARDS) {
        showToast(t.toastWalletLimit);
        return;
      }
      if (!window.crypto || typeof window.crypto.getRandomValues !== 'function') {
        showToast(t.toastIdGenerationError);
        return;
      }
      const idNumber = generateUniqueIdentityNumber();
      if (!idNumber) {
        showToast(t.toastIdGenerationError);
        return;
      }
      const nextNum = state.deck.length + 1;
      const mats = ['obsidian', 'titanium', 'prism'];
      const cities = ['sanfrancisco', 'dubai', 'newyork', 'makassar'];
      const inks = ['gold', 'cyan', 'chrome'];
      const newCard = sanitizeCard({
        uid: `id-card-${Date.now()}`,
        label: `Identity #0${nextNum}`,
        name: `Holder #0${nextNum}`,
        role: 'Executive Director',
        idNumber,
        origin: CITY_CONFIG[cities[nextNum % cities.length]].country + ' • ' + CITY_CONFIG[cities[nextNum % cities.length]].name.toUpperCase(),
        phone: activeCard().phone,
        email: `holder0${nextNum}@aeropass.studio`,
        dob: '10 JAN 1995',
        bloodType: 'AB+',
        expiry: '11 / 2031',
        emergency: '+1 415-555-019' + nextNum,
        address: 'One Infinite Loop, Global Enclave',
        url: 'https://mpyrahmad.my.id',
        qrMode: 'contact',
        material: mats[nextNum % mats.length],
        customColor: '',
        city: cities[nextNum % cities.length],
        ink: inks[nextNum % inks.length],
        photoDataUrl: '',
        signatureStrokes: cloneStrokes(DEFAULT_SIGNATURE_STROKES)
      }, nextNum - 1);

      state.deck.push(newCard);
      state.activeIndex = state.deck.length - 1;
      saveDeckToStorage();
      syncControlsFromActiveCard();
      renderCardAll();
      showToast(t.toastWalletAdded);
    });

    el.btnWalletDelete?.addEventListener('click', () => {
      const t = I18N[state.lang] || I18N.en;
      if (state.deck.length <= 1) {
        showToast(t.toastWalletMin);
        return;
      }
      state.deck.splice(state.activeIndex, 1);
      state.activeIndex = Math.min(state.activeIndex, state.deck.length - 1);
      saveDeckToStorage();
      syncControlsFromActiveCard();
      renderCardAll();
      showToast(t.toastWalletDeleted);
    });
  }

  function init() {
    loadInitialState();
    document.body.classList.toggle('shared-card-view', state.isSharedView);
    setupGyroscopeAvailability();
    bindSignaturePadEvents();
    bindAllEvents();
    syncControlsFromActiveCard();

    // Initialize slider position cleanly
    if (el.sliderTime) {
      const min = Number(el.sliderTime.min ?? 0);
      const now = new Date();
      const val = min < 0 ? 0 : now.getUTCHours() * 60 + now.getUTCMinutes();
      state.scrubMinutes = val;
      el.sliderTime.value = String(val);
    }

    renderCardAll();
    if (state.identityGenerationFailed) {
      showToast((I18N[state.lang] || I18N.en).toastIdGenerationError);
    }

    // Live 1-second clock & terminator refresh when Live Sync active
    window.setInterval(() => {
      if (state.isLiveSync) {
        renderDynamicClockAndSolar();
      }
    }, 1000);

    // Start 60fps 3D Lerp tilt loop
    window.requestAnimationFrame(updateTiltAnimationLoop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
