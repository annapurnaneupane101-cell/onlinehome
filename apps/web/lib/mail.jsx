// lib/mail.ts
import nodemailer from "nodemailer";

// Configure Nodemailer transporter
export const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_SERVER_USER,
    pass: process.env.EMAIL_SERVER_PASSWORD,
  },
});

// Email template for OTP verification
export async function sendOTPEmail(to, otp, name) {
  if (!process.env.EMAIL_SERVER_USER || !process.env.EMAIL_SERVER_PASSWORD) {
    return { success: false, error: "Email configuration is incomplete" };
  }

  const fromAddress = process.env.EMAIL_FROM_ADDRESS || process.env.EMAIL_SERVER_USER;
  const mailOptions = {
    from: `"${process.env.EMAIL_FROM_NAME}" <${fromAddress}>`,
    to,
    subject: 'Your Verification Code',
    text: `Hello ${name},\n\nYour verification code is: ${otp}\n\nThis code will expire in 10 minutes.\n\nThank you,\nYour App Team`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Email Verification</h2>
        <p>Hello ${name},</p>
        <p>Please use the following code to verify your email address:</p>
        <div style="background-color: #f4f4f4; padding: 12px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 2px; margin: 20px 0;">
          ${otp}
        </div>
        <p>This code will expire in 10 minutes.</p>
        <p>If you didn't request this code, you can safely ignore this email.</p>
        <p>Thank you,<br>Online Home Team</p>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent successfully:", info.messageId);
    return { success: true, info };
  } catch (error) {
    console.error('Detailed error sending OTP email:', error);
    return { success: false, error };
  }
}