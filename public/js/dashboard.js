document.addEventListener("DOMContentLoaded", async () => {
  const container = document.getElementById("user-bookings");
  const statusEl = document.getElementById("bookings-status");
  const listEl = document.getElementById("bookings-list");

  if (!container || !statusEl || !listEl) return;

  const userEmail = (container.dataset.userEmail || "").trim().toLowerCase();

  try {
    const response = await fetch("/api/bookings", {
      headers: { Accept: "application/json" },
    });

    if (response.status === 401) {
      window.location.href = "/login";
      return;
    }

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const payload = await response.json();
    const bookings = Array.isArray(payload)
      ? payload
      : Array.isArray(payload.bookings)
        ? payload.bookings
        : Array.isArray(payload.data)
          ? payload.data
          : [];

    const matchingBookings = bookings.filter((booking) => {
      const contactMatch =
        (booking.contactEmail || "").trim().toLowerCase() === userEmail;
      const passengers = Array.isArray(booking.passengers) ? booking.passengers : [];
      const passengerMatch = passengers.some((passenger) => {
        if (typeof passenger === "string") {
          return passenger.trim().toLowerCase() === userEmail;
        }
        return (passenger?.email || "").trim().toLowerCase() === userEmail;
      });
      return !userEmail || contactMatch || passengerMatch;
    });

    if (matchingBookings.length === 0) {
      statusEl.textContent = "No bookings found matching your email address.";
      return;
    }

    statusEl.textContent = "";
    listEl.innerHTML = "";

    for (const booking of matchingBookings) {
      const li = document.createElement("li");
      const reference = booking.id || booking._id || "Booking";
      const route =
        booking.startStation && booking.endStation
          ? `${booking.startStation} to ${booking.endStation}`
          : booking.tripId || "";
      const dayOrDate = booking.selectedDay
        ? ` — ${booking.selectedDay}`
        : booking.travelDate
          ? ` — ${new Date(booking.travelDate).toLocaleDateString()}`
          : "";
      const statusLabel = booking.status ? ` (${booking.status})` : "";

      li.textContent = route
        ? `${reference}: ${route}${dayOrDate}${statusLabel}`
        : `${reference}${dayOrDate}${statusLabel}`;
      listEl.appendChild(li);
    }
  } catch (err) {
    console.error("Failed to load user bookings:", err);
    statusEl.textContent = "Unable to load your bookings right now.";
  }
});