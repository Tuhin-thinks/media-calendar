# Media Calendar - Image Search Application

This project is a web-based application that allows users to search and load images within a user-selected date range. The application implements lazy loading of images as the user scrolls down the page, enhancing the user experience by loading images only when they are needed.

## Features

- Search for images based on a specified date range.
- Lazy loading of images to improve performance and reduce initial load time.
- User-friendly interface for easy navigation and searching.

## Project Structure

```
media-calendar
├── app
│   ├── __init__.py
│   ├── main.py
│   ├── routes
│   │   └── images.py
│   ├── services
│   │   └── image_search.py
│   ├── templates
│   │   └── index.html
│   └── static
│       ├── css
│       │   └── styles.css
│       └── js
│           └── lazy-load.js
├── tests
│   └── test_images.py
├── requirements.txt
└── README.md
```

## Installation

1. Clone the repository:
   ```
   git clone <repository-url>
   cd python-image-search-app
   ```

2. Install the required dependencies:
   ```
   pip install -r requirements.txt
   ```

## Usage

1. Run the application:
   ```
   python app/main.py
   ```

2. Open your web browser and navigate to `http://127.0.0.1:5000`.

3. Use the search form to specify a date range and view the images.

## Testing

To run the tests, use the following command:
```
pytest tests/test_images.py
```

## Contributing

Contributions are welcome! Please feel free to submit a pull request or open an issue for any suggestions or improvements.

## License

This project is licensed under the MIT License. See the LICENSE file for more details.