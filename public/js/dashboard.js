// public/js/dashboard.js
document.addEventListener("DOMContentLoaded", async () => {
  const container = document.getElementById("user-bookings");
  const statusEl = document.getElementById("bookings-status");
  const listEl = document.getElementById("bookings-list");

  if (!container || !statusEl || !listEl) return;

  const userEmail = (container.dataset.userEmail || "").trim().toLowerCase();

  try {
    // Adjust endpoint if your bookings API route differs (e.g., /api/confirmations or /api/bookings)
    const response = await fetch("/api/bookings", {
      headers: { Accept: "application/json" },
    });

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
      const passengers = Array.isArray(booking.passengers) ? booking.passengers : [];
      return passengers.some((passenger) => {
        if (typeof passenger === "string") {
          return passenger.trim().toLowerCase() === userEmail;
        }
        return (passenger?.email || "").trim().toLowerCase() === userEmail;
      });
    });

    if (matchingBookings.length === 0) {
      statusEl.textContent = "No bookings found matching your email address.";
      return;
    }

    statusEl.textContent = "";
    listEl.innerHTML = "";

    for (const booking of matchingBookings) {
      const li = document.createElement("li");
      const reference = booking.confirmationCode || booking.reference || booking._id || "Booking";
      const tripLabel = booking.tripTitle || booking.route || booking.trip || "";
      const statusLabel = booking.status ? ` (${booking.status})` : "";

      li.textContent = tripLabel ? `${reference} — ${tripLabel}${statusLabel}` : `${reference}${statusLabel}`;
      listEl.appendChild(li);
    }
  } catch (err) {
    console.error("Failed to load user bookings:", err);
    statusEl.textContent = "Unable to load your bookings right now.";
  }
});
