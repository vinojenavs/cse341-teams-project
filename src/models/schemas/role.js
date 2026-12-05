import mongoose from "mongoose";

const roleSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            enum: ['admin', 'user']
        }
    },
    {
        timestamps: true
    }
);

const Roles = mongoose.model("Roles", roleSchema);

export default Roles;