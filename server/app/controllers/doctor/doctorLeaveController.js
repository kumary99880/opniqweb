
const { toDateString, isDateInRange, isTimeOverlap } = require('../../../utils/leaveUtils');
const Hospital = require('../../models/Hospital');
const Doctor = require('../../models/Doctor');



// Convert "HH:MM" → "h:mm AM/PM"
const to12Hour = (time24) => {
  if (!time24) return "";
  let [hour, minute] = time24.split(":");
  hour = parseInt(hour);
  const ampm = hour >= 12 ? "PM" : "AM";
  hour = hour % 12 || 12;
  return `${hour}:${minute} ${ampm}`;
};

// Get weekday name
const getWeekday = (dateString) => {
  const date = new Date(dateString);
  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return weekdays[date.getDay()];
};

// Add a leave (single date or partial)
exports.addLeaveDate = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ user_id: req.user._id });
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found" });

    const { type, date, isFullDay, from, to, start, end, reason } = req.body;

    if (type === "single") {
      if (!date)
        return res.status(400).json({ success: false, message: "date required" });

      const ds = toDateString(date);

      // Prevent duplicate leave date
      if (doctor.leaveDates.some((ld) => ld.date === ds)) {
        return res.status(400).json({
          success: false,
          message: "Leave for this date already exists",
        });
      }

      const leaveObj = {
        date: ds,
        isFullDay: !!isFullDay,
        from: from || "",
        to: to || "",
        reason: reason || "",
      };

      doctor.leaveDates.push(leaveObj);
      await doctor.save();

      return res.json({ success: true, data: leaveObj });
    }

    if (type === "range") {
      if (!start || !end)
        return res.status(400).json({ success: false, message: "start & end required" });

      const s = toDateString(start);
      const e = toDateString(end);

      if (new Date(s) > new Date(e)) {
        return res.status(400).json({ success: false, message: "start must be <= end" });
      }

      const rangeObj = { start: s, end: e, reason: reason || "" };
      doctor.leaveRanges.push(rangeObj);
      await doctor.save();

      return res.json({ success: true, data: rangeObj });
    }

    return res.status(400).json({ success: false, message: "Invalid leave type" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Delete a leave (either leaveDates by _id or leaveRanges by _id)
exports.deleteLeave = async (req, res) => {
  try {
    const { type } = req.query; // date | range
    const { leaveId } = req.params;

    const doctor = await Doctor.findOne({ user_id: req.user._id });
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found" });

    if (type === "date") {
      doctor.leaveDates = doctor.leaveDates.filter((l) => l._id.toString() !== leaveId);
    } else if (type === "range") {
      doctor.leaveRanges = doctor.leaveRanges.filter((r) => r._id.toString() !== leaveId);
    } else {
      return res.status(400).json({ success: false, message: "type must be date | range" });
    }

    await doctor.save();
    res.json({ success: true, message: "Deleted successfully" });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};



// List leaves
exports.listLeaves = async (req, res) => {
  try {
    const doctor = await Doctor.findOne(
      { user_id: req.user._id },
      "leaveDates leaveRanges weeklyLeave"
    );
    if (!doctor)
      return res.status(404).json({ success: false, message: "Doctor not found" });

    const leaveDatesWithDay = doctor.leaveDates.map((ld) => ({
      ...ld.toObject(),
      weekday: getWeekday(ld.date),
      from: ld.from ? to12Hour(ld.from) : null,
      to: ld.to ? to12Hour(ld.to) : null,
    }));

    res.json({
      success: true,
      data: {
        leaveDates: leaveDatesWithDay,
        leaveRanges: doctor.leaveRanges,
        weeklyLeave: doctor.weeklyLeave,
      },
    });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.show = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ user_id: req.user._id });
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found" });

    const leave = doctor.leaveDates.find((l) => l._id.toString() === req.params.leaveId);
    if (!leave) {
      return res.status(404).json({ success: false, message: "Leave not found" });
    }

    res.json({ success: true, data: leave });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    const leaveIndex = doctor.leaveDates.findIndex(
      leave => leave._id.toString() === req.params.leaveId
    );

    if (leaveIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Leave date not found'
      });
    }

    // Remove the leave
    const deletedLeave = doctor.leaveDates.splice(leaveIndex, 1);
    await doctor.save();

    res.json({
      success: true,
      message: 'Leave date deleted successfully',
      data: deletedLeave[0]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
}

exports.update = async (req, res) => {
  try {
    const { date, isFullDay, from, to, reason } = req.body;

    const doctor = await Doctor.findById(req.params.doctorId);
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found" });

    const leaveIndex = doctor.leaveDates.findIndex(
      (l) => l._id.toString() === req.params.leaveId
    );

    if (leaveIndex === -1) {
      return res.status(404).json({ success: false, message: "Leave not found" });
    }

    const leave = doctor.leaveDates[leaveIndex];

    leave.date = date || leave.date;
    leave.isFullDay = isFullDay ?? leave.isFullDay;
    leave.from = from ?? leave.from;
    leave.to = to ?? leave.to;
    leave.reason = reason ?? leave.reason;

    await doctor.save();

    res.json({ success: true, message: "Updated successfully", data: leave });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Check availability for a particular date/time (used by booking)
exports.checkAvailability = async (req, res) => {
  try {


    const doctor = await Doctor.findOne({ user_id: req.user._id });
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    // input: { date: "YYYY-MM-DD", from: "HH:MM", to: "HH:MM" } or just date for full-day check
    const { date, from, to } = req.body;
    if (!date) return res.status(400).json({ success: false, message: 'date required' });
    const ds = toDateString(date);

    // 1) weeklyOff check
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const reqDayName = dayNames[new Date(ds).getDay()];
    if (doctor.weeklyLeave && doctor.weeklyLeave[reqDayName]) {
      return res.json({ success: true, available: false, reason: 'Weekly off' });
    }

    // 2) check leaveRanges
    for (const r of doctor.leaveRanges) {
      if (isDateInRange(ds, r.start, r.end)) {
        return res.json({ success: true, available: false, reason: 'On leave (range)' });
      }
    }

    // 3) check leaveDates
    for (const ld of doctor.leaveDates) {
      if (ld.date === ds) {
        if (ld.isFullDay) return res.json({ success: true, available: false, reason: 'Full day leave' });

        // partial day: if client is checking a particular time (from/to)
        if (from && to && isTimeOverlap(from, to, ld.from, ld.to)) {
          return res.json({ success: true, available: false, reason: 'Partial day leave overlaps timing' });
        }
      }
    }

    // if no conflicts -> available
    return res.json({ success: true, available: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
};
