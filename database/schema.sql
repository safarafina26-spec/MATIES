-- Skema Database MATEIS (Madura Tobacco Executive Information System)
-- Kabupaten Pamekasan

CREATE DATABASE IF NOT EXISTS mateis_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE mateis_db;

CREATE TABLE IF NOT EXISTS petani (
    id_petani INT AUTO_INCREMENT PRIMARY KEY,
    kode_petani VARCHAR(20) NOT NULL UNIQUE,
    nama_petani VARCHAR(100) NOT NULL,
    nik VARCHAR(16) NOT NULL UNIQUE,
    no_hp VARCHAR(20) NOT NULL,
    alamat VARCHAR(200) NOT NULL,
    kecamatan VARCHAR(60) NOT NULL,
    kelompok_tani VARCHAR(100) NOT NULL,
    status_aktif TINYINT(1) NOT NULL DEFAULT 1,
    is_simulasi TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
    id_user INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nama_lengkap VARCHAR(100) NOT NULL,
    role ENUM('admin', 'ketua_kelompok', 'petani') NOT NULL,
    id_petani INT NULL,
    status_aktif TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_petani FOREIGN KEY (id_petani)
        REFERENCES petani(id_petani)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lahan (
    id_lahan INT AUTO_INCREMENT PRIMARY KEY,
    id_petani INT NOT NULL,
    kode_lahan VARCHAR(20) NOT NULL UNIQUE,
    nama_lahan VARCHAR(100) NOT NULL,
    lokasi_desa VARCHAR(80) NOT NULL,
    kecamatan VARCHAR(60) NOT NULL,
    luas_hektare DECIMAL(8,2) NOT NULL,
    varietas VARCHAR(80) NOT NULL,
    jenis_lahan ENUM('Tegal', 'Sawah Tadah Hujan', 'Perbukitan') NOT NULL DEFAULT 'Tegal',
    is_simulasi TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_lahan_petani FOREIGN KEY (id_petani)
        REFERENCES petani(id_petani)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS produksi (
    id_produksi INT AUTO_INCREMENT PRIMARY KEY,
    id_lahan INT NOT NULL,
    id_petani INT NOT NULL,
    tanggal_panen DATE NOT NULL,
    periode_panen ENUM('Panen Awal', 'Panen Tengah', 'Panen Akhir') NOT NULL,
    tahun_panen INT NOT NULL,
    bulan_panen TINYINT NOT NULL,
    berat_basah_kg DECIMAL(10,2) NOT NULL,
    berat_kering_kg DECIMAL(10,2) NOT NULL,
    catatan VARCHAR(255) NULL,
    is_simulasi TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_produksi_lahan FOREIGN KEY (id_lahan)
        REFERENCES lahan(id_lahan)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_produksi_petani FOREIGN KEY (id_petani)
        REFERENCES petani(id_petani)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS kualitas (
    id_kualitas INT AUTO_INCREMENT PRIMARY KEY,
    id_produksi INT NOT NULL,
    kategori_mutu ENUM('Mutu A', 'Mutu B', 'Mutu C') NOT NULL,
    warna_daun VARCHAR(60) NOT NULL,
    kondisi_daun VARCHAR(80) NOT NULL,
    kadar_air DECIMAL(5,2) NOT NULL,
    catatan_mutu VARCHAR(255) NULL,
    tanggal_uji DATE NOT NULL,
    is_simulasi TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_kualitas_produksi FOREIGN KEY (id_produksi)
        REFERENCES produksi(id_produksi)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS laporan (
    id_laporan INT AUTO_INCREMENT PRIMARY KEY,
    kode_laporan VARCHAR(30) NOT NULL UNIQUE,
    judul_laporan VARCHAR(150) NOT NULL,
    jenis_laporan ENUM('Produksi', 'Kualitas', 'Eksekutif Terpadu') NOT NULL,
    periode_filter VARCHAR(50) NOT NULL,
    tahun_filter INT NULL,
    total_petani INT NOT NULL DEFAULT 0,
    total_lahan_ha DECIMAL(10,2) NOT NULL DEFAULT 0,
    total_produksi_kg DECIMAL(12,2) NOT NULL DEFAULT 0,
    produktivitas_kg_ha DECIMAL(10,2) NOT NULL DEFAULT 0,
    persen_mutu_a DECIMAL(5,2) NOT NULL DEFAULT 0,
    dibuat_oleh INT NOT NULL,
    is_simulasi TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_laporan_user FOREIGN KEY (dibuat_oleh)
        REFERENCES users(id_user)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;
