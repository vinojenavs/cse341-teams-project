import {
  createBooking,
  getAllBookings as fetchAllBookings,
  getBookingById,
} from "../models/bookings.js";

// GET /api/bookings
export async function getAllBookings(req, res) {
  try {
    const bookings = await fetchAllBookings();
    return res.status(200).json({
      success: true,
      data: bookings,
    });
  } catch (error) {
    console.error("Error fetching bookings:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve bookings.",
    });
  }
}

// POST booking form / request handler
export async function processBookingRequest(req, res) {
  try {
    const { trainId, userId, travelDate, passengers, totalPrice, status } =
      req.body;

    // Normalize single or array passenger input if coming from a standard HTML form
    const normalizedPassengers = Array.isArray(passengers)
      ? passengers
      : passengers
        ? [passengers]
        : [];

    const created = await createBooking({
      trainId,
      userId: userId || req.user?._id,
      travelDate,
      passengers: normalizedPassengers,
      totalPrice: Number(totalPrice),
      status: status || "confirmed",
    });

    if (req.accepts("json") && !req.accepts("html")) {
      return res.status(201).json({
        success: true,
        data: created,
      });
    }

    return res.redirect(`/bookings/${created._id}`);
  } catch (error) {
    console.error("Error processing booking request:", error);
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    return res.status(500).json({
      success: false,
      message: "Unable to complete booking.",
    });
  }
}

// GET booking confirmation / detail page
export async function bookingPage(req, res) {
  try {
    const bookingId = req.params.id || req.query.id;
    const booking = bookingId ? await getBookingById(bookingId) : null;

    if (!booking) {
      return res.status(404).render("error", {
        message: "Booking not found.",
      });
    }

    return res.render("booking", {
      title: "Booking Confirmation",
      booking,
    });
  } catch (error) {
    console.error("Error rendering booking page:", error);
    return res.status(500).render("error", {
      message: "Failed to load booking details.",
    });
  }
}

// GET /bookings-admin page
export async function bookingsAdminPage(req, res) {
  try {
    return res.render("bookings", {
      title: "Bookings Admin",
    });
  } catch (error) {
    console.error("Error rendering bookings admin page:", error);
    return res.status(500).render("error", {
      message: "Failed to load bookings admin view.",
    });
  }
}