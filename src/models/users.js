import Users from "./schemas/user.js";

export async function getUserById(id) {
    return Users.findById(id).populate("role").lean();
}

export async function getUserByUsername(username) {
    return Users.findOne({
        username: username.toLowerCase(),
    })
        .select("+passwordHash")
        .populate("role")
        .lean();
}

export async function getUserByEmail(email) {
    return Users.findOne({
        email: email.toLowerCase(),
    })
        .select("+passwordHash")
        .populate("role")
        .lean();
}

export async function getAllUsers() {
    return Users.find({}).populate("role").select("-passwordHash").lean();
}

export async function createUser(userData) {
    const user = await Users.create(userData);
    const obj = user.toObject();
    delete obj.passwordHash;
    return obj;
}

export async function updateUser(id, updateData) {
    return Users.findByIdAndUpdate(
        id,
        updateData,
        {
            new: true,
            runValidators: true,
        }
    )
        .select("-passwordHash")
        .populate("role")
        .lean();
}

export async function deleteUser(id) {
    return Users.findByIdAndDelete(id);
}