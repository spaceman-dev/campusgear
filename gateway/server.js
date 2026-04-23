require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { createProxyMiddleware } = require('http-proxy-middleware');
const jwt = require('jsonwebtoken');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(cors());
app.use(morgan('dev'));
// NOTE: Do NOT use express.json() here — it consumes the request body
// and prevents http-proxy-middleware from forwarding it to downstream services.
// Each downstream service has its own express.json() middleware.

// ── Swagger Setup ──────────────────────────────────────────────
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'CampusGear API',
      version: '1.0.0',
      description: 'College Equipment Lending Portal — REST API Documentation',
    },
    servers: [{ url: `http://localhost:${PORT}` }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: [
    '../services/auth-service/routes/*.js',
    '../services/equipment-service/routes/*.js',
    '../services/booking-service/routes/*.js',
  ],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ── JWT Authentication Middleware ──────────────────────────────
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided. Authorization required.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Forward user info as headers to downstream services
    req.headers['x-user-id'] = decoded.id;
    req.headers['x-user-email'] = decoded.email;
    req.headers['x-user-role'] = decoded.role;
    req.headers['x-user-name'] = decoded.name;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// ── Auth guard for protected routes ────────────────────────────
// Runs authMiddleware for equipment, booking paths, and /auth/me.
app.use((req, res, next) => {
  if (
    req.path.startsWith('/api/v1/equipment') ||
    req.path.startsWith('/api/v1/bookings') ||
    req.path === '/api/v1/auth/me'
  ) {
    return authMiddleware(req, res, next);
  }
  next();
});

// ── Proxy Routes ───────────────────────────────────────────────
// Using pathFilter (http-proxy-middleware v3) instead of Express mount
// paths to avoid Express stripping the prefix from req.url.

app.use(
  createProxyMiddleware({
    target: process.env.AUTH_SERVICE_URL,
    changeOrigin: true,
    pathFilter: '/api/v1/auth',
  })
);

app.use(
  createProxyMiddleware({
    target: process.env.EQUIPMENT_SERVICE_URL,
    changeOrigin: true,
    pathFilter: '/api/v1/equipment',
  })
);

app.use(
  createProxyMiddleware({
    target: process.env.BOOKING_SERVICE_URL,
    changeOrigin: true,
    pathFilter: '/api/v1/bookings',
  })
);

// ── Health Check ───────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'API Gateway is running', port: PORT });
});

// ── Root ───────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    service: 'CampusGear API Gateway',
    version: '1.0.0',
    docs: '/api-docs',
    health: '/health',
  });
});

// ── Error Handling ─────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
  console.log(`Swagger docs available at http://localhost:${PORT}/api-docs`);
});

module.exports = app;
