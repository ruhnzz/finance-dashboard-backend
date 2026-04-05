require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const FinancialRecord = require('../models/FinancialRecord');
const connectDB = require('../config/db');

const users = [
  { name: 'Super Admin', email: 'admin@finance.com', password: 'admin123', role: 'admin', status: 'active' },
  { name: 'Alice Analyst', email: 'analyst@finance.com', password: 'analyst123', role: 'analyst', status: 'active' },
  { name: 'Victor Viewer', email: 'viewer@finance.com', password: 'viewer123', role: 'viewer', status: 'active' },
];

const generateRecords = (adminId) => {
  const categories = {
    income: ['salary', 'freelance', 'investment'],
    expense: ['rent', 'utilities', 'groceries', 'transport', 'healthcare', 'entertainment', 'education'],
  };

  const records = [];
  const now = new Date();

  for (let i = 0; i < 60; i++) {
    const type = i % 3 === 0 ? 'income' : 'expense';
    const catList = categories[type];
    const category = catList[i % catList.length];
    const daysAgo = Math.floor(Math.random() * 180);
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);

    records.push({
      amount: parseFloat((Math.random() * 4900 + 100).toFixed(2)),
      type,
      category,
      date,
      notes: `${category.charAt(0).toUpperCase() + category.slice(1)} record #${i + 1}`,
      createdBy: adminId,
    });
  }
  return records;
};

const seed = async () => {
  await connectDB();
  console.log('Seeding database...');

  await User.deleteMany({});
  await FinancialRecord.deleteMany({});
  console.log('Cleared existing data');

  const createdUsers = await User.create(users);
  const admin = createdUsers.find((u) => u.role === 'admin');
  console.log(`Created ${createdUsers.length} users`);

  const records = generateRecords(admin._id);
  await FinancialRecord.create(records);
  console.log(`Created ${records.length} financial records`);

  console.log('\need complete! Demo credentials:');
  console.log('   Admin   → admin@finance.com   / admin123');
  console.log('   Analyst → analyst@finance.com / analyst123');
  console.log('   Viewer  → viewer@finance.com  / viewer123');

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
