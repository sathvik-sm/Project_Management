const express = require('express');
const mongoose = require('mongoose');

const routes = require('./routes/allRoutes');

const {requireAuth, checkUser} = require('./middleware/authentication'); 

require('dotenv').config(); //Our connection String is inside the .env file

const app = express();

app.use(express.json());

const cookieParser = require('cookie-parser'); 

app.use(cookieParser()); 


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
/*
Now the thing is this splat runs for every GET request! Therefore the checkUser method runs before every get request, and attaches
the user property to the request object -> Now the problem is: When someone makes a create_post request -> This handler wont run!
Hence we won't have access to the user property & we cant set the owner to be the user!
Hence rather I am using app.use(checkUser); -> It will be triggered for ALL requests,
You can remove the above get request but I have kept it for understanding purpose!
*/
app.use(checkUser);
app.get('/', (req, res) => res.render('home'));

app.use(routes);




