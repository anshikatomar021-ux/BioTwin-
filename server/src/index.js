import { getServerConfig } from './config.js';
import { createApp } from './app.js';

const config = getServerConfig();
const app = createApp({ config });

app.listen(config.port, () => {
  const usdaState = config.usdaApiKey ? 'configured' : 'missing (configure USDA_API_KEY in server/.env)';
  console.log(`[BioTwin Server] Listening on http://localhost:${config.port}`);
  console.log(`[BioTwin Server] USDA FoodData Central API key: ${usdaState}`);
});
