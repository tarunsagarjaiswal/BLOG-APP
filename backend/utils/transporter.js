const nodemailer = require("nodemailer");

// Used only on your local computer when BREVO_API_KEY is not set
const smtpTransporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

async function sendMail({ from, to, subject, text, html }) {
  const senderEmail = from || process.env.EMAIL_USER;

  // On Render (production), send email using Brevo's HTTPS API (not blocked)
  if (process.env.BREVO_API_KEY) {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": process.env.BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: {
          name: "Blog App",
          email: senderEmail,
        },
        to: [
          {
            email: to,
          },
        ],
        subject: subject,
        htmlContent: html,
        textContent: text,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Brevo email error:", errorText);
      throw new Error("Failed to send verification email");
    }

    return await response.json();
  }

  // On localhost, keep using Gmail SMTP
  return await smtpTransporter.sendMail({
    from: senderEmail,
    to: to,
    subject: subject,
    text: text,
    html: html,
  });
}

module.exports = { sendMail };