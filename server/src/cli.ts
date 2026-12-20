// node src/cli.ts user:add <username> [--admin] [--name "Name"]   (password is asked, never passed as an argument)
import readline from 'node:readline';
import { openDb, migrate } from './db.ts';
import { createUser, hashPassword } from './auth.ts';
import { seedIfEmpty } from './seed.ts';

const [cmd, username, ...rest] = process.argv.slice(2);
const flag = (f: string) => rest.includes(f);
const val = (f: string) => { const i = rest.indexOf(f); return i >= 0 ? rest[i + 1] : undefined; };
function ask(q: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  return new Promise((res) => { (rl as any).stdoutMuted = true; rl.question(q, (a) => { rl.close(); process.stdout.write('\n'); res(a); }); (rl as any)._writeToOutput = (s: string) => { if (!(rl as any).stdoutMuted || s.includes(q)) process.stdout.write(s); }; });
}
const db = await openDb();
await migrate(db); await seedIfEmpty(db, () => {});
if (cmd === 'user:add' && username) {
  const pw = await ask(`Password for ${username}: `);
  const u = await createUser(db, { username, name: val('--name') || username, password: pw, role: flag('--admin') ? 'admin' : 'cook' });
  console.log(`created ${u.role} ${u.username}`);
} else if (cmd === 'user:password' && username) {
  const pw = await ask(`New password for ${username}: `);
  if (pw.length < 8) throw new Error('Password must be at least 8 characters.');
  await db.query('UPDATE users SET pass_hash = $1 WHERE username = $2', [hashPassword(pw), username.toLowerCase()]);
  await db.query('DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE username = $1)', [username.toLowerCase()]);
  console.log('password changed');
} else {
  console.log('usage: node src/cli.ts user:add <username> [--admin] [--name "Name"] | user:password <username>');
}
await db.close();
