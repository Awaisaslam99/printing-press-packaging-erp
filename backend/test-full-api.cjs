// Test with real authentication
const http = require('http');

function loginAndGetToken() {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      email: 'admin@printingpress.com',
      password: 'admin123'
    });

    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          if (jsonData.success && jsonData.data.accessToken) {
            resolve(jsonData.data.accessToken);
          } else {
            reject(new Error('Login failed: ' + data));
          }
        } catch (e) {
          reject(new Error('Failed to parse login response: ' + e.message));
        }
      });
    });

    req.on('error', (e) => {
      reject(e);
    });

    req.write(postData);
    req.end();
  });
}

function testExpensesAPI(token) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/expenses',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        console.log('Expenses API Status:', res.statusCode);
        try {
          const jsonData = JSON.parse(data);
          console.log('Expenses count:', jsonData.data?.length || 0);
          console.log('First expense:', jsonData.data?.[0] || 'None');
          resolve(jsonData);
        } catch (e) {
          console.error('Failed to parse JSON:', e.message);
          console.log('Raw response:', data);
          reject(e);
        }
      });
    });

    req.on('error', (e) => {
      reject(e);
    });

    req.end();
  });
}

async function runTest() {
  try {
    console.log('Logging in...');
    const token = await loginAndGetToken();
    console.log('Login successful, got token');
    
    console.log('Testing expenses API...');
    const result = await testExpensesAPI(token);
    console.log('Expenses API test completed successfully');
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

runTest();
