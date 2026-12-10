// public/js/bookings-admin.js
document.addEventListener("DOMContentLoaded", () => {
  const listEl = document.getElementById("bookings-admin-list");
  const statusEl = document.getElementById("bookings-admin-status");
  const feedbackEl = document.getElementById("bookings-admin-feedback");

  if (!listEl || !statusEl || !feedbackEl) return;

  const state = {
    page: 1,
    limit: 10,
    ticketClass: "",
    startDate: "",
    endDate: "",
    sortBy: "createdAt",
    order: "desc",
  };

  let bookings = [];
  let pagination = {
    page: 1,
    limit: 10,
    totalCount: 0,
    totalPages: 1,
    hasPrevPage: false,
    hasNextPage: false,
  };

  // Build filter toolbar once above the list
  const toolbarEl = document.createElement("section");
  toolbarEl.className = "bookings-filters";
  toolbarEl.setAttribute("aria-label", "Filter and sort bookings");

  const ticketClassInput = document.createElement("input");
  ticketClassInput.type = "text";
  ticketClassInput.placeholder = "Ticket class (e.g. standard, first)";
  ticketClassInput.setAttribute("aria-label", "Ticket class");

  const startDateInput = document.createElement("input");
  startDateInput.type = "date";
  startDateInput.setAttribute("aria-label", "Start booking date");

  const endDateInput = document.createElement("input");
  endDateInput.type = "date";
  endDateInput.setAttribute("aria-label", "End booking date");

  const orderSelect = document.createElement("select");
  orderSelect.setAttribute("aria-label", "Booking date sort order");
  orderSelect.innerHTML = `
    <option value="desc">Booking Date: Newest First</option>
    <option value="asc">Booking Date: Oldest First</option>
  `;

  const applyBtn = document.createElement("button");
  applyBtn.type = "button";
  applyBtn.textContent = "Apply Filters";

  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.textContent = "Reset";

  toolbarEl.append(
    ticketClassInput,
    startDateInput,
    endDateInput,
    orderSelect,
    applyBtn,
    resetBtn
  );
  listEl.before(toolbarEl);

  // Build pagination bar once below the list
  const pagerEl = document.createElement("nav");
  pagerEl.className = "bookings-pagination";
  pagerEl.setAttribute("aria-label", "Bookings pagination");

  const prevBtn = document.createElement("button");
  prevBtn.type = "button";
  prevBtn.textContent = "Previous";

  const pageInfoEl = document.createElement("span");
  pageInfoEl.id = "bookings-page-info";

  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.textContent = "Next";

  pagerEl.append(prevBtn, pageInfoEl, nextBtn);
  listEl.after(pagerEl);

  function setFeedback(message, isError = false) {
    feedbackEl.textContent = message || "";
    feedbackEl.dataset.error = isError ? "true" : "false";
  }

  function formatPassengers(booking) {
    if (!Array.isArray(booking.passengers) || booking.passengers.length === 0) {
      return "None";
    }
    return booking.passengers
      .map((p) => {
        if (typeof p === "string") return p;
        const details = [p.ticketType, p.seatNumber].filter(Boolean).join(", ");
        const name = p.fullName || "Passenger";
        return details ? `${name} (${details})` : name;
      })
      .join(", ");
  }

  function formatBookingTitle(booking, bookingId) {
    const label = booking.id || bookingId;
    const route = [booking.startStation, booking.endStation].filter(Boolean).join(" -> ");
    const tripPart = [booking.tripId, route].filter(Boolean).join(" — ");
    return tripPart ? `Booking ${label} (${tripPart})` : `Booking ${label}`;
  }

  function buildQueryString() {
    const params = new URLSearchParams();
    params.set("page", String(state.page));
    params.set("limit", String(state.limit));
    params.set("sortBy", state.sortBy);
    params.set("order", state.order);

    if (state.ticketClass) params.set("ticketClass", state.ticketClass);
    if (state.startDate) params.set("startDate", state.startDate);
    if (state.endDate) params.set("endDate", state.endDate);

    return params.toString();
  }

  async function fetchBookings() {
    statusEl.textContent = "Loading bookings...";
    try {
      const res = await fetch(`/api/bookings?${buildQueryString()}`, {
        headers: { Accept: "application/json" },
      });

      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }

      const payload = await res.json();
      if (!res.ok || payload.success === false) {
        throw new Error(payload.message || `Failed to load bookings (${res.status})`);
      }

      bookings = Array.isArray(payload.data)
        ? payload.data
        : Array.isArray(payload.bookings)
          ? payload.bookings
          : [];

      pagination = payload.pagination || {
        page: state.page,
        limit: state.limit,
        totalCount: bookings.length,
        totalPages: 1,
        hasPrevPage: state.page > 1,
        hasNextPage: false,
      };

      statusEl.textContent =
        pagination.totalCount === 0
          ? "No bookings found."
          : `Showing ${bookings.length} of ${pagination.totalCount} booking(s) (Page ${pagination.page} of ${pagination.totalPages}).`;

      renderBookings();
      renderPagination();
    } catch (err) {
      console.error(err);
      statusEl.textContent = "Unable to load bookings.";
      setFeedback(err.message, true);
    }
  }

  function renderPagination() {
    pageInfoEl.textContent = `Page ${pagination.page} of ${pagination.totalPages}`;
    prevBtn.disabled = !pagination.hasPrevPage;
    nextBtn.disabled = !pagination.hasNextPage;
  }

  function renderBookings() {
    listEl.innerHTML = "";

    for (const booking of bookings) {
      const bookingId = String(booking._id);
      const card = document.createElement("article");
      card.className = "booking-card";

      const heading = document.createElement("h2");
      heading.textContent = formatBookingTitle(booking, bookingId);

      const userLabel =
        typeof booking.userId === "object" && booking.userId !== null
          ? booking.userId.displayName || booking.userId.username || booking.userId.email
          : booking.userId;

      const metaP = document.createElement("p");
      const metaParts = [];
      if (userLabel) metaParts.push(`Booked by: ${userLabel}`);
      if (booking.contactEmail) metaParts.push(`Contact: ${booking.contactEmail}`);
      if (booking.createdAt) {
        metaParts.push(`Booked on: ${new Date(booking.createdAt).toLocaleDateString()}`);
      }
      if (booking.departureTime) metaParts.push(`Departure: ${booking.departureTime}`);
      if (booking.totalFare !== undefined) metaParts.push(`Fare: ${booking.totalFare}`);
      metaP.textContent = metaParts.join(" | ");

      const passengersP = document.createElement("p");
      passengersP.textContent = `Passengers: ${formatPassengers(booking)}`;

      const statusInput = document.createElement("input");
      statusInput.type = "text";
      statusInput.value = booking.status || "";
      statusInput.setAttribute("aria-label", "Status");

      const dateInput = document.createElement("input");
      dateInput.type = "date";
      dateInput.value = booking.travelDate
        ? String(booking.travelDate).slice(0, 10)
        : "";
      dateInput.setAttribute("aria-label", "Travel Date");

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.textContent = "Save Changes";
      saveBtn.addEventListener("click", async () => {
        setFeedback("");
        saveBtn.disabled = true;

        try {
          const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              status: statusInput.value.trim(),
              travelDate: dateInput.value,
            }),
          });

          const payload = await res.json();
          if (!res.ok || payload.success === false) {
            throw new Error(payload.message || `Update failed (${res.status})`);
          }

          const updatedBooking = payload.data || payload.booking;
          bookings = bookings.map((b) =>
            String(b._id) === bookingId ? updatedBooking : b
          );
          renderBookings();
          renderPagination();
          setFeedback("Booking updated.", false);
        } catch (err) {
          console.error(err);
          setFeedback(err.message, true);
        } finally {
          saveBtn.disabled = false;
        }
      });

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.textContent = "Delete Booking";
      deleteBtn.addEventListener("click", async () => {
        setFeedback("");
        deleteBtn.disabled = true;

        try {
          const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
            method: "DELETE",
            headers: { Accept: "application/json" },
          });

          const payload = await res.json();
          if (!res.ok || payload.success === false) {
            throw new Error(payload.message || `Delete failed (${res.status})`);
          }

          setFeedback("Booking deleted.", false);
          if (bookings.length === 1 && state.page > 1) {
            state.page -= 1;
          }
          await fetchBookings();
        } catch (err) {
          console.error(err);
          setFeedback(err.message, true);
          deleteBtn.disabled = false;
        }
      });

      const children = [heading];
      if (metaP.textContent) children.push(metaP);
      children.push(passengersP, statusInput, dateInput, saveBtn, deleteBtn);
      card.append(...children);
      listEl.appendChild(card);
    }
  }

  applyBtn.addEventListener("click", () => {
    setFeedback("");
    state.ticketClass = ticketClassInput.value.trim();
    state.startDate = startDateInput.value;
    state.endDate = endDateInput.value;
    state.order = orderSelect.value;
    state.page = 1;
    fetchBookings();
  });

  resetBtn.addEventListener("click", () => {
    setFeedback("");
    ticketClassInput.value = "";
    startDateInput.value = "";
    endDateInput.value = "";
    orderSelect.value = "desc";
    state.ticketClass = "";
    state.startDate = "";
    state.endDate = "";
    state.order = "desc";
    state.page = 1;
    fetchBookings();
  });

  prevBtn.addEventListener("click", () => {
    if (!pagination.hasPrevPage) return;
    setFeedback("");
    state.page -= 1;
    fetchBookings();
  });

  nextBtn.addEventListener("click", () => {
    if (!pagination.hasNextPage) return;
    setFeedback("");
    state.page += 1;
    fetchBookings();
  });

  fetchBookings();
});