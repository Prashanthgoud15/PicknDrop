const nodemailer = require('nodemailer');

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT),
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

/**
 * Send booking confirmation email to buyer
 */
const sendBookingConfirmationEmail = async ({ to, name, vehicleName, startDate, endDate, totalAmount, bookingId, pickupAddress, renterName, renterPhone }) => {
  const transporter = createTransporter();
  const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { dateStyle: 'long' });
  const dashboardUrl = `${process.env.CLIENT_URL}/buyer/bookings`;
  const mailOptions = {
    from: `"Pick nd Drop 🚗" <${process.env.EMAIL_FROM}>`,
    to,
    subject: '✅ Booking Confirmed – Pick nd Drop',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;border-radius:12px;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#0F172A,#1e293b);padding:32px;text-align:center;">
          <h1 style="color:#22C55E;margin:0;font-size:28px;">Pick nd Drop</h1>
          <p style="color:#94a3b8;margin:8px 0 0;">Vehicle Rental Platform</p>
        </div>
        <div style="padding:32px;">
          <h2 style="color:#0F172A;margin-top:0;">Booking Confirmed! 🎉</h2>
          <p style="color:#475569;">Hi <strong>${name}</strong>, your payment was successful and your booking is confirmed!</p>
          <div style="background:white;border-radius:8px;padding:20px;margin:20px 0;border-left:4px solid #22C55E;">
            <h3 style="color:#0f172a;margin-top:0;">📋 Booking Summary</h3>
            <table style="width:100%;border-collapse:collapse;">
              <tr><td style="color:#64748b;padding:8px 0;">Booking ID</td><td style="color:#0F172A;font-weight:600;">#${bookingId}</td></tr>
              <tr><td style="color:#64748b;padding:8px 0;">Vehicle</td><td style="color:#0F172A;font-weight:600;">${vehicleName}</td></tr>
              <tr><td style="color:#64748b;padding:8px 0;">Pickup Date</td><td style="color:#0F172A;font-weight:600;">${fmt(startDate)}</td></tr>
              <tr><td style="color:#64748b;padding:8px 0;">Return Date</td><td style="color:#0F172A;font-weight:600;">${fmt(endDate)}</td></tr>
              <tr><td style="color:#64748b;padding:8px 0;">Total Paid</td><td style="color:#22C55E;font-weight:700;font-size:18px;">₹${totalAmount}</td></tr>
              ${pickupAddress ? `<tr><td style="color:#64748b;padding:8px 0;">Pickup Location</td><td style="color:#0F172A;font-weight:600;">${pickupAddress}</td></tr>` : ''}
            </table>
          </div>
          ${(renterName || renterPhone) ? `
          <div style="background:#eff6ff;border-radius:8px;padding:20px;margin:20px 0;border-left:4px solid #3b82f6;">
            <h3 style="color:#1e40af;margin-top:0;">📞 Vehicle Owner Contact</h3>
            <table style="width:100%;border-collapse:collapse;">
              ${renterName ? `<tr><td style="color:#64748b;padding:8px 0;">Name</td><td style="color:#0F172A;font-weight:600;">${renterName}</td></tr>` : ''}
              ${renterPhone ? `<tr><td style="color:#64748b;padding:8px 0;">Phone</td><td style="color:#0F172A;font-weight:600;"><a href="tel:${renterPhone}" style="color:#3b82f6;">${renterPhone}</a></td></tr>` : ''}
            </table>
            <p style="color:#475569;font-size:13px;margin-bottom:0;">Contact the owner to confirm exact pickup time and location.</p>
          </div>` : ''}
          <div style="background:#fefce8;border-radius:8px;padding:16px;margin:16px 0;border-left:4px solid #eab308;">
            <p style="color:#92400e;margin:0;font-size:13px;"><strong>📌 What to bring:</strong> Your ID proof, booking confirmation (this email), and any agreed security deposit.</p>
          </div>
          <div style="text-align:center;margin:24px 0;">
            <a href="${dashboardUrl}" style="display:inline-block;background:#22c55e;color:white;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px;">View My Bookings →</a>
          </div>
          <p style="color:#475569;">Need help? Contact us at <a href="mailto:support@picknddrop.com" style="color:#22C55E;">support@picknddrop.com</a></p>
        </div>
        <div style="background:#0F172A;padding:20px;text-align:center;">
          <p style="color:#64748b;margin:0;font-size:14px;">© 2024 Pick nd Drop. All rights reserved.</p>
        </div>
      </div>`,
  };
  await transporter.sendMail(mailOptions);
};
/**
 * Send booking status update email
 */
const sendBookingStatusEmail = async ({ to, name, status, vehicleName, bookingId }) => {
  const transporter = createTransporter();
  const statusMessages = {
    approved: { icon: '✅', title: 'Booking Approved', color: '#22C55E' },
    overdue: { icon: '⏰', title: 'Booking Overdue', color: '#ef4444' },
    rejected: { icon: '❌', title: 'Booking Rejected', color: '#ef4444' },
    cancelled: { icon: '🚫', title: 'Booking Cancelled', color: '#f59e0b' },
    completed: { icon: '🏁', title: 'Booking Completed', color: '#3b82f6' },
  };
  const info = statusMessages[status] || { icon: 'ℹ️', title: 'Booking Update', color: '#64748b' };
  const mailOptions = {
    from: `"Pick nd Drop 🚗" <${process.env.EMAIL_FROM}>`,
    to,
    subject: `${info.icon} ${info.title} – Pick nd Drop`,
    html: `
      <div style="font-family: Poppins, sans-serif; max-width: 600px; margin: 0 auto; background: #F8FAFC; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #0F172A, #1e293b); padding: 32px; text-align: center;">
          <h1 style="color: #22C55E; margin: 0; font-size: 28px;">Pick nd Drop</h1>
        </div>
        <div style="padding: 32px;">
          <h2 style="color: ${info.color};">${info.icon} ${info.title}</h2>
          <p style="color: #475569;">Hi <strong>${name}</strong>, your booking <strong>#${bookingId}</strong> for <strong>${vehicleName}</strong> has been <strong style="color: ${info.color};">${status}</strong>.</p>
          <p style="color: #475569;">Visit your dashboard for more details.</p>
        </div>
      </div>
    `,
  };
  await transporter.sendMail(mailOptions);
};

/**
 * Send welcome email after signup
 */
const sendWelcomeEmail = async ({ to, name, role }) => {
  const transporter = createTransporter();
  const mailOptions = {
    from: `"Pick nd Drop 🚗" <${process.env.EMAIL_FROM}>`,
    to,
    subject: '🎉 Welcome to Pick nd Drop!',
    html: `
      <div style="font-family: 'Poppins', sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px rgba(0,0,0,0.05);">
        <div style="background: #0F172A; padding: 40px 20px; text-align: center;">
          <h1 style="color: #10b981; margin: 0; font-size: 32px; font-weight: 800; letter-spacing: -1px;">Picknddrop</h1>
          <p style="color: #94a3b8; margin: 8px 0 0; text-transform: uppercase; font-size: 12px; letter-spacing: 2px; font-weight: 700;">Premium Rental Network</p>
        </div>
        
        <div style="padding: 40px; text-align: center;">
          <div style="font-size: 50px; margin-bottom: 20px;">👋</div>
          <h2 style="color: #0F172A; font-size: 24px; font-weight: 800; margin-bottom: 16px;">Welcome to Picknddrop, ${name}!</h2>
          <p style="color: #475569; font-size: 16px; line-height: 1.6; margin-bottom: 32px;">
            We're thrilled to have you join our community. Your account has been successfully created as a <strong style="color: #10b981;">${role}</strong>. 
            <br/><br/>
            <strong>Confirm Login:</strong> You can now access your dashboard and start exploring our premium fleet of vehicles.
          </p>
          
          <a href="${process.env.CLIENT_URL}/login" style="display: inline-block; background: #10b981; color: white; padding: 16px 40px; border-radius: 12px; text-decoration: none; font-weight: 700; font-size: 16px; transition: background 0.2s;">
            Login to Your Account →
          </a>
          
          <div style="margin-top: 40px; padding-top: 30px; border-top: 1px solid #f1f5f9;">
            <p style="color: #94a3b8; font-size: 14px;">
              Need any help getting started? <br/>
              Reply to this email or contact our support team.
            </p>
          </div>
        </div>
        
        <div style="background: #f8fafc; padding: 30px; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="color: #64748b; margin: 0; font-size: 12px; font-weight: 600;">
            © 2024 Picknddrop. All rights reserved. <br/>
            India's Most Trusted Vehicle Rental Marketplace.
          </p>
        </div>
      </div>
    `,
  };
  await transporter.sendMail(mailOptions);
};

/**
 * Send password reset email
 */
const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  const transporter = createTransporter();
  const mailOptions = {
    from: `"Pick nd Drop 🚗" <${process.env.EMAIL_FROM}>`,
    to,
    subject: '🔑 Reset Your Password – Pick nd Drop',
    html: `
      <div style="font-family: Poppins, sans-serif; max-width: 600px; margin: 0 auto; background: #F8FAFC; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #0F172A, #1e293b); padding: 32px; text-align: center;">
          <h1 style="color: #22C55E; margin: 0; font-size: 28px;">Pick nd Drop</h1>
          <p style="color: #94a3b8; margin: 8px 0 0;">Vehicle Rental Platform</p>
        </div>
        <div style="padding: 32px;">
          <h2 style="color: #0F172A; margin-top: 0;">Reset Your Password 🔑</h2>
          <p style="color: #475569;">Hi <strong>${name}</strong>,</p>
          <p style="color: #475569;">We received a request to reset your password. Click the button below to set a new one. This link is valid for <strong>10 minutes</strong>.</p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${resetUrl}" style="display: inline-block; background: #22C55E; color: white; padding: 14px 32px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 16px;">
              Reset Password →
            </a>
          </div>
          <p style="color: #94a3b8; font-size: 13px;">If you didn't request this, you can safely ignore this email. Your password will not change.</p>
          <p style="color: #94a3b8; font-size: 12px; margin-top: 16px; word-break: break-all;">Or copy this link: ${resetUrl}</p>
        </div>
        <div style="background: #0F172A; padding: 20px; text-align: center;">
          <p style="color: #64748b; margin: 0; font-size: 14px;">© 2024 Pick nd Drop. All rights reserved.</p>
        </div>
      </div>
    `,
  };
  await transporter.sendMail(mailOptions);
};

/**
 * Notify RENTER when a buyer's payment is confirmed → booking approved
 */
const sendRenterBookingConfirmedEmail = async ({
    to, renterName,
    buyerName, buyerPhone, buyerEmail,
    vehicleName, startDate, endDate, totalAmount, baseAmount,
    pickupAddress, bookingId,
}) => {
    const transporter = createTransporter();
    const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { dateStyle: 'long' });
    const dashboardUrl = `${process.env.CLIENT_URL}/renter/requests`;
    const mailOptions = {
        from: `"Pick nd Drop 🚗" <${process.env.EMAIL_FROM}>`,
        to,
        subject: `🎉 New Booking Confirmed! ${vehicleName} – Pick nd Drop`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;border-radius:12px;overflow:hidden;">
            <div style="background:linear-gradient(135deg,#0f172a,#1e3a5f);padding:32px;text-align:center;">
              <h1 style="color:#22c55e;margin:0;font-size:26px;">Pick nd Drop</h1>
              <p style="color:#94a3b8;margin:8px 0 0;font-size:13px;">Vehicle Rental Platform</p>
            </div>
            <div style="padding:32px;">
              <h2 style="color:#0f172a;margin-top:0;">🎉 New Booking Confirmed!</h2>
              <p style="color:#475569;">Hi <strong>${renterName}</strong>,</p>
              <p style="color:#475569;">Great news! A buyer has completed payment and confirmed a booking for your vehicle. Please arrange the handover.</p>

              <div style="background:#fff;border-radius:10px;padding:20px;margin:20px 0;border-left:4px solid #22c55e;">
                <h3 style="color:#0f172a;margin-top:0;">📋 Booking Details</h3>
                <table style="width:100%;border-collapse:collapse;">
                  <tr><td style="color:#64748b;padding:7px 0;">Booking ID</td><td style="font-weight:600;color:#0f172a;">#${bookingId}</td></tr>
                  <tr><td style="color:#64748b;padding:7px 0;">Vehicle</td><td style="font-weight:600;color:#0f172a;">${vehicleName}</td></tr>
                  <tr><td style="color:#64748b;padding:7px 0;">Pickup Date</td><td style="font-weight:600;color:#0f172a;">${fmt(startDate)}</td></tr>
                  <tr><td style="color:#64748b;padding:7px 0;">Return Date</td><td style="font-weight:600;color:#0f172a;">${fmt(endDate)}</td></tr>
                  <tr><td style="color:#64748b;padding:7px 0;">Pickup Location</td><td style="font-weight:600;color:#0f172a;">${pickupAddress || 'As listed'}</td></tr>
                  <tr><td style="color:#64748b;padding:7px 0;">Your Earnings</td><td style="font-weight:700;color:#22c55e;font-size:18px;">₹${baseAmount}</td></tr>
                  <tr><td style="color:#64748b;padding:7px 0;">Total Paid</td><td style="font-weight:600;color:#0f172a;">₹${totalAmount} (incl. platform fee)</td></tr>
                </table>
              </div>

              <div style="background:#eff6ff;border-radius:10px;padding:20px;margin:20px 0;border-left:4px solid #3b82f6;">
                <h3 style="color:#1e40af;margin-top:0;">👤 Buyer Details</h3>
                <table style="width:100%;border-collapse:collapse;">
                  <tr><td style="color:#64748b;padding:7px 0;">Name</td><td style="font-weight:600;color:#0f172a;">${buyerName}</td></tr>
                  <tr><td style="color:#64748b;padding:7px 0;">Phone</td><td style="font-weight:600;color:#0f172a;"><a href="tel:${buyerPhone}" style="color:#3b82f6;">${buyerPhone || '—'}</a></td></tr>
                  <tr><td style="color:#64748b;padding:7px 0;">Email</td><td style="font-weight:600;color:#0f172a;"><a href="mailto:${buyerEmail}" style="color:#3b82f6;">${buyerEmail}</a></td></tr>
                </table>
              </div>

              <div style="background:#fefce8;border-radius:10px;padding:16px;margin:20px 0;border-left:4px solid #eab308;">
                <p style="color:#92400e;margin:0;font-size:14px;"><strong>⚠️ Action Required:</strong> Please ensure your vehicle is ready and available at the pickup location on <strong>${fmt(startDate)}</strong>. Contact the buyer to confirm pickup time.</p>
              </div>

              <div style="text-align:center;margin:28px 0;">
                <a href="${dashboardUrl}" style="display:inline-block;background:#22c55e;color:white;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px;">View Booking Dashboard →</a>
              </div>
            </div>
            <div style="background:#0f172a;padding:20px;text-align:center;">
              <p style="color:#64748b;margin:0;font-size:13px;">© 2024 Pick nd Drop. All rights reserved.</p>
            </div>
          </div>`,
    };
    await transporter.sendMail(mailOptions);
};

/**
 * Notify RENTER when a buyer cancels an approved booking
 */
const sendRenterCancellationEmail = async ({
    to, renterName,
    buyerName, vehicleName, startDate, endDate, reason, bookingId,
}) => {
    const transporter = createTransporter();
    const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { dateStyle: 'long' });
    const mailOptions = {
        from: `"Pick nd Drop 🚗" <${process.env.EMAIL_FROM}>`,
        to,
        subject: `🚫 Booking Cancelled – ${vehicleName} – Pick nd Drop`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;border-radius:12px;overflow:hidden;">
            <div style="background:linear-gradient(135deg,#0f172a,#1e3a5f);padding:32px;text-align:center;">
              <h1 style="color:#22c55e;margin:0;font-size:26px;">Pick nd Drop</h1>
            </div>
            <div style="padding:32px;">
              <h2 style="color:#ef4444;margin-top:0;">🚫 Booking Cancelled</h2>
              <p style="color:#475569;">Hi <strong>${renterName}</strong>,</p>
              <p style="color:#475569;">Unfortunately, <strong>${buyerName}</strong> has cancelled their booking for your vehicle. Your dates are now available again.</p>
              <div style="background:#fff;border-radius:10px;padding:20px;margin:20px 0;border-left:4px solid #ef4444;">
                <table style="width:100%;border-collapse:collapse;">
                  <tr><td style="color:#64748b;padding:7px 0;">Booking ID</td><td style="font-weight:600;color:#0f172a;">#${bookingId}</td></tr>
                  <tr><td style="color:#64748b;padding:7px 0;">Vehicle</td><td style="font-weight:600;color:#0f172a;">${vehicleName}</td></tr>
                  <tr><td style="color:#64748b;padding:7px 0;">Was Scheduled</td><td style="font-weight:600;color:#0f172a;">${fmt(startDate)} → ${fmt(endDate)}</td></tr>
                  ${reason ? `<tr><td style="color:#64748b;padding:7px 0;">Reason</td><td style="color:#0f172a;">${reason}</td></tr>` : ''}
                </table>
              </div>
              <p style="color:#475569;font-size:14px;">These dates are now free on your vehicle. New bookings can be made for this period.</p>
            </div>
            <div style="background:#0f172a;padding:20px;text-align:center;">
              <p style="color:#64748b;margin:0;font-size:13px;">© 2024 Pick nd Drop. All rights reserved.</p>
            </div>
          </div>`,
    };
    await transporter.sendMail(mailOptions);
};

/**
 * Notify RENTER when the buyer marks the trip as finished and requests return confirmation
 */
const sendReturnRequestEmail = async ({ to, renterName, buyerName, vehicleName, bookingId, requestedAt, message }) => {
    const transporter = createTransporter();
    const dashboardUrl = `${process.env.CLIENT_URL}/renter/bookings`;
    const mailOptions = {
        from: `"Pick nd Drop 🚗" <${process.env.EMAIL_FROM}>`,
        to,
        subject: `🚗 Return Requested – ${vehicleName} – Pick nd Drop`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;border-radius:12px;overflow:hidden;">
            <div style="background:linear-gradient(135deg,#0f172a,#1e3a5f);padding:32px;text-align:center;">
              <h1 style="color:#22c55e;margin:0;font-size:26px;">Pick nd Drop</h1>
            </div>
            <div style="padding:32px;">
              <h2 style="color:#0f172a;margin-top:0;">🚗 Buyer marked the ride as finished</h2>
              <p style="color:#475569;">Hi <strong>${renterName || 'Owner'}</strong>,</p>
              <p style="color:#475569;">${buyerName || 'The buyer'} has marked booking <strong>#${bookingId}</strong> for <strong>${vehicleName}</strong> as finished and is waiting for your confirmation after the handover.</p>
              <div style="background:#fff;border-radius:10px;padding:18px;margin:20px 0;border-left:4px solid #3b82f6;">
                <table style="width:100%;border-collapse:collapse;">
                  <tr><td style="color:#64748b;padding:7px 0;">Booking ID</td><td style="font-weight:600;color:#0f172a;">#${bookingId}</td></tr>
                  <tr><td style="color:#64748b;padding:7px 0;">Vehicle</td><td style="font-weight:600;color:#0f172a;">${vehicleName}</td></tr>
                  <tr><td style="color:#64748b;padding:7px 0;">Requested At</td><td style="font-weight:600;color:#0f172a;">${requestedAt ? new Date(requestedAt).toLocaleString('en-IN') : 'Now'}</td></tr>
                  ${message ? `<tr><td style="color:#64748b;padding:7px 0;">Note</td><td style="color:#0f172a;">${message}</td></tr>` : ''}
                </table>
              </div>
              <p style="color:#475569;font-size:14px;">Please inspect the vehicle, confirm handover, and then mark the booking as completed from your dashboard.</p>
              <div style="text-align:center;margin:28px 0 6px;">
                <a href="${dashboardUrl}" style="display:inline-block;background:#3b82f6;color:white;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px;">Open Booking Requests →</a>
              </div>
            </div>
            <div style="background:#0f172a;padding:20px;text-align:center;">
              <p style="color:#64748b;margin:0;font-size:13px;">© 2024 Pick nd Drop. All rights reserved.</p>
            </div>
          </div>`,
    };
    await transporter.sendMail(mailOptions);
};

/**
 * Notify BUYER when renter marks booking as completed (vehicle returned)
 */
const sendBookingCompletedEmail = async ({ to, name, vehicleName, startDate, endDate, totalAmount, bookingId, returnedAt, lateFineAmount }) => {
    const transporter = createTransporter();
    const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { dateStyle: 'long' });
    const dashboardUrl = `${process.env.CLIENT_URL}/buyer/bookings`;
    const wasLate = lateFineAmount > 0;
    const mailOptions = {
        from: `"Pick nd Drop 🚗" <${process.env.EMAIL_FROM}>`,
        to,
        subject: `🏁 Trip Completed – ${vehicleName} – Pick nd Drop`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;border-radius:12px;overflow:hidden;">
            <div style="background:linear-gradient(135deg,#0F172A,#1e293b);padding:32px;text-align:center;">
              <h1 style="color:#22C55E;margin:0;font-size:28px;">Pick nd Drop</h1>
              <p style="color:#94a3b8;margin:8px 0 0;">Vehicle Rental Platform</p>
            </div>
            <div style="padding:32px;">
              <h2 style="color:#3b82f6;margin-top:0;">🏁 Your trip is complete!</h2>
              <p style="color:#475569;">Hi <strong>${name}</strong>, the vehicle has been returned and your booking is now officially closed. Thank you for riding with Pick nd Drop!</p>
              <div style="background:white;border-radius:8px;padding:20px;margin:20px 0;border-left:4px solid #3b82f6;">
                <h3 style="color:#0f172a;margin-top:0;">📋 Trip Summary</h3>
                <table style="width:100%;border-collapse:collapse;">
                  <tr><td style="color:#64748b;padding:8px 0;">Booking ID</td><td style="color:#0F172A;font-weight:600;">#${bookingId}</td></tr>
                  <tr><td style="color:#64748b;padding:8px 0;">Vehicle</td><td style="color:#0F172A;font-weight:600;">${vehicleName}</td></tr>
                  <tr><td style="color:#64748b;padding:8px 0;">Pickup Date</td><td style="color:#0F172A;font-weight:600;">${fmt(startDate)}</td></tr>
                  <tr><td style="color:#64748b;padding:8px 0;">Return Date</td><td style="color:#0F172A;font-weight:600;">${fmt(endDate)}</td></tr>
                  ${returnedAt ? `<tr><td style="color:#64748b;padding:8px 0;">Returned At</td><td style="color:#0F172A;font-weight:600;">${new Date(returnedAt).toLocaleString('en-IN')}</td></tr>` : ''}
                  <tr><td style="color:#64748b;padding:8px 0;">Rental Amount</td><td style="color:#22C55E;font-weight:700;font-size:16px;">₹${totalAmount}</td></tr>
                  ${wasLate ? `<tr><td style="color:#64748b;padding:8px 0;">Late Return Fine</td><td style="color:#ef4444;font-weight:700;font-size:16px;">₹${lateFineAmount}</td></tr>` : ''}
                </table>
              </div>
              ${wasLate ? `
              <div style="background:#fef2f2;border-radius:8px;padding:16px;margin:16px 0;border-left:4px solid #ef4444;">
                <p style="color:#991b1b;margin:0;font-size:13px;"><strong>⚠️ Late Return Fine:</strong> ₹${lateFineAmount} was charged because the vehicle was returned after the agreed end date. Please settle this with the vehicle owner.</p>
              </div>` : ''}
              <div style="background:#f0fdf4;border-radius:8px;padding:16px;margin:16px 0;border-left:4px solid #22c55e;">
                <p style="color:#166534;margin:0;font-size:13px;"><strong>⭐ Enjoyed your ride?</strong> Leave a review from your dashboard to help other renters and reward great vehicle owners!</p>
              </div>
              <div style="text-align:center;margin:24px 0;">
                <a href="${dashboardUrl}" style="display:inline-block;background:#3b82f6;color:white;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px;">View My Bookings →</a>
              </div>
            </div>
            <div style="background:#0F172A;padding:20px;text-align:center;">
              <p style="color:#64748b;margin:0;font-size:14px;">© 2024 Pick nd Drop. All rights reserved.</p>
            </div>
          </div>`,
    };
    await transporter.sendMail(mailOptions);
};

/**
 * Notify buyer/renter when booking is overdue and escalated
 */
const sendOverdueEscalationEmail = async ({ to, recipientName, recipientRole, vehicleName, bookingId, scheduledReturnDate, overdueHours, level }) => {
    const transporter = createTransporter();
    const fmt = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' });
    const dashboardUrl = `${process.env.CLIENT_URL}/${recipientRole === 'renter' ? 'renter/bookings' : 'buyer/bookings'}`;
    const levelText = {
        1: 'Reminder',
        2: 'Urgent Notice',
        3: 'Critical Escalation',
    }[level] || 'Overdue Alert';

    const mailOptions = {
        from: `"Pick nd Drop 🚗" <${process.env.EMAIL_FROM}>`,
        to,
        subject: `⏰ ${levelText}: Booking #${bookingId} is overdue`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;border-radius:12px;overflow:hidden;">
            <div style="background:linear-gradient(135deg,#7f1d1d,#991b1b);padding:28px;text-align:center;">
              <h1 style="color:#fff;margin:0;font-size:24px;">Pick nd Drop</h1>
              <p style="color:#fecaca;margin:8px 0 0;">${levelText}</p>
            </div>
            <div style="padding:28px;">
              <h2 style="color:#991b1b;margin-top:0;">Booking is overdue</h2>
              <p style="color:#475569;">Hi <strong>${recipientName}</strong>, booking <strong>#${bookingId}</strong> for <strong>${vehicleName}</strong> is overdue by approximately <strong>${overdueHours} hour(s)</strong>.</p>
              <div style="background:#fff;border-radius:10px;padding:16px;margin:16px 0;border-left:4px solid #ef4444;">
                <p style="margin:0;color:#334155;"><strong>Scheduled return:</strong> ${fmt(scheduledReturnDate)}</p>
                <p style="margin:8px 0 0;color:#334155;"><strong>Escalation level:</strong> ${level}</p>
              </div>
              <p style="color:#475569;">Please contact the other party immediately and resolve handover to avoid additional penalties and support escalation.</p>
              <div style="text-align:center;margin:22px 0 6px;">
                <a href="${dashboardUrl}" style="display:inline-block;background:#dc2626;color:#fff;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:700;">Open Dashboard →</a>
              </div>
            </div>
          </div>`,
    };
    await transporter.sendMail(mailOptions);
};

/**
 * Receipt for extension top-up payment
 */
const sendExtensionTopupReceiptEmail = async ({ to, name, vehicleName, bookingId, oldEndDate, newEndDate, additionalAmount, paidAt, role }) => {
    const transporter = createTransporter();
    const fmt = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' });
    const dashboardUrl = `${process.env.CLIENT_URL}/${role === 'renter' ? 'renter/bookings' : 'buyer/bookings'}`;
    const mailOptions = {
        from: `"Pick nd Drop 🚗" <${process.env.EMAIL_FROM}>`,
        to,
        subject: `💳 Extension Payment Receipt – Booking #${bookingId}`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;border-radius:12px;overflow:hidden;">
            <div style="background:linear-gradient(135deg,#0f172a,#1e3a8a);padding:28px;text-align:center;">
              <h1 style="color:#fff;margin:0;font-size:24px;">Pick nd Drop</h1>
              <p style="color:#bfdbfe;margin:8px 0 0;">Extension Payment Received</p>
            </div>
            <div style="padding:28px;">
              <h2 style="color:#0f172a;margin-top:0;">Payment receipt</h2>
              <p style="color:#475569;">Hi <strong>${name}</strong>, extension top-up payment for booking <strong>#${bookingId}</strong> (${vehicleName}) was successful.</p>
              <div style="background:#fff;border-radius:10px;padding:16px;margin:16px 0;border-left:4px solid #22c55e;">
                <p style="margin:0;color:#334155;"><strong>Old return:</strong> ${fmt(oldEndDate)}</p>
                <p style="margin:8px 0 0;color:#334155;"><strong>New return:</strong> ${fmt(newEndDate)}</p>
                <p style="margin:8px 0 0;color:#166534;"><strong>Top-up paid:</strong> ₹${additionalAmount}</p>
                <p style="margin:8px 0 0;color:#334155;"><strong>Paid at:</strong> ${fmt(paidAt)}</p>
              </div>
              <div style="text-align:center;margin-top:22px;">
                <a href="${dashboardUrl}" style="display:inline-block;background:#2563eb;color:#fff;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:700;">View Booking →</a>
              </div>
            </div>
          </div>`,
    };
    await transporter.sendMail(mailOptions);
};

module.exports = {
    sendBookingConfirmationEmail,
    sendBookingStatusEmail,
    sendWelcomeEmail,
    sendPasswordResetEmail,
    sendRenterBookingConfirmedEmail,
    sendRenterCancellationEmail,
    sendReturnRequestEmail,
    sendBookingCompletedEmail,
    sendOverdueEscalationEmail,
    sendExtensionTopupReceiptEmail,
};
