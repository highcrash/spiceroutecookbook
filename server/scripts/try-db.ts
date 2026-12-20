import { openDb, migrate } from '../src/db.ts';
const db = await openDb({ memory: true });
console.log('applied', await migrate(db));
console.log(await db.query(`SELECT similarity('peyaj','piyaj') AS s, count(*)::int AS tables FROM information_schema.tables WHERE table_schema='public'`));
await db.close();
