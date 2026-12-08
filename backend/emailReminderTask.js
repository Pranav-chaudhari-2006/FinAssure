const nodemailer = require('nodemailer');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const getSupabaseClient = () => {
  const url = (process.env.SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key) return null;
  return createClient(url, key);
};

const getSmtpConfig = () => {
  const host = (process.env.SMTP_HOST || '').trim();
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const port = Number(process.env.SMTP_PORT) || 465;
  return {
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  };
};

const transporter = nodemailer.createTransport(getSmtpConfig());

/**
 * Priority Logic for Deadlines:
 * High: 6 days before
 * Medium: 4 days before
 * Low: 3 days before
 */
const getPriorityLeadDays = (priority) => {
  switch (priority) {
    case 'High': return 6; // 6 days countdown
    case 'Medium': return 4; // 4 days countdown
    case 'Low': return 3; // 3 days countdown
    default: return 3;
  }
};

function getReminderWindowState(reminder) {
  if (!reminder || reminder.is_completed || !reminder.due_date) {
    return { withinWindow: false, diffDays: null, isDueSoon: false, isDueToday: false, isOverdue: false };
  }

  const today = new Date();
  const normalizedToday = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

  const parsedDueDate = new Date(reminder.due_date);
  if (Number.isNaN(parsedDueDate.getTime())) {
    return { withinWindow: false, diffDays: null, isDueSoon: false, isDueToday: false, isOverdue: false };
  }
  const normalizedDueDate = new Date(Date.UTC(parsedDueDate.getUTCFullYear(), parsedDueDate.getUTCMonth(), parsedDueDate.getUTCDate()));

  const diffTime = normalizedDueDate.getTime() - normalizedToday.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  const leadDays = getPriorityLeadDays(reminder.priority);

  /**
   * TRIGGER LOGIC:
   * - Upcoming: diffDays <= leadDays (remind ahead)
   * - Due Today: diffDays === 0
   * - Overdue: diffDays < 0 (remind for up to 3 days past due)
   */
  const isDueSoon = diffDays > 0 && diffDays <= leadDays;
  const isDueToday = diffDays === 0;
  const isOverdue = diffDays < 0 && diffDays >= -3;

  return {
    withinWindow: isDueSoon || isDueToday || isOverdue,
    diffDays,
    isDueSoon,
    isDueToday,
    isOverdue,
  };
}

function isReminderWithinAlertWindow(reminder) {
  return getReminderWindowState(reminder).withinWindow;
}

async function sendSingleReminderEmail(reminder, userEmail) {
  const { diffDays, isDueToday, isOverdue } = getReminderWindowState(reminder);
  const smtpUser = (process.env.SMTP_USER || '').trim();

  console.log(`[SMTP] Target Locked: ${reminder.title} | Status: ${isDueToday ? 'DUE TODAY' : isOverdue ? 'OVERDUE' : diffDays + ' days out'}`);

  let urgencyColor = '#F59E0B'; // Orange (Medium)
  let subject = `[FinAssure] Reminder: ${reminder.title}`;

  if (reminder.priority === 'High' || isDueToday || isOverdue) {
    urgencyColor = '#EF4444'; // Red
    subject = `[FinAssure] 🚨 CRITICAL ALERT: ${reminder.title}`;
  } else if (reminder.priority === 'Low') {
    urgencyColor = '#EAB308'; // Yellow
  }

  if (isOverdue) subject = `[FinAssure] ⚠️ OVERDUE ACTION: ${reminder.title}`;
  if (isDueToday) subject = `[FinAssure] ⚡ DUE TODAY: ${reminder.title}`;

  const mailOptions = {
    from: `"FinAssure Neural Bridge" <${smtpUser}>`,
    to: userEmail,
    subject: subject,
    html: `
      <div style="font-family: 'Inter', sans-serif; background-color: #000000; color: #F8FAFC; padding: 40px; border-radius: 20px; border: 1px solid #1E293B;">
        <div style="display: flex; align-items: center; margin-bottom: 24px;">
          <div style="background: ${urgencyColor}; width: 12px; height: 12px; border-radius: 50%; margin-right: 12px;"></div>
          <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: -1px; text-transform: uppercase;">
            ${isOverdue ? 'Overdue' : 'Action'} <span style="color: ${urgencyColor};">${isDueToday ? 'Today' : 'Required'}</span>
          </h1>
        </div>
        
        <p style="color: #94A3B8; font-size: 16px; margin-bottom: 30px;">Algorithmic detection has flagged an active commitment for your attention.</p>
        
        <div style="background: #0F172A; border: 1px solid #1E293B; border-left: 4px solid ${urgencyColor}; padding: 25px; margin-bottom: 30px; border-radius: 12px;">
          <div style="display: block; margin-bottom: 15px;">
            <h2 style="margin: 0; color: white; font-size: 20px; display: inline-block; vertical-align: middle;">${reminder.title}</h2>
            <span style="display: inline-block; vertical-align: middle; background: ${urgencyColor}; color: #000; font-size: 8px; font-weight: 900; padding: 2px 6px; border-radius: 4px; text-transform: uppercase; margin-left: 10px; line-height: 12px; height: 12px;">${reminder.priority}</span>
          </div>
          <p style="margin: 5px 0; color: #CBD5E1; font-size: 14px;">Classification: <b>${reminder.type}</b></p>
          <div style="margin-top: 20px; color: white; font-size: 32px; font-weight: 800;">₹${Number(reminder.amount).toLocaleString('en-IN')}</div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 40px;">
          <div style="background: #020617; border: 1px solid #1E293B; padding: 15px; border-radius: 12px; text-align: center;">
            <p style="margin: 0; color: #64748B; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">Deadline</p>
            <p style="margin: 8px 0 0 0; color: white; font-weight: 700;">${new Date(reminder.due_date).toLocaleDateString()}</p>
          </div>
          <div style="background: #020617; border: 1px solid #1E293B; padding: 15px; border-radius: 12px; text-align: center;">
            <p style="margin: 0; color: #64748B; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">Status</p>
            <p style="margin: 8px 0 0 0; color: ${urgencyColor}; font-weight: 700;">
              ${isDueToday ? 'DUE TODAY' : isOverdue ? Math.abs(diffDays) + ' DAYS OVERDUE' : diffDays + ' Days Left'}
            </p>
          </div>
        </div>

        <div style="text-align: center; color: #475569; font-size: 11px; border-top: 1px solid #1E293B; padding-top: 30px;">
          <p style="margin: 0;">Automated Transmission from FinAssure Neural Core.</p>
          <p style="margin: 5px 0 0 0;">Finalize this entry on your dashboard to terminate future alerts.</p>
        </div>
      </div>
    `
  };

  await transporter.sendMail(mailOptions);
  logTransmission(reminder.title, userEmail);
}

async function sendReminderEmails() {
  console.log('[SMTP] Initializing Automated Reminders... Checking status.');

  const supabase = getSupabaseClient();
  // Environment Validation
  if (!supabase) {
    console.error('[CRITICAL] Missing Supabase Credentials in .env');
    return;
  }

  try {
    // 1. Fetch pending reminders with a direct, non-joined query to avoid FK cache issues
    console.log('[SMTP] Fetching active reminders from core cluster...');
    const { data: reminders, error: reminderError } = await supabase
      .from('reminders')
      .select('id, user_id, title, amount, due_date, priority, type, is_completed')
      .eq('is_completed', false);

    if (reminderError) {
      console.error('[SMTP] Reminders Fetch Error:', reminderError);
      throw reminderError;
    }

    if (!reminders || reminders.length === 0) {
      console.log('[SMTP] No active reminders detected. Standing down.');
      return;
    }

    // 2. Fetch profiles safely
    const userIds = [...new Set(reminders.map(r => r.user_id))];
    console.log(`[SMTP] Mapping ${reminders.length} reminders to ${userIds.length} neural signatures (users)...`);

    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, name')
      .in('id', userIds);

    if (profileError) {
      console.error('[SMTP] Profiles Fetch Error:', profileError);
      // We don't throw here, instead we'll try to process what we have or log missing targets
    }

    const profileMap = (profiles || []).reduce((acc, p) => ({ ...acc, [p.id]: p }), {});

    let sentCount = 0;
    for (const reminder of reminders) {
      const userProfile = profileMap[reminder.user_id];
      const userEmail = userProfile?.email;

      if (!userEmail) {
        console.warn(`[SMTP] Profile missing or email-less for user [${reminder.user_id}]. Skipping reminder: ${reminder.title}`);
        continue;
      }

      if (isReminderWithinAlertWindow(reminder)) {
        await sendSingleReminderEmail(reminder, userEmail);
        sentCount++;
      }
    }

    console.log(`[SMTP] Neural Broadcast Sequence Terminated. ${sentCount} transmissions finalized.`);
  } catch (err) {
    console.error('[SMTP] Uplink Error:', err);
  }
}

function logTransmission(title, email) {
  console.log(`[SMTP] Broadcast Transmitted to [${email}] for item [${title}]`);
}

// Export for use in a cron job or serverless function
module.exports = { sendReminderEmails, sendSingleReminderEmail, isReminderWithinAlertWindow };
