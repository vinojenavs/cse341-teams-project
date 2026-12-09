import mongoose from "mongoose";

const tripsSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true,
      default: ""
    },
    region: {
      type: String,
      trim: true,
      lowercase: true
    },
    startStation: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    endStation: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    duration: {
      type: String,
      required: true,
      trim: true
    },
    distance: {
      type: Number,
      required: true,
      min: 0
    },
    highlights: {
      type: [String],
      default: []
    },
    bestSeason: {
      type: String,
      trim: true,
      lowercase: true
    },
    operatingMonths: {
      type: [Number],
      required: true,
      validate: {
        validator: months =>
          months.every(month =>
            Number.isInteger(month) && month >= 1 && month <= 12
          ) &&
          new Set(months).size === months.length,
        message: "Operating months must be unique integers between 1 and 12."
      }
    },
    imageUrl: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

tripsSchema.index({
  name: "text",
  description: "text"
});

const Trip = mongoose.models.Trip || mongoose.model("Trip", tripsSchema);

export default Trip;
