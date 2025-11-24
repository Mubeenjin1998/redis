const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../../src/models/User');
const authService = require('../../src/services/authService');
const app = require('../../src/app');

// Set JWT secret for tests
process.env.JWT_SECRET = 'test-secret-key';

describe('Authentication Tests', () => {
  beforeAll(async () => {
    // Ensure database is connected (setup.js should handle this)
  });

  afterAll(async () => {
    // Clean up
    await User.deleteMany({});
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body).toHaveProperty('token');
      expect(response.body).toHaveProperty('user');
      expect(response.body.user.username).toBe(userData.username);
      expect(response.body.user.email).toBe(userData.email);
    });

    it('should not register user with existing email', async () => {
      // First register a user
      const hashedPassword = await bcrypt.hash('password123', 10);
      await User.create({
        username: 'existinguser',
        email: 'existing@example.com',
        password: hashedPassword
      });

      const userData = {
        username: 'newuser',
        email: 'existing@example.com',
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toMatch(/User already exists/i);
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty('errors');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeAll(async () => {
      // Create a test user for login
      const hashedPassword = await bcrypt.hash('password123', 10);
      await User.create({
        username: 'logintest',
        email: 'login@test.com',
        password: hashedPassword
      });
    });

    it('should login user with correct credentials', async () => {
      const loginData = {
        email: 'login@test.com',
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(200);

      expect(response.body).toHaveProperty('token');
      expect(response.body).toHaveProperty('user');
      expect(response.body.user.email).toBe(loginData.email);
    });

    it('should not login with incorrect password', async () => {
      const loginData = {
        email: 'login@test.com',
        password: 'wrongpassword'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toMatch(/invalid.*credentials/i);
    });

    it('should not login with non-existent email', async () => {
      const loginData = {
        email: 'nonexistent@test.com',
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('GET /api/auth/profile', () => {
    let token;

    beforeAll(async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'profiletest',
          email: 'profile@test.com',
          password: 'password123'
        });
      token = response.body.token;
    });

    // it('should get user profile with valid token', async () => {
    //   const response = await request(app)
    //     .get('/api/auth/profile')
    //     .set('Authorization', `Bearer ${token}`)
    //     .expect(200);

    //   expect(response.body).toHaveProperty('user');
    //   expect(response.body.user.email).toBe('profile@test.com');
    // });

    it('should not get profile without token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });

    it('should not get profile with invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });
  });
});
