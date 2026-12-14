import 'dotenv/config';
// Securely sets a new password for an existing administrator.
//
//   cd backend
//   node scripts/reset-admin-password.js                 (resets SEED_ADMIN_EMAIL, default admin@layla.local)
//   node scripts/reset-admin-password.js you@example.com
//
// The new password is typed at a hidden prompt (twice). It is never echoed, never passed on the
// command line (so it does not end up in shell history) and never written to any file - only its
// bcrypt hash is stored in the database. All existing sessions of that admin are signed out.
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { pathToFileURL } from 'node:url';

export const MIN_ADMIN_PASSWORD = 12;

export function checkAdminPassword(pw) {
  if (pw.length < MIN_ADMIN_PASSWORD) return `Password must be at least ${MIN_ADMIN_PASSWORD} characters.`;
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Password must contain at least one letter and one number.';
  if (pw.length > 128) return 'Password must be at most 128 characters.';
  return null;
}

/** Sets the password of an existing ADMIN account. Returns the updated email. */
export async function resetAdminPassword(prisma, email, password) {
  const problem = checkAdminPassword(password);
  if (problem) throw new Error(problem);
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user) throw new Error(`No account found for ${email}. Use "npm run create-admin" to create one.`);
  if (user.role !== 'ADMIN') throw new Error(`${email} is not an administrator.`);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await bcrypt.hash(password, 12),
      isActive: true,
      tokenVersion: { increment: 1 }, // sign out every existing session
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    },
  });
  return user.email;
}

/** Reads a line from the terminal without echoing it. */
function promptHidden(question) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          finish();
          stdout.write('\n');
          return resolve(value);
        }
        if (ch === '\u0003') { // Ctrl+C
          finish();
          stdout.write('\n');
          return reject(new Error('Cancelled.'));
        }
        if (ch === '\u0008' || ch === '\u007f') value = value.slice(0, -1); // Backspace
        else if (ch >= ' ') value += ch;
      }
    };
    const finish = () => {
      stdin.off('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
    };
    stdin.on('data', onData);
  });
}

async function main() {
  const email = (process.argv[2] || process.env.SEED_ADMIN_EMAIL || 'admin@layla.local').trim().toLowerCase();
  if (!process.stdin.isTTY) {
    console.error('Run this in an interactive terminal (the password is typed at a hidden prompt).');
    process.exit(1);
  }
  const prisma = new PrismaClient();
  try {
    console.log(`Resetting the password for administrator: ${email}`);
    console.log(`Requirements: at least ${MIN_ADMIN_PASSWORD} characters, with a letter and a number. Typing is hidden.`);
    const pw = await promptHidden('New password: ');
    const problem = checkAdminPassword(pw);
    if (problem) throw new Error(problem);
    const again = await promptHidden('Repeat new password: ');
    if (pw !== again) throw new Error('The two passwords do not match. Nothing was changed.');
    const done = await resetAdminPassword(prisma, email, pw);
    console.log(`Password updated for ${done}. All previous sessions of this account were signed out.`);
    console.log('Note: SEED_ADMIN_PASSWORD in backend/.env is NOT changed; re-running the demo seed would set the old one again.');
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
