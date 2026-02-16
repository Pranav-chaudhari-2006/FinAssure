const { sendReminderEmails } = require('../backend/emailReminderTask');

module.exports = async (req, res) => {
    console.log('[CRON] Automated Neural Broadcast Sequence Initiated via Vercel Edge.');

    try {
        // Sweep all user reminders against their lead-day windows
        await sendReminderEmails();

        res.status(200).json({
            success: true,
            status: 'ACTIVE',
            message: 'Neural Broadcast Sequence Finalized. Targets notified.',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('[CRON] Uplink Failure:', error);
        res.status(500).json({
            success: false,
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
};
