const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { sendReminderEmails } = require('./emailReminderTask');

console.log('--- FinAssure Neural Mailer Initializing ---');
sendReminderEmails()
    .then(() => {
        console.log('--- Mailer Task Finalized Successfully ---');
    })
    .catch((err) => {
        console.error('--- Mailer Task Failed ---');
        console.error(err);
    });
