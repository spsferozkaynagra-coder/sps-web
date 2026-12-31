'use strict';

let cachedAppPromise = null;

module.exports = async function handler(req, res) {
  try {
    if (!process.env.VERCEL) {
      process.env.VERCEL = '1';
    }

    // Restore original /api/... path when Vercel routes /api/(.*) to /api/index?__sps_path=$1
    const rawUrl = String(req.url || '/api').replace(/^\/+/, '/');
    const parsedUrl = new URL(rawUrl, 'http://localhost');
    const rewrittenPath = parsedUrl.searchParams.get('__sps_path');
    if (rewrittenPath !== null) {
      parsedUrl.searchParams.delete('__sps_path');
      const qs = parsedUrl.searchParams.toString();
      const normalizedSubPath = rewrittenPath.replace(/^\/+/, '');
      req.url = normalizedSubPath
        ? `/api/${normalizedSubPath}${qs ? `?${qs}` : ''}`
        : `/api${qs ? `?${qs}` : ''}`;
    }

    if (!cachedAppPromise) {
      const { createExpressApp } = require('./_app.cjs');
      cachedAppPromise = createExpressApp({ isServerless: true }).catch((err) => {
        cachedAppPromise = null;
        throw err;
      });
    }

    const app = await cachedAppPromise;

    await new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };
      res.once('finish', done);
      res.once('close', done);
      app(req, res, (err) => {
        if (err) {
          console.error('[Vercel Express Error]', err);
          if (!res.headersSent) {
            res.statusCode = err.status || err.statusCode || 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message || 'Internal server error' }));
          }
        }
        done();
      });
    });
  } catch (err) {
    console.error('[Vercel Serverless Error]', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: err && err.message ? err.message : 'Internal serverless error'
        })
      );
    }
  }
};
