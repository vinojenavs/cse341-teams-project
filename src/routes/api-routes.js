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
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *       - in: query
 *         name: ticketClass
 *         description: Filter by passenger ticketType / ticket class
 *         schema:
 *           type: string
 *       - in: query
 *         name: startDate
 *         description: Inclusive start date (ISO or YYYY-MM-DD)
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         description: Inclusive end date (ISO or YYYY-MM-DD)
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: dateField
 *         description: Date field to filter on
 *         schema:
 *           type: string
 *           enum: [createdAt, travelDate]
 *           default: createdAt
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, travelDate, totalFare, status]
 *           default: createdAt
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *     responses:
 *       200:
 *         description: Paginated list of bookings.
 *       401:
 *         description: Authentication required.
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
 *       401:
 *         description: Authentication required.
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
 *       401:
 *         description: Authentication required.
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