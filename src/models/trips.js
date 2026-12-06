import Trip from "./schemas/trips.js";

export async function getTripById(id) {
    return Trip.findOne({ id }).lean();
}

export async function getAllTrips() {
    return Trip.find({}).lean();
}

export async function getPaginatedTrips({
    filter = {},
    page = 1,
    limit = 10,
    sort = "name",
    order = 1
}) {
    const skip = (page - 1) * limit;
    const sortOptions = { [sort]: order };

    const [trips, totalItems] = await Promise.all([
        Trip.find(filter).sort(sortOptions).skip(skip).limit(limit).lean(),
        Trip.countDocuments(filter)
    ]);

    return { trips, totalItems };
}