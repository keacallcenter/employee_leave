import { User, LeaveRequest } from '../types';

/**
 * MOCK EMAIL SERVICE
 * Since this is a frontend-only application, we cannot send real emails via SMTP.
 * This service simulates the process by logging formatted emails to the console.
 * In a real application, this would make API calls to a backend (e.g., Node.js/SendGrid).
 */

const logEmail = (to: string, subject: string, body: string) => {
  console.group(`📧 [EMAIL SENT]`);
  console.log(`TO: ${to}`);
  console.log(`SUBJECT: ${subject}`);
  console.log(`BODY:\n${body}`);
  console.groupEnd();
};

export const sendLeaveRequestEmail = (request: LeaveRequest, employee: User, admins: User[]) => {
  // 1. Notify Admins
  admins.forEach(admin => {
    const subject = `New Leave Request: ${employee.name} (${employee.empId})`;
    const body = `Dear ${admin.name},

Employee ${employee.name} (ID: ${employee.empId}) has requested a new leave.

Details:
- Date: ${request.date}
- Shift: ${request.shift}
- Type: ${request.type.toUpperCase()}
${request.reason ? `- Reason: ${request.reason}` : ''}

Please log in to the Admin Portal to Approve or Reject this request.

Best regards,
System`;
    logEmail(admin.email, subject, body);
  });

  // 2. Confirmation to Employee
  const empSubject = `Leave Request Received - ${request.date}`;
  const empBody = `Dear ${employee.name},

Your leave request for ${request.date} (${request.shift}) has been received and is pending approval.

You will receive another notification once an admin reviews your request.

Best regards,
Employee Leave Management System`;
  logEmail(employee.email, empSubject, empBody);
};

export const sendStatusUpdateEmail = (request: LeaveRequest, employee: User, status: 'approved' | 'rejected') => {
  const subject = `Leave Request ${status.toUpperCase()}: ${request.date}`;
  const body = `Dear ${employee.name},

Your leave request has been processed.

Details:
- Date: ${request.date}
- Shift: ${request.shift}
- Status: ${status.toUpperCase()}

${status === 'approved' ? 'Your leave balance has been updated.' : 'Please contact admin if you have questions.'}

Best regards,
Employee Leave Management System`;

  logEmail(employee.email, subject, body);
};

export const sendUpcomingLeaveReminder = (request: LeaveRequest, employee: User) => {
  const subject = `Reminder: Upcoming Leave Tomorrow (${request.date})`;
  const body = `Dear ${employee.name},

This is a reminder that you have an approved leave scheduled for tomorrow.

- Date: ${request.date}
- Shift: ${request.shift}

Enjoy your time off!

Best regards,
Employee Leave Management System`;

  logEmail(employee.email, subject, body);
};