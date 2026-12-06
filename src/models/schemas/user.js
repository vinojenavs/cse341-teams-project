import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        displayName: {
            type: String,
            required: true,
            trim: true
        },
        username: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        passwordHash: {
            type: String,
            required: true,
            select: false
        },
        role: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Roles',
            required: true
        }
    },
    {
        timestamps: true
    }
);

const Users = mongoose.model("Users", userSchema);

export default Users;