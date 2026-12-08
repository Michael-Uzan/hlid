const express = require('express');
const config = require('./config');
const users = require('./routes/users');

const app = express();
app.use(express.json());
app.use('/api/users', users);

app.listen(config.port, () => {
  console.log(`listening on ${config.port}`);
});
