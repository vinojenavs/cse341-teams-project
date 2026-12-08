import mongoose from "mongoose";

const schedulesSchema = new mongoose.Schema({
    id: {
        type: Number,
        required: true,
        unique: true
    },
    tripId: {
        type: String,
        required: true
    },
    departureTime: {
        type: String,
        required: true,
        match: /^([01]\d|2[0-3]):([0-5]\d)$/
    },
    arrivalTime: {
        type: String,
        required: true,
        match: /^([01]\d|2[0-3]):([0-5]\d)$/
    },
    daysOfWeek: {
        type: [String],
        required: true,
        enum: [
            "monday",
            "tuesday",
            "wednesday",
            "thursday",
            "friday",
            "saturday",
            "sunday"
        ],
        validate: {
            validator: days =>
                days.length > 0 &&
                new Set(days).size === days.length,
            message: "At least one unique operating day is required."
        }
    },
    status: {
        type: Boolean,
        default: true
    }
});

const Schedule = mongoose.model("Schedule", schedulesSchema);

export default Schedule;
