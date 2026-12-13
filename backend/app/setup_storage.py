"""Create the private photo bucket once: python -m app.setup_storage"""

from app.config import get_settings
from app.services.storage import PhotoStorage

if __name__ == "__main__":
    storage = PhotoStorage(get_settings())
    created = storage.create_bucket()
    print(f"Bucket {storage.bucket}:", "created (private)" if created else "already exists")
    storage.close()
