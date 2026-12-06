import express from 'express';
import {
    renderTripsList,
    renderTripDetails
} from '../controllers/trips.js';

import { bookingPage, bookingsAdminPage, processBookingRequest } from '../controllers/bookings.js';

const ejsRouter = express.Router();

ejsRouter.get('/trips', renderTripsList);
ejsRouter.get('/trips/:tripId', renderTripDetails);
ejsRouter.post("/bookings", processBookingRequest);
ejsRouter.get("/bookings/:id", bookingPage);
ejsRouter.get("/bookings-admin", bookingsAdminPage);

export default ejsRouter;