/**
 * CampusGear — Database Seed Script
 * Creates sample users, equipment, and bookings for development/demo.
 *
 * Usage: node seed.js
 */

require('dotenv').config({ path: './services/auth-service/.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/campusgear';

// ── Schemas (inline for standalone execution) ─────────────────
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: { type: String, enum: ['student', 'staff', 'admin'] },
}, { timestamps: true });

const equipmentSchema = new mongoose.Schema({
  name: String,
  category: String,
  description: String,
  condition: String,
  totalQuantity: Number,
  availableQuantity: Number,
  imageUrl: String,
  addedBy: String,
}, { timestamps: true });

const bookingSchema = new mongoose.Schema({
  equipmentId: String,
  equipmentName: String,
  requestedBy: String,
  requestedByName: String,
  requestedByRole: String,
  quantityRequested: Number,
  borrowDate: Date,
  returnDate: Date,
  purpose: String,
  status: String,
  approvedBy: String,
  adminNotes: String,
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
const Equipment = mongoose.model('Equipment', equipmentSchema);
const Booking = mongoose.model('Booking', bookingSchema);

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Equipment.deleteMany({});
    await Booking.deleteMany({});
    console.log('Cleared existing data');

    // ── Create Users ──────────────────────────────────────────
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash('password123', salt);

    const users = await User.insertMany([
      { name: 'Admin User', email: 'admin@campus.com', password: hashedPassword, role: 'admin' },
      { name: 'Staff User', email: 'staff@campus.com', password: hashedPassword, role: 'staff' },
      { name: 'Student User', email: 'student@campus.com', password: hashedPassword, role: 'student' },
    ]);
    console.log(`Created ${users.length} users`);

    const admin = users[0];
    const student = users[2];

    // ── Create Equipment ──────────────────────────────────────
    const equipmentData = [
      { name: 'MacBook Pro 14"', category: 'laptop', description: 'Apple MacBook Pro with M3 chip, 16GB RAM', condition: 'excellent', totalQuantity: 3, availableQuantity: 3, addedBy: admin._id.toString() },
      { name: 'Dell XPS 15', category: 'laptop', description: 'Dell XPS 15 with Intel i7, 32GB RAM', condition: 'good', totalQuantity: 2, availableQuantity: 2, addedBy: admin._id.toString() },
      { name: 'Epson Projector', category: 'projector', description: '4K laser projector for presentations', condition: 'excellent', totalQuantity: 2, availableQuantity: 2, addedBy: admin._id.toString() },
      { name: 'BenQ Short Throw Projector', category: 'projector', description: 'Short throw projector for classroom use', condition: 'good', totalQuantity: 1, availableQuantity: 1, addedBy: admin._id.toString() },
      { name: 'Canon EOS R6', category: 'camera', description: 'Full-frame mirrorless camera with 24-105mm lens', condition: 'excellent', totalQuantity: 2, availableQuantity: 2, addedBy: admin._id.toString() },
      { name: 'Sony A7 III', category: 'camera', description: 'Full-frame mirrorless camera body', condition: 'good', totalQuantity: 1, availableQuantity: 1, addedBy: admin._id.toString() },
      { name: 'Arduino Mega Kit', category: 'arduino', description: 'Complete Arduino Mega 2560 starter kit with sensors', condition: 'good', totalQuantity: 5, availableQuantity: 5, addedBy: admin._id.toString() },
      { name: 'Physics Lab Kit', category: 'lab-kit', description: 'Complete physics experiment kit for undergraduate labs', condition: 'fair', totalQuantity: 4, availableQuantity: 4, addedBy: admin._id.toString() },
    ];

    const equipmentItems = await Equipment.insertMany(equipmentData);
    console.log(`Created ${equipmentItems.length} equipment items`);

    // ── Create Sample Bookings ────────────────────────────────
    const now = new Date();
    const bookings = await Booking.insertMany([
      {
        equipmentId: equipmentItems[0]._id.toString(),
        equipmentName: equipmentItems[0].name,
        requestedBy: student._id.toString(),
        requestedByName: student.name,
        requestedByRole: 'student',
        quantityRequested: 1,
        borrowDate: new Date(now.getTime() + 86400000),      // tomorrow
        returnDate: new Date(now.getTime() + 86400000 * 4),   // 4 days from now
        purpose: 'CS project development',
        status: 'pending',
      },
      {
        equipmentId: equipmentItems[4]._id.toString(),
        equipmentName: equipmentItems[4].name,
        requestedBy: student._id.toString(),
        requestedByName: student.name,
        requestedByRole: 'student',
        quantityRequested: 1,
        borrowDate: new Date(now.getTime() - 86400000 * 3),   // 3 days ago
        returnDate: new Date(now.getTime() + 86400000 * 2),   // 2 days from now
        purpose: 'Photography class assignment',
        status: 'approved',
        approvedBy: admin._id.toString(),
        adminNotes: 'Approved for class assignment',
      },
      {
        equipmentId: equipmentItems[6]._id.toString(),
        equipmentName: equipmentItems[6].name,
        requestedBy: student._id.toString(),
        requestedByName: student.name,
        requestedByRole: 'student',
        quantityRequested: 2,
        borrowDate: new Date(now.getTime() - 86400000 * 10),  // 10 days ago
        returnDate: new Date(now.getTime() - 86400000 * 3),   // 3 days ago
        purpose: 'IoT lab experiment',
        status: 'returned',
        approvedBy: admin._id.toString(),
        adminNotes: 'Returned in good condition',
      },
    ]);
    console.log(`Created ${bookings.length} sample bookings`);

    // Update available quantity for the approved booking
    await Equipment.findByIdAndUpdate(equipmentItems[4]._id, { $inc: { availableQuantity: -1 } });

    console.log('\n✅ Seed data loaded successfully!');
    console.log('\nTest Credentials:');
    console.log('  Admin:   admin@campus.com   / password123');
    console.log('  Staff:   staff@campus.com   / password123');
    console.log('  Student: student@campus.com / password123');

  } catch (err) {
    console.error('Seed error:', err);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
}

seed();
