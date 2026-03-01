require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function check() {
    const { data } = await supabase.from('reminders').select('*');
    const match = data.filter(r => r.title.toLowerCase().includes('car'));

    if (match.length === 0) {
        console.log("No car reminder found.");
        return;
    }

    match.forEach(reminder => {
        console.log("--- REMINDER ---");
        console.log("Title: ", reminder.title);
        console.log("Priority: ", reminder.priority);
        console.log("Due Date: ", reminder.due_date);

        const today = new Date();
        const normalizedToday = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

        const parsedDueDate = new Date(reminder.due_date);
        const normalizedDueDate = new Date(Date.UTC(parsedDueDate.getUTCFullYear(), parsedDueDate.getUTCMonth(), parsedDueDate.getUTCDate()));

        const diffTime = normalizedDueDate.getTime() - normalizedToday.getTime();
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

        console.log("Today UTC Normalized:", normalizedToday.toISOString());
        console.log("Due Date UTC Normalized:", normalizedDueDate.toISOString());
        console.log("Calculated diffDays:", diffDays);

        let leadDays = 3;
        if (reminder.priority === 'High') leadDays = 6;
        if (reminder.priority === 'Medium') leadDays = 4;

        const isDueSoon = diffDays > 0 && diffDays <= leadDays;
        const isDueToday = diffDays === 0;
        const isOverdue = diffDays < 0 && diffDays >= -3;

        console.log("Will send logic:");
        console.log(`isDueSoon (${diffDays} <= ${leadDays}): ${isDueSoon}`);
        console.log(`isDueToday (${diffDays} === 0): ${isDueToday}`);
        console.log(`isOverdue (${diffDays} < 0 && ${diffDays} >= -3): ${isOverdue}`);
        console.log(`Overall Trigger: ${isDueSoon || isDueToday || isOverdue}`);
    });
}

check();
