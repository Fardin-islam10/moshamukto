import os
import subprocess
import sys

import pytest

from app.config import BACKEND_DIR, Settings

GOOD = "postgresql://user:hidden-pass@db.example:5432/postgres"


@pytest.mark.parametrize(
    "bad",
    [
        "//user:hidden-pass@db.example:5432/postgres",
        "DATABASE_URL=" + GOOD,
        f'"{GOOD}"',
        "postgresql://user:hidden-pass@db.example:5432 /postgres",
        "postgresql://user:hidden-pass@[db.example:5432/postgres",
    ],
)
def test_badly_copied_address_is_refused_without_showing_the_password(bad):
    with pytest.raises(ValueError, match="DATABASE_URL must look like") as error:
        Settings(_env_file=None, database_url=bad)
    assert "hidden-pass" not in str(error.value)


def test_spaces_around_the_address_are_ignored():
    assert Settings(_env_file=None, database_url=f" {GOOD}\n").database_url.get_secret_value() == GOOD


def test_failed_start_does_not_log_the_password():
    result = subprocess.run(
        [sys.executable, "-m", "app.migrate"],
        cwd=BACKEND_DIR,
        env=os.environ | {"DATABASE_URL": "//user:hidden-pass@db.example:5432/postgres"},
        capture_output=True,
        text=True,
    )
    assert result.returncode != 0
    assert "DATABASE_URL must look like" in result.stderr
    assert "hidden-pass" not in result.stdout + result.stderr
