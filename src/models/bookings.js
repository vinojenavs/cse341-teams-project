import mongoose from "mongoose";
import Bookings from "./schemas/bookings.js";

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function resolveBookingFilter(id) {
  if (!id) {
    return null;
  }
  if (mongoose.Types.ObjectId.isValid(id)) {
    return { _id: id };
  }
  return { id: String(id) };
}

function buildBookingQuery({
  userId,
  email,
  ticketClass,
  startDate,
  endDate,
  dateField = "createdAt",
} = {}) {
  const conditions = [];

  const ownerConditions = [];
  if (userId && mongoose.Types.ObjectId.isValid(userId)) {
    ownerConditions.push({ userId: new mongoose.Types.ObjectId(userId) });
  }
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (normalizedEmail) {
    const emailRegex = new RegExp(`^${escapeRegex(normalizedEmail)}$`, "i");
    ownerConditions.push(
      { contactEmail: emailRegex },
      { "passengers.email": emailRegex }
    );
  }
  if (ownerConditions.length > 0) {
    conditions.push(
      ownerConditions.length === 1 ? ownerConditions[0] : { $or: ownerConditions }
    );
  }

  const normalizedClass = String(ticketClass || "").trim();
  if (normalizedClass && normalizedClass.toLowerCase() !== "all") {
    const classRegex = new RegExp(`^${escapeRegex(normalizedClass)}$`, "i");
    conditions.push({
      $or: [
        { "passengers.ticketType": classRegex },
        { "passengers.class": classRegex },
        { ticketClass: classRegex },
      ],
    });
  }

  const validDateField = dateField === "travelDate" ? "travelDate" : "createdAt";
  const rangeFilter = {};

  if (startDate) {
    const start = new Date(startDate);
    if (!Number.isNaN(start.getTime())) {
      rangeFilter.$gte = start;
    }
  }

  if (endDate) {
    const end = new Date(endDate);
    if (!Number.isNaN(end.getTime())) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(endDate).trim())) {
        end.setHours(23, 59, 59, 999);
      }
      rangeFilter.$lte = end;
    }
  }

  if (Object.keys(rangeFilter).length > 0) {
    conditions.push({ [validDateField]: rangeFilter });
  }

  if (conditions.length === 0) {
    return {};
  }
  if (conditions.length === 1) {
    return conditions[0];
  }
  return { $and: conditions };
}

export async function getFilteredBookings(options = {}) {
  const page = Math.max(1, Number.parseInt(options.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(options.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const sortField = ["createdAt", "travelDate", "totalFare", "status"].includes(options.sortBy)
    ? options.sortBy
    : "createdAt";
  const sortDirection = String(options.order || "desc").toLowerCase() === "asc" ? 1 : -1;

  const query = buildBookingQuery(options);

  const [items, totalCount] = await Promise.all([
    Bookings.find(query)
      .populate("userId", "displayName username email")
      .sort({ [sortField]: sortDirection, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Bookings.countDocuments(query)
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  return {
    bookings: items,
    pagination: {
      page,
      limit,
      totalCount,
      totalPages,
      hasPrevPage: page > 1,
      hasNextPage: page < totalPages
    }
  };
}

export async function createBooking(bookingData) {
  const booking = new Bookings(bookingData);
  return await booking.save();
}

export async function getAllBookings() {
  return await Bookings.find()
    .populate("userId", "displayName username email")
    .sort({ createdAt: -1 })
    .lean();
}

export async function getBookingsByPassengerEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized) {
    return [];
  }

  return await Bookings.find({
    contactEmail: { $regex: new RegExp(`^${escapeRegex(normalized)}$`, "i") }
  })
    .populate("userId", "displayName username email")
    .sort({ createdAt: -1 })
    .lean();
}

export async function getBookingById(id) {
  const filter = resolveBookingFilter(id);
  if (!filter) {
    return null;
  }
  return await Bookings.findOne(filter)
    .populate("userId", "displayName username email")
    .lean();
}

export async function updateBookingById(id, updateData) {
  const filter = resolveBookingFilter(id);
  if (!filter) {
    return null;
  }
  return await Bookings.findOneAndUpdate(
    filter,
    { $set: updateData },
    { new: true, runValidators: true }
  )
    .populate("userId", "displayName username email")
    .lean();
}

export async function deleteBookingById(id) {
  const filter = resolveBookingFilter(id);
  if (!filter) {
    return null;
  }
  return await Bookings.findOneAndDelete(filter)
    .populate("userId", "displayName username email")
    .lean();
}

export { Bookings };