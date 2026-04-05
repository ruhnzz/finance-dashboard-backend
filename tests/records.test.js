require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const User = require('../src/models/User');
const FinancialRecord = require('../src/models/FinancialRecord');

const MONGO_TEST_URI = process.env.MONGO_URI?.replace('finance_dashboard', 'finance_dashboard_test')
  || 'mongodb://localhost:27017/finance_dashboard_test';

let adminToken, analystToken, viewerToken, adminId;

const registerAndLogin = async (name, email, password, role) => {
  await User.create({ name, email, password, role });
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.token;
};

beforeAll(async () => {
  await mongoose.connect(MONGO_TEST_URI);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

beforeEach(async () => {
  await User.deleteMany({});
  await FinancialRecord.deleteMany({});

  adminToken = await registerAndLogin('Admin', 'admin@test.com', 'admin123', 'admin');
  analystToken = await registerAndLogin('Analyst', 'analyst@test.com', 'analyst123', 'analyst');
  viewerToken = await registerAndLogin('Viewer', 'viewer@test.com', 'viewer123', 'viewer');

  const adminUser = await User.findOne({ email: 'admin@test.com' });
  adminId = adminUser._id;
});

const validRecord = { amount: 1500, type: 'income', category: 'salary', date: '2024-06-15', notes: 'June salary' };

describe('Financial Records — Access Control', () => {
  describe('POST /api/records (create)', () => {
    it('admin can create a record', async () => {
      const res = await request(app).post('/api/records').set('Authorization', `Bearer ${adminToken}`).send(validRecord);
      expect(res.status).toBe(201);
      expect(res.body.record.amount).toBe(1500);
    });

    it('analyst cannot create a record', async () => {
      const res = await request(app).post('/api/records').set('Authorization', `Bearer ${analystToken}`).send(validRecord);
      expect(res.status).toBe(403);
    });

    it('viewer cannot create a record', async () => {
      const res = await request(app).post('/api/records').set('Authorization', `Bearer ${viewerToken}`).send(validRecord);
      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/records (read)', () => {
    beforeEach(async () => {
      await request(app).post('/api/records').set('Authorization', `Bearer ${adminToken}`).send(validRecord);
    });

    it('admin can read records', async () => {
      const res = await request(app).get('/api/records').set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.records.length).toBeGreaterThan(0);
    });

    it('analyst can read records', async () => {
      const res = await request(app).get('/api/records').set('Authorization', `Bearer ${analystToken}`);
      expect(res.status).toBe(200);
    });

    it('viewer can read records', async () => {
      const res = await request(app).get('/api/records').set('Authorization', `Bearer ${viewerToken}`);
      expect(res.status).toBe(200);
    });

    it('unauthenticated request is rejected', async () => {
      const res = await request(app).get('/api/records');
      expect(res.status).toBe(401);
    });
  });

  describe('DELETE /api/records/:id (soft delete)', () => {
    let recordId;
    beforeEach(async () => {
      const res = await request(app).post('/api/records').set('Authorization', `Bearer ${adminToken}`).send(validRecord);
      recordId = res.body.record._id;
    });

    it('admin can soft-delete a record', async () => {
      const res = await request(app).delete(`/api/records/${recordId}`).set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);

      // Deleted record should not appear in normal queries
      const listRes = await request(app).get('/api/records').set('Authorization', `Bearer ${adminToken}`);
      expect(listRes.body.records.find((r) => r._id === recordId)).toBeUndefined();
    });

    it('analyst cannot delete a record', async () => {
      const res = await request(app).delete(`/api/records/${recordId}`).set('Authorization', `Bearer ${analystToken}`);
      expect(res.status).toBe(403);
    });
  });
});

describe('Dashboard — Access Control', () => {
  it('analyst can access dashboard summary', async () => {
    const res = await request(app).get('/api/dashboard/summary').set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(200);
    expect(res.body.summary).toBeDefined();
  });

  it('viewer cannot access dashboard', async () => {
    const res = await request(app).get('/api/dashboard/summary').set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });

  it('admin can access monthly trends', async () => {
    const res = await request(app).get('/api/dashboard/monthly-trends').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.trends).toHaveLength(12);
  });
});

describe('Input Validation', () => {
  it('rejects record with negative amount', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validRecord, amount: -100 });
    expect(res.status).toBe(422);
  });

  it('rejects record with invalid type', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validRecord, type: 'invalid' });
    expect(res.status).toBe(422);
  });

  it('rejects record with invalid category', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validRecord, category: 'unknown' });
    expect(res.status).toBe(422);
  });
});
