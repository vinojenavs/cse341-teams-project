import express from "express";
import {
  renderTripsList,
  renderTripDetails,
  tripsAdminPage
} from "../controllers/trips.js";
import {
  bookingPage,
  processBookingRequest,
  bookingsAdminPage,
} from "../controllers/bookings.js";
import { requirePageLogin, requirePageRole } from "../middleware/auth.js";

const ejsRouter = express.Router();

// Trips pages
ejsRouter.get("/trips", renderTripsList);
ejsRouter.get("/trips/:tripId", renderTripDetails);
ejsRouter.get("/trips-admin", requirePageLogin, requirePageRole("admin"), tripsAdminPage);

// Booking form, submission, and confirmation pages
ejsRouter.get("/trips/booking/:scheduleId", requirePageLogin, bookingPage);
ejsRouter.post("/trips/book", processBookingRequest);
ejsRouter.get("/trips/confirmation/:confirmationId", requirePageLogin, bookingPage);

// Bookings admin & detail routes
ejsRouter.get("/bookings-admin", requirePageLogin, requirePageRole("admin"), bookingsAdminPage);
ejsRouter.post("/bookings", processBookingRequest);
ejsRouter.get("/bookings/:id", requirePageLogin, bookingPage);
ejsRouter.get("/bookings", requirePageLogin, bookingPage);

export default ejsRouter;