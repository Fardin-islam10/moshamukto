"""Give an existing Supabase account a staff role:

python -m app.add_staff EMAIL ROLE "Display name"

Create the account first in Supabase (Authentication > Users), so its password
is never typed here.
"""

import argparse
import sys

import httpx
import psycopg

from app.config import get_settings
from app.domain import STAFF_ROLES


def find_user_id(email: str) -> str | None:
    settings = get_settings()
    headers = {"apikey": settings.supabase_secret_key.get_secret_value()}
    page = 1
    while True:
        response = httpx.get(
            f"{settings.supabase_url}/auth/v1/admin/users",
            headers=headers,
            params={"page": page, "per_page": 100},
            timeout=20,
        )
        response.raise_for_status()
        users = response.json()["users"]
        for user in users:
            if user.get("email", "").lower() == email.lower():
                return user["id"]
        if len(users) < 100:
            return None
        page += 1


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Give a Supabase account a staff role.")
    parser.add_argument("email")
    parser.add_argument("role", choices=STAFF_ROLES)
    parser.add_argument("name")
    args = parser.parse_args()
    user_id = find_user_id(args.email)
    if user_id is None:
        sys.exit("No Supabase account has this email. Create it first under Authentication > Users.")
    with psycopg.connect(get_settings().database_url.get_secret_value()) as conn:
        conn.execute(
            """
            insert into staff (id, role, display_name) values (%s, %s, %s)
            on conflict (id) do update set role = excluded.role, display_name = excluded.display_name, is_active = true
            """,
            (user_id, args.role, args.name),
        )
    print(f"{args.name} is now {args.role}.")
