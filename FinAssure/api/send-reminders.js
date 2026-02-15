const { sendReminderEmails } = require('../backend/emailReminderTask');

module.exports = async (req, res) => {
    try {
        // Optional: Secret token check can be added here for security
        await sendReminderEmails();
        res.status(200).json({ success: true, message: 'Neural Broadcast Sequence Finalized.' });
    } catch (error) {
        console.error('Cron Error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
