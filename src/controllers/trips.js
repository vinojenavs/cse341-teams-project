import {
    getTripById,
    getPaginatedTrips,
    createTrip,
    updateTripById,
    deleteTripById,
} from '../models/trips.js';

import {
    getSchedulesByTripId
} from "../models/schedules.js";

const ALLOWED_SORT_FIELDS = [
    "name",
    "region",
    "bestSeason",
    "startStation",
    "endStation",
    "duration",
    "distance",
    "createdAt"
];

const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 10;
const MAX_SEARCH_LENGTH = 100;

function parsePositiveInteger(value, defaultValue) {
    if (value === undefined) {
        return defaultValue;
    }

    if (typeof value === "string" && value.trim() === "") {
        return null;
    }

    const parsed = Number(value);

    if (!Number.isInteger(parsed) || parsed < 1) {
        return null;
    }

    return parsed;
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getTripByIdController(req, res) {
    try {
        const { id } = req.params;

        const trip = await getTripById(id);

        if (!trip) {
            return res.status(404).json({
                message: "Trip not found"
            });
        }

        return res.status(200).json(trip);

    } catch (error) {
        console.error("Error fetching trip:", error);

        return res.status(500).json({
            message: "Error fetching trip"
        });
    }
}

export async function getAllTripsController(req, res) {
    try {
        const page = parsePositiveInteger(req.query.page, 1);

        const requestedLimit = parsePositiveInteger(
            req.query.limit,
            DEFAULT_LIMIT
        );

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

        if (
            req.query.sort !== undefined &&
            !ALLOWED_SORT_FIELDS.includes(req.query.sort)
        ) {
            return res.status(400).json({
                errors: [
                    {
                        field: "sort",
                        message: `sort must be one of: ${ALLOWED_SORT_FIELDS.join(", ")}.`
                    }
                ]
            });
        }

        if (
            req.query.order !== undefined &&
            !["asc", "desc"].includes(req.query.order)
        ) {
            return res.status(400).json({
                errors: [
                    {
                        field: "order",
                        message: "order must be 'asc' or 'desc'."
                    }
                ]
            });
        }

        if (
            req.query.region !== undefined &&
            typeof req.query.region !== "string"
        ) {
            return res.status(400).json({
                errors: [
                    {
                        field: "region",
                        message: "region must be a string."
                    }
                ]
            });
        }

        const rawSeason = req.query.bestSeason ?? req.query.season;

        if (
            rawSeason !== undefined &&
            typeof rawSeason !== "string"
        ) {
            return res.status(400).json({
                errors: [
                    {
                        field: "bestSeason",
                        message: "bestSeason must be a string."
                    }
                ]
            });
        }

        const rawSearchParam =
            req.query.q !== undefined
                ? req.query.q
                : req.query.search;

        const searchFieldName =
            req.query.q !== undefined ? "q" : "search";

        let normalizedSearch = "";

        if (rawSearchParam !== undefined) {
            if (typeof rawSearchParam !== "string") {
                return res.status(400).json({
                    errors: [
                        {
                            field: searchFieldName,
                            message: "Search text must be a single string."
                        }
                    ]
                });
            }

            normalizedSearch = rawSearchParam.trim();

            if (
                normalizedSearch.length < 1 ||
                normalizedSearch.length > MAX_SEARCH_LENGTH
            ) {
                return res.status(400).json({
                    errors: [
                        {
                            field: searchFieldName,
                            message: `Search text must be between 1 and ${MAX_SEARCH_LENGTH} characters.`
                        }
                    ]
                });
            }
        }

        const sort = req.query.sort || "name";
        const order = req.query.order === "desc" ? -1 : 1;

        const filter = {};
        const appliedQuery = {};

        // Region filter
        const regionVal =
            typeof req.query.region === "string"
                ? req.query.region.trim()
                : "";

        if (regionVal && regionVal.toLowerCase() !== "all") {
            filter.region = new RegExp(
                `^${escapeRegex(regionVal)}$`,
                "i"
            );

            appliedQuery.region = regionVal;
        }

        // Best season filter
        const seasonVal =
            typeof rawSeason === "string"
                ? rawSeason.trim()
                : "";

        if (seasonVal && seasonVal.toLowerCase() !== "all") {
            filter.bestSeason = new RegExp(
                `^${escapeRegex(seasonVal)}$`,
                "i"
            );

            appliedQuery.bestSeason = seasonVal;
        }

        // Text search
        if (normalizedSearch) {
            filter.$text = {
                $search: normalizedSearch
            };

            appliedQuery.q = normalizedSearch;
        }

        const { trips, totalItems } = await getPaginatedTrips({
            filter,
            page,
            limit: requestedLimit,
            sort,
            order
        });

        const totalPages =
            totalItems === 0
                ? 0
                : Math.ceil(totalItems / requestedLimit);

        return res.status(200).json({
            data: trips,
            query: appliedQuery,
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

        return res.status(500).json({
            message: "Error fetching trips"
        });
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

        const trip = await getTripById(tripId);

        if (!trip) {
            return res.status(404).send("Trip not found");
        }

        // Convert Mongoose document to a regular object
        const details = trip.toObject();

        // Retrieve schedules belonging to this trip
        details.schedules = await getSchedulesByTripId(tripId);

        return res.render("trips/details", {
            title: "Trip Details",
            details
        });

    } catch (error) {
        console.error("Error retrieving trip details:", error);

        return res.status(500).send("Internal Server Error");
    }
}

export async function createTripController(req, res) {
    try {
        const allowedFields = [
            'id',
            'name',
            'region',
            'description',
            'startStation',
            'endStation',
            'duration',
            'distance',
            'bestSeason',
            'scheduleId',
            'schedules',
            'highlights',
            'operatingMonths',
        ];

        const tripData = {};
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                tripData[field] = req.body[field];
            }
        }

        if (!tripData.name || !String(tripData.name).trim()) {
            return res.status(400).json({
                message: 'Trip name is required.',
            });
        }

        const created = await createTrip(tripData);

        return res.status(201).json({
            message: 'Trip created successfully',
            data: created,
        });
    } catch (error) {
        console.error('Error creating trip:', error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'A trip with that ID already exists.',
            });
        }

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: error.message,
            });
        }

        return res.status(500).json({
            message: 'Error creating trip',
        });
    }
}

export async function tripsAdminPage(req, res) {
    try {
        return res.render("trips-admin", {
            title: "Trip Admin - Kizuna Rail"
        });
    } catch (error) {
        console.error("Error rendering trip admin page:", error);
        return res.status(500).render("errors/500", {
            title: "Server Error",
            error: "Failed to load trip admin page."
        });
    }
}

export async function updateTripController(req, res) {
    try {
        const { id } = req.params;
        const allowedFields = [
            "name",
            "region",
            "description",
            "startStation",
            "endStation",
            "duration",
            "distance",
            "bestSeason",
            "scheduleId",
            "schedules",
            "highlights",
            "operatingMonths"
        ];

        const updateData = {};
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        }

        if (updateData.distance !== undefined && updateData.distance !== "") {
            updateData.distance = Number(updateData.distance);
        }

        const updated = await updateTripById(id, updateData);
        if (!updated) {
            return res.status(404).json({
                message: "Trip not found"
            });
        }

        return res.status(200).json({
            message: "Trip updated successfully",
            data: updated
        });
    } catch (error) {
        console.error("Error updating trip:", error);
        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: error.message
            });
        }
        return res.status(500).json({
            message: "Error updating trip"
        });
    }
}

export async function deleteTripController(req, res) {
    try {
        const { id } = req.params;
        const deleted = await deleteTripById(id);

        if (!deleted) {
            return res.status(404).json({
                message: "Trip not found"
            });
        }

        return res.status(200).json({
            message: "Trip deleted successfully",
            deletedId: id
        });
    } catch (error) {
        console.error("Error deleting trip:", error);
        return res.status(500).json({
            message: "Error deleting trip"
        });
    }
}
