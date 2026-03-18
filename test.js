const express = require('express');
const app = express();

app.use(express.json());

app.get('/health', (req, res) => res.json({ok: true}));
app.post('/test', (req, res) => res.json({body: req.body}));

app.listen(3005, () => console.log('3005'));
