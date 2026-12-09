/* Nodemailer relies on a "Transporter" object, which is configured with your SMTP (Simple Mail Transfer 
Protocol) credentials. Once the transporter is set up, you use it to send message objects containing
the sender, recipient, subject, and body (which can be plain text or HTML). */

const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host : "smtp.gmail.com",
  port : 465,
  secure : true,
  auth: {
    user: "robertcarlos6914@gmail.com",
    pass: "nzga hvwx cpyo sjmy", 
  },
});


module.exports = transporter;