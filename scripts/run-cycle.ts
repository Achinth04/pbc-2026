import { runAgentCycle } from '../src/lib/agent/core';

runAgentCycle()
  .then(r => { console.log('done:', r); process.exit(0); })
  .catch(e => { console.error('failed:', e); process.exit(1); });
