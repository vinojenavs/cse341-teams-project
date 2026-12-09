import Schedule from "./schemas/schedules.js";

export async function getSchedulesByTripId(tripId, day) {
    const query = {
        tripId: tripId,
        status: true
    };

    if (day) {
        query.daysOfWeek = day.toLowerCase();
    }

    return await Schedule.find(query).sort({
        departureTime: 1
    });
}
