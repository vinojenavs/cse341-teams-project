import {
  createBooking,
  getAllBookings as fetchAllBookings,
  getBookingsByPassengerEmail,
  getFilteredBookings,
  getBookingById,
  updateBookingById,
  deleteBookingById,
} from "../models/bookings.js";

function getSessionUser(req) {
  return req.user || req.session?.user || null;
}

function isAdminUser(sessionUser) {
  const rawRole =
    typeof sessionUser?.role === "object" && sessionUser?.role !== null
      ? sessionUser.role.name || sessionUser.role.role
      : sessionUser?.role;
  return String(rawRole || "").toLowerCase() === "admin";
}

function isPassengerOnBooking(booking, email, sessionUser = null) {
  const targetEmail = String(email || "").trim().toLowerCase();
  if (!booking) {
    return false;
  }

  const bookingUserId =
    typeof booking.userId === "object" && booking.userId !== null
      ? String(booking.userId._id || "")
      : String(booking.userId || "");
  const currentUserId = String(sessionUser?._id || sessionUser?.id || "");
  if (currentUserId && bookingUserId && bookingUserId === currentUserId) {
    return true;
  }

  if (!targetEmail) {
    return false;
  }

  const matchesPassengerArray =
    Array.isArray(booking.passengers) &&
    booking.passengers.some(
      (p) => String(p?.email || "").trim().toLowerCase() === targetEmail
    );
  const bookingContactEmail = String(booking.contactEmail || "").trim().toLowerCase();
  const populatedUserEmail =
    typeof booking.userId === "object" && booking.userId !== null
      ? String(booking.userId.email || "").trim().toLowerCase()
      : "";

  return (
    matchesPassengerArray ||
    bookingContactEmail === targetEmail ||
    populatedUserEmail === targetEmail
  );
}

function canManageBooking(sessionUser, booking) {
  if (!sessionUser || !booking) {
    return false;
  }
  if (isAdminUser(sessionUser)) {
    return true;
  }
  return isPassengerOnBooking(booking, sessionUser.email, sessionUser);
}

// GET /api/bookings
export async function getAllBookings(req, res) {
  try {
    const sessionUser = getSessionUser(req);
    const admin = isAdminUser(sessionUser);
    const {
      page = "1",
      limit = "10",
      ticketClass = "",
      startDate = "",
      endDate = "",
      dateField = "createdAt",
      sortBy = "createdAt",
      order = "desc",
    } = req.query;

    const userId = admin ? "" : String(sessionUser?._id || sessionUser?.id || "").trim();
    const email = admin ? "" : String(sessionUser?.email || "").trim();

    if (!admin && !userId && !email) {
      const parsedPage = Math.max(1, Number.parseInt(page, 10) || 1);
      const parsedLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 10));
      return res.status(200).json({
        success: true,
        data: [],
        bookings: [],
        pagination: {
          page: parsedPage,
          limit: parsedLimit,
          totalCount: 0,
          totalPages: 1,
          hasPrevPage: false,
          hasNextPage: false,
        },
        isAdmin: false,
      });
    }

    const result = await getFilteredBookings({
      userId,
      email,
      ticketClass,
      startDate,
      endDate,
      dateField,
      sortBy,
      order,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.bookings,
      bookings: result.bookings,
      pagination: result.pagination,
      isAdmin: admin,
    });
  } catch (error) {
    console.error("Error fetching bookings:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve bookings.",
    });
  }
}

// PUT /api/bookings/:id
export async function updateBooking(req, res) {
  try {
    const { id } = req.params;
    const sessionUser = getSessionUser(req);

    const existing = await getBookingById(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    if (!canManageBooking(sessionUser, existing)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: only admins or listed passengers can update this booking.",
      });
    }

    const updateData = {};
    if (typeof req.body.status === "string" && req.body.status.trim()) {
      updateData.status = req.body.status.trim().toLowerCase();
    }
    if (typeof req.body.travelDate === "string" && req.body.travelDate.trim()) {
      updateData.travelDate = req.body.travelDate.trim();
    }
    if (req.body.totalFare !== undefined && req.body.totalFare !== "") {
      updateData.totalFare = Number(req.body.totalFare);
    }

    const updated = await updateBookingById(id, updateData);
    return res.status(200).json({
      success: true,
      data: updated,
      booking: updated,
    });
  } catch (error) {
    console.error("Error updating booking:", error);
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    return res.status(500).json({
      success: false,
      message: "Failed to update booking.",
    });
  }
}

// DELETE /api/bookings/:id
export async function deleteBooking(req, res) {
  try {
    const { id } = req.params;
    const sessionUser = getSessionUser(req);

    const existing = await getBookingById(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    if (!canManageBooking(sessionUser, existing)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: only admins or listed passengers can delete this booking.",
      });
    }

    await deleteBookingById(id);
    return res.status(200).json({
      success: true,
      deletedId: id,
    });
  } catch (error) {
    console.error("Error deleting booking:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete booking.",
    });
  }
}

// POST booking form / request handler
export async function processBookingRequest(req, res) {
  try {
    const sessionUser = getSessionUser(req);
    const {
      tripId,
      scheduleId,
      ticketClass,
      selectedDay,
      startStation,
      endStation,
      userId,
      travelDate,
      departureTime,
      contactEmail,
      passengers,
      totalFare,
      status,
    } = req.body;

    const rawList = Array.isArray(passengers)
      ? passengers
      : passengers && typeof passengers === "object"
        ? Object.values(passengers)
        : passengers
          ? [passengers]
          : [];

    const normalizedPassengers = rawList.map((p) => {
      if (typeof p === "string") {
        return { fullName: p.trim() };
      }
      const firstName = String(p?.firstName || "").trim();
      const lastName = String(p?.lastName || "").trim();
      const fullName =
        String(p?.fullName || "").trim() || `${firstName} ${lastName}`.trim();
      return {
        firstName,
        lastName,
        fullName,
        email: String(p?.email || "").trim().toLowerCase(),
        phone: String(p?.phone || "").trim(),
        age: p?.age !== undefined && p?.age !== "" ? Number(p.age) : undefined,
        seatNumber: p?.seatNumber ? String(p.seatNumber).trim() : undefined,
        ticketType: p?.ticketType || ticketClass || undefined,
      };
    });

    const resolvedEmail =
      String(contactEmail || "").trim().toLowerCase() ||
      normalizedPassengers[0]?.email ||
      String(sessionUser?.email || "").trim().toLowerCase();

    const created = await createBooking({
      id: `BK-${Date.now()}`,
      tripId,
      scheduleId,
      ticketClass,
      selectedDay,
      startStation,
      endStation,
      userId: userId || sessionUser?._id || sessionUser?.id,
      travelDate: travelDate ? new Date(travelDate) : new Date(),
      departureTime,
      contactEmail: resolvedEmail,
      passengers: normalizedPassengers,
      totalFare: totalFare !== undefined && totalFare !== "" ? Number(totalFare) : 0,
      status: status ? String(status).toLowerCase() : "confirmed",
    });

    if (req.accepts("json") && !req.accepts("html")) {
      return res.status(201).json({
        success: true,
        data: created,
      });
    }

    return res.redirect(`/trips/confirmation/${created._id}`);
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

// GET booking form, confirmation, or bookings view
export async function bookingPage(req, res) {
  try {
    const confirmationId = req.params.confirmationId || req.params.id || req.query.id;

    if (confirmationId) {
      const booking = await getBookingById(confirmationId);
      if (!booking) {
        return res.status(404).render("errors/404", {
          title: "Booking Not Found",
          error: "Booking not found.",
        });
      }
      return res.render("trips/confirm", {
        title: "Booking Confirmation",
        booking,
      });
    }

    if (req.params.scheduleId) {
      return res.render("trips/book", {
        title: "Book Train Ticket",
        schedule: {
          id: req.params.scheduleId,
          tripId: req.query.tripId || req.params.scheduleId,
          departureTime: req.query.departureTime || "08:00",
          arrivalTime: req.query.arrivalTime || "11:30",
          daysOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        },
        ticketOptions: [
          {
            class: "standard",
            name: "Standard Class",
            price: 14400,
            description: "Comfortable reserved seating for scenic travel.",
            amenities: ["Reserved seat", "Power outlet", "Luggage rack"],
          },
          {
            class: "green",
            name: "Green Car",
            price: 21500,
            description: "Extra legroom and quieter cabin environment.",
            amenities: ["Extra legroom", "Priority boarding", "Complimentary drink"],
          },
        ],
      });
    }

    return res.render("bookings", {
      title: "Bookings Admin",
    });
  } catch (error) {
    console.error("Error rendering booking page:", error);
    return res.status(500).render("errors/500", {
      title: "Server Error",
      error: "Failed to load booking details.",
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
    return res.status(500).render("errors/500", {
      title: "Server Error",
      error: "Failed to load bookings admin view.",
    });
  }
}