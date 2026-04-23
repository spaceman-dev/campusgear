require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');
const equipmentRoutes = require('./routes/equipment');

const app = express();
const PORT = process.env.PORT || 8002;

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Routes
app.use('/api/v1/equipment', equipmentRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'Equipment Service is running', port: PORT });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// Connect to MongoDB and start server
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Equipment Service: Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`Equipment Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Equipment Service: MongoDB connection error:', err.message);
    process.exit(1);
  });

module.exports = app;
