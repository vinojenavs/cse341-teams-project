import { getSchedulesByTripId } from '../models/schedules.js';

export async function getSchedulesForTrip(req, res) {
  try {
    const { id } = req.params;

    const schedules = await getSchedulesByTripId(id);

    return res.status(200).json(schedules);
  } catch (error) {
    console.error('Error retrieving trip schedules:', error);

    return res.status(500).json({
      message: 'Failed to retrieve schedules'
    });
  }
}

export async function getSchedulesForTripAndDay(req, res) {
  try {
    const { id } = req.params;
    const { day } = req.query;

    const validDays = [
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
      'sunday'
    ];

    if (!day || !validDays.includes(day.toLowerCase())) {
      return res.status(400).json({
        message: 'Day must be a valid weekday'
      });
    }

    const schedules = await getSchedulesByTripId(
      id,
      day.toLowerCase()
    );

    return res.status(200).json(schedules);
  } catch (error) {
    console.error('Error retrieving daily schedules:', error);

    return res.status(500).json({
      message: 'Failed to retrieve schedules'
    });
  }
}
