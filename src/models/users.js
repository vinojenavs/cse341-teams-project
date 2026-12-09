import Users from "./schemas/user";

export async function getUserById(id) {
    return Users.findById(id).populate("role").lean();
}

export async function getUserByEmail(email) {
    return Users.findOne({
        email: email.toLowerCase()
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
    return user.toObject();
}

export async function updateUser(id, updateData) {
    return Users.findByIdAndUpdate(
        id,
        updateData,
        {
            new: true,
            runValidators: true
        }
    ).select("-passwordHash").populate("role").lean();
}

export async function deleteUser(id) {
    return Users.findByIdAndDelete(id);
}