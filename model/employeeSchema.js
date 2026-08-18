const { default: mongoose } = require("mongoose");
const { isEmail } = require('validator'); 
const bcrypt = require('bcrypt');


const employeeSchema = new mongoose.Schema({
    email :{
        type: String,
        required: [true,'Please enter an email!'],
        unique: true,
        lowercase: true,
        validate:[isEmail,'Please enter a valid e-mail address']
    },
    password:{
        type:String,
        required:[true,'Please enter a password'],
        minlength:[6,'Enter minimum of 6-characters to continue!']
    }
});

employeeSchema.pre('save', async function(){
    const salt = await bcrypt.genSalt();
    this.password = await bcrypt.hash(this.password,salt);
});

employeeSchema.post('save',function(document){
    console.log('New user was created & saved',document);
});

employeeSchema.statics.login = async  function(email,password){
    const user = await this.findOne({email}); //this refers to the User model -> Not the instance, we dont have an instance!
    
    console.log("Found user:", user);

    if(user){
        const auth = await bcrypt.compare(password,user.password); // The order is important: bcrypt.compare(plain password,hashed password)
        if(auth){ //if passwords match
            return user; // Return the user to login_post method -> So we can use it to login the user
        }
        throw Error('Incorrect password!');
    }
    throw Error('Incorrect email!');
}

const Employee = mongoose.model('employee',employeeSchema);
module.exports = Employee;