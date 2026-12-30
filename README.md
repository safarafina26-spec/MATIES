# MATEIS — Madura Tobacco Executive Information System

Sistem Informasi Eksekutif untuk Monitoring Produksi dan Kualitas Tembakau Madura pada kelompok tani di Kabupaten Pamekasan.

## Teknologi
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla), Chart.js, jsPDF + AutoTable
- **Backend**: Python 3 + FastAPI + Uvicorn + PyMySQL
- **Database**: MySQL / MariaDB (`mateis_db`) dengan 6 tabel berelasi (`users`, `petani`, `lahan`, `produksi`, `kualitas`, `laporan`)

## Akun Simulasi (Demonstrasi)
Seluruh data awal pada aplikasi diberi label **`SIMULASI`**:
- **Admin**: `admin` / `admin123` (akses penuh tambah, lihat, ubah, hapus seluruh data)
- **Ketua Kelompok Tani**: `ketua` / `ketua123` (kelola data petani, lahan, produksi, kualitas, dan laporan)
- **Petani**: `petani1` / `petani123` (lihat dashboard, kelola produksi milik sendiri, lihat lahan/kualitas sendiri, dan cetak laporan)

## Cara Menjalankan
1. Pastikan MySQL/MariaDB aktif (misalnya melalui XAMPP Control Panel -> Start MySQL pada port `3306`, user `root`, password kosong, atau atur environment variable `MATEIS_DB_HOST`, `MATEIS_DB_PORT`, `MATEIS_DB_USER`, `MATEIS_DB_PASSWORD`, `MATEIS_DB_NAME`).
2. Instal dependensi Python:
   ```bash
   pip install -r requirements.txt
   ```
3. Jalankan server MATEIS:
   ```bash
   python run.py
   ```
4. Buka browser dan akses `http://127.0.0.1:8000`.
