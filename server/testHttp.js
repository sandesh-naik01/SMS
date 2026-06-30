const http = require('http');

const postData = JSON.stringify({
  email: 'reshma@gmail.com',
  password: 'teacher123'
});

const req = http.request({
  hostname: 'localhost',
  port: 5000,
  path: '/api/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData)
  }
}, (res) => {
  let body = '';
  res.on('data', chunk => body += chunk);
  res.on('end', () => {
    try {
      const data = JSON.parse(body);
      console.log('Login Response Status:', res.statusCode);
      if (res.statusCode !== 200) {
        console.error('Login failed:', data);
        return;
      }
      console.log('Token received successfully.');
      fetchMarks(data.token);
    } catch (e) {
      console.error('Error parsing login response:', e);
    }
  });
});

req.on('error', (e) => {
  console.error('Request error:', e.message);
});

req.write(postData);
req.end();

function fetchMarks(token) {
  const req2 = http.request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/marks/teacher?grouped=true',
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  }, (res) => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
      try {
        console.log('Fetch Marks Response Status:', res.statusCode);
        const data = JSON.parse(body);
        console.log('Total students with marks:', data.length);
        if (data.length > 0) {
          console.log('First student sample:', JSON.stringify(data[0], null, 2));
        }
      } catch (e) {
        console.error('Error parsing marks response:', e);
      }
    });
  });

  req2.on('error', (e) => {
    console.error('Request error fetching marks:', e.message);
  });

  req2.end();
}
