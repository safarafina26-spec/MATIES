import subprocess
import sys
import time

import requests

BASE_URL = "http://127.0.0.1:8000"


def wait_for_server(timeout_sec: float = 15.0) -> None:
    deadline = time.time() + timeout_sec
    while time.time() < deadline:
        try:
            r = requests.get(f"{BASE_URL}/", timeout=1.5)
            if r.status_code == 200:
                return
        except Exception:
            pass
        time.sleep(0.3)
    raise RuntimeError("Server MATEIS gagal merespons dalam batas waktu.")


def run_all_tests() -> None:
    proc = subprocess.Popen(
        [sys.executable, "run.py"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    try:
        wait_for_server()

        # 1. Serve frontend HTML & static assets
        r = requests.get(f"{BASE_URL}/")
        assert r.status_code == 200, f"GET / failed: {r.status_code}"
        assert "MATEIS" in r.text
        assert requests.get(f"{BASE_URL}/static/css/styles.css").status_code == 200
        assert requests.get(f"{BASE_URL}/static/js/app.js").status_code == 200

        # 2. Auth: invalid login
        r = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"username": "admin", "password": "wrong"},
        )
        assert r.status_code == 401

        # 3. Auth: login 3 roles
        tokens = {}
        for uname, pwd, expected_role in [
            ("admin", "admin123", "admin"),
            ("ketua", "ketua123", "ketua_kelompok"),
            ("petani1", "petani123", "petani"),
        ]:
            res = requests.post(
                f"{BASE_URL}/api/auth/login",
                json={"username": uname, "password": pwd},
            )
            assert res.status_code == 200, f"Login failed for {uname}: {res.text}"
            body = res.json()
            assert body["user"]["role"] == expected_role
            tokens[uname] = body["access_token"]

        admin_hdr = {"Authorization": f"Bearer {tokens['admin']}"}
        ketua_hdr = {"Authorization": f"Bearer {tokens['ketua']}"}
        petani_hdr = {"Authorization": f"Bearer {tokens['petani1']}"}

        # 4. Dashboard EIS
        r = requests.get(f"{BASE_URL}/api/dashboard", headers=admin_hdr)
        assert r.status_code == 200
        dash = r.json()
        assert dash["kpi"]["total_petani"] >= 6
        assert dash["kpi"]["total_lahan_ha"] > 0
        assert dash["kpi"]["total_kering_kg"] > 0
        assert dash["kpi"]["produktivitas_kg_ha"] > 0
        assert len(dash["grafik_bulanan"]) == 12
        assert len(dash["grafik_tahunan"]) >= 2
        assert len(dash["grafik_kualitas"]) >= 1

        r = requests.get(
            f"{BASE_URL}/api/dashboard?tahun=2026&periode_panen=Panen%20Tengah",
            headers=ketua_hdr,
        )
        assert r.status_code == 200

        # 5. Analisis Perbandingan
        r = requests.get(f"{BASE_URL}/api/analisis/perbandingan?tahun=2026", headers=admin_hdr)
        assert r.status_code == 200
        an = r.json()
        assert len(an["antar_petani"]) >= 6
        assert len(an["antar_periode_panen"]) >= 1
        assert len(an["antar_tahun"]) >= 2

        # 6. RBAC & CRUD Petani
        bad_petani = {
            "kode_petani": "PTN-TEST",
            "nama_petani": "Petani Uji",
            "nik": "3528099999999999",
            "no_hp": "081299998888",
            "alamat": "Desa Uji",
            "kecamatan": "Pakong",
            "kelompok_tani": "Kelompok Uji",
            "status_aktif": True,
        }
        r = requests.post(f"{BASE_URL}/api/petani", json=bad_petani, headers=petani_hdr)
        assert r.status_code == 403

        invalid_nik = dict(bad_petani, nik="123")
        r = requests.post(f"{BASE_URL}/api/petani", json=invalid_nik, headers=admin_hdr)
        assert r.status_code == 422

        r = requests.post(f"{BASE_URL}/api/petani", json=bad_petani, headers=ketua_hdr)
        assert r.status_code == 201
        id_petani = r.json()["id_petani"]

        r = requests.put(
            f"{BASE_URL}/api/petani/{id_petani}",
            json=dict(bad_petani, nama_petani="Petani Uji Update"),
            headers=ketua_hdr,
        )
        assert r.status_code == 200

        r = requests.delete(f"{BASE_URL}/api/petani/{id_petani}", headers=ketua_hdr)
        assert r.status_code == 403

        # 7. CRUD Lahan
        lahan_payload = {
            "id_petani": id_petani,
            "kode_lahan": "LHN-TEST",
            "nama_lahan": "Lahan Uji",
            "lokasi_desa": "Pakong",
            "kecamatan": "Pakong",
            "luas_hektare": 1.5,
            "varietas": "Prancak 95",
            "jenis_lahan": "Tegal",
        }
        r = requests.post(f"{BASE_URL}/api/lahan", json=lahan_payload, headers=admin_hdr)
        assert r.status_code == 201
        id_lahan = r.json()["id_lahan"]

        r = requests.put(
            f"{BASE_URL}/api/lahan/{id_lahan}",
            json=dict(lahan_payload, luas_hektare=2.0),
            headers=ketua_hdr,
        )
        assert r.status_code == 200

        # 8. CRUD Produksi & Validasi berat kering <= basah
        r = requests.post(
            f"{BASE_URL}/api/produksi",
            json={
                "id_lahan": id_lahan,
                "tanggal_panen": "2026-08-15",
                "periode_panen": "Panen Tengah",
                "berat_basah_kg": 1000,
                "berat_kering_kg": 1500,
                "catatan": "Invalid",
            },
            headers=admin_hdr,
        )
        assert r.status_code == 422

        prod_payload = {
            "id_lahan": id_lahan,
            "tanggal_panen": "2026-08-15",
            "periode_panen": "Panen Tengah",
            "berat_basah_kg": 2000,
            "berat_kering_kg": 500,
            "catatan": "Produksi uji",
        }
        r = requests.post(f"{BASE_URL}/api/produksi", json=prod_payload, headers=admin_hdr)
        assert r.status_code == 201
        id_produksi = r.json()["id_produksi"]

        r = requests.put(
            f"{BASE_URL}/api/produksi/{id_produksi}",
            json=prod_payload,
            headers=petani_hdr,
        )
        assert r.status_code == 403

        # 9. CRUD Kualitas
        kual_payload = {
            "id_produksi": id_produksi,
            "kategori_mutu": "Mutu A",
            "warna_daun": "Kuning Keemasan",
            "kondisi_daun": "Utuh & Elastis",
            "kadar_air": 12.5,
            "catatan_mutu": "Uji otomatis",
            "tanggal_uji": "2026-08-16",
        }
        r = requests.post(f"{BASE_URL}/api/kualitas", json=kual_payload, headers=ketua_hdr)
        assert r.status_code == 201
        id_kualitas = r.json()["id_kualitas"]

        r = requests.put(
            f"{BASE_URL}/api/kualitas/{id_kualitas}",
            json=dict(kual_payload, kadar_air=13.0),
            headers=ketua_hdr,
        )
        assert r.status_code == 200

        # 10. Laporan Generate, Detail, Delete
        r = requests.post(
            f"{BASE_URL}/api/laporan",
            json={
                "judul_laporan": "Laporan Uji Otomatis",
                "jenis_laporan": "Eksekutif Terpadu",
                "periode_filter": "Semua Periode",
                "tahun_filter": 2026,
            },
            headers=ketua_hdr,
        )
        assert r.status_code == 201
        id_laporan = r.json()["id_laporan"]

        r = requests.get(f"{BASE_URL}/api/laporan/{id_laporan}/detail", headers=petani_hdr)
        assert r.status_code == 200
        assert len(r.json()["rows"]) >= 1

        # Cleanup semua data uji
        assert requests.delete(f"{BASE_URL}/api/laporan/{id_laporan}", headers=admin_hdr).status_code == 200
        assert requests.delete(f"{BASE_URL}/api/kualitas/{id_kualitas}", headers=admin_hdr).status_code == 200
        assert requests.delete(f"{BASE_URL}/api/produksi/{id_produksi}", headers=admin_hdr).status_code == 200
        assert requests.delete(f"{BASE_URL}/api/lahan/{id_lahan}", headers=admin_hdr).status_code == 200
        assert requests.delete(f"{BASE_URL}/api/petani/{id_petani}", headers=admin_hdr).status_code == 200

        # Logout
        assert requests.post(f"{BASE_URL}/api/auth/logout", json={}, headers=admin_hdr).status_code == 200

        print("ALL_TESTS_PASSED")
    finally:
        proc.terminate()
        proc.wait(timeout=5)


if __name__ == "__main__":
    run_all_tests()
