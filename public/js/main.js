const hookTrainsCatalog = async () => {
    const listEl = document.getElementById('trains-list');
    const templateEl = document.getElementById('train-card-template');
    const loadingEl = document.getElementById('trains-loading');
    const errorEl = document.getElementById('trains-error');

    if (!listEl || !templateEl) {
        return;
    }

    try {
        const response = await fetch('/api/trains');
        if (!response.ok) {
            throw new Error(`Failed to load trains (${response.status})`);
        }

        const payload = await response.json();
        const trains = payload.trains || [];
        const fragment = document.createDocumentFragment();

        trains.forEach((train) => {
            const card = templateEl.content.cloneNode(true);
            const imageEl = card.querySelector('[data-field="image"]');

            imageEl.src = train.imageUrl;
            imageEl.alt = train.imageAlt || `${train.name} train`;

            card.querySelector('[data-field="name"]').textContent = train.name;
            card.querySelector('[data-field="operator"]').textContent = train.operator;
            card.querySelector('[data-field="type"]').textContent = train.type;
            card.querySelector('[data-field="speed"]').textContent = `${train.maxSpeedKmh} km/h`;
            card.querySelector('[data-field="seats"]').textContent = `${train.capacity} seats`;
            card.querySelector('[data-field="power"]').textContent = train.powerSource;
            card.querySelector('[data-field="description"]').textContent = train.description;
            card.querySelector('[data-field="best-for"]').textContent = train.bestFor;

            fragment.appendChild(card);
        });

        listEl.replaceChildren(fragment);
        if (loadingEl) {
            loadingEl.hidden = true;
        }
    } catch (error) {
        if (loadingEl) {
            loadingEl.hidden = true;
        }
        if (errorEl) {
            errorEl.hidden = false;
            errorEl.textContent = 'Unable to load trains right now. Please try again in a moment.';
        }
    }
};

const hookTripsCatalog = () => {
    const PAGE_SIZE = 10;

    const filtersContainer = document.getElementById("filters");
    const regionFilter = document.getElementById("region-filter");
    const seasonFilter = document.getElementById("season-filter");
    const keywordSearch = document.getElementById("keyword-search");
    const clearSearchBtn = document.getElementById("clear-search-btn");
    const resetFiltersBtn = document.getElementById("reset-filters-btn");
    const loadingEl = document.getElementById("trips-loading");
    const errorEl = document.getElementById("trips-error");
    const listEl = document.getElementById("trips-list");
    const templateEl = document.getElementById("trip-card-template");
    const paginationEl = document.getElementById("pagination-controls");
    const prevBtn = document.getElementById("prev-page-btn");
    const nextBtn = document.getElementById("next-page-btn");
    const pageIndicator = document.getElementById("page-indicator");

    if (!listEl || !templateEl) {
        return;
    }

    let currentPage = 1;
    let totalPages = 1;
    let filtersPopulated = false;
    let searchDebounceTimer = null;

    const parentForm = filtersContainer ? filtersContainer.closest("form") : null;
    if (parentForm) {
        parentForm.addEventListener("submit", (event) => {
            event.preventDefault();
        });
    }

    function populateFilterOptions(trips) {
        const regions = [...new Set(trips.map((t) => t.region).filter(Boolean))].sort();
        const seasons = [...new Set(trips.map((t) => t.season).filter(Boolean))].sort();

        if (regionFilter) {
            for (const region of regions) {
                if (![...regionFilter.options].some((o) => o.value === region)) {
                    const opt = document.createElement("option");
                    opt.value = region;
                    opt.textContent = region;
                    regionFilter.appendChild(opt);
                }
            }
        }

        if (seasonFilter) {
            for (const season of seasons) {
                if (![...seasonFilter.options].some((o) => o.value === season)) {
                    const opt = document.createElement("option");
                    opt.value = season;
                    opt.textContent = season;
                    seasonFilter.appendChild(opt);
                }
            }
        }

        if (regions.length > 0 || seasons.length > 0) {
            filtersPopulated = true;
        }
    }

    async function ensureFilterOptionsLoaded() {
        if (filtersPopulated) return;
        try {
            const res = await fetch("/api/trips?page=1&limit=50");
            if (res.ok) {
                const payload = await res.json();
                const sampleTrips = Array.isArray(payload) ? payload : (payload.data || []);
                populateFilterOptions(sampleTrips);
            }
        } catch (err) {
            console.warn("Could not preload filter options:", err);
        }
    }

    function buildTripCard(trip) {
        const fragment = templateEl.content.cloneNode(true);
        const setField = (field, value) => {
            const el = fragment.querySelector(`[data-field="${field}"]`);
            if (el) el.textContent = value ?? "";
        };

        const formattedDate = trip.departureDate
            ? new Date(trip.departureDate).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric"
            })
            : "";
        const formattedPrice = typeof trip.price === "number"
            ? `₦${trip.price.toLocaleString()}`
            : (trip.price || "");

        setField("name", trip.name || "");
        setField("region", trip.region || "");
        setField("departure", trip.departure || "");
        setField("destination", trip.destination || "");
        setField("departureDate", formattedDate);
        setField("price", formattedPrice);
        setField("season", trip.season || "");
        setField("description", trip.description || "");

        const linkEl = fragment.querySelector('[data-field="details-link"]');
        const tripId = trip.id || trip._id;
        if (linkEl && tripId) {
            linkEl.href = `/trips/${encodeURIComponent(tripId)}`;
        }

        return fragment;
    }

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
                sort: "name",
                order: "asc"
            });

            const selectedRegion = regionFilter ? regionFilter.value.trim() : "";
            if (selectedRegion && selectedRegion.toLowerCase() !== "all") {
                params.set("region", selectedRegion);
            }

            const selectedSeason = seasonFilter ? seasonFilter.value.trim() : "";
            if (selectedSeason && selectedSeason.toLowerCase() !== "all") {
                params.set("season", selectedSeason);
            }

            const query = keywordSearch ? keywordSearch.value.trim() : "";
            if (query) {
                params.set("q", query);
            }

            const response = await fetch(`/api/trips?${params.toString()}`);
            const payload = await response.json();

            if (!response.ok) {
                const firstError = payload?.errors?.[0]?.message;
                throw new Error(firstError || payload?.message || "Failed to load trips.");
            }

            const trips = Array.isArray(payload) ? payload : (payload.data || []);
            const pagination = payload.pagination || {};

            if (!filtersPopulated) {
                populateFilterOptions(trips);
            }

            listEl.innerHTML = "";

            if (trips.length === 0) {
                listEl.innerHTML = '<p class="no-results">No trips match the selected filters or search keywords.</p>';
                return;
            }

            for (const trip of trips) {
                listEl.appendChild(buildTripCard(trip));
            }

            totalPages = Math.max(1, pagination.totalPages || 1);
            if (paginationEl) {
                paginationEl.hidden = false;
            }
            if (pageIndicator) {
                pageIndicator.textContent = `Page ${currentPage} of ${totalPages}`;
            }
            if (prevBtn) {
                prevBtn.disabled = pagination.hasPreviousPage !== undefined
                    ? !pagination.hasPreviousPage
                    : currentPage <= 1;
            }
            if (nextBtn) {
                nextBtn.disabled = pagination.hasNextPage !== undefined
                    ? !pagination.hasNextPage
                    : currentPage >= totalPages;
            }
        } catch (err) {
            console.error("Error loading trips:", err);
            if (errorEl) {
                errorEl.textContent = err.message || "Error loading trips.";
                errorEl.hidden = false;
            }
        } finally {
            if (loadingEl) loadingEl.hidden = true;
        }
    }

    if (regionFilter) {
        regionFilter.addEventListener("change", (event) => {
            event.preventDefault();
            fetchAndRenderTrips(1);
        });
    }

    if (seasonFilter) {
        seasonFilter.addEventListener("change", (event) => {
            event.preventDefault();
            fetchAndRenderTrips(1);
        });
    }

    if (keywordSearch) {
        keywordSearch.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                clearTimeout(searchDebounceTimer);
                fetchAndRenderTrips(1);
            }
        });

        keywordSearch.addEventListener("input", () => {
            clearTimeout(searchDebounceTimer);
            searchDebounceTimer = setTimeout(() => {
                fetchAndRenderTrips(1);
            }, 250);
        });
    }

    if (clearSearchBtn && keywordSearch) {
        clearSearchBtn.addEventListener("click", (event) => {
            event.preventDefault();
            keywordSearch.value = "";
            fetchAndRenderTrips(1);
        });
    }

    if (resetFiltersBtn) {
        resetFiltersBtn.addEventListener("click", (event) => {
            event.preventDefault();
            if (regionFilter) regionFilter.value = "all";
            if (seasonFilter) seasonFilter.value = "all";
            if (keywordSearch) keywordSearch.value = "";
            fetchAndRenderTrips(1);
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener("click", (event) => {
            event.preventDefault();
            if (currentPage > 1) {
                fetchAndRenderTrips(currentPage - 1);
            }
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener("click", (event) => {
            event.preventDefault();
            if (currentPage < totalPages) {
                fetchAndRenderTrips(currentPage + 1);
            }
        });
    }

    fetchAndRenderTrips(1);
};

document.addEventListener("DOMContentLoaded", () => {
    hookTrainsCatalog();
    hookTripsCatalog();
});