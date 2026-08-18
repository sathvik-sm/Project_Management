const express = require('express');
const mongoose = require('mongoose');

const routes = require('./routes/allRoutes');

const {requireAuth, checkUser} = require('./middleware/authentication'); 

require('dotenv').config(); //Our connection String is inside the .env file

const app = express();

app.use(express.json());

const cookieParser = require('cookie-parser'); 

app.use(cookieParser()); 


app.use(express.json()); 

// middleware
app.use(express.static('public'));

// view engine
app.set('view engine', 'ejs');

// database connection
const dbURI = process.env.MONGO_URI; //process.env contains environment variables

mongoose.connect(dbURI)
.then(() => {
  app.listen(3000, () => {
    console.log('Listening on port 3000');
  });
})
.catch(err => console.log(err));


app.get('/{*splat}',checkUser); //We are checking if user is logged in for every request -> & internally it calls the next middleware!
app.get('/', (req, res) => res.render('home'));
app.get('/dashboard', requireAuth ,(req,res) =>{ res.render('dashboard')});
app.use(routes);




