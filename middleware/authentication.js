const jwt = require('jsonwebtoken');
const User = require('../model/employeeSchema');

const requireAuth = (req,res,next) =>{
    const token = req.cookies.jwt;
    if(token){
        jwt.verify(token,process.env.secret,(err,decodedToken)=>{
            if(err){
                console.log(err.message);
                return res.redirect('/login');
            }
            else{
                console.log(decodedToken);
                next();
            }
        });
    }
    else{
        return res.redirect('/login');
    }
}
const checkUser = (req,res,next) =>{
    const token = req.cookies.jwt;
    //I need to explixitly set the locals userViews property(See down we have declared it!) to be null, bcz we will check for a value in the views -> If the user doesnt exist in the locals we will end up throwing an error -> So explicitly set it's value to be null!
    res.locals.userViews = null;
    if(token){
        jwt.verify(token,process.env.secret, async (err,decodedToken)=>{
            if(err){
                console.log(err.message);
                next();
            }
            else{
                let user = await User.findById(decodedToken.id);  //In the payload of the token we have defined an id property
                //The locals method on the response object, helps us send data into the views!
                res.locals.userViews = user; //userViews is just a variable name that will be accessible in the views folder
                next();
            }
        });
    }
    else{
        next();
    }
}

module.exports = {requireAuth,checkUser};
