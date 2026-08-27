const User = require('../model/employeeSchema');
const jwt = require('jsonwebtoken');
const Project = require('../model/projectSchema');
const {requireAuth, checkUser} = require('../middleware/authentication'); 
const { name } = require('ejs');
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
    if(req.user){
        return res.redirect('dashboard'); //Make sure you return otherwise it goes below & renders the signup page! Error you will get: Error [ERR_HTTP_HEADERS_SENT]: Cannot set headers after they are sent to the client -> Once Express sends the first response, it can't send another response
    }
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

//Projects:
module.exports.create_post = async(req,res)=>{
    const {name,description} = req.body;
    const owner = req.user._id; //Check authentication.js -> I am sending in the user details in the response object!
    try{
        const NewProject = await Project.create({name,description,owner});
        res.status(201).json({message: 'Project created successfully' });
    }
    catch(err){
        console.log(err);
        res.status(400).json({  error: 'Could not create project'});
    }
}

module.exports.projects_get = async(req,res) =>{
    try {
        const projects = await Project.find({ //I am returning the projects where the current user is either an owner or a member!
            $or: [
                { owner: req.user._id },
                { members: req.user._id }
            ]
        });
        res.render('projects', { projects });
    }catch(err){
        console.log(err);
    }
}
module.exports.project_single_get = async(req,res) =>{
    try{

        const project = await Project.findById(req.params.id)
        .populate('members','email') //As explained in project.ejs -> members will just have ObjectId But I want to find the document with that objectId & have it's email property saved!
        .populate('owner','email'); //Similarly I have extracted the email of the owner -> I just don't want the owner's ObjectIDS

        const isOwner = project.owner._id.toString() === req.user._id.toString();

        const isMember = project.members.some(member => member._id.toString() === req.user._id.toString());
        if (!isOwner && !isMember) {
            return res.status(403).send('Not authorized');
        }

        res.render('project',{project,isOwner});
        }catch(err){
            console.log(err);
            res.status(400).json({err});
        }
/*
you can make MongoDB check both conditions at once:
const project = await Project.findOne({
    _id: req.params.id,
    owner: req.user._id
});

Then:
if (!project){
    return res.status(404).send('Project not found or you are not authorized');
}
*/
}

module.exports.project_edit_get = async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);

        if (!project) {
            return res.status(404).send('Project not found');
        }
//Important note on populate: Just go through comments in project_single_get controller above & project.ejs -> Then read the comment below!
        if (project.owner.toString() !== req.user._id.toString()) { //Observe while getting the project I have not populated the owner property of the object, so Owner will just be an objectId, I am comparing the owner's ObjectID with the user._id that I send from my authentication.js-> if I had populated the owner property then I would have had to do: project.owner._id.toString()
            return res.status(403).send('Not authorized');
        }

        res.render('edit-project', { project });

    } catch (err) {
        console.log(err);
        res.status(400).send('Invalid project ID');
    }
};

module.exports.project_edit_put = async (req,res) =>{
     const { name, description } = req.body;
    const userId = req.user._id;

    if (!name || name.trim() === '') {
        return res.status(400).json({
            error: 'Project name cannot be empty'
        });
    }
    try{
        const project = await Project.findById(req.params.id);
        /* Observe I am not using the findByIdAndUpdate because there's a problem for your authorization requirement.
        You need to make sure the project belongs to the logged-in user. That check is done below: */
        if(!project){
            return res.status(403).json({
                error: 'Project Does Not exist!'
            });
        }
        if(project.owner.toString() !== userId.toString()){
            return res.status(403).json({
                error: 'You are not authorized to edit this project'
            });
        }
        //we come here only if the user is authorized success:
        project.name = name;
        project.description = description;
        await project.save();

        res.status(200).json({
            success: true //Since it's a success I will redirect from the front end! 
        }); 
    }catch (err) {
        console.log(err);
        res.status(500).json({
            error: 'Server error'
        });
    }
    
}

module.exports.project_delete = async (req,res) =>{
    const userId = req.user._id;
    const projectId = req.params.id; //This will be just a string not an object!
    try{
        const project = await Project.findById(projectId);
        if(!project){
            return res.status(403).json({
                error: 'Project Does Not exist!'
            });
        }
        if(userId.toString() !== project.owner.toString()){
            return res.status(403).json({
                error: 'You are not authorized to edit this project'
            });
        }
        await project.deleteOne(); //We already have retrieved the project object above!
        res.status(200).json({
            success: true //Since it's a success I will redirect from the front end! 
        }); 
    }catch(err){
        console.log(err);
        res.status(500).json({
            error: 'Server error'
        });
    }
}

//Members:
module.exports.project_member_add_get  =  async (req,res)=>{
    const userId = req.user._id;
    const projectId = req.params.id; //This will be just a string not an object!
    try{
        const project = await Project.findById(projectId);
        if(!project){
            return res.status(403).json({
                error: 'Project Does Not exist!'
            });
        }
        if(userId.toString() !== project.owner.toString()){
            return res.status(403).json({
                error: 'You are not authorized to add members to this project'
            });
        }
        res.render('member_add',{project,userId});
    }catch(err){
        console.log(err);
        res.status(500).json({
            error: 'Server error'
        });
    }
}

module.exports.project_member_add_post = async (req,res) =>{
    const projectId = req.params.id;
    const { email } = req.body;
    const userId = req.user._id;
    try{
        const user = await User.findOne({email});
        if(!user){
            return res.status(403).json({
                error: 'No employee linked to this email!'
            });
        }
    
        const project = await Project.findById(projectId);
        if(!project){
            return res.status(403).json({
                error: 'Project Does Not exist!'
            });
        }
        if(userId.toString() !== project.owner.toString()){
            return res.status(403).json({
                error: 'You are not authorized to add members to this project'
            });
        }
        project.members.push(user._id); //Our members property stores ObjectId of employeeSchema! Modifies the Mongoose document in memory
        await project.save();//This actually saves it in MongoDB
        res.status(200).json({
            success: true 
        }); 
    }catch(err){
        console.log(err);
        res.status(500).json({
            error: 'Server error'
        });
    }
}
module.exports.logout_get = (req,res) =>{
    res.cookie('jwt','',{maxAge:1});
    res.redirect('/');
}