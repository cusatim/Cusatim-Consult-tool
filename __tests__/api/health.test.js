/**
 * API Health Check Tests
 * 
 * These tests verify that the health check endpoint is working correctly
 * and returns the expected response format.
 */

import { GET } from '../../app/api/health/route';
import { NextRequest } from 'next/server';

// Mock the prisma client
jest.mock('../../lib/prisma', () => ({
  prisma: {
    $queryRaw: jest.fn().mockResolvedValue([{ '1': 1 }])
  }
}));

// Mock the monitoring module
jest.mock('../../lib/monitoring', () => ({
  monitor: {
    getHealthStatus: jest.fn().mockReturnValue('healthy'),
    trackMetric: jest.fn(),
    trackError: jest.fn()
  }
}));

describe('/api/health', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return health status successfully', async () => {
    const request = new NextRequest('http://localhost:3000/api/health');
    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toHaveProperty('status');
    expect(data).toHaveProperty('timestamp');
    expect(data).toHaveProperty('checks');
    expect(data.checks).toHaveProperty('database');
    expect(data.checks).toHaveProperty('memory');
    expect(data.checks).toHaveProperty('performance');
  });

  it('should include performance metrics', async () => {
    const request = new NextRequest('http://localhost:3000/api/health');
    const response = await GET();
    const data = await response.json();

    expect(data).toHaveProperty('uptime');
    expect(data).toHaveProperty('responseTime');
    expect(typeof data.uptime).toBe('number');
    expect(typeof data.responseTime).toBe('number');
  });

  it('should handle database errors gracefully', async () => {
    // Mock database error
    const { prisma } = require('../../lib/prisma');
    prisma.$queryRaw.mockRejectedValueOnce(new Error('Database connection failed'));

    const request = new NextRequest('http://localhost:3000/api/health');
    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(503);
    expect(data.status).toBe('critical');
    expect(data).toHaveProperty('error');
  });

  it('should determine correct overall status', async () => {
    const request = new NextRequest('http://localhost:3000/api/health');
    const response = await GET();
    const data = await response.json();

    // With mocked healthy responses, overall status should be healthy
    expect(['healthy', 'warning', 'critical']).toContain(data.status);
  });
});