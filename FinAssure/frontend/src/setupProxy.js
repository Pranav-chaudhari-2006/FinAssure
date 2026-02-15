const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
    // Proxy for CoinGecko (fix CORS)
    app.use(
        '/api/coingecko',
        createProxyMiddleware({
            target: 'https://api.coingecko.com',
            changeOrigin: true,
            pathRewrite: {
                '^/api/coingecko': '',
            },
        })
    );

    // Proxy for any external API
    app.use(
        '/api/proxy',
        createProxyMiddleware({
            target: 'https://api.allorigins.win',
            changeOrigin: true,
            pathRewrite: (path, req) => {
                const url = req.query.url;
                return `/raw?url=${encodeURIComponent(url)}`;
            },
        })
    );
};
