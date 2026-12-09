const hookTrainsCatalog = async () => {
    const listEl = document.getElementById('trains-list');
    const templateEl = document.getElementById('train-card-template');
    const loadingEl = document.getElementById('trains-loading');
    const errorEl = document.getElementById('trains-error');

    if (!listEl || !templateEl) {
        return;
    }

    try {
        if (loadingEl) loadingEl.hidden = false;
        if (errorEl) errorEl.hidden = true;
        const response = await fetch('/api/trains');
        if (!response.ok) {
            throw new Error(`Failed to load trains (${response.status})`);
        }
        const payload = await response.json();
        const trains = Array.isArray(payload)
            ? payload
            : payload.trains || [];
        const fragment = document.createDocumentFragment();
        trains.forEach((train) => {
            const card = templateEl.content.cloneNode(true);
            const imageEl = card.querySelector('[data-field="image"]');
            if (imageEl) {
                imageEl.src = train.imageUrl || '';
                imageEl.alt = train.imageAlt || `${train.name || 'Train'} train`;
            }
            const setField = (field, value) => {
                const element = card.querySelector(`[data-field="${field}"]`);
                if (element) {
                    element.textContent = value ?? '';
                }
            };
            setField('name', train.name);
            setField('operator', train.operator);
            setField('type', train.type);
            setField('speed', `${train.maxSpeedKmh ?? ''} km/h`);
            setField('seats', `${train.capacity ?? ''} seats`);
            setField('power', train.powerSource);
            setField('description', train.description);
            setField('best-for', train.bestFor);
            fragment.appendChild(card);
        });
        listEl.replaceChildren(fragment);
        if (loadingEl) {
            loadingEl.hidden = true;
        }
        if (errorEl) {
            errorEl.hidden = true;
        }
        if (trains.length === 0) {
            listEl.textContent = 'No trains available at the moment.';
        }

    } catch (error) {

        console.error('Error loading trains:', error);

        if (loadingEl) {
            loadingEl.hidden = true;
        }

        if (errorEl) {
            errorEl.hidden = false;
            errorEl.textContent =
                'Unable to load trains right now. Please try again in a moment.';
        }

    }

};

const hookTripsCatalog = () => {

    const PAGE_SIZE = 10;

    const filtersContainer = document.getElementById('filters');
    const regionFilter = document.getElementById('region-filter');
    const seasonFilter = document.getElementById('season-filter');
    const keywordSearch = document.getElementById('keyword-search');
    const clearSearchBtn = document.getElementById('clear-search-btn');
    const resetFiltersBtn = document.getElementById('reset-filters-btn');

    const loadingEl = document.getElementById('trips-loading');
    const errorEl = document.getElementById('trips-error');
    const listEl = document.getElementById('trips-list');
    const templateEl = document.getElementById('trip-card-template');

    const paginationEl = document.getElementById('pagination-controls');
    const prevBtn = document.getElementById('prev-page-btn');
    const nextBtn = document.getElementById('next-page-btn');
    const pageIndicator = document.getElementById('page-indicator');

    if (!listEl || !templateEl) {
        return;
    }

    let currentPage = 1;
    let totalPages = 1;
    let filtersPopulated = false;
    let searchDebounceTimer = null;

    const parentForm = filtersContainer
        ? filtersContainer.closest('form')
        : null;

    if (parentForm) {
        parentForm.addEventListener('submit', (event) => {
            event.preventDefault();
        });
    }

    // Populate region and season filters
    function populateFilterOptions(trips) {

        const regions = [
            ...new Set(trips.map(trip => trip.region).filter(Boolean))
        ].sort();

        const seasons = [
            ...new Set(trips.map(trip => trip.bestSeason).filter(Boolean))
        ].sort();

        if (regionFilter) {

            regions.forEach(region => {

                if (![...regionFilter.options].some(option => option.value === region)) {

                    const option = document.createElement('option');

                    option.value = region;
                    option.textContent = region;

                    regionFilter.appendChild(option);

                }

            });

        }

        if (seasonFilter) {

            seasons.forEach(season => {

                if (![...seasonFilter.options].some(option => option.value === season)) {

                    const option = document.createElement('option');

                    option.value = season;
                    option.textContent = season;

                    seasonFilter.appendChild(option);

                }

            });

        }

        filtersPopulated = true;

    }

    // Load filter options independently of current search results
    async function ensureFilterOptionsLoaded() {

        if (filtersPopulated) {
            return;
        }

        try {

            const response = await fetch('/api/trips?page=1&limit=50');

            if (!response.ok) {
                return;
            }

            const payload = await response.json();

            const trips = Array.isArray(payload)
                ? payload
                : payload.data || [];

            populateFilterOptions(trips);

        } catch (error) {

            console.warn('Could not preload filter options:', error);

        }

    }

    // Build individual trip cards
    function buildTripCard(trip) {

        const fragment = templateEl.content.cloneNode(true);

        const setField = (field, value) => {

            const element = fragment.querySelector(
                `[data-field="${field}"]`
            );

            if (element) {
                element.textContent = value ?? '';
            }

        };

        setField('name', trip.name);
        setField('region', trip.region);
        setField('departure', trip.startStation);
        setField('destination', trip.endStation);
        setField('duration', trip.duration);
        setField('distance', trip.distance != null
            ? `${trip.distance} km`
            : '');
        setField('season', trip.bestSeason);
        setField('description', trip.description);

        const linkEl = fragment.querySelector(
            '[data-field="details-link"]'
        );

        if (linkEl && trip.id) {
            linkEl.href =
                `/trips/${encodeURIComponent(trip.id)}`;
        }
        return fragment;
    }
    // Fetch and render trips
    async function fetchAndRenderTrips(page = 1) {
        currentPage = page;
        if (loadingEl) loadingEl.hidden = false;
        if (errorEl) errorEl.hidden = true;
        if (paginationEl) paginationEl.hidden = true;
        try {
            await ensureFilterOptionsLoaded();
            const params = new URLSearchParams({
                page: String(currentPage),
                limit: String(PAGE_SIZE),
                sort: 'name',
                order: 'asc'
            });
            const selectedRegion = regionFilter
                ? regionFilter.value.trim()
                : '';
            if (selectedRegion && selectedRegion.toLowerCase() !== 'all') {
                params.set('region', selectedRegion);
            }
            const selectedSeason = seasonFilter
                ? seasonFilter.value.trim()
                : '';
            // API parameter remains "season".
            // Backend must map this to MongoDB's bestSeason field.
            if (selectedSeason && selectedSeason.toLowerCase() !== 'all') {
                params.set('season', selectedSeason);
            }
            const query = keywordSearch
                ? keywordSearch.value.trim()
                : '';
            if (query) {
                params.set('q', query);
            }
            const response = await fetch(
                `/api/trips?${params.toString()}`
            );
            const payload = await response.json();
            if (!response.ok) {
                const firstError = payload?.errors?.[0]?.message;
                throw new Error(
                    firstError ||
                    payload?.message ||
                    'Failed to load trips.'
                );
            }
            const trips = Array.isArray(payload)
                ? payload
                : payload.data || [];
            const pagination = payload.pagination || {};
            if (!filtersPopulated) {
                populateFilterOptions(trips);
            }
            listEl.replaceChildren();
            if (trips.length === 0) {
                const message = document.createElement('p');
                message.className = 'no-results';
                message.textContent =
                    'No trips match the selected filters or search keywords.';
                listEl.appendChild(message);
                if (paginationEl) {
                    paginationEl.hidden = true;
                }
                return;
            }
            trips.forEach(trip => {
                listEl.appendChild(buildTripCard(trip));
            });
            totalPages = Math.max(
                1,
                pagination.totalPages || 1
            );
            if (paginationEl) {
                paginationEl.hidden = false;
            }
            if (pageIndicator) {
                pageIndicator.textContent =
                    `Page ${currentPage} of ${totalPages}`;
            }
            if (prevBtn) {
                prevBtn.disabled =
                    pagination.hasPreviousPage !== undefined
                        ? !pagination.hasPreviousPage
                        : currentPage <= 1;
            }
            if (nextBtn) {
                nextBtn.disabled =
                    pagination.hasNextPage !== undefined
                        ? !pagination.hasNextPage
                        : currentPage >= totalPages;
            }
        } catch (error) {
            console.error('Error loading trips:', error);
            if (errorEl) {
                errorEl.textContent =
                    error.message || 'Error loading trips.';
                errorEl.hidden = false;
            }
        } finally {
            if (loadingEl) {
                loadingEl.hidden = true;
            }
        }
    }
    // Region filter
    if (regionFilter) {
        regionFilter.addEventListener('change', () => {
            fetchAndRenderTrips(1);
        });
    }
    // Season filter
    if (seasonFilter) {
        seasonFilter.addEventListener('change', () => {
            fetchAndRenderTrips(1);
        });
    }
    // Keyword search
    if (keywordSearch) {
        keywordSearch.addEventListener('keydown', event => {
            if (event.key === 'Enter') {
                event.preventDefault();
                clearTimeout(searchDebounceTimer);
                fetchAndRenderTrips(1);
            }
        });
        keywordSearch.addEventListener('input', () => {
            clearTimeout(searchDebounceTimer);
            searchDebounceTimer = setTimeout(() => {
                fetchAndRenderTrips(1);
            }, 300);
        });
    }
    // Clear keyword search
    if (clearSearchBtn && keywordSearch) {
        clearSearchBtn.addEventListener('click', event => {
            event.preventDefault();
            keywordSearch.value = '';
            clearTimeout(searchDebounceTimer);
            fetchAndRenderTrips(1);
        });
    }
    // Reset all filters
    if (resetFiltersBtn) {
        resetFiltersBtn.addEventListener('click', event => {
            event.preventDefault();
            if (regionFilter) {
                regionFilter.value = 'all';
            }
            if (seasonFilter) {
                seasonFilter.value = 'all';
            }
            if (keywordSearch) {
                keywordSearch.value = '';
            }
            clearTimeout(searchDebounceTimer);
            fetchAndRenderTrips(1);
        });
    }
    // Previous page
    if (prevBtn) {
        prevBtn.addEventListener('click', event => {
            event.preventDefault();
            if (currentPage > 1) {
                fetchAndRenderTrips(currentPage - 1);
            }
        });
    }
    // Next page
    if (nextBtn) {
        nextBtn.addEventListener('click', event => {
            event.preventDefault();
            if (currentPage < totalPages) {
                fetchAndRenderTrips(currentPage + 1);
            }
        });
    }
    fetchAndRenderTrips(1);
};

const hookTripSchedules = () => {
    const tripElement = document.querySelector('.route-detail');
    // Only execute on the trip details page
    if (!tripElement) {
        return;
    }
    const tripId = tripElement.dataset.tripId;
    const schedulesList = document.getElementById('schedulesList');
    const daySelector = document.getElementById('scheduleDay');
    if (!tripId || !schedulesList || !daySelector) {
        return;
    }
    async function loadSchedules(day = '') {
        schedulesList.textContent = 'Loading schedules...';
        try {
            let url =
                `/api/trips/${encodeURIComponent(tripId)}/schedules`;
            if (day) {
                url +=
                    `/day?day=${encodeURIComponent(day)}`;
            }
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(
                    `Failed to load schedules (${response.status})`
                );
            }
            const schedules = await response.json();
            schedulesList.replaceChildren();
            if (!Array.isArray(schedules) || schedules.length === 0) {
                schedulesList.textContent =
                    'No schedules available for this day.';
                return;
            }
            // Sort schedules by departure time
            schedules.sort((a, b) => {
                return (a.departureTime || '').localeCompare(
                    b.departureTime || ''
                );
            });
            schedules.forEach(schedule => {
                const scheduleItem =
                    document.createElement('div');
                scheduleItem.className = 'schedule-item';
                // Schedule heading
                const title =
                    document.createElement('h3');
                title.textContent = 'Train Schedule';
                // Departure time
                const departure =
                    document.createElement('p');
                departure.className = 'schedule-departure';
                departure.textContent =
                    `Departure: ${schedule.departureTime || 'Not specified'}`;
                // Arrival time
                const arrival =
                    document.createElement('p');
                arrival.className = 'schedule-arrival';
                arrival.textContent =
                    `Arrival: ${schedule.arrivalTime || 'Not specified'}`;
                // Operating days
                const days =
                    document.createElement('p');
                days.className = 'schedule-days';
                const validDays = Array.isArray(schedule.daysOfWeek)
                    ? schedule.daysOfWeek
                    : [];
                days.textContent =
                    `Operating Days: ${validDays.join(', ')}`;
                scheduleItem.append(
                    title,
                    departure,
                    arrival,
                    days
                );
                schedulesList.appendChild(scheduleItem);
            });
        } catch (error) {
            console.error('Error loading schedules:', error);
            schedulesList.textContent =
                'Unable to load schedules. Please try again.';
        }
    }
    // Load all schedules when the details page opens
    loadSchedules();
    // Reload schedules when a weekday is selected
    daySelector.addEventListener('change', function () {
        loadSchedules(this.value);
    });
};

const hookBookingsCatalog = () => {
    const listContainer = document.getElementById('bookings-list-container');
    const feedbackEl = document.getElementById('bookings-feedback');

    if (!listContainer) {
        return;
    }

    function setFeedback(message, isError = false) {
        if (!feedbackEl) return;
        feedbackEl.textContent = message;
        feedbackEl.style.color = isError ? '#b91c1c' : '#15803d';
    }

    function formatDateInput(dateValue) {
        if (!dateValue) return '';
        const parsed = new Date(dateValue);
        if (Number.isNaN(parsed.getTime())) return '';
        return parsed.toISOString().split('T')[0];
    }

    function renderBookings(bookings) {
        if (!Array.isArray(bookings) || bookings.length === 0) {
            listContainer.innerHTML = '<p>No bookings found.</p>';
            return;
        }

        const rowsHtml = bookings
            .map((b) => {
                const docId = b._id;
                const displayId = b.id || b._id;
                const statusVal = b.status || 'confirmed';
                const fareVal = b.totalFare ?? 0;
                const dateVal = formatDateInput(b.travelDate);

                return `
                    <tr data-booking-id="${docId}">
                        <td>${displayId}</td>
                        <td>${b.tripId || 'N/A'}</td>
                        <td>${b.startStation || '-'} → ${b.endStation || '-'}</td>
                        <td>${b.contactEmail || '-'}</td>
                        <td>
                            <input type="date" class="booking-date-input" value="${dateVal}" />
                        </td>
                        <td>
                            <input type="number" step="0.01" min="0" class="booking-fare-input" value="${fareVal}" />
                        </td>
                        <td>
                            <select class="booking-status-select">
                                <option value="confirmed" ${statusVal === 'confirmed' ? 'selected' : ''}>confirmed</option>
                                <option value="pending" ${statusVal === 'pending' ? 'selected' : ''}>pending</option>
                                <option value="cancelled" ${statusVal === 'cancelled' ? 'selected' : ''}>cancelled</option>
                            </select>
                        </td>
                        <td>
                            <button type="button" class="save-booking-btn" data-id="${docId}">Save</button>
                            <button type="button" class="delete-booking-btn" data-id="${docId}">Delete</button>
                        </td>
                    </tr>
                `;
            })
            .join('');

        listContainer.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Trip</th>
                        <th>Route</th>
                        <th>Contact Email</th>
                        <th>Travel Date</th>
                        <th>Total Fare</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
            </table>
        `;
    }

    async function loadBookings() {
        try {
            const res = await fetch('/api/bookings', {
                headers: { Accept: 'application/json' },
            });
            const payload = await res.json();

            if (!res.ok) {
                listContainer.innerHTML = `<p>${payload.message || payload.error || 'Unable to load bookings.'}</p>`;
                return;
            }

            const bookings = Array.isArray(payload.data)
                ? payload.data
                : Array.isArray(payload.bookings)
                    ? payload.bookings
                    : [];
            renderBookings(bookings);
        } catch (err) {
            listContainer.innerHTML = '<p>Network error loading bookings.</p>';
        }
    }

    listContainer.addEventListener('click', async (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) return;

        const bookingId = target.getAttribute('data-id');
        if (!bookingId) return;

        const row = listContainer.querySelector(`tr[data-booking-id="${bookingId}"]`);
        if (!row) return;

        if (target.classList.contains('save-booking-btn')) {
            const status = row.querySelector('.booking-status-select')?.value;
            const travelDate = row.querySelector('.booking-date-input')?.value;
            const totalFare = row.querySelector('.booking-fare-input')?.value;

            try {
                const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                    },
                    body: JSON.stringify({ status, travelDate, totalFare }),
                });
                const payload = await res.json();

                if (!res.ok) {
                    setFeedback(payload.message || 'Failed to update booking.', true);
                    return;
                }

                setFeedback('Booking updated.');
                await loadBookings();
            } catch (err) {
                setFeedback('Network error updating booking.', true);
            }
        }

        if (target.classList.contains('delete-booking-btn')) {
            try {
                const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
                    method: 'DELETE',
                    headers: { Accept: 'application/json' },
                });
                const payload = await res.json();

                if (!res.ok) {
                    setFeedback(payload.message || 'Failed to delete booking.', true);
                    return;
                }

                row.remove();
                setFeedback('Booking deleted.');
            } catch (err) {
                setFeedback('Network error deleting booking.', true);
            }
        }
    });

    loadBookings();
};

document.addEventListener('DOMContentLoaded', () => {
    hookTrainsCatalog();
    hookTripsCatalog();
    hookTripSchedules();
    hookBookingsCatalog();
});