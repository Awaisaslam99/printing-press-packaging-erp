// Simple test without axios
const http = require('http');

function testExpensesAPI() {
  const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/expenses',
    method: 'GET',
    headers: {
      'Authorization': 'Bearer test-token',
      'Content-Type': 'application/json'
    }
  };

  const req = http.request(options, (res) => {
    let data = '';

    res.on('data', (chunk) => {
      data += chunk;
    });

    res.on('end', () => {
      console.log('Status:', res.statusCode);
      console.log('Response:', data);
      try {
        const jsonData = JSON.parse(data);
        console.log('Expenses count:', jsonData.data?.length || 0);
      } catch (e) {
        console.error('Failed to parse JSON:', e.message);
      }
    });
  });

  req.on('error', (e) => {
    console.error('Request error:', e);
  });

  req.end();
}

testExpensesAPI();
