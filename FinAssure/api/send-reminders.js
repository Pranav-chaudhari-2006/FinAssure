const { sendReminderEmails } = require('../backend/emailReminderTask');

module.exports = async (req, res) => {
    // SECURITY: Only allow Vercel's Cron scheduler to trigger this endpoint
    // This requires setting CRON_SECRET in Vercel environment variables
    const authHeader = req.headers.authorization;
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
        console.warn('[CRON] Unauthorized hit detected.');
        return res.status(401).json({ success: false, message: 'Unauthorized execution attempt' });
    }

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
