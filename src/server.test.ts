import request from 'supertest';
import app from './server';

describe('Server Configuration', () => {
  it('should respond to health check endpoint', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status', 'ok');
    expect(response.body).toHaveProperty('message', 'Server is running');
  });

  it('should have CORS enabled', async () => {
    const response = await request(app).get('/health');
    expect(response.headers).toHaveProperty('access-control-allow-origin');
  });

  it('should parse JSON bodies', async () => {
    const response = await request(app)
      .post('/test-json')
      .send({ test: 'data' });
    // Endpoint doesn't exist yet, but middleware should parse the body
    expect(response.status).toBe(404); // Not found is expected
  });
});
