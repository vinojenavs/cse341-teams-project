// public/js/bookings-admin.js
document.addEventListener("DOMContentLoaded", () => {
  const listEl = document.getElementById("bookings-admin-list");
  const statusEl = document.getElementById("bookings-admin-status");
  const feedbackEl = document.getElementById("bookings-admin-feedback");

  if (!listEl || !statusEl || !feedbackEl) return;

  let bookings = [];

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
        const details = [p.seatNumber, p.ticketType].filter(Boolean).join(", ");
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

  async function fetchBookings() {
    statusEl.textContent = "Loading bookings...";
    try {
      const res = await fetch("/api/bookings", {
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

      statusEl.textContent =
        bookings.length === 0
          ? "No bookings found."
          : `Showing ${bookings.length} booking${bookings.length === 1 ? "" : "s"}.`;

      renderBookings();
    } catch (err) {
      console.error(err);
      statusEl.textContent = "Unable to load bookings.";
      setFeedback(err.message, true);
    }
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

          bookings = bookings.filter((b) => String(b._id) !== bookingId);
          statusEl.textContent = `Showing ${bookings.length} booking${bookings.length === 1 ? "" : "s"}.`;
          renderBookings();
          setFeedback("Booking deleted.", false);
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

  fetchBookings();
});