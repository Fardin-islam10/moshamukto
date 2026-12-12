from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def test_health_works_without_a_database():
    with TestClient(create_app(Settings(_env_file=None, database_url=None))) as client:
        assert client.get("/health").json() == {"status": "ok"}
        assert client.get("/health/ready").status_code == 503
        assert client.get("/api/v1/areas").status_code == 503


def test_unreachable_database_gives_503_not_a_crash():
    url = "postgresql://nobody:secret-value@127.0.0.1:1/none"
    with TestClient(create_app(Settings(_env_file=None, database_url=url))) as client:
        response = client.get("/health/ready")
        assert response.status_code == 503
        assert "secret-value" not in response.text
        assert client.get("/health").status_code == 200


def test_ready_with_a_database(client):
    assert client.get("/health/ready").json() == {"status": "ready"}


def test_areas(client):
    assert client.get("/api/v1/areas").json() == [
        "dhanmondi", "gulshan", "lalbagh", "mirpur", "mohammadpur", "uttara",
    ]


def test_only_allowed_sites_can_call_the_api(client):
    allowed = client.get("/health", headers={"Origin": "https://app.example"})
    other = client.get("/health", headers={"Origin": "https://evil.example"})
    assert allowed.headers["access-control-allow-origin"] == "https://app.example"
    assert "access-control-allow-origin" not in other.headers
