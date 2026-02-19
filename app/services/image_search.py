from __future__ import annotations

import datetime

from app.services.image_repository import ImageItem, ImageRepository


class ImageSearchService:
    def __init__(self, image_repository: ImageRepository):
        self.image_repository = image_repository

    def _parse_date(self, value: str | None, name: str) -> datetime.date:
        if not value:
            raise ValueError(f"{name} is required (YYYY-MM-DD)")

        try:
            return datetime.date.fromisoformat(value)
        except ValueError as exc:
            raise ValueError(f"{name} must be in YYYY-MM-DD format") from exc

    def search_images(
        self,
        start_date: str | None,
        end_date: str | None,
        page: int = 1,
        per_page: int = 30,
    ) -> tuple[list[ImageItem], int]:
        parsed_start = self._parse_date(start_date, "start_date")
        parsed_end = self._parse_date(end_date, "end_date")

        if parsed_end < parsed_start:
            raise ValueError("end_date must be on or after start_date")

        images = self.image_repository.get_images_by_date_range(parsed_start, parsed_end)
        start_index = (page - 1) * per_page
        end_index = start_index + per_page
        return images[start_index:end_index], len(images)
