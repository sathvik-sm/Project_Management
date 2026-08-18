const User = require('../model/employeeSchema');
const jwt = require('jsonwebtoken');
const {requireAuth, checkUser} = require('../middleware/authentication'); 
const handleErrors = (err) =>{
    console.log(err);
    let errors = { email: '',password:''};

/*In the Schema I have created a static method called login, which throws an Error with this error message. If the error 
message has this, we will update our errors and send it back!*/
    if(err.message === 'Incorrect email!'){
        errors.email = 'That email is not registered!';
    }

    if(err.message === 'Incorrect password!'){
        errors.password = 'That password is incorrect!';
    }

    if(err.name === 'ValidationError'){
        Object.values(err.errors).forEach(({properties}) => {
        errors[properties.path] = properties.message;
        })
    }
    if(err.code === 11000){
        errors.email = 'That email is already registered!';
    }
    return errors;
}

//JWT
const maxAge = 60*60*24; //1-day in seconds
const createToken = (id) =>{
    return jwt.sign({id},process.env.secret,{expiresIn: maxAge});
}

//Login
module.exports.login_get = (req,res)=>{
/*
what if an user has JWT token, & due to some reason immediately after login he was not redirected to dashboard, 
the page seems to be just stuck, and just loading:
solution:
Now since checkUser function fires for every request I make, -> In that we saw, if the user has a valid JWT,
we send back the user details on the locals method on the response object, I will check for that, if the userView property exists
I will render the dashboard rather than login!*/
    if(res.locals.userViews){
        return res.render('dashboard'); //returning so that function doesn't go further down & render the login page -> Terminate immediately!
    }
    res.render('login');
}

module.exports.dashboard_get = (req,res) => {
    res.render('dashboard');
};

module.exports.login_post = async (req,res)=>{
    const email = req.body.email.toLowerCase().trim();
    const password = req.body.password;
    try{
        const user = await User.login(email,password); //login is a static method we have created on the model -> check the Schema!
        res.cookie('jwt',createToken(user._id),{httpOnly:true,maxAge:maxAge*1000});
        res.status(200).json({success: true}); //Now we will check for this success property in the front-end if it's true, we will redirect them to dashboard!
    }
    catch(err){
        const errors = handleErrors(err); //Pass in the errors that you catch into the handleErrors method!
        res.status(400).json({errors});
    }
}

//Signup
module.exports.signup_get = (req,res) =>{
    res.render('signup');
}

module.exports.signup_post = async (req,res) =>{
    const {email,password} = req.body;
    try{
        const user = await User.create({email,password});
        const token = createToken(user._id);
        res.cookie('jwt',token,{ httpOnly:true,maxAge:maxAge*1000}); //Here it is in milli-second hence multiply by 10^3
        res.status(201).json({message: 'User created successfully' });
    }
    catch(err){
        const errors = handleErrors(err);
        res.status(400).json({errors});
    }
}

module.exports.logout_get = (req,res) =>{
    res.cookie('jwt','',{maxAge:1});
    res.redirect('/');
}