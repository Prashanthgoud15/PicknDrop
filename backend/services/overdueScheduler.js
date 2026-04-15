const Booking = require('../models/Booking');
const { sendOverdueEscalationEmail } = require('./emailService');

let overdueInterval = null;

const ESCALATION_HOURS = [
    parseInt(process.env.OVERDUE_ESCALATION_HOURS_1 || '2', 10),
    parseInt(process.env.OVERDUE_ESCALATION_HOURS_2 || '12', 10),
    parseInt(process.env.OVERDUE_ESCALATION_HOURS_3 || '24', 10),
];
const AUTO_DISPUTE_HOURS = parseInt(process.env.OVERDUE_AUTO_DISPUTE_HOURS || '48', 10);

const computeEscalationLevel = (overdueHours) => {
    if (overdueHours >= ESCALATION_HOURS[2]) return 3;
    if (overdueHours >= ESCALATION_HOURS[1]) return 2;
    if (overdueHours >= ESCALATION_HOURS[0]) return 1;
    return 0;
};

const markOverdueBookings = async () => {
    try {
        const now = new Date();

        // Step 1: Transition active -> overdue
        const newlyOverdue = await Booking.find({
            bookingStatus: 'active',
            endDate: { $lt: now },
        })
            .populate('userId', 'name email')
            .populate('renterId', 'name email')
            .populate('vehicleId', 'vehicleName brand');

        for (const booking of newlyOverdue) {
            booking.bookingStatus = 'overdue';
            booking.overdueState = booking.overdueState || {};
            booking.overdueState.firstMarkedOverdueAt = booking.overdueState.firstMarkedOverdueAt || now;
            booking.overdueState.lastEscalationAt = now;
            booking.overdueState.escalationLevel = Math.max(booking.overdueState.escalationLevel || 0, 1);
            await booking.save();

            const vehicleName = booking.vehicleId?.vehicleName
                ? `${booking.vehicleId.brand || ''} ${booking.vehicleId.vehicleName}`.trim()
                : 'vehicle';
            const overdueHours = Math.max(1, Math.ceil((now - new Date(booking.endDate)) / (1000 * 60 * 60)));

            if (booking.userId?.email) {
                sendOverdueEscalationEmail({
                    to: booking.userId.email,
                    recipientName: booking.userId.name,
                    recipientRole: 'buyer',
                    vehicleName,
                    bookingId: booking._id,
                    scheduledReturnDate: booking.endDate,
                    overdueHours,
                    level: 1,
                }).catch(() => { });
            }

            if (booking.renterId?.email) {
                sendOverdueEscalationEmail({
                    to: booking.renterId.email,
                    recipientName: booking.renterId.name,
                    recipientRole: 'renter',
                    vehicleName,
                    bookingId: booking._id,
                    scheduledReturnDate: booking.endDate,
                    overdueHours,
                    level: 1,
                }).catch(() => { });
            }
        }

        if (newlyOverdue.length > 0) {
            console.log(`⏰ Overdue scheduler: marked ${newlyOverdue.length} booking(s) as overdue`);
        }

        // Step 2: Escalate overdue notifications / auto-dispute severe cases
        const overdueBookings = await Booking.find({
            bookingStatus: 'overdue',
            endDate: { $lt: now },
        })
            .populate('userId', 'name email')
            .populate('renterId', 'name email')
            .populate('vehicleId', 'vehicleName brand');

        for (const booking of overdueBookings) {
            const overdueHours = Math.max(1, Math.ceil((now - new Date(booking.endDate)) / (1000 * 60 * 60)));
            const targetLevel = computeEscalationLevel(overdueHours);
            const currentLevel = booking.overdueState?.escalationLevel || 0;

            if (targetLevel > currentLevel) {
                const vehicleName = booking.vehicleId?.vehicleName
                    ? `${booking.vehicleId.brand || ''} ${booking.vehicleId.vehicleName}`.trim()
                    : 'vehicle';

                if (booking.userId?.email) {
                    sendOverdueEscalationEmail({
                        to: booking.userId.email,
                        recipientName: booking.userId.name,
                        recipientRole: 'buyer',
                        vehicleName,
                        bookingId: booking._id,
                        scheduledReturnDate: booking.endDate,
                        overdueHours,
                        level: targetLevel,
                    }).catch(() => { });
                }

                if (booking.renterId?.email) {
                    sendOverdueEscalationEmail({
                        to: booking.renterId.email,
                        recipientName: booking.renterId.name,
                        recipientRole: 'renter',
                        vehicleName,
                        bookingId: booking._id,
                        scheduledReturnDate: booking.endDate,
                        overdueHours,
                        level: targetLevel,
                    }).catch(() => { });
                }

                booking.overdueState = booking.overdueState || {};
                booking.overdueState.escalationLevel = targetLevel;
                booking.overdueState.lastEscalationAt = now;
            }

            if (overdueHours >= AUTO_DISPUTE_HOURS && booking.bookingStatus !== 'disputed') {
                booking.bookingStatus = 'disputed';
                booking.dispute = booking.dispute || {};
                booking.dispute.isDisputed = true;
                booking.dispute.raisedAt = now;
                booking.dispute.reason = booking.dispute.reason || `Auto-escalated: overdue beyond ${AUTO_DISPUTE_HOURS} hours`;
            }

            if (targetLevel > currentLevel || booking.bookingStatus === 'disputed') {
                await booking.save();
            }
        }
    } catch (err) {
        console.error('⚠️ Overdue scheduler failed:', err.message);
    }
};

const startOverdueScheduler = () => {
    if (overdueInterval) return;

    // Run at startup and then every 5 minutes.
    markOverdueBookings();
    overdueInterval = setInterval(markOverdueBookings, 5 * 60 * 1000);
    console.log('🕒 Overdue scheduler started (every 5 minutes)');
};

const stopOverdueScheduler = () => {
    if (overdueInterval) {
        clearInterval(overdueInterval);
        overdueInterval = null;
    }
};

module.exports = {
    startOverdueScheduler,
    stopOverdueScheduler,
};
