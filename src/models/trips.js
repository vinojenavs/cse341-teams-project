import mongoose from "mongoose";
import Trip from "./schemas/trips.js";

function resolveTripFilter(id) {
    if (!id) {
        return null;
    }
    if (mongoose.Types.ObjectId.isValid(id)) {
        return { $or: [{ id: String(id) }, { _id: id }] };
    }
    return { id: String(id) };
}

export async function getTripById(id) {
    const filter = resolveTripFilter(id);
    if (!filter) {
        return null;
    }
    return Trip.findOne(filter).lean();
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

export async function createTrip(tripData) {
  const slugBase = (tripData.id || tripData.name || '')
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const payload = {
    ...tripData,
    id: slugBase || undefined,
    distance:
      tripData.distance !== undefined && tripData.distance !== ''
        ? Number(tripData.distance)
        : undefined,
  };

  const created = await Trip.create(payload);
  return created;
}

export async function updateTripById(id, updateData) {
    const filter = resolveTripFilter(id);
    if (!filter) {
        return null;
    }
    return Trip.findOneAndUpdate(
        filter,
        { $set: updateData },
        { returnDocument: "after", runValidators: true }
    ).lean();
}

export async function deleteTripById(id) {
    const filter = resolveTripFilter(id);
    if (!filter) {
        return null;
    }
    return Trip.findOneAndDelete(filter).lean();
}