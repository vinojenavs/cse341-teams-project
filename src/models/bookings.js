import Booking from "./schemas/bookings.js";

export async function createBooking(bookingData) {
  const booking = new Booking(bookingData);
  return await booking.save();
}

export async function getAllBookings() {
  return await Booking.find()
    .populate("trainId")
    .sort({ createdAt: -1 })
    .lean();
}

export async function getBookingById(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return null;
  }
  return await Booking.findById(id).populate("trainId").lean();
}