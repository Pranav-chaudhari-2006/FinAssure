const nodemailer = require('nodemailer');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Initialize Supabase (requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Email Transporter (SMTP)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: process.env.SMTP_PORT == 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Priority Logic for Deadlines:
 * High: 5-6 days before
 * Medium: 3-4 days before
 * Low: 2-3 days before
 */
const getPriorityLeadDays = (priority) => {
  switch (priority) {
    case 'High': return 6;
    case 'Medium': return 4;
    case 'Low': return 3;
    default: return 2;
  }
};

async function sendReminderEmails() {
  console.log('[SMTP] Initializing Automated Reminders... Checking status.');

  // Environment Validation
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('[CRITICAL] Missing Supabase Credentials in .env');
    return;
  }

  try {
    // 1. Fetch pending reminders
    const { data: reminders, error: reminderError } = await supabase
      .from('reminders')
      .select('*')
      .eq('is_completed', false);

    if (reminderError) throw reminderError;

    // 2. Fetch profiles for these users manually
    const userIds = [...new Set(reminders.map(r => r.user_id))];
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, name')
      .in('id', userIds);

    if (profileError) throw profileError;
    const profileMap = (profiles || []).reduce((acc, p) => ({ ...acc, [p.id]: p }), {});

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    console.log(`[SMTP] Processing ${reminders.length} active reminders against priority thresholds.`);

    for (const reminder of reminders) {
      const userProfile = profileMap[reminder.user_id];
      const userEmail = userProfile?.email;

      const dueDate = new Date(reminder.due_date);
      dueDate.setHours(0, 0, 0, 0);

      const diffTime = dueDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const leadDays = getPriorityLeadDays(reminder.priority);

      /**
       * STRICT PRIORITY WINDOWS (Daily within the window):
       * High: 6 days before -> Daily until deadline
       * Med: 4 days before -> Daily until deadline
       * Low: 3 days before -> Daily until deadline
       */
      if (userEmail && diffDays > 0 && diffDays <= leadDays) {
        console.log(`[SMTP] Target Locked: ${reminder.title} | Priority: ${reminder.priority} | Countdown: ${diffDays} days`);

        let subject = `[FinAssure] Precision Reminder: ${reminder.title} due in ${diffDays} Days`;
        let urgencyColor = '#F59E0B'; // Orange (Medium)
        if (reminder.priority === 'High') urgencyColor = '#EF4444'; // Red
        if (reminder.priority === 'Low') urgencyColor = '#EAB308'; // Yellow

        if (diffDays === 1) {
          subject = `[FinAssure] 🚨 CRITICAL 24H ALERT: ${reminder.title}`;
        }

        const mailOptions = {
          from: `"FinAssure Neural Bridge" <${process.env.SMTP_USER}>`,
          to: userEmail,
          subject: subject,
          html: `
            <div style="font-family: 'Inter', sans-serif; background-color: #000000; color: #F8FAFC; padding: 40px; border-radius: 20px; border: 1px solid #1E293B;">
              <div style="display: flex; align-items: center; margin-bottom: 24px;">
                <div style="background: #10B981; width: 12px; height: 12px; border-radius: 50%; margin-right: 12px;"></div>
                <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: -1px;">ACTION <span style="color: #10B981;">NEEDED</span></h1>
              </div>
              
              <p style="color: #94A3B8; font-size: 16px; margin-bottom: 30px;">FinAssure has detected an upcoming reminder that needs your attention.</p>
              
              <div style="background: #0F172A; border: 1px solid #1E293B; border-left: 4px solid ${urgencyColor}; padding: 25px; margin-bottom: 30px; border-radius: 12px;">
                <div style="display: block; margin-bottom: 15px;">
                  <h2 style="margin: 0; color: white; font-size: 20px; display: inline-block; vertical-align: middle;">${reminder.title}</h2>
                  <span style="display: inline-block; vertical-align: middle; background: ${urgencyColor}; color: #000; font-size: 8px; font-weight: 900; padding: 2px 6px; border-radius: 4px; text-transform: uppercase; margin-left: 10px; line-height: 12px; height: 12px;">${reminder.priority}</span>
                </div>
                <p style="margin: 5px 0; color: #CBD5E1; font-size: 14px;">Type: <b>${reminder.type}</b></p>
                <div style="margin-top: 20px; color: white; font-size: 32px; font-weight: 800;">₹${Number(reminder.amount).toLocaleString('en-IN')}</div>
              </div>

              <div style="display: grid; grid-template-cols: 1fr 1fr; gap: 15px; margin-bottom: 40px;">
                <div style="background: #020617; border: 1px solid #1E293B; padding: 15px; border-radius: 12px; text-align: center;">
                  <p style="margin: 0; color: #64748B; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">Deadline</p>
                  <p style="margin: 8px 0 0 0; color: white; font-weight: 700;">${new Date(reminder.due_date).toLocaleDateString()}</p>
                </div>
                <div style="background: #020617; border: 1px solid #1E293B; padding: 15px; border-radius: 12px; text-align: center;">
                  <p style="margin: 0; color: #64748B; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">Status</p>
                  <p style="margin: 8px 0 0 0; color: ${urgencyColor}; font-weight: 700;">${diffDays === 1 ? 'DUE TOMORROW' : diffDays + ' Days Left'}</p>
                </div>
              </div>

              <div style="text-align: center; color: #475569; font-size: 12px; border-top: 1px solid #1E293B; padding-top: 30px;">
                <p style="margin: 0;">This is an automated reminder from FinAssure.</p>
                <p style="margin: 5px 0 0 0;">Mark as complete on the dashboard to stop these emails.</p>
              </div>
            </div>
          `
        };

        await transporter.sendMail(mailOptions);
        console.log(`[SMTP] Broadcast Transmitted to [${userEmail}]`);
      }
    }

    console.log('[SMTP] Neural Broadcast Sequence Terminated.');
  } catch (err) {
    console.error('[SMTP] Uplink Error:', err);
  }
}

// Export for use in a cron job or serverless function
module.exports = { sendReminderEmails };
