from backend.database import db_cursor
from backend.security import hash_password


def seed_simulation_data() -> None:
    """Mengisi data awal berlabel SIMULASI jika database masih kosong."""
    with db_cursor(commit=True) as cur:
        cur.execute("SELECT COUNT(*) AS cnt FROM users")
        if cur.fetchone()["cnt"] > 0:
            return

        # 1. Data Petani SIMULASI (Kabupaten Pamekasan)
        petani_rows = [
            (
                "PTN-001",
                "H. Ahmad Fauzi [SIMULASI]",
                "3528011205750001",
                "081234560001",
                "Dusun Tengah, Desa Pakong",
                "Pakong",
                "Tani Makmur Pakong",
                1,
                1,
            ),
            (
                "PTN-002",
                "Siti Aminah [SIMULASI]",
                "3528025408800002",
                "081234560002",
                "Dusun Krajan, Desa Pegantenan",
                "Pegantenan",
                "Harapan Jaya Pegantenan",
                1,
                1,
            ),
            (
                "PTN-003",
                "Moh. Hasanuddin [SIMULASI]",
                "3528031003780003",
                "081234560003",
                "Dusun Barat, Desa Palengaan Laok",
                "Palengaan",
                "Sumber Rezeki Palengaan",
                1,
                1,
            ),
            (
                "PTN-004",
                "Abdul Karim [SIMULASI]",
                "3528042107830004",
                "081234560004",
                "Dusun Timur, Desa Kadur",
                "Kadur",
                "Tani Makmur Pakong",
                1,
                1,
            ),
            (
                "PTN-005",
                "Nurul Hidayah [SIMULASI]",
                "3528056509860005",
                "081234560005",
                "Dusun Selatan, Desa Larangan Dalam",
                "Larangan",
                "Maju Bersama Larangan",
                1,
                1,
            ),
            (
                "PTN-006",
                "Bambang Sutrisno [SIMULASI]",
                "3528061411790006",
                "081234560006",
                "Dusun Utara, Desa Waru Barat",
                "Waru",
                "Harapan Jaya Pegantenan",
                1,
                1,
            ),
        ]
        cur.executemany(
            """
            INSERT INTO petani
            (kode_petani, nama_petani, nik, no_hp, alamat, kecamatan, kelompok_tani, status_aktif, is_simulasi)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            petani_rows,
        )

        cur.execute("SELECT id_petani, kode_petani FROM petani ORDER BY id_petani")
        petani_map = {row["kode_petani"]: row["id_petani"] for row in cur.fetchall()}

        # 2. Data Users (3 Role: admin, ketua_kelompok, petani)
        users_rows = [
            (
                "admin",
                hash_password("admin123"),
                "Administrator MATEIS [SIMULASI]",
                "admin",
                None,
                1,
            ),
            (
                "ketua",
                hash_password("ketua123"),
                "H. Abdurrahman - Ketua Kelompok [SIMULASI]",
                "ketua_kelompok",
                None,
                1,
            ),
            (
                "petani1",
                hash_password("petani123"),
                "H. Ahmad Fauzi [SIMULASI]",
                "petani",
                petani_map["PTN-001"],
                1,
            ),
        ]
        cur.executemany(
            """
            INSERT INTO users (username, password_hash, nama_lengkap, role, id_petani, status_aktif)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            users_rows,
        )

        cur.execute("SELECT id_user FROM users WHERE username = 'admin'")
        admin_id = cur.fetchone()["id_user"]

        # 3. Data Lahan SIMULASI
        lahan_rows = [
            (petani_map["PTN-001"], "LHN-001", "Tegal Sumber Sari [SIMULASI]", "Pakong", "Pakong", 2.50, "Prancak 95", "Tegal", 1),
            (petani_map["PTN-001"], "LHN-002", "Bukit Pakong Selatan [SIMULASI]", "Seddur", "Pakong", 1.75, "Prancak N1", "Perbukitan", 1),
            (petani_map["PTN-002"], "LHN-003", "Lahan Krajan Timur [SIMULASI]", "Pegantenan", "Pegantenan", 2.20, "Prancak 95", "Tegal", 1),
            (petani_map["PTN-003"], "LHN-004", "Sawah Laok Indah [SIMULASI]", "Palengaan Laok", "Palengaan", 3.10, "Prancak N2", "Sawah Tadah Hujan", 1),
            (petani_map["PTN-004"], "LHN-005", "Tegal Kadur Jaya [SIMULASI]", "Kadur", "Kadur", 1.90, "Cangkring", "Tegal", 1),
            (petani_map["PTN-005"], "LHN-006", "Lahan Larangan Asri [SIMULASI]", "Larangan Dalam", "Larangan", 2.40, "Prancak 95", "Sawah Tadah Hujan", 1),
            (petani_map["PTN-006"], "LHN-007", "Perbukitan Waru [SIMULASI]", "Waru Barat", "Waru", 2.00, "Kasturi", "Perbukitan", 1),
        ]
        cur.executemany(
            """
            INSERT INTO lahan
            (id_petani, kode_lahan, nama_lahan, lokasi_desa, kecamatan, luas_hektare, varietas, jenis_lahan, is_simulasi)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            lahan_rows,
        )

        cur.execute("SELECT id_lahan, id_petani, kode_lahan FROM lahan ORDER BY id_lahan")
        lahan_map = {row["kode_lahan"]: row for row in cur.fetchall()}

        # 4. Data Produksi SIMULASI (Tahun 2025 & 2026)
        produksi_rows = [
            # 2025
            (lahan_map["LHN-001"]["id_lahan"], lahan_map["LHN-001"]["id_petani"], "2025-07-18", "Panen Awal", 2025, 7, 4200.0, 980.0, "SIMULASI panen daun bawah 2025", 1),
            (lahan_map["LHN-001"]["id_lahan"], lahan_map["LHN-001"]["id_petani"], "2025-08-22", "Panen Tengah", 2025, 8, 5600.0, 1450.0, "SIMULASI panen daun tengah kualitas super", 1),
            (lahan_map["LHN-003"]["id_lahan"], lahan_map["LHN-003"]["id_petani"], "2025-08-25", "Panen Tengah", 2025, 8, 4800.0, 1210.0, "SIMULASI panen Pegantenan 2025", 1),
            (lahan_map["LHN-004"]["id_lahan"], lahan_map["LHN-004"]["id_petani"], "2025-09-12", "Panen Akhir", 2025, 9, 6400.0, 1620.0, "SIMULASI panen Palengaan 2025", 1),
            (lahan_map["LHN-005"]["id_lahan"], lahan_map["LHN-005"]["id_petani"], "2025-09-19", "Panen Akhir", 2025, 9, 3900.0, 950.0, "SIMULASI panen Kadur 2025", 1),
            # 2026
            (lahan_map["LHN-001"]["id_lahan"], lahan_map["LHN-001"]["id_petani"], "2026-07-14", "Panen Awal", 2026, 7, 4600.0, 1120.0, "SIMULASI panen awal Pakong 2026", 1),
            (lahan_map["LHN-002"]["id_lahan"], lahan_map["LHN-002"]["id_petani"], "2026-07-26", "Panen Awal", 2026, 7, 3400.0, 860.0, "SIMULASI panen perbukitan Pakong 2026", 1),
            (lahan_map["LHN-003"]["id_lahan"], lahan_map["LHN-003"]["id_petani"], "2026-08-11", "Panen Tengah", 2026, 8, 5300.0, 1390.0, "SIMULASI panen tengah Pegantenan 2026", 1),
            (lahan_map["LHN-004"]["id_lahan"], lahan_map["LHN-004"]["id_petani"], "2026-08-20", "Panen Tengah", 2026, 8, 7200.0, 1890.0, "SIMULASI panen tengah Palengaan 2026", 1),
            (lahan_map["LHN-005"]["id_lahan"], lahan_map["LHN-005"]["id_petani"], "2026-09-05", "Panen Akhir", 2026, 9, 4100.0, 1060.0, "SIMULASI panen akhir Kadur 2026", 1),
            (lahan_map["LHN-006"]["id_lahan"], lahan_map["LHN-006"]["id_petani"], "2026-09-18", "Panen Akhir", 2026, 9, 5500.0, 1420.0, "SIMULASI panen Larangan 2026", 1),
            (lahan_map["LHN-007"]["id_lahan"], lahan_map["LHN-007"]["id_petani"], "2026-10-04", "Panen Akhir", 2026, 10, 4300.0, 1110.0, "SIMULASI panen Waru 2026", 1),
        ]
        cur.executemany(
            """
            INSERT INTO produksi
            (id_lahan, id_petani, tanggal_panen, periode_panen, tahun_panen, bulan_panen, berat_basah_kg, berat_kering_kg, catatan, is_simulasi)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            produksi_rows,
        )

        cur.execute("SELECT id_produksi, tanggal_panen FROM produksi ORDER BY id_produksi")
        prod_rows = cur.fetchall()

        # 5. Data Kualitas SIMULASI
        kualitas_templates = [
            ("Mutu B", "Cokelat Terang", "Cukup Baik", 14.5, "SIMULASI kadar air standar rajangan"),
            ("Mutu A", "Kuning Keemasan", "Utuh & Elastis", 12.2, "SIMULASI daun tengah aroma kuat"),
            ("Mutu A", "Kuning Keemasan", "Utuh & Elastis", 11.8, "SIMULASI mutu super pasar gudang"),
            ("Mutu B", "Cokelat Terang", "Utuh & Elastis", 13.9, "SIMULASI mutu sedang rajangan halus"),
            ("Mutu C", "Cokelat Tua", "Sobek/Bercak", 16.4, "SIMULASI kadar air agak tinggi"),
            ("Mutu A", "Kuning Keemasan", "Utuh & Elastis", 12.0, "SIMULASI rajangan kering sempurna"),
            ("Mutu B", "Cokelat Terang", "Cukup Baik", 13.6, "SIMULASI daun perbukitan seragam"),
            ("Mutu A", "Kuning Keemasan", "Utuh & Elastis", 11.5, "SIMULASI grade utama Pegantenan"),
            ("Mutu A", "Kuning Keemasan", "Utuh & Elastis", 12.4, "SIMULASI hasil optimal Palengaan"),
            ("Mutu B", "Cokelat Terang", "Cukup Baik", 14.1, "SIMULASI mutu baik Kadur"),
            ("Mutu A", "Kuning Keemasan", "Utuh & Elastis", 12.1, "SIMULASI mutu prima Larangan"),
            ("Mutu C", "Kehijauan", "Sobek/Bercak", 17.2, "SIMULASI perlu pengeringan ulang"),
        ]
        kualitas_rows = []
        for idx, p in enumerate(prod_rows):
            tpl = kualitas_templates[idx % len(kualitas_templates)]
            kualitas_rows.append(
                (p["id_produksi"], tpl[0], tpl[1], tpl[2], tpl[3], tpl[4], p["tanggal_panen"], 1)
            )
        cur.executemany(
            """
            INSERT INTO kualitas
            (id_produksi, kategori_mutu, warna_daun, kondisi_daun, kadar_air, catatan_mutu, tanggal_uji, is_simulasi)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """,
            kualitas_rows,
        )

        # 6. Data Laporan SIMULASI
        cur.execute(
            """
            INSERT INTO laporan
            (kode_laporan, judul_laporan, jenis_laporan, periode_filter, tahun_filter,
             total_petani, total_lahan_ha, total_produksi_kg, produktivitas_kg_ha, persen_mutu_a, dibuat_oleh, is_simulasi)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                "LAP-2026-SIM01",
                "Laporan Eksekutif Panen Tembakau Madura 2026 [SIMULASI]",
                "Eksekutif Terpadu",
                "Semua Periode",
                2026,
                6,
                15.85,
                8850.00,
                558.36,
                57.14,
                admin_id,
                1,
            ),
        )
