import { createApp } from './app.js';
import { config } from './config.js';
import { repository } from './repositories/index.js';

createApp({ repository, ...config }).listen(config.port, err => {
  if (err) { console.error(err.message); process.exit(1); }
  console.log(`Neyveli API listening on http://localhost:${config.port}/api`);
});
