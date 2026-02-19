import datetime
from collections import Counter
from pathlib import Path

from flask import Blueprint, current_app, jsonify, request

from app.services.image_repository import ImageRepository
from app.services.image_search import ImageSearchService

images_bp = Blueprint("images", __name__)


def _get_search_service() -> ImageSearchService:
    root_dir = Path(current_app.config["IMAGE_ROOT_DIR"])
    services = current_app.extensions.setdefault("image_services", {})
    key = str(root_dir.resolve()) if root_dir.exists() else str(root_dir)

    if key not in services:
        services[key] = ImageSearchService(ImageRepository(root_dir))

    return services[key]


def _parse_optional_date(value: str | None, name: str) -> datetime.date | None:
    if not value:
        return None

    try:
        return datetime.date.fromisoformat(value)
    except ValueError as exc:
        raise ValueError(f"{name} must be in YYYY-MM-DD format") from exc


@images_bp.route("/search", methods=["GET"])
def search_images():
    service = _get_search_service()

    if not service.image_repository.exists():
        return (
            jsonify(
                {
                    "error": "Image directory not found",
                    "directory": str(service.image_repository.root_dir),
                }
            ),
            404,
        )

    start_date = request.args.get("start_date")
    end_date = request.args.get("end_date")
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 30, type=int)
    per_page = max(1, min(per_page, 100))
    page = max(1, page)

    try:
        page_images, total = service.search_images(start_date, end_date, page, per_page)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    images = [
        {
            "url": f"/images/{item['path'].relative_to(service.image_repository.root_dir).as_posix()}",
            "date": item["date"].isoformat(),
            "filename": item["path"].name,
        }
        for item in page_images
    ]

    return jsonify(
        {
            "items": images,
            "page": page,
            "per_page": per_page,
            "total": total,
            "has_more": page * per_page < total,
        }
    )


@images_bp.route("/distribution", methods=["GET"])
def image_distribution():
    service = _get_search_service()

    if not service.image_repository.exists():
        return (
            jsonify(
                {
                    "error": "Image directory not found",
                    "directory": str(service.image_repository.root_dir),
                }
            ),
            404,
        )

    try:
        start_date = _parse_optional_date(request.args.get("start_date"), "start_date")
        end_date = _parse_optional_date(request.args.get("end_date"), "end_date")
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    if start_date and end_date and end_date < start_date:
        return jsonify({"error": "end_date must be on or after start_date"}), 400

    images = service.image_repository.get_all_images()
    if not images:
        return jsonify(
            {
                "counts": {},
                "max_count": 0,
                "min_date": None,
                "max_date": None,
                "total_images": 0,
            }
        )

    available_dates = [item["date"] for item in images]
    dataset_min = min(available_dates)
    dataset_max = max(available_dates)

    effective_start = start_date or dataset_min
    effective_end = end_date or dataset_max

    counter = Counter(
        item["date"].isoformat()
        for item in images
        if effective_start <= item["date"] <= effective_end
    )

    return jsonify(
        {
            "counts": dict(sorted(counter.items())),
            "max_count": max(counter.values(), default=0),
            "min_date": dataset_min.isoformat(),
            "max_date": dataset_max.isoformat(),
            "total_images": sum(counter.values()),
        }
    )
