const express = require('express');

const app = express();
require('dotenv').config();

const connectDB = require('./server/config/db');

connectDB();

const passport = require('./server/config/passport')

app.use(express.json())
app.use(express.text({ type: 'text/plain' }));
app.use(express.urlencoded({ extended: true }))

app.use(express.static('public'))
var cors = require('cors')

app.set('trust proxy', true);

// enable cors
app.use(cors(
    {
        origin: ['https://opiniq.in', 'https://console.opiniq.in','http://localhost:5173'],
        methods: ['GET', 'POST', 'PUT', 'DELETE','PATCH'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    }
));


// public
app.use(express.static('public'));



// api routes
const apiRouter = require('./server/routes/api');
app.use('/api', apiRouter);

// admin routes
const adminRouter = require('./server/routes/admin');
app.use('/admin', adminRouter);

// console routes
const consoleRouter = require('./server/routes/console');
app.use('/console', consoleRouter);


// console routes
const doctorRouter = require('./server/routes/doctor');
app.use('/doctor', doctorRouter);



app.get('/', (req, res) => {
    res.send('Hello, World!');
});


app.listen(3001, () => {
    console.log('Server is running on port 3001');
});
