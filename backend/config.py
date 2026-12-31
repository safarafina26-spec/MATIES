import os


class Settings:
    """Konfigurasi koneksi database MySQL dan keamanan aplikasi MATEIS."""

    DB_HOST: str = os.getenv("MATEIS_DB_HOST", "127.0.0.1")
    DB_PORT: int = int(os.getenv("MATEIS_DB_PORT", "3306"))
    DB_USER: str = os.getenv("MATEIS_DB_USER", "root")
    DB_PASSWORD: str = os.getenv("MATEIS_DB_PASSWORD", "")
    DB_NAME: str = os.getenv("MATEIS_DB_NAME", "mateis_db")

    SECRET_KEY: str = os.getenv(
        "MATEIS_SECRET_KEY",
        "mateis-pamekasan-eis-secret-key-2026-ubah-di-produksi",
    )
    TOKEN_TTL_SECONDS: int = int(os.getenv("MATEIS_TOKEN_TTL", str(60 * 60 * 12)))


settings = Settings()
