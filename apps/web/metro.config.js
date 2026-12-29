const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

if (process.env.MIRAIGO_WEB_DEV === '1') {
  const { lookupDictionary } = require('./src/features/web/vocabulary/dictionary-server.cjs');
  config.server.enhanceMiddleware = (middleware) => (request, response, next) => {
    const url = new URL(request.url || '/', 'http://localhost');
    if (request.method !== 'GET' || url.pathname !== '/api/dictionary') {
      return middleware(request, response, next);
    }

    void lookupDictionary(url.searchParams.get('word')).then(async (result) => {
      response.writeHead(result.status, Object.fromEntries(result.headers));
      response.end(await result.text());
    }).catch(() => {
      response.writeHead(502, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ error: 'Không tra cứu được từ điển.' }));
    });
  };
}

module.exports = config;
