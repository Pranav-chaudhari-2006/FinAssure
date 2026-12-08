const { createClient } = require('@supabase/supabase-js');
const {
  sendSingleReminderEmail,
  isReminderWithinAlertWindow,
} = require('../backend/emailReminderTask');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();

  if (!supabaseUrl || !serviceRoleKey || !smtpUser || !smtpPass) {
    return res.status(500).json({
      success: false,
      message: 'Server configuration error: missing required Supabase or SMTP credentials',
    });
  }

  const authHeader = req.headers.authorization || req.headers.Authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Unauthorized: missing bearer token' });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ success: false, message: 'Unauthorized: empty token' });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    const user = authData?.user;
    if (authError || !user) {
      return res.status(401).json({ success: false, message: 'Unauthorized: invalid token' });
    }

    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body || '{}');
      } catch {
        return res.status(400).json({ success: false, message: 'Invalid JSON body' });
      }
    }

    const reminderId = body?.reminderId;
    if (!reminderId) {
      return res.status(400).json({ success: false, message: 'Missing reminderId' });
    }

    const { data: reminder, error: reminderError } = await supabase
      .from('reminders')
      .select('id, user_id, title, amount, due_date, priority, type, is_completed')
      .eq('id', reminderId)
      .eq('user_id', user.id)
      .eq('is_completed', false)
      .maybeSingle();

    if (reminderError) {
      return res.status(500).json({ success: false, error: reminderError.message });
    }

    if (!reminder) {
      return res.status(404).json({ success: false, message: 'Active reminder not found' });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('email')
      .eq('id', user.id)
      .maybeSingle();

    const email = (profile?.email || user.email || '').trim();
    if (!email) {
      return res.status(400).json({ success: false, message: 'User email not available' });
    }

    if (isReminderWithinAlertWindow(reminder)) {
      await sendSingleReminderEmail(reminder, email);
      return res.status(200).json({ success: true, sent: true });
    }

    return res.status(200).json({ success: true, sent: false, reason: 'Outside alert window' });
  } catch (error) {
    console.error('[Instant Reminder] Error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
};
