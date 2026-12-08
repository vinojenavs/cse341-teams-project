import { getBookingById } from "../models/bookings.js";

export default async function confirmationPage(req, res) {
  try {
    const confirmationId =
      req.params.confirmationId || req.params.id || req.query.id;

    if (!confirmationId) {
      return res.status(400).render("errors/404", {
        title: "Booking Reference Missing",
        error: "No booking reference was provided.",
      });
    }

    const booking = await getBookingById(confirmationId);

    if (!booking) {
      return res.status(404).render("errors/404", {
        title: "Booking Not Found",
        error: "Booking not found.",
      });
    }

    return res.render("trips/confirm", {
      title: "Trip Confirmation",
      booking,
    });
  } catch (error) {
    console.error("Error rendering confirmation page:", error);
    return res.status(500).render("errors/500", {
      title: "Server Error",
      error: "Failed to load booking confirmation.",
    });
  }
}
