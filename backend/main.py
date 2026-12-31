from contextlib import asynccontextmanager
from datetime import date, datetime
from pathlib import Path
import re
from typing import Any, Dict, List, Literal, Optional

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
import pymysql

from backend.database import db_cursor, init_database
from backend.security import (
    create_access_token,
    get_current_user,
    require_roles,
    verify_password,
)
from backend.seed import seed_simulation_data

NAMA_BULAN = [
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
]


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_database()
    seed_simulation_data()
    yield


app = FastAPI(
    title="MATEIS - Madura Tobacco Executive Information System",
    description="Sistem Informasi Eksekutif Monitoring Produksi dan Kualitas Tembakau Madura (Kabupaten Pamekasan)",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# -------------------- SKEMA VALIDASI INPUT (PYDANTIC) --------------------


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=4, max_length=100)


class PetaniPayload(BaseModel):
    kode_petani: str = Field(..., min_length=3, max_length=20)
    nama_petani: str = Field(..., min_length=3, max_length=100)
    nik: str = Field(..., min_length=16, max_length=16)
    no_hp: str = Field(..., min_length=9, max_length=20)
    alamat: str = Field(..., min_length=5, max_length=200)
    kecamatan: str = Field(..., min_length=3, max_length=60)
    kelompok_tani: str = Field(..., min_length=3, max_length=100)
    status_aktif: bool = True

    @field_validator("nik")
    @classmethod
    def validate_nik(cls, v: str) -> str:
        if not re.fullmatch(r"\d{16}", v.strip()):
            raise ValueError("NIK harus terdiri dari tepat 16 digit angka.")
        return v.strip()

    @field_validator("no_hp")
    @classmethod
    def validate_hp(cls, v: str) -> str:
        cleaned = v.strip()
        if not re.fullmatch(r"[0-9+\-\s]{9,20}", cleaned):
            raise ValueError("Nomor HP tidak valid (hanya angka, +, -, spasi).")
        return cleaned


class LahanPayload(BaseModel):
    id_petani: int = Field(..., gt=0)
    kode_lahan: str = Field(..., min_length=3, max_length=20)
    nama_lahan: str = Field(..., min_length=3, max_length=100)
    lokasi_desa: str = Field(..., min_length=2, max_length=80)
    kecamatan: str = Field(..., min_length=3, max_length=60)
    luas_hektare: float = Field(..., gt=0, le=500)
    varietas: str = Field(..., min_length=2, max_length=80)
    jenis_lahan: Literal["Tegal", "Sawah Tadah Hujan", "Perbukitan"] = "Tegal"


class ProduksiPayload(BaseModel):
    id_lahan: int = Field(..., gt=0)
    tanggal_panen: date
    periode_panen: Literal["Panen Awal", "Panen Tengah", "Panen Akhir"]
    berat_basah_kg: float = Field(..., gt=0, le=1_000_000)
    berat_kering_kg: float = Field(..., gt=0, le=1_000_000)
    catatan: Optional[str] = Field(default="", max_length=255)

    @field_validator("berat_kering_kg")
    @classmethod
    def validate_kering(cls, v: float, info) -> float:
        basah = info.data.get("berat_basah_kg")
        if basah is not None and v > basah:
            raise ValueError("Berat kering tidak boleh melebihi berat basah.")
        return v


class KualitasPayload(BaseModel):
    id_produksi: int = Field(..., gt=0)
    kategori_mutu: Literal["Mutu A", "Mutu B", "Mutu C"]
    warna_daun: str = Field(..., min_length=3, max_length=60)
    kondisi_daun: str = Field(..., min_length=3, max_length=80)
    kadar_air: float = Field(..., ge=0, le=100)
    catatan_mutu: Optional[str] = Field(default="", max_length=255)
    tanggal_uji: date


class LaporanPayload(BaseModel):
    judul_laporan: str = Field(..., min_length=5, max_length=150)
    jenis_laporan: Literal["Produksi", "Kualitas", "Eksekutif Terpadu"] = "Eksekutif Terpadu"
    periode_filter: str = Field(default="Semua Periode", max_length=50)
    tahun_filter: Optional[int] = Field(default=None, ge=2000, le=2100)


# -------------------- HELPER --------------------


def _handle_mysql_error(exc: pymysql.MySQLError) -> HTTPException:
    code = exc.args[0] if exc.args else 0
    if code == 1062:
        return HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Data duplikat terdeteksi (kode atau NIK sudah terdaftar).",
        )
    if code in (1451, 1452):
        return HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Relasi data tidak valid atau masih digunakan oleh data lain.",
        )
    return HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail=f"Kesalahan database MySQL: {exc}",
    )


def _build_prod_filters(
    tahun: Optional[int],
    periode_panen: Optional[str],
    kecamatan: Optional[str],
    alias_p: str = "pr",
    alias_l: str = "l",
) -> tuple[str, List[Any]]:
    clauses = ["1=1"]
    params: List[Any] = []
    if tahun:
        clauses.append(f"{alias_p}.tahun_panen = %s")
        params.append(tahun)
    if periode_panen and periode_panen != "Semua":
        clauses.append(f"{alias_p}.periode_panen = %s")
        params.append(periode_panen)
    if kecamatan and kecamatan != "Semua":
        clauses.append(f"{alias_l}.kecamatan = %s")
        params.append(kecamatan)
    return " AND ".join(clauses), params


# -------------------- ENDPOINT AUTENTIKASI --------------------


@app.post("/api/auth/login")
def login(payload: LoginRequest):
    with db_cursor() as cur:
        cur.execute(
            """
            SELECT id_user, username, password_hash, nama_lengkap, role, id_petani, status_aktif
            FROM users
            WHERE username = %s
            """,
            (payload.username.strip(),),
        )
        user = cur.fetchone()

    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Username atau password salah.",
        )
    if not user["status_aktif"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Akun pengguna tidak aktif. Hubungi administrator.",
        )

    token_data = {
        "sub": str(user["id_user"]),
        "id_user": user["id_user"],
        "username": user["username"],
        "nama_lengkap": user["nama_lengkap"],
        "role": user["role"],
        "id_petani": user["id_petani"],
    }
    token = create_access_token(token_data)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id_user": user["id_user"],
            "username": user["username"],
            "nama_lengkap": user["nama_lengkap"],
            "role": user["role"],
            "id_petani": user["id_petani"],
        },
    }


@app.post("/api/auth/logout")
def logout(user: Dict[str, Any] = Depends(get_current_user)):
    return {"message": f"Logout berhasil untuk {user['username']}."}


@app.get("/api/auth/me")
def me(user: Dict[str, Any] = Depends(get_current_user)):
    return {"user": user}


# -------------------- ENDPOINT DASHBOARD EIS & ANALISIS --------------------


@app.get("/api/dashboard")
def get_dashboard(
    tahun: Optional[int] = Query(default=None),
    periode_panen: Optional[str] = Query(default=None),
    kecamatan: Optional[str] = Query(default=None),
    user: Dict[str, Any] = Depends(get_current_user),
):
    where_sql, params = _build_prod_filters(tahun, periode_panen, kecamatan)

    with db_cursor() as cur:
        # Filter options
        cur.execute("SELECT DISTINCT tahun_panen FROM produksi ORDER BY tahun_panen DESC")
        tahun_list = [r["tahun_panen"] for r in cur.fetchall()]

        cur.execute("SELECT DISTINCT kecamatan FROM petani ORDER BY kecamatan ASC")
        kecamatan_list = [r["kecamatan"] for r in cur.fetchall()]

        # Total petani & luas lahan (respecting kecamatan filter if set)
        if kecamatan and kecamatan != "Semua":
            cur.execute(
                "SELECT COUNT(*) AS total_petani FROM petani WHERE status_aktif = 1 AND kecamatan = %s",
                (kecamatan,),
            )
            total_petani = cur.fetchone()["total_petani"]
            cur.execute(
                "SELECT COALESCE(SUM(luas_hektare), 0) AS total_lahan_ha FROM lahan WHERE kecamatan = %s",
                (kecamatan,),
            )
            total_lahan_ha = float(cur.fetchone()["total_lahan_ha"])
        else:
            cur.execute("SELECT COUNT(*) AS total_petani FROM petani WHERE status_aktif = 1")
            total_petani = cur.fetchone()["total_petani"]
            cur.execute("SELECT COALESCE(SUM(luas_hektare), 0) AS total_lahan_ha FROM lahan")
            total_lahan_ha = float(cur.fetchone()["total_lahan_ha"])

        # Produksi KPI
        cur.execute(
            f"""
            SELECT
                COUNT(pr.id_produksi) AS total_panen,
                COALESCE(SUM(pr.berat_basah_kg), 0) AS total_basah_kg,
                COALESCE(SUM(pr.berat_kering_kg), 0) AS total_kering_kg
            FROM produksi pr
            JOIN lahan l ON pr.id_lahan = l.id_lahan
            WHERE {where_sql}
            """,
            params,
        )
        prod_agg = cur.fetchone()
        total_basah_kg = float(prod_agg["total_basah_kg"])
        total_kering_kg = float(prod_agg["total_kering_kg"])
        produktivitas_kg_ha = (
            round(total_kering_kg / total_lahan_ha, 2) if total_lahan_ha > 0 else 0.0
        )

        # Kualitas KPI & distribusi
        cur.execute(
            f"""
            SELECT
                k.kategori_mutu,
                COUNT(*) AS jumlah,
                COALESCE(SUM(pr.berat_kering_kg), 0) AS total_kg,
                COALESCE(AVG(k.kadar_air), 0) AS rata_kadar_air
            FROM kualitas k
            JOIN produksi pr ON k.id_produksi = pr.id_produksi
            JOIN lahan l ON pr.id_lahan = l.id_lahan
            WHERE {where_sql}
            GROUP BY k.kategori_mutu
            ORDER BY k.kategori_mutu ASC
            """,
            params,
        )
        kualitas_rows = cur.fetchall()
        total_uji = sum(r["jumlah"] for r in kualitas_rows)
        mutu_counts = {"Mutu A": 0, "Mutu B": 0, "Mutu C": 0}
        grafik_kualitas = []
        weighted_kadar = 0.0
        for r in kualitas_rows:
            mutu_counts[r["kategori_mutu"]] = r["jumlah"]
            weighted_kadar += float(r["rata_kadar_air"]) * r["jumlah"]
            grafik_kualitas.append(
                {
                    "kategori_mutu": r["kategori_mutu"],
                    "jumlah": r["jumlah"],
                    "total_kg": float(r["total_kg"]),
                    "persentase": round((r["jumlah"] / total_uji) * 100, 2)
                    if total_uji > 0
                    else 0.0,
                }
            )
        persen_mutu_a = (
            round((mutu_counts["Mutu A"] / total_uji) * 100, 2) if total_uji > 0 else 0.0
        )
        persen_mutu_b = (
            round((mutu_counts["Mutu B"] / total_uji) * 100, 2) if total_uji > 0 else 0.0
        )
        persen_mutu_c = (
            round((mutu_counts["Mutu C"] / total_uji) * 100, 2) if total_uji > 0 else 0.0
        )
        rata_kadar_air = round(weighted_kadar / total_uji, 2) if total_uji > 0 else 0.0

        # Grafik produksi bulanan
        cur.execute(
            f"""
            SELECT
                pr.bulan_panen,
                COALESCE(SUM(pr.berat_basah_kg), 0) AS total_basah_kg,
                COALESCE(SUM(pr.berat_kering_kg), 0) AS total_kering_kg
            FROM produksi pr
            JOIN lahan l ON pr.id_lahan = l.id_lahan
            WHERE {where_sql}
            GROUP BY pr.bulan_panen
            ORDER BY pr.bulan_panen ASC
            """,
            params,
        )
        bulan_map = {r["bulan_panen"]: r for r in cur.fetchall()}
        grafik_bulanan = []
        for b in range(1, 13):
            row = bulan_map.get(b)
            grafik_bulanan.append(
                {
                    "bulan": b,
                    "nama_bulan": NAMA_BULAN[b],
                    "total_basah_kg": float(row["total_basah_kg"]) if row else 0.0,
                    "total_kering_kg": float(row["total_kering_kg"]) if row else 0.0,
                }
            )

        # Grafik produksi tahunan (tanpa filter tahun agar tren tahunan selalu terlihat)
        where_no_year, params_no_year = _build_prod_filters(None, periode_panen, kecamatan)
        cur.execute(
            f"""
            SELECT
                pr.tahun_panen,
                COUNT(*) AS jumlah_panen,
                COALESCE(SUM(pr.berat_basah_kg), 0) AS total_basah_kg,
                COALESCE(SUM(pr.berat_kering_kg), 0) AS total_kering_kg
            FROM produksi pr
            JOIN lahan l ON pr.id_lahan = l.id_lahan
            WHERE {where_no_year}
            GROUP BY pr.tahun_panen
            ORDER BY pr.tahun_panen ASC
            """,
            params_no_year,
        )
        grafik_tahunan = [
            {
                "tahun_panen": r["tahun_panen"],
                "jumlah_panen": r["jumlah_panen"],
                "total_basah_kg": float(r["total_basah_kg"]),
                "total_kering_kg": float(r["total_kering_kg"]),
            }
            for r in cur.fetchall()
        ]

        # Ringkasan per kecamatan
        cur.execute(
            f"""
            SELECT
                l.kecamatan,
                COUNT(DISTINCT l.id_petani) AS jumlah_petani,
                COALESCE(SUM(DISTINCT l.luas_hektare), 0) AS luas_ha,
                COALESCE(SUM(pr.berat_kering_kg), 0) AS produksi_kering_kg
            FROM lahan l
            LEFT JOIN produksi pr ON pr.id_lahan = l.id_lahan
                AND ({where_sql.replace('pr.', 'pr.')})
            GROUP BY l.kecamatan
            ORDER BY produksi_kering_kg DESC
            """,
            params,
        )
        ringkasan_kecamatan = [
            {
                "kecamatan": r["kecamatan"],
                "jumlah_petani": r["jumlah_petani"],
                "luas_ha": float(r["luas_ha"]),
                "produksi_kering_kg": float(r["produksi_kering_kg"]),
            }
            for r in cur.fetchall()
        ]

        # Aktivitas panen terbaru
        cur.execute(
            f"""
            SELECT
                pr.id_produksi,
                pr.tanggal_panen,
                pr.periode_panen,
                pr.berat_kering_kg,
                pr.is_simulasi,
                p.nama_petani,
                l.nama_lahan,
                l.kecamatan,
                k.kategori_mutu
            FROM produksi pr
            JOIN petani p ON pr.id_petani = p.id_petani
            JOIN lahan l ON pr.id_lahan = l.id_lahan
            LEFT JOIN kualitas k ON k.id_produksi = pr.id_produksi
            WHERE {where_sql}
            ORDER BY pr.tanggal_panen DESC, pr.id_produksi DESC
            LIMIT 8
            """,
            params,
        )
        terbaru = [
            {
                **r,
                "tanggal_panen": str(r["tanggal_panen"]),
                "berat_kering_kg": float(r["berat_kering_kg"]),
            }
            for r in cur.fetchall()
        ]

    return {
        "kpi": {
            "total_petani": total_petani,
            "total_lahan_ha": round(total_lahan_ha, 2),
            "total_panen": prod_agg["total_panen"],
            "total_basah_kg": round(total_basah_kg, 2),
            "total_kering_kg": round(total_kering_kg, 2),
            "produktivitas_kg_ha": produktivitas_kg_ha,
            "persen_mutu_a": persen_mutu_a,
            "persen_mutu_b": persen_mutu_b,
            "persen_mutu_c": persen_mutu_c,
            "rata_kadar_air": rata_kadar_air,
        },
        "grafik_bulanan": grafik_bulanan,
        "grafik_tahunan": grafik_tahunan,
        "grafik_kualitas": grafik_kualitas,
        "ringkasan_kecamatan": ringkasan_kecamatan,
        "terbaru": terbaru,
        "filter_options": {
            "tahun_list": tahun_list,
            "kecamatan_list": kecamatan_list,
        },
    }


@app.get("/api/analisis/perbandingan")
def get_analisis_perbandingan(
    tahun: Optional[int] = Query(default=None),
    tahun_pembanding: Optional[int] = Query(default=None),
    user: Dict[str, Any] = Depends(get_current_user),
):
    with db_cursor() as cur:
        # Perbandingan antarpetani
        tahun_clause = "AND pr.tahun_panen = %s" if tahun else ""
        params_petani: List[Any] = [tahun] if tahun else []
        cur.execute(
            f"""
            SELECT
                p.id_petani,
                p.kode_petani,
                p.nama_petani,
                p.kecamatan,
                p.kelompok_tani,
                p.is_simulasi,
                COALESCE((SELECT SUM(l2.luas_hektare) FROM lahan l2 WHERE l2.id_petani = p.id_petani), 0) AS total_lahan_ha,
                COUNT(pr.id_produksi) AS jumlah_panen,
                COALESCE(SUM(pr.berat_basah_kg), 0) AS total_basah_kg,
                COALESCE(SUM(pr.berat_kering_kg), 0) AS total_kering_kg,
                SUM(CASE WHEN k.kategori_mutu = 'Mutu A' THEN 1 ELSE 0 END) AS jumlah_mutu_a,
                COUNT(k.id_kualitas) AS total_uji
            FROM petani p
            LEFT JOIN produksi pr ON pr.id_petani = p.id_petani {tahun_clause}
            LEFT JOIN kualitas k ON k.id_produksi = pr.id_produksi
            GROUP BY p.id_petani
            ORDER BY total_kering_kg DESC
            """,
            params_petani,
        )
        antar_petani = []
        for r in cur.fetchall():
            luas = float(r["total_lahan_ha"])
            kering = float(r["total_kering_kg"])
            total_uji = r["total_uji"] or 0
            mutu_a = r["jumlah_mutu_a"] or 0
            antar_petani.append(
                {
                    "id_petani": r["id_petani"],
                    "kode_petani": r["kode_petani"],
                    "nama_petani": r["nama_petani"],
                    "kecamatan": r["kecamatan"],
                    "kelompok_tani": r["kelompok_tani"],
                    "is_simulasi": r["is_simulasi"],
                    "total_lahan_ha": round(luas, 2),
                    "jumlah_panen": r["jumlah_panen"],
                    "total_basah_kg": round(float(r["total_basah_kg"]), 2),
                    "total_kering_kg": round(kering, 2),
                    "produktivitas_kg_ha": round(kering / luas, 2) if luas > 0 else 0.0,
                    "persen_mutu_a": round((mutu_a / total_uji) * 100, 2) if total_uji > 0 else 0.0,
                }
            )

        # Perbandingan antarperiode panen (Awal, Tengah, Akhir)
        where_p = "WHERE pr.tahun_panen = %s" if tahun else ""
        cur.execute(
            f"""
            SELECT
                pr.periode_panen,
                COUNT(pr.id_produksi) AS jumlah_panen,
                COALESCE(SUM(pr.berat_basah_kg), 0) AS total_basah_kg,
                COALESCE(SUM(pr.berat_kering_kg), 0) AS total_kering_kg,
                COALESCE(AVG(k.kadar_air), 0) AS rata_kadar_air,
                SUM(CASE WHEN k.kategori_mutu = 'Mutu A' THEN 1 ELSE 0 END) AS jumlah_mutu_a,
                COUNT(k.id_kualitas) AS total_uji
            FROM produksi pr
            LEFT JOIN kualitas k ON k.id_produksi = pr.id_produksi
            {where_p}
            GROUP BY pr.periode_panen
            ORDER BY FIELD(pr.periode_panen, 'Panen Awal', 'Panen Tengah', 'Panen Akhir')
            """,
            params_petani,
        )
        antar_periode_panen = []
        for r in cur.fetchall():
            total_uji = r["total_uji"] or 0
            mutu_a = r["jumlah_mutu_a"] or 0
            antar_periode_panen.append(
                {
                    "periode_panen": r["periode_panen"],
                    "jumlah_panen": r["jumlah_panen"],
                    "total_basah_kg": round(float(r["total_basah_kg"]), 2),
                    "total_kering_kg": round(float(r["total_kering_kg"]), 2),
                    "rata_kadar_air": round(float(r["rata_kadar_air"]), 2),
                    "persen_mutu_a": round((mutu_a / total_uji) * 100, 2) if total_uji > 0 else 0.0,
                }
            )

        # Perbandingan antar tahun
        cur.execute(
            """
            SELECT
                pr.tahun_panen,
                COUNT(pr.id_produksi) AS jumlah_panen,
                COALESCE(SUM(pr.berat_kering_kg), 0) AS total_kering_kg,
                SUM(CASE WHEN k.kategori_mutu = 'Mutu A' THEN 1 ELSE 0 END) AS jumlah_mutu_a,
                COUNT(k.id_kualitas) AS total_uji
            FROM produksi pr
            LEFT JOIN kualitas k ON k.id_produksi = pr.id_produksi
            GROUP BY pr.tahun_panen
            ORDER BY pr.tahun_panen ASC
            """
        )
        antar_tahun = []
        prev_kering = None
        for r in cur.fetchall():
            kering = float(r["total_kering_kg"])
            pertumbuhan = None
            if prev_kering and prev_kering > 0:
                pertumbuhan = round(((kering - prev_kering) / prev_kering) * 100, 2)
            prev_kering = kering
            total_uji = r["total_uji"] or 0
            mutu_a = r["jumlah_mutu_a"] or 0
            antar_tahun.append(
                {
                    "tahun_panen": r["tahun_panen"],
                    "jumlah_panen": r["jumlah_panen"],
                    "total_kering_kg": round(kering, 2),
                    "pertumbuhan_persen": pertumbuhan,
                    "persen_mutu_a": round((mutu_a / total_uji) * 100, 2) if total_uji > 0 else 0.0,
                }
            )

    return {
        "antar_petani": antar_petani,
        "antar_periode_panen": antar_periode_panen,
        "antar_tahun": antar_tahun,
    }


# -------------------- ENDPOINT PETANI --------------------


@app.get("/api/petani")
def list_petani(
    q: Optional[str] = Query(default=None),
    kecamatan: Optional[str] = Query(default=None),
    user: Dict[str, Any] = Depends(get_current_user),
):
    clauses = ["1=1"]
    params: List[Any] = []
    if user["role"] == "petani":
        if user.get("id_petani"):
            clauses.append("id_petani = %s")
            params.append(user["id_petani"])
        else:
            return []
    if q:
        clauses.append("(nama_petani LIKE %s OR kode_petani LIKE %s OR kelompok_tani LIKE %s)")
        like = f"%{q.strip()}%"
        params.extend([like, like, like])
    if kecamatan and kecamatan != "Semua":
        clauses.append("kecamatan = %s")
        params.append(kecamatan)

    with db_cursor() as cur:
        cur.execute(
            f"""
            SELECT p.*,
                   COALESCE((SELECT SUM(l.luas_hektare) FROM lahan l WHERE l.id_petani = p.id_petani), 0) AS total_lahan_ha
            FROM petani p
            WHERE {' AND '.join(clauses)}
            ORDER BY p.id_petani DESC
            """,
            params,
        )
        rows = cur.fetchall()
        for r in rows:
            r["total_lahan_ha"] = float(r["total_lahan_ha"])
            r["created_at"] = str(r["created_at"])
        return rows


@app.post("/api/petani", status_code=status.HTTP_201_CREATED)
def create_petani(
    payload: PetaniPayload,
    user: Dict[str, Any] = Depends(require_roles("admin", "ketua_kelompok")),
):
    try:
        with db_cursor(commit=True) as cur:
            cur.execute(
                """
                INSERT INTO petani
                (kode_petani, nama_petani, nik, no_hp, alamat, kecamatan, kelompok_tani, status_aktif, is_simulasi)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 0)
                """,
                (
                    payload.kode_petani.strip(),
                    payload.nama_petani.strip(),
                    payload.nik,
                    payload.no_hp,
                    payload.alamat.strip(),
                    payload.kecamatan.strip(),
                    payload.kelompok_tani.strip(),
                    1 if payload.status_aktif else 0,
                ),
            )
            new_id = cur.lastrowid
        return {"message": "Data petani berhasil ditambahkan.", "id_petani": new_id}
    except pymysql.MySQLError as exc:
        raise _handle_mysql_error(exc)


@app.put("/api/petani/{id_petani}")
def update_petani(
    id_petani: int,
    payload: PetaniPayload,
    user: Dict[str, Any] = Depends(require_roles("admin", "ketua_kelompok")),
):
    try:
        with db_cursor(commit=True) as cur:
            cur.execute(
                """
                UPDATE petani
                SET kode_petani=%s, nama_petani=%s, nik=%s, no_hp=%s,
                    alamat=%s, kecamatan=%s, kelompok_tani=%s, status_aktif=%s
                WHERE id_petani=%s
                """,
                (
                    payload.kode_petani.strip(),
                    payload.nama_petani.strip(),
                    payload.nik,
                    payload.no_hp,
                    payload.alamat.strip(),
                    payload.kecamatan.strip(),
                    payload.kelompok_tani.strip(),
                    1 if payload.status_aktif else 0,
                    id_petani,
                ),
            )
            if cur.rowcount == 0:
                raise HTTPException(status_code=404, detail="Data petani tidak ditemukan.")
        return {"message": "Data petani berhasil diperbarui."}
    except pymysql.MySQLError as exc:
        raise _handle_mysql_error(exc)


@app.delete("/api/petani/{id_petani}")
def delete_petani(
    id_petani: int,
    user: Dict[str, Any] = Depends(require_roles("admin")),
):
    try:
        with db_cursor(commit=True) as cur:
            cur.execute("DELETE FROM petani WHERE id_petani = %s", (id_petani,))
            if cur.rowcount == 0:
                raise HTTPException(status_code=404, detail="Data petani tidak ditemukan.")
        return {"message": "Data petani berhasil dihapus."}
    except pymysql.MySQLError as exc:
        raise _handle_mysql_error(exc)


# -------------------- ENDPOINT LAHAN --------------------


@app.get("/api/lahan")
def list_lahan(
    q: Optional[str] = Query(default=None),
    user: Dict[str, Any] = Depends(get_current_user),
):
    clauses = ["1=1"]
    params: List[Any] = []
    if user["role"] == "petani":
        if user.get("id_petani"):
            clauses.append("l.id_petani = %s")
            params.append(user["id_petani"])
        else:
            return []
    if q:
        clauses.append("(l.nama_lahan LIKE %s OR l.kode_lahan LIKE %s OR l.varietas LIKE %s OR p.nama_petani LIKE %s)")
        like = f"%{q.strip()}%"
        params.extend([like, like, like, like])

    with db_cursor() as cur:
        cur.execute(
            f"""
            SELECT l.*, p.nama_petani, p.kode_petani
            FROM lahan l
            JOIN petani p ON l.id_petani = p.id_petani
            WHERE {' AND '.join(clauses)}
            ORDER BY l.id_lahan DESC
            """,
            params,
        )
        rows = cur.fetchall()
        for r in rows:
            r["luas_hektare"] = float(r["luas_hektare"])
            r["created_at"] = str(r["created_at"])
        return rows


@app.post("/api/lahan", status_code=status.HTTP_201_CREATED)
def create_lahan(
    payload: LahanPayload,
    user: Dict[str, Any] = Depends(require_roles("admin", "ketua_kelompok")),
):
    try:
        with db_cursor(commit=True) as cur:
            cur.execute("SELECT id_petani FROM petani WHERE id_petani = %s", (payload.id_petani,))
            if not cur.fetchone():
                raise HTTPException(status_code=400, detail="Petani tidak ditemukan.")
            cur.execute(
                """
                INSERT INTO lahan
                (id_petani, kode_lahan, nama_lahan, lokasi_desa, kecamatan, luas_hektare, varietas, jenis_lahan, is_simulasi)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 0)
                """,
                (
                    payload.id_petani,
                    payload.kode_lahan.strip(),
                    payload.nama_lahan.strip(),
                    payload.lokasi_desa.strip(),
                    payload.kecamatan.strip(),
                    payload.luas_hektare,
                    payload.varietas.strip(),
                    payload.jenis_lahan,
                ),
            )
            new_id = cur.lastrowid
        return {"message": "Data lahan berhasil ditambahkan.", "id_lahan": new_id}
    except pymysql.MySQLError as exc:
        raise _handle_mysql_error(exc)


@app.put("/api/lahan/{id_lahan}")
def update_lahan(
    id_lahan: int,
    payload: LahanPayload,
    user: Dict[str, Any] = Depends(require_roles("admin", "ketua_kelompok")),
):
    try:
        with db_cursor(commit=True) as cur:
            cur.execute(
                """
                UPDATE lahan
                SET id_petani=%s, kode_lahan=%s, nama_lahan=%s, lokasi_desa=%s,
                    kecamatan=%s, luas_hektare=%s, varietas=%s, jenis_lahan=%s
                WHERE id_lahan=%s
                """,
                (
                    payload.id_petani,
                    payload.kode_lahan.strip(),
                    payload.nama_lahan.strip(),
                    payload.lokasi_desa.strip(),
                    payload.kecamatan.strip(),
                    payload.luas_hektare,
                    payload.varietas.strip(),
                    payload.jenis_lahan,
                    id_lahan,
                ),
            )
            if cur.rowcount == 0:
                raise HTTPException(status_code=404, detail="Data lahan tidak ditemukan.")
        return {"message": "Data lahan berhasil diperbarui."}
    except pymysql.MySQLError as exc:
        raise _handle_mysql_error(exc)


@app.delete("/api/lahan/{id_lahan}")
def delete_lahan(
    id_lahan: int,
    user: Dict[str, Any] = Depends(require_roles("admin")),
):
    try:
        with db_cursor(commit=True) as cur:
            cur.execute("DELETE FROM lahan WHERE id_lahan = %s", (id_lahan,))
            if cur.rowcount == 0:
                raise HTTPException(status_code=404, detail="Data lahan tidak ditemukan.")
        return {"message": "Data lahan berhasil dihapus."}
    except pymysql.MySQLError as exc:
        raise _handle_mysql_error(exc)


# -------------------- ENDPOINT PRODUKSI --------------------


@app.get("/api/produksi")
def list_produksi(
    tahun: Optional[int] = Query(default=None),
    periode_panen: Optional[str] = Query(default=None),
    user: Dict[str, Any] = Depends(get_current_user),
):
    clauses = ["1=1"]
    params: List[Any] = []
    if user["role"] == "petani":
        if user.get("id_petani"):
            clauses.append("pr.id_petani = %s")
            params.append(user["id_petani"])
        else:
            return []
    if tahun:
        clauses.append("pr.tahun_panen = %s")
        params.append(tahun)
    if periode_panen and periode_panen != "Semua":
        clauses.append("pr.periode_panen = %s")
        params.append(periode_panen)

    with db_cursor() as cur:
        cur.execute(
            f"""
            SELECT pr.*, p.nama_petani, l.nama_lahan, l.kode_lahan, l.varietas, l.kecamatan
            FROM produksi pr
            JOIN petani p ON pr.id_petani = p.id_petani
            JOIN lahan l ON pr.id_lahan = l.id_lahan
            WHERE {' AND '.join(clauses)}
            ORDER BY pr.tanggal_panen DESC, pr.id_produksi DESC
            """,
            params,
        )
        rows = cur.fetchall()
        for r in rows:
            r["tanggal_panen"] = str(r["tanggal_panen"])
            r["berat_basah_kg"] = float(r["berat_basah_kg"])
            r["berat_kering_kg"] = float(r["berat_kering_kg"])
            r["created_at"] = str(r["created_at"])
        return rows


@app.post("/api/produksi", status_code=status.HTTP_201_CREATED)
def create_produksi(
    payload: ProduksiPayload,
    user: Dict[str, Any] = Depends(require_roles("admin", "ketua_kelompok", "petani")),
):
    try:
        with db_cursor(commit=True) as cur:
            cur.execute("SELECT id_lahan, id_petani FROM lahan WHERE id_lahan = %s", (payload.id_lahan,))
            lahan = cur.fetchone()
            if not lahan:
                raise HTTPException(status_code=400, detail="Lahan tidak ditemukan.")
            if user["role"] == "petani" and lahan["id_petani"] != user.get("id_petani"):
                raise HTTPException(
                    status_code=403,
                    detail="Anda hanya dapat mencatat produksi pada lahan milik sendiri.",
                )
            cur.execute(
                """
                INSERT INTO produksi
                (id_lahan, id_petani, tanggal_panen, periode_panen, tahun_panen, bulan_panen,
                 berat_basah_kg, berat_kering_kg, catatan, is_simulasi)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 0)
                """,
                (
                    payload.id_lahan,
                    lahan["id_petani"],
                    payload.tanggal_panen,
                    payload.periode_panen,
                    payload.tanggal_panen.year,
                    payload.tanggal_panen.month,
                    payload.berat_basah_kg,
                    payload.berat_kering_kg,
                    (payload.catatan or "").strip(),
                ),
            )
            new_id = cur.lastrowid
        return {"message": "Data produksi berhasil ditambahkan.", "id_produksi": new_id}
    except pymysql.MySQLError as exc:
        raise _handle_mysql_error(exc)


@app.put("/api/produksi/{id_produksi}")
def update_produksi(
    id_produksi: int,
    payload: ProduksiPayload,
    user: Dict[str, Any] = Depends(require_roles("admin", "ketua_kelompok", "petani")),
):
    try:
        with db_cursor(commit=True) as cur:
            cur.execute("SELECT id_petani FROM produksi WHERE id_produksi = %s", (id_produksi,))
            existing = cur.fetchone()
            if not existing:
                raise HTTPException(status_code=404, detail="Data produksi tidak ditemukan.")
            if user["role"] == "petani" and existing["id_petani"] != user.get("id_petani"):
                raise HTTPException(status_code=403, detail="Akses ditolak untuk data petani lain.")

            cur.execute("SELECT id_petani FROM lahan WHERE id_lahan = %s", (payload.id_lahan,))
            lahan = cur.fetchone()
            if not lahan:
                raise HTTPException(status_code=400, detail="Lahan tidak ditemukan.")
            if user["role"] == "petani" and lahan["id_petani"] != user.get("id_petani"):
                raise HTTPException(status_code=403, detail="Lahan bukan milik Anda.")

            cur.execute(
                """
                UPDATE produksi
                SET id_lahan=%s, id_petani=%s, tanggal_panen=%s, periode_panen=%s,
                    tahun_panen=%s, bulan_panen=%s, berat_basah_kg=%s, berat_kering_kg=%s, catatan=%s
                WHERE id_produksi=%s
                """,
                (
                    payload.id_lahan,
                    lahan["id_petani"],
                    payload.tanggal_panen,
                    payload.periode_panen,
                    payload.tanggal_panen.year,
                    payload.tanggal_panen.month,
                    payload.berat_basah_kg,
                    payload.berat_kering_kg,
                    (payload.catatan or "").strip(),
                    id_produksi,
                ),
            )
        return {"message": "Data produksi berhasil diperbarui."}
    except pymysql.MySQLError as exc:
        raise _handle_mysql_error(exc)


@app.delete("/api/produksi/{id_produksi}")
def delete_produksi(
    id_produksi: int,
    user: Dict[str, Any] = Depends(require_roles("admin", "ketua_kelompok")),
):
    try:
        with db_cursor(commit=True) as cur:
            cur.execute("DELETE FROM produksi WHERE id_produksi = %s", (id_produksi,))
            if cur.rowcount == 0:
                raise HTTPException(status_code=404, detail="Data produksi tidak ditemukan.")
        return {"message": "Data produksi berhasil dihapus."}
    except pymysql.MySQLError as exc:
        raise _handle_mysql_error(exc)


# -------------------- ENDPOINT KUALITAS --------------------


@app.get("/api/kualitas")
def list_kualitas(
    kategori_mutu: Optional[str] = Query(default=None),
    user: Dict[str, Any] = Depends(get_current_user),
):
    clauses = ["1=1"]
    params: List[Any] = []
    if user["role"] == "petani":
        if user.get("id_petani"):
            clauses.append("pr.id_petani = %s")
            params.append(user["id_petani"])
        else:
            return []
    if kategori_mutu and kategori_mutu != "Semua":
        clauses.append("k.kategori_mutu = %s")
        params.append(kategori_mutu)

    with db_cursor() as cur:
        cur.execute(
            f"""
            SELECT k.*, pr.tanggal_panen, pr.periode_panen, pr.berat_kering_kg,
                   p.nama_petani, l.nama_lahan, l.varietas
            FROM kualitas k
            JOIN produksi pr ON k.id_produksi = pr.id_produksi
            JOIN petani p ON pr.id_petani = p.id_petani
            JOIN lahan l ON pr.id_lahan = l.id_lahan
            WHERE {' AND '.join(clauses)}
            ORDER BY k.tanggal_uji DESC, k.id_kualitas DESC
            """,
            params,
        )
        rows = cur.fetchall()
        for r in rows:
            r["kadar_air"] = float(r["kadar_air"])
            r["berat_kering_kg"] = float(r["berat_kering_kg"])
            r["tanggal_uji"] = str(r["tanggal_uji"])
            r["tanggal_panen"] = str(r["tanggal_panen"])
            r["created_at"] = str(r["created_at"])
        return rows


@app.post("/api/kualitas", status_code=status.HTTP_201_CREATED)
def create_kualitas(
    payload: KualitasPayload,
    user: Dict[str, Any] = Depends(require_roles("admin", "ketua_kelompok")),
):
    try:
        with db_cursor(commit=True) as cur:
            cur.execute("SELECT id_produksi FROM produksi WHERE id_produksi = %s", (payload.id_produksi,))
            if not cur.fetchone():
                raise HTTPException(status_code=400, detail="Data produksi tidak ditemukan.")
            cur.execute(
                """
                INSERT INTO kualitas
                (id_produksi, kategori_mutu, warna_daun, kondisi_daun, kadar_air, catatan_mutu, tanggal_uji, is_simulasi)
                VALUES (%s, %s, %s, %s, %s, %s, %s, 0)
                """,
                (
                    payload.id_produksi,
                    payload.kategori_mutu,
                    payload.warna_daun.strip(),
                    payload.kondisi_daun.strip(),
                    payload.kadar_air,
                    (payload.catatan_mutu or "").strip(),
                    payload.tanggal_uji,
                ),
            )
            new_id = cur.lastrowid
        return {"message": "Data kualitas tembakau berhasil ditambahkan.", "id_kualitas": new_id}
    except pymysql.MySQLError as exc:
        raise _handle_mysql_error(exc)


@app.put("/api/kualitas/{id_kualitas}")
def update_kualitas(
    id_kualitas: int,
    payload: KualitasPayload,
    user: Dict[str, Any] = Depends(require_roles("admin", "ketua_kelompok")),
):
    try:
        with db_cursor(commit=True) as cur:
            cur.execute(
                """
                UPDATE kualitas
                SET id_produksi=%s, kategori_mutu=%s, warna_daun=%s, kondisi_daun=%s,
                    kadar_air=%s, catatan_mutu=%s, tanggal_uji=%s
                WHERE id_kualitas=%s
                """,
                (
                    payload.id_produksi,
                    payload.kategori_mutu,
                    payload.warna_daun.strip(),
                    payload.kondisi_daun.strip(),
                    payload.kadar_air,
                    (payload.catatan_mutu or "").strip(),
                    payload.tanggal_uji,
                    id_kualitas,
                ),
            )
            if cur.rowcount == 0:
                raise HTTPException(status_code=404, detail="Data kualitas tidak ditemukan.")
        return {"message": "Data kualitas tembakau berhasil diperbarui."}
    except pymysql.MySQLError as exc:
        raise _handle_mysql_error(exc)


@app.delete("/api/kualitas/{id_kualitas}")
def delete_kualitas(
    id_kualitas: int,
    user: Dict[str, Any] = Depends(require_roles("admin", "ketua_kelompok")),
):
    try:
        with db_cursor(commit=True) as cur:
            cur.execute("DELETE FROM kualitas WHERE id_kualitas = %s", (id_kualitas,))
            if cur.rowcount == 0:
                raise HTTPException(status_code=404, detail="Data kualitas tidak ditemukan.")
        return {"message": "Data kualitas tembakau berhasil dihapus."}
    except pymysql.MySQLError as exc:
        raise _handle_mysql_error(exc)


# -------------------- ENDPOINT LAPORAN --------------------


@app.get("/api/laporan")
def list_laporan(user: Dict[str, Any] = Depends(get_current_user)):
    with db_cursor() as cur:
        cur.execute(
            """
            SELECT lp.*, u.nama_lengkap AS pembuat
            FROM laporan lp
            JOIN users u ON lp.dibuat_oleh = u.id_user
            ORDER BY lp.created_at DESC, lp.id_laporan DESC
            """
        )
        rows = cur.fetchall()
        for r in rows:
            r["total_lahan_ha"] = float(r["total_lahan_ha"])
            r["total_produksi_kg"] = float(r["total_produksi_kg"])
            r["produktivitas_kg_ha"] = float(r["produktivitas_kg_ha"])
            r["persen_mutu_a"] = float(r["persen_mutu_a"])
            r["created_at"] = str(r["created_at"])
        return rows


@app.post("/api/laporan", status_code=status.HTTP_201_CREATED)
def generate_laporan(
    payload: LaporanPayload,
    user: Dict[str, Any] = Depends(get_current_user),
):
    periode_val = payload.periode_filter if payload.periode_filter != "Semua" else "Semua Periode"
    where_sql, params = _build_prod_filters(
        payload.tahun_filter,
        None if periode_val == "Semua Periode" else periode_val,
        None,
    )

    with db_cursor(commit=True) as cur:
        cur.execute("SELECT COUNT(*) AS cnt FROM petani WHERE status_aktif = 1")
        total_petani = cur.fetchone()["cnt"]
        cur.execute("SELECT COALESCE(SUM(luas_hektare), 0) AS ha FROM lahan")
        total_lahan_ha = float(cur.fetchone()["ha"])

        cur.execute(
            f"""
            SELECT COALESCE(SUM(pr.berat_kering_kg), 0) AS total_kering
            FROM produksi pr
            JOIN lahan l ON pr.id_lahan = l.id_lahan
            WHERE {where_sql}
            """,
            params,
        )
        total_produksi_kg = float(cur.fetchone()["total_kering"])
        produktivitas = round(total_produksi_kg / total_lahan_ha, 2) if total_lahan_ha > 0 else 0.0

        cur.execute(
            f"""
            SELECT
                COUNT(*) AS total_uji,
                SUM(CASE WHEN k.kategori_mutu = 'Mutu A' THEN 1 ELSE 0 END) AS mutu_a
            FROM kualitas k
            JOIN produksi pr ON k.id_produksi = pr.id_produksi
            JOIN lahan l ON pr.id_lahan = l.id_lahan
            WHERE {where_sql}
            """,
            params,
        )
        q_row = cur.fetchone()
        total_uji = q_row["total_uji"] or 0
        mutu_a = q_row["mutu_a"] or 0
        persen_mutu_a = round((mutu_a / total_uji) * 100, 2) if total_uji > 0 else 0.0

        kode_laporan = f"LAP-{datetime.now().strftime('%Y%m%d%H%M%S')}"
        cur.execute(
            """
            INSERT INTO laporan
            (kode_laporan, judul_laporan, jenis_laporan, periode_filter, tahun_filter,
             total_petani, total_lahan_ha, total_produksi_kg, produktivitas_kg_ha, persen_mutu_a,
             dibuat_oleh, is_simulasi)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 0)
            """,
            (
                kode_laporan,
                payload.judul_laporan.strip(),
                payload.jenis_laporan,
                periode_val,
                payload.tahun_filter,
                total_petani,
                total_lahan_ha,
                total_produksi_kg,
                produktivitas,
                persen_mutu_a,
                user["id_user"],
            ),
        )
        new_id = cur.lastrowid

    return {"message": "Laporan berhasil dibuat dan disimpan.", "id_laporan": new_id, "kode_laporan": kode_laporan}


@app.get("/api/laporan/{id_laporan}/detail")
def get_laporan_detail(id_laporan: int, user: Dict[str, Any] = Depends(get_current_user)):
    with db_cursor() as cur:
        cur.execute(
            """
            SELECT lp.*, u.nama_lengkap AS pembuat
            FROM laporan lp
            JOIN users u ON lp.dibuat_oleh = u.id_user
            WHERE lp.id_laporan = %s
            """,
            (id_laporan,),
        )
        lap = cur.fetchone()
        if not lap:
            raise HTTPException(status_code=404, detail="Laporan tidak ditemukan.")

        lap["total_lahan_ha"] = float(lap["total_lahan_ha"])
        lap["total_produksi_kg"] = float(lap["total_produksi_kg"])
        lap["produktivitas_kg_ha"] = float(lap["produktivitas_kg_ha"])
        lap["persen_mutu_a"] = float(lap["persen_mutu_a"])
        lap["created_at"] = str(lap["created_at"])

        periode = None if lap["periode_filter"] in ("Semua Periode", "Semua") else lap["periode_filter"]
        where_sql, params = _build_prod_filters(lap["tahun_filter"], periode, None)

        cur.execute(
            f"""
            SELECT
                pr.tanggal_panen,
                pr.periode_panen,
                p.nama_petani,
                p.kelompok_tani,
                l.nama_lahan,
                l.kecamatan,
                l.varietas,
                l.luas_hektare,
                pr.berat_basah_kg,
                pr.berat_kering_kg,
                COALESCE(k.kategori_mutu, '-') AS kategori_mutu,
                COALESCE(k.warna_daun, '-') AS warna_daun,
                COALESCE(k.kondisi_daun, '-') AS kondisi_daun,
                k.kadar_air
            FROM produksi pr
            JOIN petani p ON pr.id_petani = p.id_petani
            JOIN lahan l ON pr.id_lahan = l.id_lahan
            LEFT JOIN kualitas k ON k.id_produksi = pr.id_produksi
            WHERE {where_sql}
            ORDER BY pr.tanggal_panen DESC
            """,
            params,
        )
        detail_rows = []
        for r in cur.fetchall():
            detail_rows.append(
                {
                    **r,
                    "tanggal_panen": str(r["tanggal_panen"]),
                    "luas_hektare": float(r["luas_hektare"]),
                    "berat_basah_kg": float(r["berat_basah_kg"]),
                    "berat_kering_kg": float(r["berat_kering_kg"]),
                    "kadar_air": float(r["kadar_air"]) if r["kadar_air"] is not None else None,
                }
            )

    return {"laporan": lap, "rows": detail_rows}


@app.delete("/api/laporan/{id_laporan}")
def delete_laporan(
    id_laporan: int,
    user: Dict[str, Any] = Depends(require_roles("admin", "ketua_kelompok")),
):
    with db_cursor(commit=True) as cur:
        cur.execute("DELETE FROM laporan WHERE id_laporan = %s", (id_laporan,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Laporan tidak ditemukan.")
    return {"message": "Laporan berhasil dihapus."}


# -------------------- SERVING FRONTEND --------------------

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"
if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")


@app.get("/")
def serve_index():
    return FileResponse(str(FRONTEND_DIR / "index.html"))
