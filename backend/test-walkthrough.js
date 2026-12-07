const { InvoiceService } = require('./src/services/invoice.service.js');

async function testWalkThroughCustomer() {
  try {
    console.log('=== Testing Walk-Through Customer Creation ===');
    
    const invoiceService = new InvoiceService();
    
    // Test 1: Create first walk-through customer
    console.log('\n1. Creating first walk-through customer (John, 123)...');
    const customerId1 = await invoiceService.createWalkThroughCustomer('John', '123');
    console.log('Result:', customerId1);
    
    // Test 2: Create same walk-through customer again
    console.log('\n2. Creating same walk-through customer again (John, 123)...');
    const customerId2 = await invoiceService.createWalkThroughCustomer('John', '123');
    console.log('Result:', customerId2);
    
    // Test 3: Create walk-through customer with same name but different mobile
    console.log('\n3. Creating walk-through customer with same name but different mobile (John, 456)...');
    const customerId3 = await invoiceService.createWalkThroughCustomer('John', '456');
    console.log('Result:', customerId3);
    
    console.log('\n=== Test Results ===');
    console.log('First customer ID:', customerId1);
    console.log('Second customer ID (should be same):', customerId2);
    console.log('Third customer ID (should be different):', customerId3);
    
    console.log('\nSuccess:', customerId1 === customerId2 && customerId1 !== customerId3 ? 'YES' : 'NO');
    
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testWalkThroughCustomer();
