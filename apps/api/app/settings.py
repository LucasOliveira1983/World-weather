from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="WW_", extra="ignore")

    # Chaves e URLs ficam só no servidor (nunca no navegador).
    open_meteo_url: str = "https://api.open-meteo.com"
    open_meteo_geocoding_url: str = "https://geocoding-api.open-meteo.com"
    open_meteo_api_key: str | None = None  # plano comercial ou instância própria
    windy_url: str = "https://api.windy.com/webcams/api/v3/webcams"
    windy_api_key: str | None = None  # plano gratuito em api.windy.com
    youtube_url: str = "https://www.googleapis.com/youtube/v3"
    youtube_api_key: str | None = None  # YouTube Data API v3 (Google Cloud), cota gratuita de 10.000 unidades/dia
    awc_url: str = "https://aviationweather.gov"
    nws_user_agent: str = "WORLD WEATHER (contato@exemplo.org)"
    database_url: str = "postgresql://ww:ww@localhost:5432/worldweather"
    redis_url: str | None = None
    forecast_cache_seconds: int = 1800
    geocode_cache_seconds: int = 86400
    daily_upstream_budget: int = 8000  # margem abaixo do limite gratuito de 10.000/dia
    cors_origins: list[str] = ["http://localhost:3000"]


settings = Settings()
