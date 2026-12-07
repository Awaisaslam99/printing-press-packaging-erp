import axios from 'axios';

// Test the expenses API endpoint
async function testExpensesAPI() {
  try {
    console.log('Testing expenses API endpoint...');
    
    // First, login to get a token
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@example.com',
      password: 'admin123'
    });
    
    console.log('Login response:', loginResponse.data);
    
    if (loginResponse.data.success && loginResponse.data.data.accessToken) {
      const token = loginResponse.data.data.accessToken;
      
      // Now test the expenses endpoint
      const expensesResponse = await axios.get('http://localhost:5000/api/expenses', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('Expenses API response:', expensesResponse.data);
      console.log('Number of expenses:', expensesResponse.data.data?.length || 0);
    } else {
      console.error('Login failed:', loginResponse.data);
    }
  } catch (error) {
    console.error('API test failed:', error.response?.data || error.message);
  }
}

testExpensesAPI();
