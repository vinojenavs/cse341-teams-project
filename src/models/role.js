import Roles from "./schemas/role.js";

export async function getRoleById(id) {
    return Roles.findById(id).lean();
}

export async function getRoleByName(name) {
    return Roles.findOne({ name: name.toLowerCase() }).lean();
}

export async function getAllRoles() {
    return Roles.find({}).lean();
}

export async function createRole(roleData) {
    return Roles.create(roleData);
}

export async function updateRole(id, updateData) {
    return Roles.findByIdAndUpdate(
        id,
        updateData,
        {
            new: true,
            runValidators: true,
        }
    ).lean();
}

export async function deleteRole(id) {
    return Roles.findByIdAndDelete(id);
}