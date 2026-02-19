document.addEventListener("DOMContentLoaded", () => {
    const monthLabel = document.getElementById("month-label");
    const calendarGrid = document.getElementById("calendar-grid");
    const status = document.getElementById("heatmap-status");
    const selectionStatus = document.getElementById("selection-status");
    const prevMonthBtn = document.getElementById("prev-month");
    const nextMonthBtn = document.getElementById("next-month");
    const clearSelectionBtn = document.getElementById("clear-selection");
    const showImagesBtn = document.getElementById("show-images");
    const yearFromSelect = document.getElementById("year-from");
    const yearToSelect = document.getElementById("year-to");
    const applyYearRangeBtn = document.getElementById("apply-year-range");

    let counts = {};
    let maxCount = 0;
    let minDate = null;
    let maxDate = null;
    let activeMinDate = null;
    let activeMaxDate = null;
    let currentMonth = null;
    let selectedStart = null;
    let selectedEnd = null;
    let allDataMinDate = null;
    let allDataMaxDate = null;

    function setStatus(message) {
        status.textContent = message;
    }

    function toISODate(date) {
        return date.toISOString().slice(0, 10);
    }

    function parseISODate(value) {
        return new Date(`${value}T00:00:00`);
    }

    function monthStart(date) {
        return new Date(date.getFullYear(), date.getMonth(), 1);
    }

    function isSameMonth(a, b) {
        return (
            a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
        );
    }

    function getLevel(dateISO) {
        const count = counts[dateISO] || 0;
        if (count === 0 || maxCount === 0) {
            return 0;
        }

        const ratio = count / maxCount;
        if (ratio <= 0.2) return 1;
        if (ratio <= 0.4) return 2;
        if (ratio <= 0.6) return 3;
        if (ratio <= 0.8) return 4;
        return 5;
    }

    function updateSelectionStatus() {
        if (!selectedStart) {
            selectionStatus.textContent =
                "Select start date and end date from calendar.";
            showImagesBtn.disabled = true;
            return;
        }

        if (!selectedEnd) {
            selectionStatus.textContent = `Start: ${selectedStart}. Select end date.`;
            showImagesBtn.disabled = true;
            return;
        }

        selectionStatus.textContent = `Selected range: ${selectedStart} to ${selectedEnd}`;
        showImagesBtn.disabled = false;
    }

    function inSelectedRange(dateISO) {
        if (!selectedStart) {
            return false;
        }

        if (!selectedEnd) {
            return dateISO === selectedStart;
        }

        return dateISO >= selectedStart && dateISO <= selectedEnd;
    }

    function populateYearOptions() {
        if (!allDataMinDate || !allDataMaxDate) {
            return;
        }

        const minYear = parseISODate(allDataMinDate).getFullYear();
        const maxYear = parseISODate(allDataMaxDate).getFullYear() + 1;

        yearFromSelect.innerHTML = "";
        yearToSelect.innerHTML = "";

        for (let year = minYear; year <= maxYear; year += 1) {
            const fromOption = document.createElement("option");
            fromOption.value = String(year);
            fromOption.textContent = String(year);
            yearFromSelect.appendChild(fromOption);

            const toOption = document.createElement("option");
            toOption.value = String(year);
            toOption.textContent = String(year);
            yearToSelect.appendChild(toOption);
        }

        yearFromSelect.value = String(minYear);
        yearToSelect.value = String(maxYear);
    }

    function renderCalendar() {
        if (!currentMonth || !activeMinDate || !activeMaxDate) {
            return;
        }

        calendarGrid.innerHTML = "";

        monthLabel.textContent = currentMonth.toLocaleDateString(undefined, {
            year: "numeric",
            month: "long",
        });

        const monthFirstDay = monthStart(currentMonth);
        const firstWeekday = monthFirstDay.getDay();
        const daysInMonth = new Date(
            currentMonth.getFullYear(),
            currentMonth.getMonth() + 1,
            0,
        ).getDate();

        for (let i = 0; i < firstWeekday; i += 1) {
            const spacer = document.createElement("span");
            spacer.className = "calendar-spacer";
            calendarGrid.appendChild(spacer);
        }

        for (let day = 1; day <= daysInMonth; day += 1) {
            const date = new Date(
                currentMonth.getFullYear(),
                currentMonth.getMonth(),
                day,
            );
            const dateISO = toISODate(date);

            const button = document.createElement("button");
            button.type = "button";
            button.className = `day-cell level-${getLevel(dateISO)}`;
            button.textContent = String(day);
            button.title = `${dateISO}: ${counts[dateISO] || 0} images`;

            const outOfBounds =
                dateISO < activeMinDate || dateISO > activeMaxDate;
            if (outOfBounds) {
                button.disabled = true;
                button.classList.add("disabled-day");
            }

            if (inSelectedRange(dateISO)) {
                button.classList.add("selected-range");
            }

            button.addEventListener("click", () => {
                if (!selectedStart || selectedEnd) {
                    selectedStart = dateISO;
                    selectedEnd = null;
                } else if (dateISO < selectedStart) {
                    selectedEnd = selectedStart;
                    selectedStart = dateISO;
                } else {
                    selectedEnd = dateISO;
                }

                updateSelectionStatus();
                renderCalendar();
            });

            calendarGrid.appendChild(button);
        }

        const minMonth = monthStart(parseISODate(activeMinDate));
        const maxMonth = monthStart(parseISODate(activeMaxDate));
        prevMonthBtn.disabled = isSameMonth(currentMonth, minMonth);
        nextMonthBtn.disabled = isSameMonth(currentMonth, maxMonth);
    }

    function changeMonth(step) {
        const next = new Date(
            currentMonth.getFullYear(),
            currentMonth.getMonth() + step,
            1,
        );
        const minMonth = monthStart(parseISODate(activeMinDate));
        const maxMonth = monthStart(parseISODate(activeMaxDate));

        if (next < minMonth || next > maxMonth) {
            return;
        }

        currentMonth = next;
        renderCalendar();
    }

    async function loadDistribution(startDate = null, endDate = null) {
        setStatus("Loading heatmap data...");
        const params = new URLSearchParams();
        if (startDate) {
            params.set("start_date", startDate);
        }
        if (endDate) {
            params.set("end_date", endDate);
        }
        const endpoint = params.toString()
            ? `/api/distribution?${params.toString()}`
            : "/api/distribution";

        try {
            const response = await fetch(endpoint);
            const payload = await response.json();

            if (!response.ok) {
                throw new Error(payload.error || "Unable to load heatmap data");
            }

            counts = payload.counts;
            maxCount = payload.max_count;
            minDate = payload.min_date;
            maxDate = payload.max_date;

            if (!minDate || !maxDate) {
                setStatus("No images available for heatmap.");
                return;
            }

            if (!allDataMinDate || !allDataMaxDate) {
                allDataMinDate = minDate;
                allDataMaxDate = maxDate;
                populateYearOptions();
            }

            activeMinDate = startDate || minDate;
            activeMaxDate = endDate || maxDate;
            currentMonth = monthStart(parseISODate(activeMaxDate));
            setStatus(
                `Loaded ${payload.total_images} images (${activeMinDate} to ${activeMaxDate}).`,
            );
            updateSelectionStatus();
            renderCalendar();
        } catch (error) {
            setStatus(error.message || "Unable to load heatmap data");
        }
    }

    prevMonthBtn.addEventListener("click", () => changeMonth(-1));
    nextMonthBtn.addEventListener("click", () => changeMonth(1));

    clearSelectionBtn.addEventListener("click", () => {
        selectedStart = null;
        selectedEnd = null;
        updateSelectionStatus();
        renderCalendar();
    });

    showImagesBtn.addEventListener("click", () => {
        if (!selectedStart || !selectedEnd) {
            return;
        }

        const params = new URLSearchParams({
            start_date: selectedStart,
            end_date: selectedEnd,
        });
        window.location.href = `/?${params.toString()}`;
    });

    applyYearRangeBtn.addEventListener("click", () => {
        const fromYear = Number(yearFromSelect.value);
        const toYear = Number(yearToSelect.value);

        if (!fromYear || !toYear || fromYear > toYear) {
            setStatus("Select a valid year range.");
            return;
        }

        selectedStart = null;
        selectedEnd = null;
        updateSelectionStatus();

        const startDate = `${fromYear}-01-01`;
        const endDate = `${toYear}-12-31`;
        loadDistribution(startDate, endDate);
    });

    loadDistribution();
});
