const nodemailer = require('nodemailer');
const path = require('path');

// Email validation function
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Create transporter object using SMTP transport
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER, // your email
      pass: process.env.SMTP_PASS  // your email password or app password
    },
    tls: {
      rejectUnauthorized: false,
      ciphers: 'SSLv3'
    },
    pool: true,
    maxConnections: 5,
    maxMessages: 100,
    rateLimit: 14, // 14 emails per second max
    rateDelta: 1000, // 1 second
    debug: false,
    logger: false
  });
};

// Send welcome email to hospital
const sendHospitalWelcomeEmail = async (hospitalData) => {
  try {
    // Validate email address
    if (!isValidEmail(hospitalData.email)) {
      throw new Error('Invalid email address provided');
    }
    
    const transporter = createTransporter();
    
    const loginUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    
    const mailOptions = {
      from: `"OpiniQ Platform" <${process.env.SMTP_USER}>`,
      to: hospitalData.email,
      replyTo: process.env.SMTP_USER,
      subject: 'Welcome to OpiniQ Platform - Your Account Details',
      headers: {
        'X-Priority': '3',
        'X-MSMail-Priority': 'Normal',
        'X-Mailer': 'OpiniQ Platform',
        'X-Auto-Response-Suppress': 'OOF, DR, RN, NRN',
        'List-Unsubscribe': `<mailto:unsubscribe@${process.env.SMTP_DOMAIN || 'opiniq.com'}>`,
        'Message-ID': `<${Date.now()}.${Math.random().toString(36).substr(2, 9)}@${process.env.SMTP_DOMAIN || 'opiniq.com'}>`
      },
      attachments: [
        {
          filename: 'commercials_format.docx',
          path: path.join(__dirname, '../../public/cpal.docx'),
          contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          cid: 'commercials_format'
        }
      ],
      text: `Welcome to OpiniQ Platform - Your Account Details

Dear ${hospitalData.hospitalName},

Welcome to OpiniQ Platform! Your hospital account has been successfully created.

Your Login Credentials:
- Hospital ID: ${hospitalData.hospitalId}
- Email: ${hospitalData.email}
- Temporary Password: ${hospitalData.password}

You can now access your hospital dashboard to manage appointments, view patient information, and utilize our platform's features.

Login to Your Dashboard: ${loginUrl}/console/dashboard

Getting Started:
- Complete your hospital profile
- Add your medical specialties
- Set up your appointment schedules
- Invite your staff members

IMPORTANT SECURITY NOTE: Please change your password after your first login for security purposes.

Commercial Format Requirements:
Please find attached the commercials format document.

To complete your registration process, please:
- Kindly download the attached commercials format
- Print it on your official letterhead
- Add your authorized seal and signature
- Reply to this email with the completed document

If you have any questions or need assistance, please don't hesitate to contact our support team.

Best regards,
The OpiniQ Team

---
This is an automated message. Please do not reply to this email.
© 2024 OpiniQ Platform. All rights reserved.`,
      html: `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
          <meta name="format-detection" content="telephone=no">
          <title>Welcome to OpiniQ Platform</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #00332f; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background-color: #f9f9f9; }
            .credentials { background-color: #e8f5e8; padding: 15px; border-radius: 5px; margin: 20px 0; }
            .button { display: inline-block; background-color: #00332f; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Welcome to OpiniQ Platform</h1>
            </div>
            
            <div class="content">
              <h2>Dear ${hospitalData.name},</h2>
              
              <p>Welcome to OpiniQ Platform! Your hospital account has been successfully created. We're excited to have you join our healthcare network.</p>
              
              <div class="credentials">
                <h3>Your Login Credentials:</h3>
                <p><strong>Username:</strong> ${hospitalData.username}</p>
                <p><strong>Password:</strong> ${hospitalData.password}</p>
                <p><strong>Email:</strong> ${hospitalData.email}</p>
              </div>
              
              <p>You can now access your hospital dashboard to manage appointments, view patient information, and utilize our platform's features.</p>
              
              <div style="text-align: center;">
                <a href="${loginUrl}/console/dashboard" class="button">Login to Your Dashboard</a>
              </div>
              
              <h3>Getting Started:</h3>
              <ul>
                <li>Complete your hospital profile</li>
                <li>Add your medical specialties</li>
                <li>Set up your appointment schedules</li>
                <li>Invite your staff members</li>
              </ul>
              
              <p><strong>Important Security Note:</strong> Please change your password after your first login for security purposes.</p>
              
              <h3>Commercial Format Requirements:</h3>
              <div style="background-color: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #ffc107;">
                <p><strong>Please find attached the commercials format document.</strong></p>
                <p>To complete your registration process, please:</p>
                <ul>
                  <li>Kindly download the attached commercials format</li>
                  <li>Print it on your official letterhead</li>
                  <li>Add your authorized seal and signature</li>
                  <li>Reply to this email with the completed document</li>
                </ul>
              </div>
              
              <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
              
              <p>Best regards,<br>
              The OpiniQ Team</p>
            </div>
            
            <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
              <p>© 2024 OpiniQ Platform. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Welcome email sent successfully:', result.messageId);
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return { success: false, error: error.message };
  }
};

// Send test email function
const sendTestEmail = async (testData) => {
  try {
    // Validate email address
    if (!isValidEmail(testData.email)) {
      throw new Error('Invalid email address provided');
    }
    
    const transporter = createTransporter();
    
    const loginUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    
    const mailOptions = {
      from: `"OpiniQ Platform Test" <${process.env.SMTP_USER}>`,
      to: testData.email,
      replyTo: process.env.SMTP_USER,
      subject: 'OpiniQ Platform - Test Email with Commercial Format',
      headers: {
        'X-Priority': '3',
        'X-MSMail-Priority': 'Normal',
        'X-Mailer': 'OpiniQ Platform',
        'X-Auto-Response-Suppress': 'OOF, DR, RN, NRN',
        'List-Unsubscribe': `<mailto:unsubscribe@${process.env.SMTP_DOMAIN || 'opiniq.com'}>`,
        'Message-ID': `<${Date.now()}.${Math.random().toString(36).substr(2, 9)}@${process.env.SMTP_DOMAIN || 'opiniq.com'}>`
      },
      attachments: [
        {
          filename: 'commercials_format.docx',
          path: path.join(__dirname, '../../public/cpal.docx'),
          contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          cid: 'commercials_format'
        }
      ],
      text: `OpiniQ Platform - Test Email

Dear ${testData.recipientName || 'Test User'},

This is a test email from OpiniQ Platform to verify email delivery and spam prevention.

Test Details:
- Sent at: ${new Date().toLocaleString()}
- Recipient: ${testData.email}
- Purpose: Email deliverability testing

Commercial Format Requirements:
Please find attached the commercials format document.

To complete the process, please:
- Kindly download the attached commercials format
- Print it on your official letterhead
- Add your authorized seal and signature
- Reply to this email with the completed document

If you received this email in your inbox (not spam folder), our anti-spam improvements are working correctly!

Best regards,
The OpiniQ Team

---
This is a test email. Please do not reply unless testing.
© 2024 OpiniQ Platform. All rights reserved.`,
      html: `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
          <meta name="format-detection" content="telephone=no">
          <title>OpiniQ Platform - Test Email</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #00332f; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background-color: #f9f9f9; }
            .test-info { background-color: #e3f2fd; padding: 15px; border-radius: 5px; margin: 20px 0; }
            .commercial-section { background-color: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #ffc107; }
            .success-message { background-color: #d4edda; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #28a745; }
            .footer { background-color: #333; color: white; padding: 15px; text-align: center; }
            .button { display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>OpiniQ Platform - Test Email</h1>
            </div>
            
            <div class="content">
              <h2>Email Delivery Test</h2>
              <p>Dear ${testData.recipientName || 'Test User'},</p>
              
              <p>This is a test email from OpiniQ Platform to verify email delivery and spam prevention.</p>
              
              <div class="test-info">
                <h3>Test Details:</h3>
                <p><strong>Sent at:</strong> ${new Date().toLocaleString()}</p>
                <p><strong>Recipient:</strong> ${testData.email}</p>
                <p><strong>Purpose:</strong> Email deliverability testing</p>
              </div>
              
              <div class="success-message">
                <p><strong>✅ Success!</strong> If you received this email in your inbox (not spam folder), our anti-spam improvements are working correctly!</p>
              </div>
              
              <h3>Commercial Format Requirements:</h3>
              <div class="commercial-section">
                <p><strong>Please find attached the commercials format document.</strong></p>
                <p>To complete the process, please:</p>
                <ul>
                  <li>Kindly download the attached commercials format</li>
                  <li>Print it on your official letterhead</li>
                  <li>Add your authorized seal and signature</li>
                  <li>Reply to this email with the completed document</li>
                </ul>
              </div>
              
              <p>Best regards,<br>
              The OpiniQ Team</p>
            </div>
            
            <div class="footer">
              <p>This is a test email. Please do not reply unless testing.</p>
              <p>© 2024 OpiniQ Platform. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Test email sent successfully:', result.messageId);
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('Error sending test email:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendHospitalWelcomeEmail,
  sendTestEmail
};