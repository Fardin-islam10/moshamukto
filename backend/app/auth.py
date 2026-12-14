"""Who is calling, and what they may do.

Supabase Auth checks the password and gives the browser a signed token. This
file checks that signature, then looks the person up in our own staff table.
Having a Supabase account is not enough: only people in that table get in.
"""

from dataclasses import dataclass
from typing import Annotated
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, Request

from app.config import Settings
from app.db import Database


@dataclass(frozen=True)
class Staff:
    id: UUID
    display_name: str
    role: str


class TokenVerifier:
    def __init__(self, settings: Settings) -> None:
        self._issuer = f"{(settings.supabase_url or '').rstrip('/')}/auth/v1"
        # Public keys: they can check a signature but not create one.
        self._keys = (
            jwt.PyJWKClient(f"{self._issuer}/.well-known/jwks.json", lifespan=3600, timeout=10)
            if settings.supabase_url
            else None
        )

    def user_id(self, token: str) -> UUID:
        if self._keys is None:
            raise HTTPException(503, "sign_in_unavailable")
        try:
            claims = jwt.decode(
                token,
                self._keys.get_signing_key_from_jwt(token).key,
                algorithms=["ES256"],
                audience="authenticated",
                issuer=self._issuer,
                leeway=10,
                options={"require": ["exp", "sub", "aud", "iss"]},
            )
            return UUID(claims["sub"])
        except jwt.PyJWKClientConnectionError as error:
            raise HTTPException(503, "sign_in_unavailable") from error
        except (jwt.PyJWTError, ValueError) as error:
            raise HTTPException(401, "not_signed_in") from error


def current_staff(request: Request, db: Database) -> Staff:
    scheme, _, token = request.headers.get("authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(401, "not_signed_in")
    user_id = request.app.state.tokens.user_id(token)
    # Checked on every request, so removing someone takes effect at once.
    person = db.execute("select id, display_name, role from staff where id = %s and is_active", (user_id,)).fetchone()
    if person is None:
        raise HTTPException(403, "not_staff")
    return Staff(**person)


def require(role: str):
    """Allow one role, and admins."""

    def check(staff: "AnyStaff") -> Staff:
        if staff.role not in (role, "admin"):
            raise HTTPException(403, "wrong_role")
        return staff

    return Depends(check, scope="function")


AnyStaff = Annotated[Staff, Depends(current_staff, scope="function")]
Reviewer = Annotated[Staff, require("reviewer")]
Officer = Annotated[Staff, require("officer")]
