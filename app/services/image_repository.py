import datetime
import logging
import re
from pathlib import Path
from typing import TypedDict

logger = logging.getLogger(__name__)


class ImageItem(TypedDict):
    path: Path
    date: datetime.date


class ImageRepository:
    IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"}

    def __init__(self, root_dir: str | Path):
        self.root_dir = Path(root_dir)
        self.images: list[ImageItem] = []
        if self.root_dir.exists() and self.root_dir.is_dir():
            self._prepare_images_repository()

    def _extract_date_from_file(self, file: Path) -> datetime.date | None:
        date_patterns = [
            r"(\d{4})[-_](\d{2})[-_](\d{2})",  # YYYY-MM-DD or YYYY_MM_DD
            r"(\d{4})(\d{2})(\d{2})",  # YYYYMMDD
        ]

        for pattern in date_patterns:
            match = re.search(pattern, file.stem)
            if not match:
                continue

            date_str = "-".join(match.groups())
            try:
                _date = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()
                if datetime.date(1970, 1, 1) <= _date <= datetime.date.today():
                    return _date
                else:
                    mdate_value, cdate_value = (
                        file.stat().st_mtime,
                        file.stat().st_ctime,
                    )
                    # select which one is earlier and use that as fallback
                    fallback_date = (
                        datetime.date.fromtimestamp(mdate_value)
                        if mdate_value < cdate_value
                        else datetime.date.fromtimestamp(cdate_value)
                    )
                    logger.warning(
                        "Extracted date for %s is out of valid range: %s. Using fallback date: %s",
                        file.name,
                        _date,
                        fallback_date,
                    )
                    return fallback_date
            except ValueError:
                logger.warning("Invalid extracted date for %s: %s", file.name, date_str)
                return None
        return None

    def _prepare_images_repository(self):
        all_image_files = [
            file
            for file in self.root_dir.rglob("*")
            if file.is_file() and file.suffix.lower() in self.IMAGE_EXTENSIONS
        ]

        file_dates: dict[Path, datetime.date] = {}
        for file in all_image_files:
            try:
                created_date = datetime.date.fromtimestamp(file.stat().st_ctime)
            except OSError:
                logger.warning("Could not read file metadata for %s", file)
                continue

            extracted_date = self._extract_date_from_file(file)
            file_dates[file] = extracted_date or created_date

        self.images = [{"path": file, "date": file_dates[file]} for file in file_dates]
        self.images.sort(key=lambda image: image["date"], reverse=True)

        if self.images:
            logger.info(
                "Loaded %d images from %s (%s to %s)",
                len(self.images),
                self.root_dir,
                self.images[-1]["date"],
                self.images[0]["date"],
            )

    def get_images_by_date_range(
        self, start_date: datetime.date, end_date: datetime.date
    ) -> list[ImageItem]:
        return [
            image for image in self.images if start_date <= image["date"] <= end_date
        ]

    def get_all_images(self) -> list[ImageItem]:
        return self.images

    def exists(self) -> bool:
        return self.root_dir.exists() and self.root_dir.is_dir()

    def add_image(self, image: Path):
        if any(existing["path"] == image for existing in self.images):
            return

        try:
            created_date = datetime.date.fromtimestamp(image.stat().st_ctime)
        except OSError:
            logger.warning("Could not read file metadata for %s", image)
            return

        extracted_date = self._extract_date_from_file(image)
        self.images.append({"path": image, "date": extracted_date or created_date})
        self.images.sort(key=lambda item: item["date"], reverse=True)
