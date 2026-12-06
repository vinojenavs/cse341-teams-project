import express from "express";
import { getAllTripsController, getTripByIdController } from "../controllers/trips.js";
import { getSchedulesForTrip, getSchedulesForTripAndMonth } from "../controllers/schedules.js";
import { getAllBookings } from "../controllers/bookings.js";

const apiRouter = express.Router();

/**
 * @openapi
 * tags:
 *   name: Trips
 *   description: API endpoints for managing train trips
 */

/**
 * @openapi
 * /api/trips:
 *   get:
 *     summary: Get paginated trips
 *     description: Retrieves a paginated list of trips with pagination metadata and optional filtering and sorting.
 *     tags: [Trips]
 *     parameters:
 *       - in: query
 *         name: page
 *         description: Page number to retrieve
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *       - in: query
 *         name: limit
 *         description: Number of trips per page (maximum 50)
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
 *           enum: [name, price, region, season, createdAt]
 *           default: name
 *       - in: query
 *         name: order
 *         description: Sort direction
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *       - in: query
 *         name: region
 *         description: Filter trips by region
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Successfully retrieved paginated trips.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                       example: 1
 *                     limit:
 *                       type: integer
 *                       example: 10
 *                     totalItems:
 *                       type: integer
 *                       example: 25
 *                     totalPages:
 *                       type: integer
 *                       example: 3
 *                     hasNextPage:
 *                       type: boolean
 *                       example: true
 *                     hasPreviousPage:
 *                       type: boolean
 *                       example: false
 *       400:
 *         description: Invalid pagination or query parameters.
 *       500:
 *         description: Internal server error.
 */
apiRouter.get("/trips", getAllTripsController);


/**
 * @openapi
 * /api/trips/{id}:
 *   get:
 *     summary: Get a trip by ID
 *     description: Retrieves a single trip using its MongoDB ID.
 *     tags: [Trips]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: MongoDB ID of the trip.
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Trip retrieved successfully.
 *       400:
 *         description: Invalid trip ID.
 *       404:
 *         description: Trip not found.
 *       500:
 *         description: Internal server error.
 */
apiRouter.get("/trips/:id", getTripByIdController);

/**
 * @openapi
 * /api/trips/{id}/schedules:
 *   get:
 *     summary: Get all schedules for a specific trip
 *     description: Returns all schedules associated with a trip.
 *     tags:
 *       - Schedules
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The unique ID of the trip
 *         schema:
 *           type: string
 *         example: TRIP001
 *     responses:
 *       200:
 *         description: Schedules retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   tripId:
 *                     type: string
 *                     example: TRIP001
 *                   title:
 *                     type: string
 *                     example: Departure from Lagos
 *                   date:
 *                     type: string
 *                     format: date-time
 *                     example: '2026-12-01T08:00:00.000Z'
 *                   description:
 *                     type: string
 *                     example: Journey begins from Lagos.
 *       404:
 *         description: Trip not found
 *       500:
 *         description: Internal server error
 */
apiRouter.get('/trips/:id/schedules', getSchedulesForTrip);

/**
 * @openapi
 * /api/trips/{id}/schedules/month:
 *   get:
 *     summary: Get schedules for a trip by month
 *     description: Returns schedules associated with a trip for a specific month.
 *     tags:
 *       - Schedules
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The unique ID of the trip
 *         schema:
 *           type: string
 *         example: TRIP001
 *       - in: query
 *         name: month
 *         required: true
 *         description: Month number (1 = January, 12 = December)
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *         example: 12
 *     responses:
 *       200:
 *         description: Monthly schedules retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   tripId:
 *                     type: string
 *                     example: TRIP001
 *                   title:
 *                     type: string
 *                     example: Departure from Lagos
 *                   date:
 *                     type: string
 *                     format: date-time
 *                   description:
 *                     type: string
 *       400:
 *         description: Invalid or missing month parameter
 *       404:
 *         description: Trip not found
 *       500:
 *         description: Internal server error
 */
apiRouter.get('/trips/:id/schedules/month', getSchedulesForTripAndMonth);

/**
 * @openapi
 * /api/bookings:
 *   get:
 *     summary: Retrieve all bookings
 *     description: Returns a list of all bookings from the bookings collection.
 *     tags:
 *       - Bookings
 *     responses:
 *       200:
 *         description: A list of bookings
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *       500:
 *         description: Server error while fetching bookings
 */
apiRouter.get("/bookings", getAllBookings);

apiRouter.get('/text', (req, res) => {
    return res.status(200).json({ message: 'API is working!' });
});

export default apiRouter;