#!/usr/bin/env node

/**
 * OpiniQ Test Email Script
 * 
 * This script allows you to test email delivery from the command line.
 * It uses the same email service and spam prevention improvements.
 * 
 * Usage:
 *   node test-email-script.js <email> [name]
 * 
 * Examples:
 *   node test-email-script.js test@example.com
 *   node test-email-script.js test@example.com "John Doe"
 */

const path = require('path');
const { sendTestEmail } = require('./server/config/emailService');

// ANSI color codes for console output
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m'
};

function colorize(text, color) {
    return `${colors[color]}${text}${colors.reset}`;
}

function printHeader() {
    console.log(colorize('\n📧 OpiniQ Test Email Script', 'cyan'));
    console.log(colorize('================================', 'cyan'));
    console.log('Testing email delivery and spam prevention improvements\n');
}

function printUsage() {
    console.log(colorize('Usage:', 'yellow'));
    console.log('  node test-email-script.js <email> [name]\n');
    console.log(colorize('Examples:', 'yellow'));
    console.log('  node test-email-script.js test@example.com');
    console.log('  node test-email-script.js test@example.com "John Doe"\n');
}

function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

async function main() {
    printHeader();
    
    // Parse command line arguments
    const args = process.argv.slice(2);
    
    if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
        printUsage();
        process.exit(0);
    }
    
    const email = args[0];
    const recipientName = args[1] || undefined;
    
    // Validate email
    if (!validateEmail(email)) {
        console.log(colorize('❌ Error: Invalid email address format', 'red'));
        console.log(colorize('Please provide a valid email address.\n', 'red'));
        printUsage();
        process.exit(1);
    }
    
    console.log(colorize('📋 Test Details:', 'blue'));
    console.log(`   Email: ${email}`);
    console.log(`   Name: ${recipientName || 'Not specified'}`);
    console.log('');
    
    console.log(colorize('🔍 What this test includes:', 'magenta'));
    console.log('   ✓ Commercial format attachment (cpal.docx)');
    console.log('   ✓ Spam prevention headers');
    console.log('   ✓ Dual content format (HTML + Text)');
    console.log('   ✓ Proper email structure');
    console.log('   ✓ Enhanced SMTP configuration');
    console.log('');
    
    console.log(colorize('📤 Sending test email...', 'yellow'));
    
    try {
        const result = await sendTestEmail({ email, recipientName });
        
        if (!result.success) {
            throw new Error(result.error || 'Failed to send test email');
        }
        
        console.log(colorize('✅ Success! Test email sent successfully', 'green'));
        console.log(colorize('📧 Email Details:', 'blue'));
        console.log(`   Message ID: ${result.messageId}`);
        console.log(`   Response: ${result.response || 'Email sent successfully'}`);
        console.log('');
        
        console.log(colorize('🔍 Next Steps:', 'cyan'));
        console.log('   1. Check the recipient\'s inbox (not spam folder)');
        console.log('   2. If email is in inbox → Spam prevention is working! ✅');
        console.log('   3. If email is in spam → Check SMTP settings and domain reputation');
        console.log('   4. Verify the attachment (cpal.docx) is properly included');
        console.log('');
        
        console.log(colorize('💡 Tips for better deliverability:', 'yellow'));
        console.log('   • Ensure your domain has proper SPF, DKIM, and DMARC records');
        console.log('   • Use a dedicated IP for sending emails');
        console.log('   • Monitor your sender reputation');
        console.log('   • Keep your mailing lists clean and updated');
        console.log('');
        
    } catch (error) {
        console.log(colorize('❌ Error: Failed to send test email', 'red'));
        console.log(colorize(`Details: ${error.message}`, 'red'));
        console.log('');
        
        console.log(colorize('🔧 Troubleshooting:', 'yellow'));
        console.log('   • Check your .env file for correct SMTP settings');
        console.log('   • Verify EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS');
        console.log('   • Ensure the email service is properly configured');
        console.log('   • Check if the attachment file (cpal.docx) exists');
        console.log('   • Review server logs for detailed error information');
        console.log('');
        
        process.exit(1);
    }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
    console.log(colorize('❌ Unhandled Rejection:', 'red'));
    console.log(reason);
    process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.log(colorize('❌ Uncaught Exception:', 'red'));
    console.log(error.message);
    process.exit(1);
});

// Run the script
main();