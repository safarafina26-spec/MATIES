from contextlib import contextmanager
from pathlib import Path
from typing import Generator

import pymysql
from pymysql.cursors import DictCursor

from backend.config import settings


def get_server_connection() -> pymysql.connections.Connection:
    """Membuka koneksi ke server MySQL tanpa memilih database."""
    return pymysql.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USER,
        password=settings.DB_PASSWORD,
        charset="utf8mb4",
        cursorclass=DictCursor,
        autocommit=False,
    )


def get_db_connection() -> pymysql.connections.Connection:
    """Membuka koneksi ke database mateis_db."""
    return pymysql.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USER,
        password=settings.DB_PASSWORD,
        database=settings.DB_NAME,
        charset="utf8mb4",
        cursorclass=DictCursor,
        autocommit=False,
    )


@contextmanager
def db_cursor(commit: bool = False) -> Generator[DictCursor, None, None]:
    """Context manager transaksi database MySQL."""
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            yield cursor
        if commit:
            conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_database() -> None:
    """Membuat database dan seluruh tabel dari schema.sql jika belum ada."""
    schema_path = Path(__file__).resolve().parent.parent / "database" / "schema.sql"
    raw_lines = schema_path.read_text(encoding="utf-8").splitlines()
    clean_sql = "\n".join(
        line for line in raw_lines if not line.lstrip().startswith("--")
    )
    statements = [stmt.strip() for stmt in clean_sql.split(";") if stmt.strip()]
    conn = get_server_connection()
    try:
        with conn.cursor() as cursor:
            for stmt in statements:
                cursor.execute(stmt)
        conn.commit()
    finally:
        conn.close()
