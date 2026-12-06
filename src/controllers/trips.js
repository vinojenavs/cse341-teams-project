import { getTripById, getPaginatedTrips } from "../models/trips.js";

const ALLOWED_SORT_FIELDS = ["name", "price", "region", "season", "createdAt"];
const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 10;

function parsePositiveInteger(value, defaultValue) {
    if (value === undefined) {
        return defaultValue;
    }

    // Reject strings like "10abc" where Number() would otherwise return NaN
    if (typeof value === "string" && value.trim() === "") {
        return null;
    }

    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 1) {
        return null;
    }

    return parsed;
}

export async function getTripByIdController(req, res) {
    try {
        const { id } = req.params;
        const trip = await getTripById(id);
        if (!trip) {
            return res.status(404).json({ message: "Trip not found" });
        }
        return res.json(trip);
    } catch (error) {
        return res.status(500).json({ message: "Error fetching trip", error });
    }
}

export async function getAllTripsController(req, res) {
    try {
        const page = parsePositiveInteger(req.query.page, 1);
        const requestedLimit = parsePositiveInteger(req.query.limit, DEFAULT_LIMIT);

        if (!page || !requestedLimit || requestedLimit > MAX_LIMIT) {
            return res.status(400).json({
                errors: [
                    {
                        field: "pagination",
                        message: `page and limit must be valid positive integers. Maximum limit is ${MAX_LIMIT}.`
                    }
                ]
            });
        }

        if (req.query.sort && !ALLOWED_SORT_FIELDS.includes(req.query.sort)) {
            return res.status(400).json({
                errors: [
                    {
                        field: "sort",
                        message: `sort must be one of: ${ALLOWED_SORT_FIELDS.join(", ")}.`
                    }
                ]
            });
        }

        if (req.query.order && !["asc", "desc"].includes(req.query.order)) {
            return res.status(400).json({
                errors: [
                    {
                        field: "order",
                        message: "order must be 'asc' or 'desc'."
                    }
                ]
            });
        }

        const sort = req.query.sort || "name";
        const order = req.query.order === "desc" ? -1 : 1;

        const filter = {};
        if (req.query.region && req.query.region !== "all") {
            filter.region = req.query.region;
        }
        if (req.query.season && req.query.season !== "all") {
            filter.season = req.query.season;
        }

        const { trips, totalItems } = await getPaginatedTrips({
            filter,
            page,
            limit: requestedLimit,
            sort,
            order
        });

        const totalPages = Math.ceil(totalItems / requestedLimit);

        return res.status(200).json({
            data: trips,
            pagination: {
                page,
                limit: requestedLimit,
                totalItems,
                totalPages,
                hasNextPage: page * requestedLimit < totalItems,
                hasPreviousPage: page > 1
            }
        });
    } catch (error) {
        console.error("Error fetching trips:", error);
        return res.status(500).json({ message: "Error fetching trips", error });
    }
}

export function renderTripsList(req, res) {
    return res.render("trips/list", {
        title: "Scenic Train Trips"
    });
}

export async function renderTripDetails(req, res) {
    try {
        const { tripId } = req.params;
        const details = await getTripById(tripId);
        if (!details) {
            return res.status(404).send("Trip not found");
        }
        const db = getDb();
        details.schedules = await db.collection("schedules")
            .find({ tripId })
            .toArray();

        return res.render("trips/details", {
            title: "Trip Details",
            details
        });
    } catch (error) {
        console.error("Error retrieving trip details:", error);
        return res.status(500).send("Internal Server Error");
    }
}