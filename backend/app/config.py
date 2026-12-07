
import os

# =========================================================
# APPLICATION ENVIRONMENT
# =========================================================

APP_ENV = os.getenv("APP_ENV", "development").strip().lower()


# =========================================================
# SECURITY CONFIGURATION
# =========================================================

SECRET = os.getenv("SECRET_KEY", "dev-change-me")

if APP_ENV == "production" and (
    SECRET == "dev-change-me" or len(SECRET) < 32
):
    raise RuntimeError(
        "Production requires SECRET_KEY to contain at least 32 characters"
    )


# =========================================================
# DATABASE CONFIGURATION
# =========================================================

DB_URL = os.getenv(
    "DATABASE_URL",
    "sqlite:///./bhurakshak.db"
)


# =========================================================
# CORS CONFIGURATION
# =========================================================

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]


# =========================================================
# AUTOMATIC SATELLITE REVIEW CONFIGURATION
# =========================================================

# Disabled by default in ALL environments.
#
# To enable automatic review:
# AUTOMATIC_REVIEW_WORKER=true
#
# Accepted true values: 1, true, yes

AUTOMATIC_REVIEW_WORKER = (
    os.getenv("AUTOMATIC_REVIEW_WORKER", "false")
    .strip()
    .lower() in {"1", "true", "yes"}
)


# =========================================================
# SATELLITE ANALYSIS THRESHOLDS
# =========================================================

TH = {
    "ndvi_loss": -0.20,
    "bsi_up": 0.15,
    "bsi_ndvi": -0.10,
    "ndbi_up": 0.15,
    "ndwi": 0.20
}

MIN_PIXELS = 20


# =========================================================
# DISCLAIMER CONFIGURATION
# =========================================================

DISCLAIMER = (
    "This is an AI-assisted preliminary indication. "
    "It is not a legal determination. "
    "Official verification is required."
)

REPORT_DISCLAIMER = (
    "This report is an AI-assisted preliminary indication "
    "of possible land-use change. It is not a legal "
    "determination of illegality. Official verification, "
    "land records, permits, and field inspection are required."
)


# =========================================================
# SATELLITE DATA PROVIDER CONFIGURATION
# =========================================================

PLANETARY_COMPUTER_STAC = (
    "https://planetarycomputer.microsoft.com/api/stac/v1"
)


# =========================================================
# GEOGRAPHIC DATA CONFIGURATION
# =========================================================

PUNE_BOUNDARY_URL = (
    "https://nominatim.openstreetmap.org/search"
)
