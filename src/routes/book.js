// import { getDb } from "../db/connect.js";
// import {
//   createBooking,
//   getAllBookings as fetchAllBookings,
//   getBookingsByPassengerEmail,
//   getBookingById,
//   updateBookingById,
//   deleteBookingById,
// } from "../models/bookings.js";
// 
// function getSessionUser(req) {
//   return req.user || req.session?.user || null;
// }
// 
// function isAdminUser(sessionUser) {
//   return String(sessionUser?.role || "").toLowerCase() === "admin";
// }
// 
// function isPassengerOnBooking(booking, email, sessionUser = null) {
//   const targetEmail = String(email || "").trim().toLowerCase();
//   if (!booking) {
//     return false;
//   }
// 
//   const bookingUserId =
//     typeof booking.userId === "object" && booking.userId !== null
//       ? String(booking.userId._id || "")
//       : String(booking.userId || "");
//   const currentUserId = String(sessionUser?._id || sessionUser?.id || "");
//   if (currentUserId && bookingUserId && bookingUserId === currentUserId) {
//     return true;
//   }
// 
//   if (!targetEmail) {
//     return false;
//   }
// 
//   const bookingContactEmail = String(booking.contactEmail || "").trim().toLowerCase();
//   const populatedUserEmail =
//     typeof booking.userId === "object" && booking.userId !== null
//       ? String(booking.userId.email || "").trim().toLowerCase()
//       : "";
// 
//   return bookingContactEmail === targetEmail || populatedUserEmail === targetEmail;
// }
// 
// function canManageBooking(sessionUser, booking) {
//   if (!sessionUser || !booking) {
//     return false;
//   }
//   if (isAdminUser(sessionUser)) {
//     return true;
//   }
//   return isPassengerOnBooking(booking, sessionUser.email, sessionUser);
// }
// 
// function normalizePassengers(passengers) {
//   if (Array.isArray(passengers)) {
//     return passengers;
//   }
//   if (passengers && typeof passengers === "object") {
//     return [passengers];
//   }
//   return [];
// }
// 
// // GET /api/bookings
// export async function getAllBookings(req, res) {
//   try {
//     const sessionUser = getSessionUser(req);
//     const bookings = isAdminUser(sessionUser)
//       ? await fetchAllBookings()
//       : await getBookingsByPassengerEmail(sessionUser?.email);
// 
//     return res.status(200).json({
//       success: true,
//       data: bookings,
//       bookings,
//       isAdmin: isAdminUser(sessionUser),
//     });
//   } catch (error) {
//     console.error("Error fetching bookings:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to retrieve bookings.",
//     });
//   }
// }
// 
// // PUT /api/bookings/:id
// export async function updateBooking(req, res) {
//   try {
//     const { id } = req.params;
//     const sessionUser = getSessionUser(req);
// 
//     const existing = await getBookingById(id);
//     if (!existing) {
//       return res.status(404).json({
//         success: false,
//         message: "Booking not found.",
//       });
//     }
// 
//     if (!canManageBooking(sessionUser, existing)) {
//       return res.status(403).json({
//         success: false,
//         message: "Forbidden: only admins or listed passengers can update this booking.",
//       });
//     }
// 
//     const updateData = {};
//     if (typeof req.body.status === "string" && req.body.status.trim()) {
//       updateData.status = req.body.status.trim().toLowerCase();
//     }
//     if (typeof req.body.travelDate === "string" && req.body.travelDate.trim()) {
//       updateData.travelDate = req.body.travelDate.trim();
//     }
//     if (req.body.totalFare !== undefined && req.body.totalFare !== "") {
//       updateData.totalFare = Number(req.body.totalFare);
//     }
// 
//     const updated = await updateBookingById(id, updateData);
//     return res.status(200).json({
//       success: true,
//       data: updated,
//       booking: updated,
//     });
//   } catch (error) {
//     console.error("Error updating booking:", error);
//     if (error.name === "ValidationError") {
//       return res.status(400).json({
//         success: false,
//         message: error.message,
//       });
//     }
//     return res.status(500).json({
//       success: false,
//       message: "Failed to update booking.",
//     });
//   }
// }
// 
// // DELETE /api/bookings/:id
// export async function deleteBooking(req, res) {
//   try {
//     const { id } = req.params;
//     const sessionUser = getSessionUser(req);
// 
//     const existing = await getBookingById(id);
//     if (!existing) {
//       return res.status(404).json({
//         success: false,
//         message: "Booking not found.",
//       });
//     }
// 
//     if (!canManageBooking(sessionUser, existing)) {
//       return res.status(403).json({
//         success: false,
//         message: "Forbidden: only admins or listed passengers can delete this booking.",
//       });
//     }
// 
//     await deleteBookingById(id);
//     return res.status(200).json({
//       success: true,
//       deletedId: id,
//     });
//   } catch (error) {
//     console.error("Error deleting booking:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to delete booking.",
//     });
//   }
// }
// 
// // GET /trips/book/:scheduleId (or booking page)
// export async function bookingPage(req, res) {
//   try {
//     const scheduleId = req.params.scheduleId || req.query.scheduleId;
//     if (!scheduleId) {
//       return res.status(400).render("error", {
//         title: "Missing Schedule",
//         message: "A schedule ID is required to book a trip.",
//       });
//     }
// 
//     const db = getDb();
//     const schedule = await db
//       .collection("schedules")
//       .findOne({ id: Number(scheduleId) });
// 
//     if (!schedule) {
//       return res.status(404).render("error", {
//         title: "Schedule Not Found",
//         message: "Schedule not found.",
//       });
//     }
// 
//     const trip = await db.collection("trips").findOne({ id: schedule.tripId });
//     const ticketClasses = await db.collection("ticketClasses").find({}).toArray();
// 
//     const ticketOptions = ticketClasses.map((ticketClass) => ({
//       class: ticketClass.class,
//       name: ticketClass.name,
//       price: trip ? trip.distance * ticketClass.pricePerKm : 0,
//       amenities: ticketClass.amenities,
//       description: ticketClass.description,
//     }));
// 
//     return res.render("trips/book", {
//       title: "Book Trip",
//       schedule,
//       trip,
//       ticketOptions,
//     });
//   } catch (error) {
//     console.error("Error rendering booking page:", error);
//     return res.status(500).render("error", {
//       title: "Error",
//       message: "Failed to load booking page.",
//     });
//   }
// }
// 
// // POST booking form / request handler
// export async function processBookingRequest(req, res) {
//   try {
//     const sessionUser = getSessionUser(req);
//     const db = getDb();
// 
//     const numericScheduleId =
//       req.body.scheduleId !== undefined && req.body.scheduleId !== ""
//         ? Number(req.body.scheduleId)
//         : undefined;
// 
//     const schedule =
//       numericScheduleId !== undefined && !Number.isNaN(numericScheduleId)
//         ? await db.collection("schedules").findOne({ id: numericScheduleId })
//         : null;
// 
//     const resolvedTripId = req.body.tripId || schedule?.tripId;
//     const trip = resolvedTripId
//       ? await db.collection("trips").findOne({ id: resolvedTripId })
//       : null;
// 
//     const fareValue =
//       req.body.totalFare !== undefined && req.body.totalFare !== ""
//         ? Number(req.body.totalFare)
//         : req.body.totalPrice !== undefined && req.body.totalPrice !== ""
//           ? Number(req.body.totalPrice)
//           : 0;
// 
//     const created = await createBooking({
//       id: req.body.id || `BK-${Date.now()}`,
//       userId: req.body.userId || sessionUser?._id || sessionUser?.id,
//       tripId: resolvedTripId,
//       scheduleId: numericScheduleId,
//       startStation: req.body.startStation || trip?.startStation,
//       endStation: req.body.endStation || trip?.endStation,
//       travelDate: req.body.travelDate,
//       departureTime: req.body.departureTime || schedule?.departureTime,
//       contactEmail: req.body.contactEmail || sessionUser?.email,
//       passengers: normalizePassengers(req.body.passengers),
//       totalFare: fareValue,
//       status: req.body.status ? String(req.body.status).toLowerCase() : "confirmed",
//     });
// 
//     if (req.accepts("json") && !req.accepts("html")) {
//       return res.status(201).json({
//         success: true,
//         data: created,
//       });
//     }
// 
//     return res.redirect(`/trips/confirmation/${created.id || created._id}`);
//   } catch (error) {
//     console.error("Error processing booking request:", error);
//     if (error.name === "ValidationError" || error.code === 11000) {
//       return res.status(400).json({
//         success: false,
//         message: error.message,
//       });
//     }
//     return res.status(500).json({
//       success: false,
//       message: "Unable to complete booking.",
//     });
//   }
// }
// 
// // GET /bookings-admin page
// export async function bookingsAdminPage(req, res) {
//   try {
//     return res.render("bookings", {
//       title: "Bookings Admin",
//     });
//   } catch (error) {
//     console.error("Error rendering bookings admin page:", error);
//     return res.status(500).render("error", {
//       title: "Error",
//       message: "Failed to load bookings admin view.",
//     });
//   }
// }