document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("search-form");
    const gallery = document.getElementById("image-gallery");
    const status = document.getElementById("status");
    const sentinel = document.getElementById("scroll-sentinel");
    const startDateInput = document.getElementById("start-date");
    const endDateInput = document.getElementById("end-date");

    let currentPage = 1;
    const perPage = 30;
    let hasMore = false;
    let isLoading = false;
    let activeFilters = null;

    function setStatus(message) {
        status.textContent = message;
    }

    function clearGallery() {
        gallery.innerHTML = "";
    }

    function buildImageCard(item) {
        const figure = document.createElement("figure");
        figure.className = "image-card";

        const image = document.createElement("img");
        image.src = item.url;
        image.alt = item.filename;
        image.loading = "lazy";
        image.decoding = "async";

        const caption = document.createElement("figcaption");
        caption.textContent = `${item.filename} (${item.date})`;

        figure.appendChild(image);
        figure.appendChild(caption);
        return figure;
    }

    function applyFilters(startDate, endDate) {
        activeFilters = { startDate, endDate };
        currentPage = 1;
        hasMore = true;
        clearGallery();
        setStatus("");

        const params = new URLSearchParams(window.location.search);
        params.set("start_date", startDate);
        params.set("end_date", endDate);
        history.replaceState(null, "", `/?${params.toString()}`);

        loadNextPage();
    }

    async function loadNextPage() {
        if (isLoading || !activeFilters || !hasMore) {
            return;
        }

        isLoading = true;
        setStatus(`Loading page ${currentPage}...`);

        const params = new URLSearchParams({
            start_date: activeFilters.startDate,
            end_date: activeFilters.endDate,
            page: String(currentPage),
            per_page: String(perPage),
        });

        try {
            const response = await fetch(`/api/search?${params.toString()}`);
            const payload = await response.json();

            if (!response.ok) {
                throw new Error(payload.error || "Unable to load images");
            }

            payload.items.forEach((item) => {
                gallery.appendChild(buildImageCard(item));
            });

            hasMore = payload.has_more;
            if (payload.total === 0 && currentPage === 1) {
                setStatus("No images found for selected date range.");
            } else if (hasMore) {
                setStatus(`Loaded ${gallery.children.length} of ${payload.total} images.`);
            } else {
                setStatus(`Loaded all ${payload.total} images.`);
            }
            currentPage += 1;
        } catch (error) {
            setStatus(error.message || "Unable to load images");
            hasMore = false;
        } finally {
            isLoading = false;
        }
    }

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const startDate = startDateInput.value;
        const endDate = endDateInput.value;

        if (!startDate || !endDate) {
            setStatus("Please select both start and end dates.");
            return;
        }

        applyFilters(startDate, endDate);
    });

    const observer = new IntersectionObserver(
        (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                loadNextPage();
            }
        },
        {
            rootMargin: "500px 0px",
        }
    );

    observer.observe(sentinel);

    const query = new URLSearchParams(window.location.search);
    const queryStart = query.get("start_date");
    const queryEnd = query.get("end_date");

    if (queryStart && queryEnd) {
        startDateInput.value = queryStart;
        endDateInput.value = queryEnd;
        applyFilters(queryStart, queryEnd);
    }
});
