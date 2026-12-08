import mongoose from "mongoose";

const passengerSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      trim: true
    },
    lastName: {
      type: String,
      trim: true
    },
    fullName: {
      type: String,
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      trim: true
    },
    age: {
      type: Number,
      min: 0
    },
    seatNumber: {
      type: String,
      trim: true
    },
    ticketType: {
      type: String,
      trim: true
    }
  },
  { _id: false }
);

const bookingsSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      trim: true,
      unique: true,
      sparse: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users"
    },
    tripId: {
      type: String,
      required: true,
      trim: true
    },
    scheduleId: {
      type: mongoose.Schema.Types.Mixed
    },
    ticketClass: {
      type: String,
      trim: true
    },
    selectedDay: {
      type: String,
      trim: true
    },
    startStation: {
      type: String,
      trim: true,
      lowercase: true
    },
    endStation: {
      type: String,
      trim: true,
      lowercase: true
    },
    travelDate: {
      type: Date
    },
    departureTime: {
      type: String,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true
    },
    passengers: {
      type: [passengerSchema],
      validate: {
        validator: (list) => Array.isArray(list) && list.length > 0,
        message: "At least one passenger is required."
      }
    },
    totalFare: {
      type: Number,
      min: 0,
      default: 0
    },
    status: {
      type: String,
      enum: ["confirmed", "pending", "cancelled"],
      default: "confirmed",
      lowercase: true
    }
  },
  {
    collection: "bookings",
    timestamps: true
  }
);

const Bookings = mongoose.model("Bookings", bookingsSchema);

export default Bookings;