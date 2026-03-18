const express = require('express');
const app = new express();
app.use(express.json());

app.get('/api/test', (req, res) => {
  res.json({ message: 'GET works' });
});

app.post('/api/test', (req, res) => {
  res.json({ message: 'POST works', body: req.body });
});

app.listen(3010, () => console.log('Server on 3010'));
