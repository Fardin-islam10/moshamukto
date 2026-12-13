"""Private tracking codes that let a resident follow a report without an account."""

import hashlib
import secrets

# No 0/O, 1/I/L or U, so codes are easy to read aloud and copy by hand.
ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ"
LENGTH = 12  # about 59 bits, far too many combinations to guess


def new_code() -> str:
    """A code such as 7KQ4-9XHM-2TRB."""
    letters = "".join(secrets.choice(ALPHABET) for _ in range(LENGTH))
    return "-".join(letters[i : i + 4] for i in range(0, LENGTH, 4))


def hash_code(code: str) -> str:
    """The form stored in the database. Ignores spaces, hyphens and capitals."""
    normalised = "".join(character for character in code.upper() if character.isalnum())
    return hashlib.sha256(normalised.encode()).hexdigest()
