const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
    name:{
        type:String,
        required:[true,"Please enter the name of the Project!"],
        unique: true
    },
    description:{
        type:String
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId, //It will just store _id! -> This would be the id of the user who is creating the project, he will automatically be the user!
        ref: 'employee', //This tells Mongoose, The ObjectId stored in owner refers to a document from the employee model. -> We have created a model called "employee" -> Check employeeSchem.js
        required: true
    },
    members: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'employee'
    }]
});

const Project = mongoose.model('Project',projectSchema);
module.exports = Project;
/*
Explaination:

Why do we need ref?
Suppose your project contains:
{
    name: "FarmConnect",
    owner: ObjectId("123")
}

Without ref, Mongoose knows:
owner contains an ObjectId.

But it doesn't know:
"An ObjectId of what?"

With:
ref: 'employee'

Mongoose knows it's an object id of employee!
*/