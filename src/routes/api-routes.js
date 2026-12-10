import express from "express";
import {
    getAllTripsController,
    getTripByIdController,
    createTripController,
    updateTripController,
    deleteTripController
} from "../controllers/trips.js";
import {
    getSchedulesForTrip,
    getSchedulesForTripAndDay
} from "../controllers/schedules.js";
import {
    getAllBookings,
    updateBooking,
    deleteBooking
} from "../controllers/bookings.js";
import { requireApiLogin, requireApiRole } from "../middleware/auth.js";

const apiRouter = express.Router();

/**
 * @openapi
 * /api/trips:
 *   get:
 *     summary: Get paginated and filtered trips
 *     description: Retrieves trips filtered by region or best season and searched by keyword across trip name and description.
 *     tags: [Trips]
 *     parameters:
 *       - in: query
 *         name: q
 *         description: Keyword search (1-100 characters)
 *         schema:
 *           type: string
 *           minLength: 1
 *           maxLength: 100
 *       - in: query
 *         name: region
 *         description: Filter trips by region
 *         schema:
 *           type: string
 *       - in: query
 *         name: bestSeason
 *         description: Filter trips by best season
 *         schema:
 *           type: string
 *           example: dry
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 50
 *       - in: query
 *         name: sort
 *         description: Field used to sort trips
 *         schema:
 *           type: string
 *           enum: [name, region, bestSeason, startStation, endStation, duration, distance, createdAt]
 *           default: name
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *     responses:
 *       200:
 *         description: Successfully retrieved matching trips.
 *       400:
 *         description: Invalid query or pagination parameters.
 *       500:
 *         description: Internal server error.
 */
apiRouter.get("/trips", getAllTripsController);


/**
 * @openapi
 * /api/trips/{id}:
 *   get:
 *     summary: Get a trip by ID
 *     description: Retrieves a single trip using its custom trip ID.
 *     tags: [Trips]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Custom trip identifier.
 *         schema:
 *           type: string
 *         example: trip002
 *     responses:
 *       200:
 *         description: Trip retrieved successfully.
 *       404:
 *         description: Trip not found.
 *       500:
 *         description: Internal server error.
 */
apiRouter.get("/trips/:id", getTripByIdController);

apiRouter.post("/trips", requireApiRole("admin"), createTripController);
apiRouter.put("/trips/:id", requireApiRole("admin"), updateTripController);
apiRouter.delete("/trips/:id", requireApiRole("admin"), deleteTripController);


/**
 * @openapi
 * /api/trips/{id}/schedules:
 *   get:
 *     summary: Get all schedules for a specific trip
 *     description: Returns active schedules associated with a trip, ordered by departure time.
 *     tags: [Schedules]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Custom trip identifier.
 *         schema:
 *           type: string
 *         example: trip002
 *     responses:
 *       200:
 *         description: Schedules retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/TrainSchedule'
 *       500:
 *         description: Internal server error.
 */
apiRouter.get(
    "/trips/:id/schedules",
    getSchedulesForTrip
);


/**
 * @openapi
 * /api/trips/{id}/schedules/day:
 *   get:
 *     summary: Get schedules for a trip by weekday
 *     description: Returns active schedules for a particular day of the week.
 *     tags: [Schedules]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Custom trip identifier.
 *         schema:
 *           type: string
 *         example: trip002
 *       - in: query
 *         name: day
 *         required: true
 *         description: Day of the week.
 *         schema:
 *           type: string
 *           enum: [monday, tuesday, wednesday, thursday, friday, saturday, sunday]
 *         example: monday
 *     responses:
 *       200:
 *         description: Daily schedules retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/TrainSchedule'
 *       400:
 *         description: Invalid or missing weekday.
 *       500:
 *         description: Internal server error.
 */
apiRouter.get(
    "/trips/:id/schedules/day",
    getSchedulesForTripAndDay
);


/**
 * @openapi
 * /api/bookings:
 *   get:
 *     summary: Retrieve bookings
 *     description: Returns all bookings for admins, or bookings matching the current user's contact email.
 *     tags: [Bookings]
 *     responses:
 *       200:
 *         description: Bookings retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 isAdmin:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       _id:
 *                         type: string
 *                         example: 65f1a2b3c4d5e6f7a8b9c0d1
 *                       id:
 *                         type: string
 *                         example: BK-1733667600000
 *                       userId:
 *                         type: object
 *                         properties:
 *                           _id:
 *                             type: string
 *                           displayName:
 *                             type: string
 *                           username:
 *                             type: string
 *                           email:
 *                             type: string
 *                       tripId:
 *                         type: string
 *                         example: trip002
 *                       scheduleId:
 *                         type: integer
 *                         example: 1
 *                       startStation:
 *                         type: string
 *                         example: central station
 *                       endStation:
 *                         type: string
 *                         example: harbor terminal
 *                       travelDate:
 *                         type: string
 *                         format: date-time
 *                       departureTime:
 *                         type: string
 *                         example: "08:30"
 *                       contactEmail:
 *                         type: string
 *                         example: rider@example.com
 *                       passengers:
 *                         type: array
 *                         items:
 *                           type: object
 *                           properties:
 *                             fullName:
 *                               type: string
 *                               example: Jordan Taylor
 *                             age:
 *                               type: integer
 *                               example: 29
 *                             seatNumber:
 *                               type: string
 *                               example: A12
 *                             ticketType:
 *                               type: string
 *                               example: standard
 *                       totalFare:
 *                         type: number
 *                         example: 45
 *                       status:
 *                         type: string
 *                         enum: [confirmed, pending, cancelled]
 *                         example: confirmed
 *       500:
 *         description: Server error while fetching bookings.
 */
apiRouter.get("/bookings", requireApiLogin, getAllBookings);

/**
 * @openapi
 * /api/bookings/{id}:
 *   put:
 *     summary: Update a booking by ID
 *     description: Updates status, travelDate, or totalFare for a booking if authorized.
 *     tags: [Bookings]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Booking MongoDB ObjectId or custom booking ID.
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Booking updated successfully.
 *       400:
 *         description: Validation error.
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Booking not found.
 *       500:
 *         description: Server error while updating booking.
 */
apiRouter.put("/bookings/:id", requireApiLogin, updateBooking);

/**
 * @openapi
 * /api/bookings/{id}:
 *   delete:
 *     summary: Delete a booking by ID
 *     description: Deletes a booking by MongoDB ObjectId or custom booking ID if authorized.
 *     tags: [Bookings]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Booking MongoDB ObjectId or custom booking ID.
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Booking deleted successfully.
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Booking not found.
 *       500:
 *         description: Server error while deleting booking.
 */
apiRouter.delete("/bookings/:id", requireApiLogin, deleteBooking);


/**
 * @openapi
 * /api/text:
 *   get:
 *     summary: API health check
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: API is working.
 */
apiRouter.get("/text", (req, res) => {
    return res.status(200).json({
        message: "API is working!"
    });
});

export default apiRouter;