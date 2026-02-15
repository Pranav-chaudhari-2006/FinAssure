const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { sendReminderEmails } = require('./emailReminderTask');

console.log('--- FinAssure Neural Mailer Initializing ---');
sendReminderEmails()
    .then(() => {
        console.log('--- Mailer Task Completed Successfully ---');
        process.exit(0);
    })
    .catch((err) => {
        console.error('--- Mailer Task Failed ---');
        console.error(err);
        process.exit(1);
    });
