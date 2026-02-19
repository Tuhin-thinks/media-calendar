import datetime
import unittest
from pathlib import Path

from app.services.image_search import ImageSearchService


class FakeRepository:
    def __init__(self):
        self.images = [
            {"path": Path("a.jpg"), "date": datetime.date(2023, 1, 10)},
            {"path": Path("b.jpg"), "date": datetime.date(2023, 1, 20)},
            {"path": Path("c.jpg"), "date": datetime.date(2023, 2, 5)},
        ]

    def get_images_by_date_range(self, start_date, end_date):
        return [
            image
            for image in self.images
            if start_date <= image["date"] <= end_date
        ]


class TestImageSearchService(unittest.TestCase):
    def setUp(self):
        self.service = ImageSearchService(FakeRepository())

    def test_search_images_valid_date_range(self):
        images, total = self.service.search_images(
            start_date="2023-01-01",
            end_date="2023-01-31",
            page=1,
            per_page=10,
        )
        self.assertIsInstance(images, list)
        self.assertEqual(total, 2)
        self.assertEqual(len(images), 2)

    def test_search_images_no_results(self):
        images, total = self.service.search_images(
            start_date="2023-03-01",
            end_date="2023-03-31",
            page=1,
            per_page=10,
        )
        self.assertEqual(total, 0)
        self.assertEqual(images, [])

    def test_search_images_invalid_date_format(self):
        with self.assertRaises(ValueError):
            self.service.search_images(start_date="invalid-date", end_date="2023-01-31")

    def test_search_images_end_date_before_start_date(self):
        with self.assertRaises(ValueError):
            self.service.search_images(start_date="2023-01-31", end_date="2023-01-01")


if __name__ == "__main__":
    unittest.main()
