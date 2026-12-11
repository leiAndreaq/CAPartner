// Sets a new password for an existing admin, for when nobody remembers the old one.
// Run it yourself on the computer that has the backend:  node reset-admin-password.js
// It does not start the server. It changes only that admin's password, and also clears the
// wrong-password lock and counter. The admin keeps the same email, station and history.
const readline = require('readline');
const bcrypt = require('bcryptjs');
const pool = require('./db');
const { audit } = require('./audit');
const { checkStrength } = require('./passwords');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
let muted = false;
const originalWrite = rl._writeToOutput.bind(rl);
rl._writeToOutput = (text) => {
  if (!muted) return originalWrite(text);
  if (text.includes('\n') || text.includes('\r')) process.stdout.write('\n');
};

function ask(question, hidden) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      muted = false;
      resolve(answer.trim());
    });
    muted = Boolean(hidden);
  });
}

async function main() {
  const email = (await ask('Admin email: ')).toLowerCase();
  const found = await pool.query('SELECT id, email FROM admins WHERE lower(email) = $1', [email]);
  if (found.rowCount === 0) {
    console.log('No admin has that email. Nothing was changed.');
    return;
  }
  const admin = found.rows[0];

  const password = await ask('New password (nothing shows while you type): ', true);
  const problem = checkStrength(password, admin.email);
  if (problem) {
    console.log(problem + ' Nothing was changed.');
    return;
  }
  const again = await ask('Type the new password again: ', true);
  if (password !== again) {
    console.log('The two passwords are different. Nothing was changed.');
    return;
  }

  const hash = await bcrypt.hash(password, 12);
  await pool.query(
    'UPDATE admins SET password_hash = $1, failed_login_count = 0, is_locked = false WHERE id = $2',
    [hash, admin.id]
  );
  await audit('admin_password_reset', `Admin password for ${admin.email} was reset from the server computer`, {
    adminId: admin.id,
  });
  console.log('New password saved for: ' + admin.email);
}

main()
  .catch((err) => {
    console.error('Could not reset the password: ' + err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await pool.end();
  });
