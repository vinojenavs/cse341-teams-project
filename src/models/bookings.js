import mongoose from "mongoose";
import Bookings from "./schemas/bookings.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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

  const exactInsensitiveRegex = new RegExp(`^${escapeRegex(normalized)}$`, "i");

  return await Bookings.find({
    $or: [
      { "passengers.email": exactInsensitiveRegex },
      { contactEmail: exactInsensitiveRegex }
    ]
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
    { returnDocument: "after", runValidators: true }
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