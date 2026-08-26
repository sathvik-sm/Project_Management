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

/*userViews will only be accessible in the EJS, but I want to attach the user-details to req-object, if they are a verified user,
so That I can access it in the req object-> & whenever a verified user creates a project -> I can just take the _id of this
verified user & make him/her the owner of the project!
Now btw you can make your requireAuth a bit cleaner -> Haven't done it tho:

requireAuth simply make sure a user exists -> CLEANER!

const requireAuth = (req, res, next) => {

    if (req.user) { // checkUser identify the user, if the req object has a property called user, that means they are verified!
        next();
    } else {
        res.redirect('/login');
    }

};

*/              req.user = user;
                next();
            }
        });
    }
    else{
        next();
    }
}

module.exports = {requireAuth,checkUser};
