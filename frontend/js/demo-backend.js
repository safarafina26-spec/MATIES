window.DemoBackend = (() => {
  const DB_KEY = "mateis_demo_db_v1";
  const NAMA_BULAN = [
    "",
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];

  function createInitialDb() {
    const petani = [
      { id_petani: 1, kode_petani: "PTN-001", nama_petani: "H. Ahmad Fauzi [SIMULASI]", nik: "3528011205750001", no_hp: "081234560001", alamat: "Dusun Tengah, Desa Pakong", kecamatan: "Pakong", kelompok_tani: "Tani Makmur Pakong", status_aktif: 1, is_simulasi: 1, created_at: "2026-01-01 08:00:00" },
      { id_petani: 2, kode_petani: "PTN-002", nama_petani: "Siti Aminah [SIMULASI]", nik: "3528025408800002", no_hp: "081234560002", alamat: "Dusun Krajan, Desa Pegantenan", kecamatan: "Pegantenan", kelompok_tani: "Harapan Jaya Pegantenan", status_aktif: 1, is_simulasi: 1, created_at: "2026-01-01 08:00:00" },
      { id_petani: 3, kode_petani: "PTN-003", nama_petani: "Moh. Hasanuddin [SIMULASI]", nik: "3528031003780003", no_hp: "081234560003", alamat: "Dusun Barat, Desa Palengaan Laok", kecamatan: "Palengaan", kelompok_tani: "Sumber Rezeki Palengaan", status_aktif: 1, is_simulasi: 1, created_at: "2026-01-01 08:00:00" },
      { id_petani: 4, kode_petani: "PTN-004", nama_petani: "Abdul Karim [SIMULASI]", nik: "3528042107830004", no_hp: "081234560004", alamat: "Dusun Timur, Desa Kadur", kecamatan: "Kadur", kelompok_tani: "Tani Makmur Pakong", status_aktif: 1, is_simulasi: 1, created_at: "2026-01-01 08:00:00" },
      { id_petani: 5, kode_petani: "PTN-005", nama_petani: "Nurul Hidayah [SIMULASI]", nik: "3528056509860005", no_hp: "081234560005", alamat: "Dusun Selatan, Desa Larangan Dalam", kecamatan: "Larangan", kelompok_tani: "Maju Bersama Larangan", status_aktif: 1, is_simulasi: 1, created_at: "2026-01-01 08:00:00" },
      { id_petani: 6, kode_petani: "PTN-006", nama_petani: "Bambang Sutrisno [SIMULASI]", nik: "3528061411790006", no_hp: "081234560006", alamat: "Dusun Utara, Desa Waru Barat", kecamatan: "Waru", kelompok_tani: "Harapan Jaya Pegantenan", status_aktif: 1, is_simulasi: 1, created_at: "2026-01-01 08:00:00" },
    ];

    const users = [
      { id_user: 1, username: "admin", password: "admin123", nama_lengkap: "Administrator MATEIS [SIMULASI]", role: "admin", id_petani: null, status_aktif: 1 },
      { id_user: 2, username: "ketua", password: "ketua123", nama_lengkap: "H. Abdurrahman - Ketua Kelompok [SIMULASI]", role: "ketua_kelompok", id_petani: null, status_aktif: 1 },
      { id_user: 3, username: "petani1", password: "petani123", nama_lengkap: "H. Ahmad Fauzi [SIMULASI]", role: "petani", id_petani: 1, status_aktif: 1 },
    ];

    const lahan = [
      { id_lahan: 1, id_petani: 1, kode_lahan: "LHN-001", nama_lahan: "Tegal Sumber Sari [SIMULASI]", lokasi_desa: "Pakong", kecamatan: "Pakong", luas_hektare: 2.50, varietas: "Prancak 95", jenis_lahan: "Tegal", is_simulasi: 1, created_at: "2026-01-01 08:00:00" },
      { id_lahan: 2, id_petani: 1, kode_lahan: "LHN-002", nama_lahan: "Bukit Pakong Selatan [SIMULASI]", lokasi_desa: "Seddur", kecamatan: "Pakong", luas_hektare: 1.75, varietas: "Prancak N1", jenis_lahan: "Perbukitan", is_simulasi: 1, created_at: "2026-01-01 08:00:00" },
      { id_lahan: 3, id_petani: 2, kode_lahan: "LHN-003", nama_lahan: "Lahan Krajan Timur [SIMULASI]", lokasi_desa: "Pegantenan", kecamatan: "Pegantenan", luas_hektare: 2.20, varietas: "Prancak 95", jenis_lahan: "Tegal", is_simulasi: 1, created_at: "2026-01-01 08:00:00" },
      { id_lahan: 4, id_petani: 3, kode_lahan: "LHN-004", nama_lahan: "Sawah Laok Indah [SIMULASI]", lokasi_desa: "Palengaan Laok", kecamatan: "Palengaan", luas_hektare: 3.10, varietas: "Prancak N2", jenis_lahan: "Sawah Tadah Hujan", is_simulasi: 1, created_at: "2026-01-01 08:00:00" },
      { id_lahan: 5, id_petani: 4, kode_lahan: "LHN-005", nama_lahan: "Tegal Kadur Jaya [SIMULASI]", lokasi_desa: "Kadur", kecamatan: "Kadur", luas_hektare: 1.90, varietas: "Cangkring", jenis_lahan: "Tegal", is_simulasi: 1, created_at: "2026-01-01 08:00:00" },
      { id_lahan: 6, id_petani: 5, kode_lahan: "LHN-006", nama_lahan: "Lahan Larangan Asri [SIMULASI]", lokasi_desa: "Larangan Dalam", kecamatan: "Larangan", luas_hektare: 2.40, varietas: "Prancak 95", jenis_lahan: "Sawah Tadah Hujan", is_simulasi: 1, created_at: "2026-01-01 08:00:00" },
      { id_lahan: 7, id_petani: 6, kode_lahan: "LHN-007", nama_lahan: "Perbukitan Waru [SIMULASI]", lokasi_desa: "Waru Barat", kecamatan: "Waru", luas_hektare: 2.00, varietas: "Kasturi", jenis_lahan: "Perbukitan", is_simulasi: 1, created_at: "2026-01-01 08:00:00" },
    ];

    const produksi = [
      { id_produksi: 1, id_lahan: 1, id_petani: 1, tanggal_panen: "2025-07-18", periode_panen: "Panen Awal", tahun_panen: 2025, bulan_panen: 7, berat_basah_kg: 4200, berat_kering_kg: 980, catatan: "SIMULASI panen daun bawah 2025", is_simulasi: 1, created_at: "2025-07-18 10:00:00" },
      { id_produksi: 2, id_lahan: 1, id_petani: 1, tanggal_panen: "2025-08-22", periode_panen: "Panen Tengah", tahun_panen: 2025, bulan_panen: 8, berat_basah_kg: 5600, berat_kering_kg: 1450, catatan: "SIMULASI panen daun tengah kualitas super", is_simulasi: 1, created_at: "2025-08-22 10:00:00" },
      { id_produksi: 3, id_lahan: 3, id_petani: 2, tanggal_panen: "2025-08-25", periode_panen: "Panen Tengah", tahun_panen: 2025, bulan_panen: 8, berat_basah_kg: 4800, berat_kering_kg: 1210, catatan: "SIMULASI panen Pegantenan 2025", is_simulasi: 1, created_at: "2025-08-25 10:00:00" },
      { id_produksi: 4, id_lahan: 4, id_petani: 3, tanggal_panen: "2025-09-12", periode_panen: "Panen Akhir", tahun_panen: 2025, bulan_panen: 9, berat_basah_kg: 6400, berat_kering_kg: 1620, catatan: "SIMULASI panen Palengaan 2025", is_simulasi: 1, created_at: "2025-09-12 10:00:00" },
      { id_produksi: 5, id_lahan: 5, id_petani: 4, tanggal_panen: "2025-09-19", periode_panen: "Panen Akhir", tahun_panen: 2025, bulan_panen: 9, berat_basah_kg: 3900, berat_kering_kg: 950, catatan: "SIMULASI panen Kadur 2025", is_simulasi: 1, created_at: "2025-09-19 10:00:00" },
      { id_produksi: 6, id_lahan: 1, id_petani: 1, tanggal_panen: "2026-07-14", periode_panen: "Panen Awal", tahun_panen: 2026, bulan_panen: 7, berat_basah_kg: 4600, berat_kering_kg: 1120, catatan: "SIMULASI panen awal Pakong 2026", is_simulasi: 1, created_at: "2026-07-14 10:00:00" },
      { id_produksi: 7, id_lahan: 2, id_petani: 1, tanggal_panen: "2026-07-26", periode_panen: "Panen Awal", tahun_panen: 2026, bulan_panen: 7, berat_basah_kg: 3400, berat_kering_kg: 860, catatan: "SIMULASI panen perbukitan Pakong 2026", is_simulasi: 1, created_at: "2026-07-26 10:00:00" },
      { id_produksi: 8, id_lahan: 3, id_petani: 2, tanggal_panen: "2026-08-11", periode_panen: "Panen Tengah", tahun_panen: 2026, bulan_panen: 8, berat_basah_kg: 5300, berat_kering_kg: 1390, catatan: "SIMULASI panen tengah Pegantenan 2026", is_simulasi: 1, created_at: "2026-08-11 10:00:00" },
      { id_produksi: 9, id_lahan: 4, id_petani: 3, tanggal_panen: "2026-08-20", periode_panen: "Panen Tengah", tahun_panen: 2026, bulan_panen: 8, berat_basah_kg: 7200, berat_kering_kg: 1890, catatan: "SIMULASI panen tengah Palengaan 2026", is_simulasi: 1, created_at: "2026-08-20 10:00:00" },
      { id_produksi: 10, id_lahan: 5, id_petani: 4, tanggal_panen: "2026-09-05", periode_panen: "Panen Akhir", tahun_panen: 2026, bulan_panen: 9, berat_basah_kg: 4100, berat_kering_kg: 1060, catatan: "SIMULASI panen akhir Kadur 2026", is_simulasi: 1, created_at: "2026-09-05 10:00:00" },
      { id_produksi: 11, id_lahan: 6, id_petani: 5, tanggal_panen: "2026-09-18", periode_panen: "Panen Akhir", tahun_panen: 2026, bulan_panen: 9, berat_basah_kg: 5500, berat_kering_kg: 1420, catatan: "SIMULASI panen Larangan 2026", is_simulasi: 1, created_at: "2026-09-18 10:00:00" },
      { id_produksi: 12, id_lahan: 7, id_petani: 6, tanggal_panen: "2026-10-04", periode_panen: "Panen Akhir", tahun_panen: 2026, bulan_panen: 10, berat_basah_kg: 4300, berat_kering_kg: 1110, catatan: "SIMULASI panen Waru 2026", is_simulasi: 1, created_at: "2026-10-04 10:00:00" },
    ];

    const kualitasTpl = [
      ["Mutu B", "Cokelat Terang", "Cukup Baik", 14.5, "SIMULASI kadar air standar rajangan"],
      ["Mutu A", "Kuning Keemasan", "Utuh & Elastis", 12.2, "SIMULASI daun tengah aroma kuat"],
      ["Mutu A", "Kuning Keemasan", "Utuh & Elastis", 11.8, "SIMULASI mutu super pasar gudang"],
      ["Mutu B", "Cokelat Terang", "Utuh & Elastis", 13.9, "SIMULASI mutu sedang rajangan halus"],
      ["Mutu C", "Cokelat Tua", "Sobek/Bercak", 16.4, "SIMULASI kadar air agak tinggi"],
      ["Mutu A", "Kuning Keemasan", "Utuh & Elastis", 12.0, "SIMULASI rajangan kering sempurna"],
      ["Mutu B", "Cokelat Terang", "Cukup Baik", 13.6, "SIMULASI daun perbukitan seragam"],
      ["Mutu A", "Kuning Keemasan", "Utuh & Elastis", 11.5, "SIMULASI grade utama Pegantenan"],
      ["Mutu A", "Kuning Keemasan", "Utuh & Elastis", 12.4, "SIMULASI hasil optimal Palengaan"],
      ["Mutu B", "Cokelat Terang", "Cukup Baik", 14.1, "SIMULASI mutu baik Kadur"],
      ["Mutu A", "Kuning Keemasan", "Utuh & Elastis", 12.1, "SIMULASI mutu prima Larangan"],
      ["Mutu C", "Kehijauan", "Sobek/Bercak", 17.2, "SIMULASI perlu pengeringan ulang"],
    ];
    const kualitas = produksi.map((p, idx) => {
      const t = kualitasTpl[idx % kualitasTpl.length];
      return {
        id_kualitas: idx + 1,
        id_produksi: p.id_produksi,
        kategori_mutu: t[0],
        warna_daun: t[1],
        kondisi_daun: t[2],
        kadar_air: t[3],
        catatan_mutu: t[4],
        tanggal_uji: p.tanggal_panen,
        is_simulasi: 1,
        created_at: p.created_at,
      };
    });

    const laporan = [
      {
        id_laporan: 1,
        kode_laporan: "LAP-2026-SIM01",
        judul_laporan: "Laporan Eksekutif Panen Tembakau Madura 2026 [SIMULASI]",
        jenis_laporan: "Eksekutif Terpadu",
        periode_filter: "Semua Periode",
        tahun_filter: 2026,
        total_petani: 6,
        total_lahan_ha: 15.85,
        total_produksi_kg: 8850.0,
        produktivitas_kg_ha: 558.36,
        persen_mutu_a: 57.14,
        dibuat_oleh: 1,
        pembuat: "Administrator MATEIS [SIMULASI]",
        is_simulasi: 1,
        created_at: "2026-10-10 09:00:00",
      },
    ];

    return { petani, users, lahan, produksi, kualitas, laporan };
  }

  function loadDb() {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch {
        // reset if corrupt
      }
    }
    const init = createInitialDb();
    saveDb(init);
    return init;
  }

  function saveDb(db) {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }

  function nextId(list, key) {
    return list.reduce((max, item) => Math.max(max, Number(item[key]) || 0), 0) + 1;
  }

  function nowStr() {
    return new Date().toISOString().replace("T", " ").slice(0, 19);
  }

  function getAuthUser(db, headers) {
    const auth = headers?.Authorization || headers?.authorization || "";
    const token = auth.replace(/^Bearer\s+/i, "").trim();
    if (!token.startsWith("demo-token-")) {
      throw new Error("Sesi tidak valid atau telah berakhir. Silakan masuk kembali.");
    }
    const username = token.slice("demo-token-".length);
    const user = db.users.find((u) => u.username === username && u.status_aktif);
    if (!user) throw new Error("Pengguna tidak ditemukan.");
    return user;
  }

  function requireRoles(user, ...roles) {
    if (!roles.includes(user.role)) {
      throw new Error("Anda tidak memiliki hak akses untuk tindakan ini.");
    }
  }

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function filterProduksi(db, { tahun, periode_panen, kecamatan }) {
    return db.produksi.filter((pr) => {
      const l = db.lahan.find((x) => x.id_lahan === pr.id_lahan);
      if (tahun && Number(pr.tahun_panen) !== Number(tahun)) return false;
      if (periode_panen && periode_panen !== "Semua" && pr.periode_panen !== periode_panen) return false;
      if (kecamatan && kecamatan !== "Semua" && (!l || l.kecamatan !== kecamatan)) return false;
      return true;
    });
  }

  async function handle(rawPath, options = {}) {
    const url = new URL(rawPath, "http://localhost");
    const path = url.pathname;
    const params = url.searchParams;
    const method = (options.method || "GET").toUpperCase();
    const body = options.body ? JSON.parse(options.body) : null;
    const db = loadDb();

    // AUTH
    if (path === "/api/auth/login" && method === "POST") {
      const user = db.users.find(
        (u) => u.username === (body?.username || "").trim() && u.password === body?.password && u.status_aktif
      );
      if (!user) throw new Error("Username atau kata sandi salah.");
      return {
        access_token: `demo-token-${user.username}`,
        token_type: "bearer",
        user: {
          id_user: user.id_user,
          username: user.username,
          nama_lengkap: user.nama_lengkap,
          role: user.role,
          id_petani: user.id_petani,
        },
      };
    }

    if (path === "/api/auth/logout" && method === "POST") {
      return { message: "Berhasil keluar." };
    }

    const user = getAuthUser(db, options.headers);

    if (path === "/api/auth/me" && method === "GET") {
      return {
        id_user: user.id_user,
        username: user.username,
        nama_lengkap: user.nama_lengkap,
        role: user.role,
        id_petani: user.id_petani,
      };
    }

    // DASHBOARD
    if (path === "/api/dashboard" && method === "GET") {
      const tahun = params.get("tahun") ? Number(params.get("tahun")) : null;
      const periode_panen = params.get("periode_panen") || null;
      const kecamatan = params.get("kecamatan") || null;

      const filteredLahan = db.lahan.filter(
        (l) => !kecamatan || kecamatan === "Semua" || l.kecamatan === kecamatan
      );
      const filteredProd = filterProduksi(db, { tahun, periode_panen, kecamatan });
      const total_petani = db.petani.filter((p) => p.status_aktif).length;
      const total_lahan_ha = round2(filteredLahan.reduce((s, l) => s + Number(l.luas_hektare), 0));
      const total_basah_kg = round2(filteredProd.reduce((s, p) => s + Number(p.berat_basah_kg), 0));
      const total_kering_kg = round2(filteredProd.reduce((s, p) => s + Number(p.berat_kering_kg), 0));
      const produktivitas_kg_ha = total_lahan_ha > 0 ? round2(total_kering_kg / total_lahan_ha) : 0;

      const prodIds = new Set(filteredProd.map((p) => p.id_produksi));
      const filteredKual = db.kualitas.filter((k) => prodIds.has(k.id_produksi));
      const total_uji = filteredKual.length;
      const mutuMap = { "Mutu A": { j: 0, kg: 0 }, "Mutu B": { j: 0, kg: 0 }, "Mutu C": { j: 0, kg: 0 } };
      let sumKadar = 0;
      filteredKual.forEach((k) => {
        const pr = filteredProd.find((p) => p.id_produksi === k.id_produksi);
        if (mutuMap[k.kategori_mutu]) {
          mutuMap[k.kategori_mutu].j += 1;
          mutuMap[k.kategori_mutu].kg += pr ? Number(pr.berat_kering_kg) : 0;
        }
        sumKadar += Number(k.kadar_air);
      });

      const grafik_kualitas = ["Mutu A", "Mutu B", "Mutu C"].map((m) => ({
        kategori_mutu: m,
        jumlah: mutuMap[m].j,
        total_kg: round2(mutuMap[m].kg),
        persentase: total_uji > 0 ? round2((mutuMap[m].j / total_uji) * 100) : 0,
      }));

      const grafik_bulanan = Array.from({ length: 12 }, (_, idx) => {
        const b = idx + 1;
        const rows = filteredProd.filter((p) => Number(p.bulan_panen) === b);
        return {
          bulan: b,
          nama_bulan: NAMA_BULAN[b],
          total_basah_kg: round2(rows.reduce((s, r) => s + Number(r.berat_basah_kg), 0)),
          total_kering_kg: round2(rows.reduce((s, r) => s + Number(r.berat_kering_kg), 0)),
        };
      });

      const prodNoYear = filterProduksi(db, { tahun: null, periode_panen, kecamatan });
      const tahunSet = [...new Set(db.produksi.map((p) => Number(p.tahun_panen)))].sort((a, b) => a - b);
      const grafik_tahunan = tahunSet.map((t) => {
        const rows = prodNoYear.filter((p) => Number(p.tahun_panen) === t);
        return {
          tahun_panen: t,
          jumlah_panen: rows.length,
          total_basah_kg: round2(rows.reduce((s, r) => s + Number(r.berat_basah_kg), 0)),
          total_kering_kg: round2(rows.reduce((s, r) => s + Number(r.berat_kering_kg), 0)),
        };
      });

      const kecSet = [...new Set(db.lahan.map((l) => l.kecamatan))].sort();
      const ringkasan_kecamatan = kecSet
        .map((kec) => {
          const lahanKec = db.lahan.filter((l) => l.kecamatan === kec);
          const lahanIds = new Set(lahanKec.map((l) => l.id_lahan));
          const prodKec = filteredProd.filter((p) => lahanIds.has(p.id_lahan));
          return {
            kecamatan: kec,
            jumlah_petani: new Set(lahanKec.map((l) => l.id_petani)).size,
            luas_ha: round2(lahanKec.reduce((s, l) => s + Number(l.luas_hektare), 0)),
            produksi_kering_kg: round2(prodKec.reduce((s, p) => s + Number(p.berat_kering_kg), 0)),
          };
        })
        .sort((a, b) => b.produksi_kering_kg - a.produksi_kering_kg);

      const terbaru = [...filteredProd]
        .sort((a, b) => (b.tanggal_panen.localeCompare(a.tanggal_panen) || b.id_produksi - a.id_produksi))
        .slice(0, 8)
        .map((pr) => {
          const p = db.petani.find((x) => x.id_petani === pr.id_petani) || {};
          const l = db.lahan.find((x) => x.id_lahan === pr.id_lahan) || {};
          const k = db.kualitas.find((x) => x.id_produksi === pr.id_produksi);
          return {
            id_produksi: pr.id_produksi,
            tanggal_panen: pr.tanggal_panen,
            periode_panen: pr.periode_panen,
            berat_kering_kg: Number(pr.berat_kering_kg),
            is_simulasi: pr.is_simulasi,
            nama_petani: p.nama_petani || "-",
            nama_lahan: l.nama_lahan || "-",
            kecamatan: l.kecamatan || "-",
            kategori_mutu: k ? k.kategori_mutu : null,
          };
        });

      return {
        kpi: {
          total_petani,
          total_lahan_ha,
          total_panen: filteredProd.length,
          total_basah_kg,
          total_kering_kg,
          produktivitas_kg_ha,
          persen_mutu_a: total_uji > 0 ? round2((mutuMap["Mutu A"].j / total_uji) * 100) : 0,
          persen_mutu_b: total_uji > 0 ? round2((mutuMap["Mutu B"].j / total_uji) * 100) : 0,
          persen_mutu_c: total_uji > 0 ? round2((mutuMap["Mutu C"].j / total_uji) * 100) : 0,
          rata_kadar_air: total_uji > 0 ? round2(sumKadar / total_uji) : 0,
        },
        grafik_bulanan,
        grafik_tahunan,
        grafik_kualitas,
        ringkasan_kecamatan,
        terbaru,
        filter_options: {
          tahun_list: [...tahunSet].sort((a, b) => b - a),
          kecamatan_list: kecSet,
        },
      };
    }

    // ANALISIS PERBANDINGAN
    if (path === "/api/analisis/perbandingan" && method === "GET") {
      const tahun = params.get("tahun") ? Number(params.get("tahun")) : null;
      const antar_petani = db.petani
        .map((p) => {
          const luas = db.lahan
            .filter((l) => l.id_petani === p.id_petani)
            .reduce((s, l) => s + Number(l.luas_hektare), 0);
          const prods = db.produksi.filter(
            (pr) => pr.id_petani === p.id_petani && (!tahun || Number(pr.tahun_panen) === tahun)
          );
          const kering = prods.reduce((s, pr) => s + Number(pr.berat_kering_kg), 0);
          const basah = prods.reduce((s, pr) => s + Number(pr.berat_basah_kg), 0);
          const kList = prods
            .map((pr) => db.kualitas.find((k) => k.id_produksi === pr.id_produksi))
            .filter(Boolean);
          const mutuA = kList.filter((k) => k.kategori_mutu === "Mutu A").length;
          return {
            id_petani: p.id_petani,
            kode_petani: p.kode_petani,
            nama_petani: p.nama_petani,
            kecamatan: p.kecamatan,
            kelompok_tani: p.kelompok_tani,
            is_simulasi: p.is_simulasi,
            total_lahan_ha: round2(luas),
            jumlah_panen: prods.length,
            total_basah_kg: round2(basah),
            total_kering_kg: round2(kering),
            produktivitas_kg_ha: luas > 0 ? round2(kering / luas) : 0,
            persen_mutu_a: kList.length > 0 ? round2((mutuA / kList.length) * 100) : 0,
          };
        })
        .sort((a, b) => b.total_kering_kg - a.total_kering_kg);

      const antar_periode_panen = ["Panen Awal", "Panen Tengah", "Panen Akhir"]
        .map((per) => {
          const prods = db.produksi.filter(
            (pr) => pr.periode_panen === per && (!tahun || Number(pr.tahun_panen) === tahun)
          );
          if (prods.length === 0) return null;
          const kList = prods
            .map((pr) => db.kualitas.find((k) => k.id_produksi === pr.id_produksi))
            .filter(Boolean);
          const mutuA = kList.filter((k) => k.kategori_mutu === "Mutu A").length;
          const avgKadar = kList.length
            ? kList.reduce((s, k) => s + Number(k.kadar_air), 0) / kList.length
            : 0;
          return {
            periode_panen: per,
            jumlah_panen: prods.length,
            total_basah_kg: round2(prods.reduce((s, pr) => s + Number(pr.berat_basah_kg), 0)),
            total_kering_kg: round2(prods.reduce((s, pr) => s + Number(pr.berat_kering_kg), 0)),
            rata_kadar_air: round2(avgKadar),
            persen_mutu_a: kList.length > 0 ? round2((mutuA / kList.length) * 100) : 0,
          };
        })
        .filter(Boolean);

      const tahunSet = [...new Set(db.produksi.map((p) => Number(p.tahun_panen)))].sort((a, b) => a - b);
      let prevKering = null;
      const antar_tahun = tahunSet.map((t) => {
        const prods = db.produksi.filter((pr) => Number(pr.tahun_panen) === t);
        const kering = prods.reduce((s, pr) => s + Number(pr.berat_kering_kg), 0);
        const pertumbuhan = prevKering && prevKering > 0 ? round2(((kering - prevKering) / prevKering) * 100) : null;
        prevKering = kering;
        const kList = prods
          .map((pr) => db.kualitas.find((k) => k.id_produksi === pr.id_produksi))
          .filter(Boolean);
        const mutuA = kList.filter((k) => k.kategori_mutu === "Mutu A").length;
        return {
          tahun_panen: t,
          jumlah_panen: prods.length,
          total_kering_kg: round2(kering),
          pertumbuhan_persen: pertumbuhan,
          persen_mutu_a: kList.length > 0 ? round2((mutuA / kList.length) * 100) : 0,
        };
      });

      return { antar_petani, antar_periode_panen, antar_tahun };
    }

    // PETANI
    if (path === "/api/petani" && method === "GET") {
      const q = (params.get("q") || "").trim().toLowerCase();
      let rows = db.petani;
      if (user.role === "petani") {
        rows = user.id_petani ? rows.filter((p) => p.id_petani === user.id_petani) : [];
      }
      if (q) {
        rows = rows.filter(
          (p) =>
            p.nama_petani.toLowerCase().includes(q) ||
            p.kode_petani.toLowerCase().includes(q) ||
            p.kecamatan.toLowerCase().includes(q) ||
            p.kelompok_tani.toLowerCase().includes(q)
        );
      }
      return [...rows].sort((a, b) => b.id_petani - a.id_petani);
    }

    if (path === "/api/petani" && method === "POST") {
      requireRoles(user, "admin", "ketua_kelompok");
      if (db.petani.some((p) => p.kode_petani === body.kode_petani.trim())) {
        throw new Error("Kode petani sudah terdaftar.");
      }
      const item = {
        id_petani: nextId(db.petani, "id_petani"),
        kode_petani: body.kode_petani.trim(),
        nama_petani: body.nama_petani.trim(),
        nik: body.nik.trim(),
        no_hp: body.no_hp.trim(),
        alamat: body.alamat.trim(),
        kecamatan: body.kecamatan.trim(),
        kelompok_tani: body.kelompok_tani.trim(),
        status_aktif: body.status_aktif ? 1 : 0,
        is_simulasi: 0,
        created_at: nowStr(),
      };
      db.petani.push(item);
      saveDb(db);
      return { id_petani: item.id_petani, message: "Data petani berhasil ditambahkan." };
    }

    const petaniMatch = path.match(/^\/api\/petani\/(\d+)$/);
    if (petaniMatch) {
      const id = Number(petaniMatch[1]);
      if (method === "PUT") {
        requireRoles(user, "admin", "ketua_kelompok");
        const idx = db.petani.findIndex((p) => p.id_petani === id);
        if (idx === -1) throw new Error("Data petani tidak ditemukan.");
        db.petani[idx] = {
          ...db.petani[idx],
          kode_petani: body.kode_petani.trim(),
          nama_petani: body.nama_petani.trim(),
          nik: body.nik.trim(),
          no_hp: body.no_hp.trim(),
          alamat: body.alamat.trim(),
          kecamatan: body.kecamatan.trim(),
          kelompok_tani: body.kelompok_tani.trim(),
          status_aktif: body.status_aktif ? 1 : 0,
        };
        saveDb(db);
        return { message: "Data petani berhasil diperbarui." };
      }
      if (method === "DELETE") {
        requireRoles(user, "admin");
        const idx = db.petani.findIndex((p) => p.id_petani === id);
        if (idx === -1) throw new Error("Data petani tidak ditemukan.");
        db.petani.splice(idx, 1);
        saveDb(db);
        return { message: "Data petani berhasil dihapus." };
      }
    }

    // LAHAN
    if (path === "/api/lahan" && method === "GET") {
      const q = (params.get("q") || "").trim().toLowerCase();
      let rows = db.lahan.map((l) => {
        const p = db.petani.find((x) => x.id_petani === l.id_petani) || {};
        return { ...l, nama_petani: p.nama_petani || "-", kode_petani: p.kode_petani || "-" };
      });
      if (user.role === "petani") {
        rows = user.id_petani ? rows.filter((l) => l.id_petani === user.id_petani) : [];
      }
      if (q) {
        rows = rows.filter(
          (l) =>
            l.nama_lahan.toLowerCase().includes(q) ||
            l.kode_lahan.toLowerCase().includes(q) ||
            l.varietas.toLowerCase().includes(q) ||
            l.nama_petani.toLowerCase().includes(q)
        );
      }
      return rows.sort((a, b) => b.id_lahan - a.id_lahan);
    }

    if (path === "/api/lahan" && method === "POST") {
      requireRoles(user, "admin", "ketua_kelompok");
      const item = {
        id_lahan: nextId(db.lahan, "id_lahan"),
        id_petani: Number(body.id_petani),
        kode_lahan: body.kode_lahan.trim(),
        nama_lahan: body.nama_lahan.trim(),
        lokasi_desa: body.lokasi_desa.trim(),
        kecamatan: body.kecamatan.trim(),
        luas_hektare: Number(body.luas_hektare),
        varietas: body.varietas.trim(),
        jenis_lahan: body.jenis_lahan.trim(),
        is_simulasi: 0,
        created_at: nowStr(),
      };
      db.lahan.push(item);
      saveDb(db);
      return { id_lahan: item.id_lahan, message: "Data lahan berhasil ditambahkan." };
    }

    const lahanMatch = path.match(/^\/api\/lahan\/(\d+)$/);
    if (lahanMatch) {
      const id = Number(lahanMatch[1]);
      if (method === "PUT") {
        requireRoles(user, "admin", "ketua_kelompok");
        const idx = db.lahan.findIndex((l) => l.id_lahan === id);
        if (idx === -1) throw new Error("Data lahan tidak ditemukan.");
        db.lahan[idx] = {
          ...db.lahan[idx],
          id_petani: Number(body.id_petani),
          kode_lahan: body.kode_lahan.trim(),
          nama_lahan: body.nama_lahan.trim(),
          lokasi_desa: body.lokasi_desa.trim(),
          kecamatan: body.kecamatan.trim(),
          luas_hektare: Number(body.luas_hektare),
          varietas: body.varietas.trim(),
          jenis_lahan: body.jenis_lahan.trim(),
        };
        saveDb(db);
        return { message: "Data lahan berhasil diperbarui." };
      }
      if (method === "DELETE") {
        requireRoles(user, "admin");
        const idx = db.lahan.findIndex((l) => l.id_lahan === id);
        if (idx === -1) throw new Error("Data lahan tidak ditemukan.");
        db.lahan.splice(idx, 1);
        saveDb(db);
        return { message: "Data lahan berhasil dihapus." };
      }
    }

    // PRODUKSI
    if (path === "/api/produksi" && method === "GET") {
      const tahun = params.get("tahun") ? Number(params.get("tahun")) : null;
      const periode_panen = params.get("periode_panen") || null;
      let rows = db.produksi.map((pr) => {
        const p = db.petani.find((x) => x.id_petani === pr.id_petani) || {};
        const l = db.lahan.find((x) => x.id_lahan === pr.id_lahan) || {};
        return {
          ...pr,
          nama_petani: p.nama_petani || "-",
          nama_lahan: l.nama_lahan || "-",
          kode_lahan: l.kode_lahan || "-",
          varietas: l.varietas || "-",
          kecamatan: l.kecamatan || "-",
        };
      });
      if (user.role === "petani") {
        rows = user.id_petani ? rows.filter((r) => r.id_petani === user.id_petani) : [];
      }
      if (tahun) rows = rows.filter((r) => Number(r.tahun_panen) === tahun);
      if (periode_panen && periode_panen !== "Semua") {
        rows = rows.filter((r) => r.periode_panen === periode_panen);
      }
      return rows.sort((a, b) => b.tanggal_panen.localeCompare(a.tanggal_panen) || b.id_produksi - a.id_produksi);
    }

    if (path === "/api/produksi" && method === "POST") {
      const lahan = db.lahan.find((l) => l.id_lahan === Number(body.id_lahan));
      if (!lahan) throw new Error("Lahan tidak ditemukan.");
      if (user.role === "petani" && lahan.id_petani !== user.id_petani) {
        throw new Error("Petani hanya dapat mencatat produksi untuk lahan miliknya sendiri.");
      }
      const dt = new Date(body.tanggal_panen);
      const item = {
        id_produksi: nextId(db.produksi, "id_produksi"),
        id_lahan: lahan.id_lahan,
        id_petani: lahan.id_petani,
        tanggal_panen: body.tanggal_panen,
        periode_panen: body.periode_panen,
        tahun_panen: dt.getFullYear(),
        bulan_panen: dt.getMonth() + 1,
        berat_basah_kg: Number(body.berat_basah_kg),
        berat_kering_kg: Number(body.berat_kering_kg),
        catatan: body.catatan || "",
        is_simulasi: 0,
        created_at: nowStr(),
      };
      db.produksi.push(item);
      saveDb(db);
      return { id_produksi: item.id_produksi, message: "Data produksi berhasil ditambahkan." };
    }

    const prodMatch = path.match(/^\/api\/produksi\/(\d+)$/);
    if (prodMatch) {
      const id = Number(prodMatch[1]);
      if (method === "PUT") {
        const idx = db.produksi.findIndex((p) => p.id_produksi === id);
        if (idx === -1) throw new Error("Data produksi tidak ditemukan.");
        const lahan = db.lahan.find((l) => l.id_lahan === Number(body.id_lahan));
        if (!lahan) throw new Error("Lahan tidak ditemukan.");
        const dt = new Date(body.tanggal_panen);
        db.produksi[idx] = {
          ...db.produksi[idx],
          id_lahan: lahan.id_lahan,
          id_petani: lahan.id_petani,
          tanggal_panen: body.tanggal_panen,
          periode_panen: body.periode_panen,
          tahun_panen: dt.getFullYear(),
          bulan_panen: dt.getMonth() + 1,
          berat_basah_kg: Number(body.berat_basah_kg),
          berat_kering_kg: Number(body.berat_kering_kg),
          catatan: body.catatan || "",
        };
        saveDb(db);
        return { message: "Data produksi berhasil diperbarui." };
      }
      if (method === "DELETE") {
        requireRoles(user, "admin");
        const idx = db.produksi.findIndex((p) => p.id_produksi === id);
        if (idx === -1) throw new Error("Data produksi tidak ditemukan.");
        db.produksi.splice(idx, 1);
        saveDb(db);
        return { message: "Data produksi berhasil dihapus." };
      }
    }

    // KUALITAS
    if (path === "/api/kualitas" && method === "GET") {
      const kat = params.get("kategori_mutu") || null;
      let rows = db.kualitas.map((k) => {
        const pr = db.produksi.find((x) => x.id_produksi === k.id_produksi) || {};
        const p = db.petani.find((x) => x.id_petani === pr.id_petani) || {};
        const l = db.lahan.find((x) => x.id_lahan === pr.id_lahan) || {};
        return {
          ...k,
          id_petani: pr.id_petani,
          tanggal_panen: pr.tanggal_panen || "-",
          periode_panen: pr.periode_panen || "-",
          berat_kering_kg: Number(pr.berat_kering_kg || 0),
          nama_petani: p.nama_petani || "-",
          nama_lahan: l.nama_lahan || "-",
          varietas: l.varietas || "-",
        };
      });
      if (user.role === "petani") {
        rows = user.id_petani ? rows.filter((r) => r.id_petani === user.id_petani) : [];
      }
      if (kat && kat !== "Semua") rows = rows.filter((r) => r.kategori_mutu === kat);
      return rows.sort((a, b) => b.tanggal_uji.localeCompare(a.tanggal_uji) || b.id_kualitas - a.id_kualitas);
    }

    if (path === "/api/kualitas" && method === "POST") {
      requireRoles(user, "admin", "ketua_kelompok");
      const item = {
        id_kualitas: nextId(db.kualitas, "id_kualitas"),
        id_produksi: Number(body.id_produksi),
        kategori_mutu: body.kategori_mutu,
        warna_daun: body.warna_daun,
        kondisi_daun: body.kondisi_daun,
        kadar_air: Number(body.kadar_air),
        catatan_mutu: body.catatan_mutu || "",
        tanggal_uji: body.tanggal_uji,
        is_simulasi: 0,
        created_at: nowStr(),
      };
      db.kualitas.push(item);
      saveDb(db);
      return { id_kualitas: item.id_kualitas, message: "Data kualitas berhasil ditambahkan." };
    }

    const kualMatch = path.match(/^\/api\/kualitas\/(\d+)$/);
    if (kualMatch) {
      const id = Number(kualMatch[1]);
      if (method === "PUT") {
        requireRoles(user, "admin", "ketua_kelompok");
        const idx = db.kualitas.findIndex((k) => k.id_kualitas === id);
        if (idx === -1) throw new Error("Data kualitas tidak ditemukan.");
        db.kualitas[idx] = {
          ...db.kualitas[idx],
          id_produksi: Number(body.id_produksi),
          kategori_mutu: body.kategori_mutu,
          warna_daun: body.warna_daun,
          kondisi_daun: body.kondisi_daun,
          kadar_air: Number(body.kadar_air),
          catatan_mutu: body.catatan_mutu || "",
          tanggal_uji: body.tanggal_uji,
        };
        saveDb(db);
        return { message: "Data kualitas berhasil diperbarui." };
      }
      if (method === "DELETE") {
        requireRoles(user, "admin");
        const idx = db.kualitas.findIndex((k) => k.id_kualitas === id);
        if (idx === -1) throw new Error("Data kualitas tidak ditemukan.");
        db.kualitas.splice(idx, 1);
        saveDb(db);
        return { message: "Data kualitas berhasil dihapus." };
      }
    }

    // LAPORAN
    if (path === "/api/laporan" && method === "GET") {
      return [...db.laporan].sort((a, b) => b.id_laporan - a.id_laporan);
    }

    if (path === "/api/laporan" && method === "POST") {
      const tahunFilter = body.tahun_filter ? Number(body.tahun_filter) : null;
      const periodeVal = body.periode_filter && body.periode_filter !== "Semua" ? body.periode_filter : "Semua Periode";
      const prods = filterProduksi(db, {
        tahun: tahunFilter,
        periode_panen: periodeVal === "Semua Periode" ? null : periodeVal,
        kecamatan: null,
      });
      const total_petani = db.petani.filter((p) => p.status_aktif).length;
      const total_lahan_ha = round2(db.lahan.reduce((s, l) => s + Number(l.luas_hektare), 0));
      const total_produksi_kg = round2(prods.reduce((s, p) => s + Number(p.berat_kering_kg), 0));
      const produktivitas_kg_ha = total_lahan_ha > 0 ? round2(total_produksi_kg / total_lahan_ha) : 0;
      const kList = prods
        .map((pr) => db.kualitas.find((k) => k.id_produksi === pr.id_produksi))
        .filter(Boolean);
      const mutuA = kList.filter((k) => k.kategori_mutu === "Mutu A").length;
      const persen_mutu_a = kList.length > 0 ? round2((mutuA / kList.length) * 100) : 0;

      const id = nextId(db.laporan, "id_laporan");
      const item = {
        id_laporan: id,
        kode_laporan: `LAP-${tahunFilter || "ALL"}-${String(id).padStart(3, "0")}`,
        judul_laporan: body.judul_laporan.trim(),
        jenis_laporan: body.jenis_laporan,
        periode_filter: periodeVal,
        tahun_filter: tahunFilter,
        total_petani,
        total_lahan_ha,
        total_produksi_kg,
        produktivitas_kg_ha,
        persen_mutu_a,
        dibuat_oleh: user.id_user,
        pembuat: user.nama_lengkap,
        is_simulasi: 0,
        created_at: nowStr(),
      };
      db.laporan.push(item);
      saveDb(db);
      return { id_laporan: id, message: "Laporan berhasil dibuat." };
    }

    const lapDetailMatch = path.match(/^\/api\/laporan\/(\d+)\/detail$/);
    if (lapDetailMatch && method === "GET") {
      const id = Number(lapDetailMatch[1]);
      const lap = db.laporan.find((l) => l.id_laporan === id);
      if (!lap) throw new Error("Laporan tidak ditemukan.");
      const prods = filterProduksi(db, {
        tahun: lap.tahun_filter,
        periode_panen: lap.periode_filter === "Semua Periode" ? null : lap.periode_filter,
        kecamatan: null,
      });
      const rows = prods.map((pr) => {
        const p = db.petani.find((x) => x.id_petani === pr.id_petani) || {};
        const l = db.lahan.find((x) => x.id_lahan === pr.id_lahan) || {};
        const k = db.kualitas.find((x) => x.id_produksi === pr.id_produksi);
        return {
          tanggal_panen: pr.tanggal_panen,
          periode_panen: pr.periode_panen,
          nama_petani: p.nama_petani || "-",
          nama_lahan: l.nama_lahan || "-",
          kecamatan: l.kecamatan || "-",
          varietas: l.varietas || "-",
          kategori_mutu: k ? k.kategori_mutu : null,
          berat_basah_kg: Number(pr.berat_basah_kg),
          berat_kering_kg: Number(pr.berat_kering_kg),
          kadar_air: k ? Number(k.kadar_air) : null,
        };
      });
      return { laporan: lap, rows };
    }

    const lapDelMatch = path.match(/^\/api\/laporan\/(\d+)$/);
    if (lapDelMatch && method === "DELETE") {
      requireRoles(user, "admin", "ketua_kelompok");
      const id = Number(lapDelMatch[1]);
      const idx = db.laporan.findIndex((l) => l.id_laporan === id);
      if (idx === -1) throw new Error("Laporan tidak ditemukan.");
      db.laporan.splice(idx, 1);
      saveDb(db);
      return { message: "Laporan berhasil dihapus." };
    }

    throw new Error(`Endpoint tidak ditemukan: ${method} ${path}`);
  }

  return { handle };
})();
