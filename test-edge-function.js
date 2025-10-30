// Test Edge Function directly
const testEdgeFunction = async () => {
  console.log('🧪 Testing Edge Function directly...');

  try {
    const response = await fetch('https://sawgfyqiibabenishnve.supabase.co/functions/v1/process-file', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabase.supabaseKey}`
      },
      body: JSON.stringify({
        projectId: 'bce296fd-7bc7-468b-a7ea-fd15cab2308e',
        fileName: 'test.txt',
        fileType: 'text/plain',
        fileSize: 10,
        fileContent: 'Hello World',
        fileHash: 'test-hash-123'
      })
    });

    console.log('📥 Edge Function response status:', response.status);
    console.log('📥 Edge Function response headers:', Object.fromEntries(response.headers.entries()));

    const responseText = await response.text();
    console.log('📥 Edge Function response body:', responseText);

    if (!response.ok) {
      console.error('❌ Edge Function failed:', response.status, responseText);
    } else {
      console.log('✅ Edge Function succeeded:', responseText);
    }

  } catch (error) {
    console.error('❌ Edge Function test error:', error);
  }
};

// Run the test
testEdgeFunction();
