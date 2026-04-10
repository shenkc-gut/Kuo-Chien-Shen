import http from 'http';
import fs from 'fs';

http.get('http://www.jazzlists.com/SJ_Label_Blue_Note_1500.htm', (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    const matches = [...data.matchAll(/<img[^>]+src="([^">]+)"[^>]*>/gi)];
    console.log("Image matches:", matches.length);
    if (matches.length === 0) {
        console.log("HTML snippet:", data.substring(0, 500));
    } else {
        console.log(matches.map(m => m[1]).slice(0, 10));
    }
  });
}).on('error', (err) => {
  console.log('Error: ' + err.message);
});
