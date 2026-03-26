import { db } from './db';
import { agentConfig } from './schema';

async function seed() {
  await db.insert(agentConfig).values({
    id: 'default',
    mode: 'paper',
    bankroll: 1000,
  }).onConflictDoNothing();
  console.log('Seeded agent_config');
}

seed().catch(console.error);
