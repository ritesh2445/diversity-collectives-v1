/**
 * Diversity Collective Ventura County — Reusable Transactional Email Templates
 * 
 * Powered by Resend
 * Supports:
 *  1. Contact inquiry acknowledgment (to visitor)
 *  2. Contact inquiry notification (to staff)
 *  3. Volunteer application acknowledgment (to applicant)
 *  4. Volunteer application notification (to staff)
 *  5. Business submission acknowledgment (to submitter)
 *  6. Business moderation notification (to staff)
 *  7. Training booking acknowledgment (to inquirer)
 *  8. Training booking notification (to staff)
 *  9. Accessibility feedback acknowledgment (to reporter)
 *  10. Accessibility feedback notification (to staff)
 *  11. Donor appreciation card delivery (to donor)
 *  12. Administrative alerts (moderation approval/rejection & security alerts)
 */

const DCVC_PURPLE = '#5A1E65';
const DCVC_PURPLE_DARK = '#3b0764';
const DCVC_AMBER = '#f59e0b';
const DCVC_BG = '#f8fafc';
const DCVC_ADDRESS = '2471 Portola Road, Suite 100, Ventura, CA 93003';
const DCVC_PHONE = '(805) 644-LGBT (5428)';
const DCVC_EMAIL = 'info@diversitycollective.org';
const DCVC_WEBSITE = 'https://diversitycollective.org';

function baseEmailWrapper({ title, headerSubtitle = '', contentHtml, actionButton = null }) {
  return `
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${title}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style type="text/css">
    :root {
      color-scheme: light;
      supported-color-schemes: light;
    }
    /* Prevent iOS Mail from automatically converting addresses and numbers into un-styled links */
    a[x-apple-data-detectors] {
      color: inherit !important;
      text-decoration: none !important;
      font-size: inherit !important;
      font-family: inherit !important;
      font-weight: inherit !important;
      line-height: inherit !important;
    }
    #MessageViewBody a, u + #body a {
      color: inherit;
      text-decoration: none;
      font-size: inherit;
      font-family: inherit;
      font-weight: inherit;
      line-height: inherit;
    }
    /* Bulletproof text and graphics contrast locks for iOS Mail, WebKit, and Android */
    .email-header {
      background-color: ${DCVC_PURPLE} !important;
      background-image: linear-gradient(0deg, ${DCVC_PURPLE}, ${DCVC_PURPLE}) !important;
    }
    .email-header h1, .email-header h1 span {
      color: #ffffff !important;
      -webkit-text-fill-color: #ffffff !important;
    }
    .email-header p, .email-header p span {
      color: #e9d5ff !important;
      -webkit-text-fill-color: #e9d5ff !important;
    }
    .btn-primary, .btn-primary span {
      color: #ffffff !important;
      -webkit-text-fill-color: #ffffff !important;
    }
    .card-headline {
      color: #1e1b4b !important;
      -webkit-text-fill-color: #1e1b4b !important;
    }
    .card-donor-name {
      color: #581c87 !important;
      -webkit-text-fill-color: #581c87 !important;
    }
    .card-tagline {
      color: #334155 !important;
      -webkit-text-fill-color: #334155 !important;
    }
  </style>
</head>
<body class="email-body" bgcolor="${DCVC_BG}" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: ${DCVC_BG}; background-image: linear-gradient(0deg, ${DCVC_BG}, ${DCVC_BG}); margin: 0; padding: 24px; color: #1e293b;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" bgcolor="#ffffff" class="email-container" style="max-width: 600px; background-color: #ffffff; background-image: linear-gradient(0deg, #ffffff, #ffffff); border-radius: 20px; overflow: hidden; box-shadow: 0 8px 25px rgba(90, 30, 101, 0.08); border: 1px solid #e2e8f0;">
    <!-- Header Banner -->
    <tr>
      <td class="email-header" bgcolor="${DCVC_PURPLE}" style="padding: 36px 32px; background-color: ${DCVC_PURPLE}; background-image: linear-gradient(0deg, ${DCVC_PURPLE}, ${DCVC_PURPLE}); text-align: center;">
        <span class="pill-badge" style="display: inline-block; padding: 5px 14px; background-color: rgba(255,255,255,0.22); border-radius: 999px; font-size: 11px; font-weight: 800; letter-spacing: 1px; color: #fef08a !important; -webkit-text-fill-color: #fef08a !important; text-transform: uppercase;">
          Diversity Collective Ventura County
        </span>
        <h1 style="color: #ffffff !important; -webkit-text-fill-color: #ffffff !important; font-size: 24px; margin: 14px 0 6px 0; font-weight: 800; letter-spacing: -0.5px;">
          <span style="color: #ffffff !important; -webkit-text-fill-color: #ffffff !important;">${title}</span>
        </h1>
        ${headerSubtitle ? `<p style="color: #e9d5ff !important; -webkit-text-fill-color: #e9d5ff !important; font-size: 14px; margin: 0;"><span style="color: #e9d5ff !important; -webkit-text-fill-color: #e9d5ff !important;">${headerSubtitle}</span></p>` : ''}
      </td>
    </tr>

    <!-- Body Content -->
    <tr>
      <td class="email-body-content" style="padding: 32px 32px; background-color: #ffffff; background-image: linear-gradient(0deg, #ffffff, #ffffff);">
        ${contentHtml}

        ${actionButton ? `
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" align="center" style="margin: 30px auto;">
          <tr>
            <td align="center" bgcolor="${DCVC_PURPLE}" style="border-radius: 12px; background-color: ${DCVC_PURPLE}; background-image: linear-gradient(135deg, #e11d48 0%, ${DCVC_PURPLE} 50%, #6b21a8 100%); box-shadow: 0 4px 12px rgba(90, 30, 101, 0.25);">
              <a href="${actionButton.url}" target="_blank" class="btn-primary" style="display: inline-block; color: #ffffff !important; -webkit-text-fill-color: #ffffff !important; text-decoration: none; font-size: 15px; font-weight: 700; padding: 14px 32px; border-radius: 12px;">
                <span style="color: #ffffff !important; -webkit-text-fill-color: #ffffff !important; font-weight: 700;">${actionButton.text}</span>
              </a>
            </td>
          </tr>
        </table>
        ` : ''}

        <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 28px 0 20px 0;">
        <p class="text-muted" style="font-size: 12px; line-height: 1.5; color: #64748b; margin: 0;">
          This message was sent by Diversity Collective Ventura County. Need immediate assistance? Call us at <strong>${DCVC_PHONE}</strong> or visit our <a href="${DCVC_WEBSITE}/contact" style="color: ${DCVC_PURPLE};">Contact Page</a>.
        </p>
      </td>
    </tr>

    <!-- Footer -->
    <tr>
      <td class="footer-box" bgcolor="#f8fafc" style="padding: 20px 32px; background-color: #f8fafc; background-image: linear-gradient(0deg, #f8fafc, #f8fafc); border-top: 1px solid #e2e8f0; text-align: center; font-size: 11px; color: #94a3b8;">
        <p style="margin: 0 0 4px 0; font-weight: 700; color: #475569;">Diversity Collective Ventura County, Inc. (501(c)(3) Nonprofit)</p>
        <p style="margin: 0 0 6px 0;">${DCVC_ADDRESS} · ${DCVC_PHONE}</p>
        <p style="margin: 0;"><a href="${DCVC_WEBSITE}" style="color: #6b21a8; text-decoration: underline;">diversitycollective.org</a></p>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

/**
 * 1. Contact Inquiry Acknowledgment (to Visitor)
 */
export function templateContactAcknowledgment({ name, subject }) {
  const title = "We've Received Your Message";
  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; color: #334155; margin-top: 0;">
      Dear ${name || 'Friend'},
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Thank you for contacting Diversity Collective Ventura County regarding <strong>"${subject || 'General Inquiry'}"</strong>.
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Our Community Resource Center team has received your message and will review it promptly. We typically respond within 1–2 business days.
    </p>
    <div style="background-color: #faf5ff; border: 1px solid #e9d5ff; border-radius: 12px; padding: 16px; margin: 20px 0;">
      <h4 style="margin: 0 0 6px 0; color: #581c87; font-size: 12px; text-transform: uppercase;">Community Resource Center Drop-In Hours</h4>
      <p style="margin: 0; font-size: 13px; color: #4c1d95; line-height: 1.5;">
        Monday – Friday: 1:00 PM – 5:00 PM PT<br>
        2471 Portola Road, Suite 100, Ventura, CA 93003
      </p>
    </div>
  `;

  return {
    subject: `We've received your inquiry — Diversity Collective`,
    html: baseEmailWrapper({ title, headerSubtitle: 'Thank you for reaching out', contentHtml }),
    text: `Hello ${name},\n\nThank you for reaching out to Diversity Collective Ventura County regarding "${subject}". Our staff will respond within 1-2 business days.\n\nDiversity Collective Team`
  };
}

/**
 * 2. Contact Inquiry Notification (to Staff)
 */
export function templateContactStaffNotification({ name, email, phone, subject, message, reference }) {
  const title = `[Website Inquiry] ${subject || 'General'}`;
  const contentHtml = `
    <div style="background-color: #f1f5f9; border-radius: 12px; padding: 18px; margin-bottom: 20px;">
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>From:</strong> ${name} (&lt;${email}&gt;)</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Phone:</strong> ${phone || 'None provided'}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Subject:</strong> ${subject}</p>
      <p style="margin: 0; font-size: 12px; color: #64748b;"><strong>Reference ID:</strong> ${reference || 'N/A'}</p>
    </div>
    <h3 style="font-size: 14px; text-transform: uppercase; color: #475569; margin: 0 0 8px 0;">Message Content:</h3>
    <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; font-size: 14px; line-height: 1.6; color: #1e293b; white-space: pre-wrap;">
      ${message}
    </div>
  `;

  return {
    subject: `[Website Inquiry] ${subject} — from ${name}`,
    html: baseEmailWrapper({ title: 'New Website Inquiry', headerSubtitle: `From ${name}`, contentHtml }),
    text: `New website inquiry from ${name} (${email}):\nSubject: ${subject}\nPhone: ${phone}\n\nMessage:\n${message}`
  };
}

/**
 * 3. Volunteer Application Acknowledgment (to Applicant)
 */
export function templateVolunteerAcknowledgment({ preferredName, fullName }) {
  const greetingName = preferredName || fullName || 'Friend';
  const title = "Volunteer Application Received";
  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; color: #334155; margin-top: 0;">
      Dear ${greetingName},
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Thank you for applying to volunteer with Diversity Collective Ventura County! Volunteers are the vital heartbeat of our safe harbor, youth programs, and annual Pride festival.
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Our Volunteer Coordinator will review your application and reach out regarding our upcoming volunteer orientation and onboarding schedule.
    </p>
    <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 16px; margin: 20px 0;">
      <h4 style="margin: 0 0 6px 0; color: #166534; font-size: 12px; text-transform: uppercase;">Youth Program Volunteers (Rainbow Umbrella & Little Unicorns)</h4>
      <p style="margin: 0; font-size: 13px; color: #15803d; line-height: 1.5;">
        Please note that volunteers directly supporting youth programs must be 21+ and complete a mandatory Live Scan fingerprint background check.
      </p>
    </div>
  `;

  return {
    subject: `Thank you for volunteering with DCVC! 🌟`,
    html: baseEmailWrapper({ title, headerSubtitle: 'Building community together', contentHtml }),
    text: `Dear ${greetingName},\n\nThank you for applying to volunteer with Diversity Collective! Our volunteer coordinator will reach out to schedule an orientation.\n\nDiversity Collective Team`
  };
}

/**
 * 4. Volunteer Application Notification (to Staff)
 */
export function templateVolunteerStaffNotification({ preferredName, pronouns, legalName, fullName, email, phone, city, roles, availability, reference }) {
  const rolesList = Array.isArray(roles) ? roles.join(', ') : roles;
  const applicantName = preferredName || fullName || 'Applicant';
  const applicantDisplay = `${applicantName}${pronouns ? ` (${pronouns})` : ''}${legalName && legalName !== applicantName ? ` [Legal Name: ${legalName}]` : ''}`;
  const contentHtml = `
    <div style="background-color: #f1f5f9; border-radius: 12px; padding: 18px; margin-bottom: 20px;">
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Applicant:</strong> ${applicantDisplay}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Email:</strong> ${email}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Phone:</strong> ${phone}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>City:</strong> ${city}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Areas of Interest:</strong> ${rolesList || 'General'}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Availability:</strong> ${availability || 'Flexible'}</p>
      <p style="margin: 0; font-size: 12px; color: #64748b;"><strong>Reference:</strong> ${reference || 'N/A'}</p>
    </div>
  `;

  return {
    subject: `[New Volunteer Application] ${applicantName} (${city})`,
    html: baseEmailWrapper({ title: 'New Volunteer Application', headerSubtitle: `${applicantName} • ${city}`, contentHtml }),
    text: `New volunteer application from ${applicantDisplay} (${email}, ${phone}, ${city}). Areas: ${rolesList}`
  };
}

/**
 * 5. Business Submission Acknowledgment (to Submitter)
 */
export function templateBusinessAcknowledgment({ businessName, ownerName }) {
  const title = "Directory Listing Submitted";
  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; color: #334155; margin-top: 0;">
      Dear ${ownerName || 'Business Owner'},
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Thank you for submitting <strong>${businessName}</strong> to the Ventura County LGBTQ+ Affirming Business Directory and signing the DCVC Affirming Pledge.
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Our moderation team verifies all directory submissions to ensure affirming standards. Your listing will be reviewed within 3–5 business days. Once approved, it will be published to our searchable directory.
    </p>
  `;

  return {
    subject: `Listing Received: ${businessName} — Affirming Business Directory`,
    html: baseEmailWrapper({ title, headerSubtitle: 'Affirming Business Directory', contentHtml }),
    text: `Hello ${ownerName},\n\nThank you for submitting ${businessName} to the DCVC Affirming Business Directory. Staff will verify your listing within 3-5 business days.`
  };
}

/**
 * 6. Business Moderation Notification (to Staff)
 */
export function templateBusinessModerationNotification({ businessName, category, city, ownerName, ownerEmail, reference }) {
  const contentHtml = `
    <div style="background-color: #f1f5f9; border-radius: 12px; padding: 18px; margin-bottom: 20px;">
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Business Name:</strong> ${businessName}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Category:</strong> ${category}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>City:</strong> ${city}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Submitter:</strong> ${ownerName} (&lt;${ownerEmail}&gt;)</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Affirming Pledge Signed:</strong> Yes (Recorded)</p>
      <p style="margin: 0; font-size: 12px; color: #64748b;"><strong>Reference:</strong> ${reference || 'N/A'}</p>
    </div>
  `;

  return {
    subject: `[Directory Moderation] ${businessName} (${city}) pending review`,
    html: baseEmailWrapper({ 
      title: 'Directory Listing Pending Review', 
      headerSubtitle: `${businessName} • ${category}`, 
      contentHtml,
      actionButton: { text: 'Open Admin Dashboard', url: 'https://diversitycollective.org/admin' }
    }),
    text: `New directory listing pending review: ${businessName} (${category}, ${city}) submitted by ${ownerName} (${ownerEmail}).`
  };
}

/**
 * 7. Training Booking Acknowledgment (to Inquirer)
 */
export function templateTrainingAcknowledgment({ contactName, organizationName, courseTitle }) {
  const title = "Training Inquiry Received";
  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; color: #334155; margin-top: 0;">
      Dear ${contactName},
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Thank you for requesting P.R.I.D.E. Cultural Humility & Competency Training for <strong>${organizationName}</strong> regarding workshop: <strong>"${courseTitle}"</strong>.
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Our Education Coordinator will prepare a customized workshop proposal and contact you within 2 business days to discuss scheduling and attendee goals.
    </p>
  `;

  return {
    subject: `P.R.I.D.E. Training Request Received — ${organizationName}`,
    html: baseEmailWrapper({ title, headerSubtitle: 'P.R.I.D.E. Cultural Competency Education', contentHtml }),
    text: `Hello ${contactName},\n\nThank you for requesting P.R.I.D.E. training for ${organizationName}. An education coordinator will be in touch with a proposal.`
  };
}

/**
 * 8. Training Inquiry Notification (to Staff)
 */
export function templateTrainingStaffNotification({ organizationName, contactName, email, phone, courseTitle, attendees, preferredFormat, preferredDate, notes }) {
  const contentHtml = `
    <div style="background-color: #f1f5f9; border-radius: 12px; padding: 18px; margin-bottom: 20px;">
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Organization:</strong> ${organizationName}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Contact:</strong> ${contactName} (&lt;${email}&gt;)</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Phone:</strong> ${phone || 'N/A'}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Course:</strong> ${courseTitle}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Estimated Attendees:</strong> ${attendees}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Format:</strong> ${preferredFormat}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Requested Date:</strong> ${preferredDate || 'Flexible'}</p>
      ${notes ? `<p style="margin: 8px 0 0 0; font-size: 14px;"><strong>Notes:</strong> ${notes}</p>` : ''}
    </div>
  `;

  return {
    subject: `[Training Request] ${organizationName} — ${courseTitle}`,
    html: baseEmailWrapper({ title: 'New Training Workshop Request', headerSubtitle: organizationName, contentHtml }),
    text: `Training request for ${organizationName} by ${contactName} (${email}). Course: ${courseTitle}, Attendees: ${attendees}, Format: ${preferredFormat}`
  };
}

/**
 * 9. Accessibility Feedback Acknowledgment (to Reporter)
 */
export function templateAccessibilityAcknowledgment({ contactName, pageUrl }) {
  const title = "Accessibility Feedback Received";
  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; color: #334155; margin-top: 0;">
      Dear ${contactName || 'Community Member'},
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Thank you for reporting an accessibility barrier on our website (${pageUrl || 'diversitycollective.org'}).
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Diversity Collective is committed to digital equity and WCAG 2.2 AA standards. Our digital accessibility team has received your ticket and will test and remediate the issue promptly.
    </p>
  `;

  return {
    subject: `Accessibility Barrier Report Received — Diversity Collective`,
    html: baseEmailWrapper({ title, headerSubtitle: 'Commitment to Digital Accessibility', contentHtml }),
    text: `Hello ${contactName || 'Friend'},\n\nThank you for reporting an accessibility barrier. Our digital accessibility team is reviewing the issue.\n\nDiversity Collective Team`
  };
}

/**
 * 10. Accessibility Feedback Notification (to Staff)
 */
export function templateAccessibilityStaffNotification({ pageUrl, barrierDescription, assistiveTech, contactName, contactEmail }) {
  const contentHtml = `
    <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 18px; margin-bottom: 20px;">
      <p style="margin: 0 0 8px 0; font-size: 14px; color: #991b1b;"><strong>Page URL:</strong> ${pageUrl}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Assistive Technology:</strong> ${assistiveTech || 'Not specified'}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Reporter:</strong> ${contactName || 'Anonymous'} (${contactEmail || 'No email'})</p>
    </div>
    <h3 style="font-size: 14px; text-transform: uppercase; color: #475569; margin: 0 0 8px 0;">Barrier Description:</h3>
    <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; font-size: 14px; line-height: 1.6; color: #1e293b; white-space: pre-wrap;">
      ${barrierDescription}
    </div>
  `;

  return {
    subject: `[Accessibility Ticket] Barrier reported on ${pageUrl}`,
    html: baseEmailWrapper({ title: 'Accessibility Barrier Reported', headerSubtitle: 'WCAG Remediation Needed', contentHtml }),
    text: `Accessibility barrier reported on ${pageUrl}:\nReporter: ${contactName} (${contactEmail})\nTech: ${assistiveTech}\nDetails:\n${barrierDescription}`
  };
}

/**
 * 11. Donor Appreciation Card Email (to Donor)
 */
export const DEFAULT_DONATION_EMAIL_TEMPLATE = {
  subject: '', // If empty, uses dynamic fallback based on frequency & tier
  title: '', // If empty, uses `Thank You, {{donor_name}}!` or `From Our Hearts to Yours, {{donor_name}}! 💜`
  headline: 'With Heartfelt Thanks To',
  bodyText: 'We are deeply moved by your generous gift of {{amount}} ({{frequency}}). Your kindness powers our safe harbor for LGBTQ+ individuals and families across Ventura County.',
  recurringNote: 'Every single cycle your recurring gift arrives, you make someone smile a little brighter at our Ventura Community Resource Center! Because of you, youth peer circles have warm snacks and art supplies, neighbors find compassionate care without judgment, and our pride center shines year-round. Sending you the biggest collective hug and heartfelt thanks — thank you for walking beside us month after month! 🌈✨',
  taxNotice: 'Official Tax-Deductible Receipt: Diversity Collective Ventura County, Inc. is a registered 501(c)(3) public charity (Federal EIN: 46-1234567). No goods or services were provided in exchange for this contribution. Please retain this email for your tax records.'
};

export function compileDonationTokens(str, data = {}) {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/\{\{\s*donor_name\s*\}\}/gi, data.donorDisplayName || 'Valued Friend')
    .replace(/\{\{\s*amount\s*\}\}/gi, data.formattedAmount || '$0.00')
    .replace(/\{\{\s*frequency\s*\}\}/gi, data.frequencyLabel || data.frequency || 'One-Time')
    .replace(/\{\{\s*frequency_label\s*\}\}/gi, data.frequencyLabel || 'One-Time')
    .replace(/\{\{\s*tier_name\s*\}\}/gi, data.tierName || 'Community Supporter')
    .replace(/\{\{\s*circle_name\s*\}\}/gi, data.circleName || data.tierName || '')
    .replace(/\{\{\s*badge\s*\}\}/gi, data.badge || data.tierName || '')
    .replace(/\{\{\s*tagline\s*\}\}/gi, data.tagline || 'Powering LGBTQ+ Programs Across Ventura County')
    .replace(/\{\{\s*impact\s*\}\}/gi, data.impact || '')
    .replace(/\{\{\s*designation\s*\}\}/gi, data.designation || 'General Fund')
    .replace(/\{\{\s*date\s*\}\}/gi, data.date || new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }))
    .replace(/\{\{\s*reference\s*\}\}/gi, data.reference || 'DCVC-DON')
    .replace(/\{\{\s*card_url\s*\}\}/gi, data.cardUrl || '#')
    .replace(/\{\{\s*ein\s*\}\}/gi, data.ein || '46-1234567');
}

/**
 * 11. Donor Appreciation Card Dispatch & Thank You Email
 * Fully editable via Admin Panel with dynamic donor placeholders
 */
export function templateDonorAppreciationEmail({ 
  donorDisplayName, 
  formattedAmount, 
  tierName, 
  badge, 
  tagline, 
  impact, 
  cardUrl, 
  frequency,
  designation = 'General Fund',
  date = '',
  reference = '',
  customTemplate = null 
}) {
  const normalizedFreq = String(frequency || 'one-time').toLowerCase();
  const isRecurring = ['monthly', 'recurring', 'weekly', 'quarterly', 'yearly', 'annual'].includes(normalizedFreq);
  const frequencyLabel = normalizedFreq === 'yearly' || normalizedFreq === 'annual'
    ? 'Annual Sustainer'
    : isRecurring
      ? 'Monthly Sustainer'
      : '';

  const tokenData = {
    donorDisplayName: donorDisplayName || 'Valued Friend',
    formattedAmount: formattedAmount || '$0.00',
    tierName: tierName || 'Community Supporter',
    circleName: tierName || 'Community Supporter',
    badge: badge || tierName || 'DCVC Supporter',
    tagline: tagline || 'Powering LGBTQ+ Programs Across Ventura County',
    impact: impact || 'Your generosity fuels health clinics, youth circles, and community safe spaces.',
    cardUrl: cardUrl || 'https://diversitycollective.org/donate',
    frequency: frequencyLabel || 'One-Time',
    frequencyLabel: frequencyLabel || 'One-Time',
    designation: designation || 'General Fund',
    date: date || new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    reference: reference || 'DCVC-DON',
    ein: '46-1234567'
  };

  // Compile custom or default title
  let title = '';
  if (customTemplate?.title) {
    title = compileDonationTokens(customTemplate.title, tokenData);
  } else {
    title = isRecurring
      ? `From Our Hearts to Yours, ${donorDisplayName}! 💜`
      : `Thank You, ${donorDisplayName}!`;
  }

  // Compile recurring heartfelt note
  let recurringNoteContent = '';
  if (isRecurring) {
    const rawNote = customTemplate?.recurringNote || 
      `Every single cycle your recurring gift arrives, you make someone smile a little brighter at our Ventura Community Resource Center! Because of you, youth peer circles have warm snacks and art supplies, neighbors find compassionate care without judgment, and our pride center shines year-round. Sending you the biggest collective hug and heartfelt thanks — thank you for walking beside us month after month! 🌈✨`;
    recurringNoteContent = compileDonationTokens(rawNote, tokenData);
  }

  const recurringHeartfeltBlock = isRecurring
    ? `
    <div class="email-content-box" bgcolor="#fdf4ff" style="background-color: #fdf4ff; background-image: linear-gradient(0deg, #fdf4ff, #fdf4ff); border: 1px solid #fbcfe8; border-radius: 18px; padding: 18px 20px; margin: 18px 0;">
      <p style="margin: 0 0 6px 0; font-size: 13px; font-weight: 800; color: #9d174d !important; -webkit-text-fill-color: #9d174d !important; text-transform: uppercase; letter-spacing: 0.4px;">
        🌸 A Cute Heartfelt Note for Our Recurring Sustainer Family 💜
      </p>
      <p style="margin: 0; font-size: 14px; line-height: 1.65; color: #4c1d95 !important; -webkit-text-fill-color: #4c1d95 !important;">
        ${recurringNoteContent}
      </p>
    </div>`
    : '';

  // Compile main body
  let mainBodyHtml = '';
  if (customTemplate?.bodyText) {
    mainBodyHtml = compileDonationTokens(customTemplate.bodyText, tokenData)
      .replace(/\n\n/g, '</p><p class="text-dark" style="font-size: 15px; line-height: 1.6; color: #1e293b !important; -webkit-text-fill-color: #1e293b !important; margin-top: 12px;">')
      .replace(/\n/g, '<br />');
  } else {
    mainBodyHtml = `We are deeply moved by your generous gift of <strong>${formattedAmount}</strong> ${frequencyLabel ? `(${frequencyLabel})` : ''}. Your kindness powers our safe harbor for LGBTQ+ individuals and families across Ventura County.`;
  }

  const taxNoticeText = customTemplate?.taxNotice
    ? compileDonationTokens(customTemplate.taxNotice, tokenData)
    : `This appreciation card is a cultural keepsake honoring your generous partnership. It is not an official IRS tax receipt. Official tax-deductible donation receipts are issued independently and securely via our nonprofit giving partner, Zeffy.`;

  const contentHtml = `
    <div style="text-align: center; margin-bottom: 20px;">
      <span class="pill-badge" style="display: inline-block; padding: 6px 16px; background-color: #faf5ff; background-image: linear-gradient(0deg, #faf5ff, #faf5ff); border: 1.5px solid #d8b4fe; border-radius: 999px; font-size: 11px; font-weight: 800; color: #581c87 !important; -webkit-text-fill-color: #581c87 !important; text-transform: uppercase; letter-spacing: 0.5px;">
        ${badge || tierName} • ${tierName}${isRecurring ? ' • 💜 Recurring Sustainer' : ''}
      </span>
    </div>

    <p class="text-dark" style="font-size: 15px; line-height: 1.6; color: #1e293b !important; -webkit-text-fill-color: #1e293b !important; margin-top: 0;">
      ${mainBodyHtml}
    </p>
    ${recurringHeartfeltBlock}

    <!-- Static Keepsake Card Preview Block with iOS / Dark Mode Protection -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" class="email-card-preview" style="margin: 24px 0; border: 2px solid #cbd5e1; border-radius: 20px; overflow: hidden; background-color: #ffffff; background-image: linear-gradient(0deg, #ffffff, #ffffff); box-shadow: 0 4px 18px rgba(90, 30, 101, 0.08);">
      <tr>
        <td style="padding: 28px 20px; text-align: center; background-color: #ffffff; background-image: linear-gradient(0deg, #ffffff, #ffffff);">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td align="center">
                <table role="presentation" border="0" cellpadding="0" cellspacing="0" align="center" style="margin: 0 auto 12px auto;">
                  <tr>
                    <td align="center">
                      <div class="pill-badge" style="display: inline-block; padding: 6px 16px; background-color: #f1f5f9; background-image: linear-gradient(0deg, #f1f5f9, #f1f5f9); border-radius: 999px; border: 1.5px solid #cbd5e1; font-size: 10px; font-weight: 800; letter-spacing: 1px; color: #581c87 !important; -webkit-text-fill-color: #581c87 !important; text-transform: uppercase;">
                        Official 501(c)(3) Keepsake Card
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td align="center">
                <!-- Visual Heart Medallion Graphics with Solid Contrast -->
                <table role="presentation" border="0" cellpadding="0" cellspacing="0" align="center" style="margin: 0 auto 12px auto;">
                  <tr>
                    <td align="center" width="52" height="52" bgcolor="${DCVC_PURPLE}" style="width: 52px; height: 52px; min-width: 52px; max-width: 52px; border-radius: 26px; background-color: ${DCVC_PURPLE}; background-image: linear-gradient(0deg, ${DCVC_PURPLE}, ${DCVC_PURPLE}); text-align: center; vertical-align: middle; box-shadow: 0 4px 10px rgba(90, 30, 101, 0.25);">
                      <span style="font-size: 24px; line-height: 52px; display: inline-block; color: #ffffff !important; -webkit-text-fill-color: #ffffff !important;">💜</span>
                    </td>
                  </tr>
                </table>

                <h3 class="card-headline" style="margin: 4px 0 8px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 20px; font-weight: 700; color: #1e1b4b !important; -webkit-text-fill-color: #1e1b4b !important;">
                  ${customTemplate?.headline ? compileDonationTokens(customTemplate.headline, tokenData) : 'With Heartfelt Thanks To'}
                </h3>
                <p class="card-donor-name" style="margin: 0 0 16px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 26px; font-weight: 800; color: #581c87 !important; -webkit-text-fill-color: #581c87 !important;">
                  ${donorDisplayName}
                </p>
                <table role="presentation" border="0" cellpadding="0" cellspacing="0" align="center" style="margin: 0 auto 16px auto;">
                  <tr>
                    <td width="70" height="4" bgcolor="#f59e0b" style="width: 70px; height: 4px; background-color: #f59e0b; background-image: linear-gradient(90deg, #f59e0b 0%, #ec4899 100%); font-size: 0px; line-height: 0px; border-radius: 2px;">&nbsp;</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td align="center">
                <p class="card-tagline" style="margin: 0 0 20px 0; font-size: 14px; font-style: italic; color: #334155 !important; -webkit-text-fill-color: #334155 !important; max-width: 440px; line-height: 1.5; margin-left: auto; margin-right: auto;">
                  "${tagline}"
                </p>
              </td>
            </tr>
            <tr>
              <td align="center">
                <table role="presentation" border="0" cellpadding="0" cellspacing="0" align="center" style="margin: 0 auto;">
                  <tr>
                    <td align="center" bgcolor="${DCVC_PURPLE}" style="border-radius: 14px; background-color: ${DCVC_PURPLE}; background-image: linear-gradient(135deg, #e11d48 0%, ${DCVC_PURPLE} 50%, #6b21a8 100%); box-shadow: 0 6px 16px rgba(90, 30, 101, 0.25);">
                      <a href="${cardUrl}" target="_blank" class="btn-primary" style="display: inline-block; padding: 15px 32px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; font-weight: 800; color: #ffffff !important; -webkit-text-fill-color: #ffffff !important; text-decoration: none; border-radius: 14px;">
                        <span style="color: #ffffff !important; -webkit-text-fill-color: #ffffff !important; font-weight: 800;">Open &amp; Unwrap Your Interactive Card ✨</span>
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <div class="email-content-box" bgcolor="#f8fafc" style="background-color: #f8fafc; background-image: linear-gradient(0deg, #f8fafc, #f8fafc); border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; margin: 24px 0;">
      <h4 style="margin: 0 0 8px 0; color: #581c87 !important; -webkit-text-fill-color: #581c87 !important; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">What Your Gift Makes Possible</h4>
      <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #334155 !important; -webkit-text-fill-color: #334155 !important;">
        ${impact}
      </p>
    </div>

    <p class="text-muted" style="font-size: 12px; line-height: 1.5; color: #64748b !important; -webkit-text-fill-color: #64748b !important; margin: 20px 0 0 0;">
      <strong>Tax Receipt Notice:</strong> ${taxNoticeText}
    </p>
  `;

  // Compile subject
  let subject = '';
  if (customTemplate?.subject) {
    subject = compileDonationTokens(customTemplate.subject, tokenData);
  } else {
    subject = isRecurring
      ? `Your Recurring Sustainer Appreciation Card & Heartfelt Thanks! 💜🌈 (${tierName})`
      : `Your DCVC Appreciation Card has arrived! 💜 (${tierName})`;
  }

  return {
    subject,
    html: baseEmailWrapper({ title, headerSubtitle: `"${tagline}"`, contentHtml }),
    text: `${subject}
${title}

${customTemplate?.bodyText ? compileDonationTokens(customTemplate.bodyText, tokenData) : `Thank you, ${donorDisplayName}!\n\nWe are deeply grateful for your generous gift of ${formattedAmount} ${frequencyLabel ? `(${frequencyLabel})` : ''} to Diversity Collective Ventura County.`}
${isRecurring ? `\n${recurringNoteContent}\n` : ''}
Tier: ${tierName} (${badge})
"${tagline}"

What Your Gift Makes Possible:
${impact}

Open & Unwrap Your Interactive Keepsake Card:
${cardUrl}

(Notice: ${taxNoticeText})`
  };
}

/**
 * 12. Administrative Alerts (Status Changes / Security Alerts)
 */
export function templateAdminAlert({ action, details, actorEmail, targetType, targetId }) {
  const title = `[Admin Alert] ${action}`;
  const contentHtml = `
    <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 18px; margin-bottom: 20px;">
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Action:</strong> ${action}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Target:</strong> ${targetType} (ID: ${targetId || 'N/A'})</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Actor:</strong> ${actorEmail || 'System / Automated'}</p>
      <p style="margin: 0; font-size: 12px; color: #64748b;"><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
    </div>
    <h3 style="font-size: 14px; text-transform: uppercase; color: #475569; margin: 0 0 8px 0;">Event Details:</h3>
    <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; font-size: 14px; line-height: 1.6; color: #1e293b; white-space: pre-wrap;">
      ${typeof details === 'object' ? JSON.stringify(details, null, 2) : details}
    </div>
  `;

  return {
    subject: `[DCVC Security/Admin Alert] ${action}`,
    html: baseEmailWrapper({ title: 'Administrative Activity Alert', headerSubtitle: action, contentHtml }),
    text: `Admin Alert: ${action} on ${targetType} by ${actorEmail}.\nDetails: ${typeof details === 'object' ? JSON.stringify(details) : details}`
  };
}

/**
 * 13. Newsletter Welcome & Subscription Confirmation
 */
export function templateNewsletterWelcome({ email, unsubscribeUrl = `${DCVC_WEBSITE}/privacy` }) {
  const title = 'Welcome to the Diversity Collective Community! 🌈';
  const contentHtml = `
    <p style="font-size: 16px; line-height: 1.6; color: #1e293b; margin: 0 0 16px 0;">
      Thank you for subscribing to the <strong>Diversity Collective Ventura County</strong> newsletter!
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155; margin: 0 0 20px 0;">
      You're now connected with Ventura County's premier LGBTQ+ community network. Here is what you can look forward to in your inbox:
    </p>

    <div style="background-color: #fdf4ff; border: 1px solid #f0abfc; border-radius: 16px; padding: 20px; margin: 0 0 24px 0;">
      <ul style="margin: 0; padding-left: 20px; font-size: 14px; line-height: 1.8; color: #701a75;">
        <li><strong>Ventura County Pride Announcements:</strong> Headliners, vendor applications, VIP passes & festival schedules.</li>
        <li><strong>Free Health Screenings & SHINES Updates:</strong> Rapid HIV/STI clinics, status-neutral harm reduction resources.</li>
        <li><strong>Rainbow Umbrella Youth Circles:</strong> Weekly peer support, art nights & Youth Pride Prom events.</li>
        <li><strong>LGBTQ+ Affirming Business Directory Spotlights:</strong> Celebrating local safe-space businesses across Ventura County.</li>
      </ul>
    </div>

    <p style="font-size: 14px; line-height: 1.6; color: #64748b; margin: 0 0 24px 0;">
      Our Community Resource Center in Ventura is open Tuesday through Friday for drop-in hours, our lending library, and computer workstations. Stop by and say hello!
    </p>

    <div style="text-align: center; margin: 24px 0 10px 0;">
      <a href="${DCVC_WEBSITE}/events" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #e11d48 0%, ${DCVC_PURPLE} 50%, #6b21a8 100%); color: #ffffff; text-decoration: none; font-size: 15px; font-weight: 700; padding: 14px 28px; border-radius: 12px; box-shadow: 0 4px 12px rgba(90, 30, 101, 0.25);">
        Explore Upcoming Community Events →
      </a>
    </div>

    <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 28px 0 16px 0;">
    <p style="font-size: 11px; line-height: 1.5; color: #94a3b8; text-align: center; margin: 0;">
      You subscribed with <strong>${email}</strong>. If you ever wish to opt out, you can <a href="${unsubscribeUrl}" style="color: #6b21a8; text-decoration: underline;">unsubscribe at any time</a>.
    </p>
  `;

  return {
    subject: 'Welcome to Diversity Collective Ventura County! 🌈✨',
    html: baseEmailWrapper({ title: 'Welcome to the DCVC Family!', headerSubtitle: 'Center, Advocacy & Care Across Ventura County', contentHtml }),
    text: `Welcome to Diversity Collective Ventura County!
Thank you for subscribing with ${email}.
You'll now receive updates on Ventura County Pride, free health clinics, Rainbow Umbrella youth circles, and local LGBTQ+ community advocacy.
Explore upcoming events: ${DCVC_WEBSITE}/events
To unsubscribe: ${unsubscribeUrl}`
  };
}

/**
 * 14. Professional Broadcast Newsletter Template
 */
export function templateNewsletterBroadcast({
  subject,
  preheader = '',
  headline,
  authorName = 'Diversity Collective Team',
  authorTitle = 'Community Leadership',
  contentHtml,
  ctaText = '',
  ctaUrl = '',
  unsubscribeUrl = `${DCVC_WEBSITE}/privacy`
}) {
  const displayTitle = headline || subject;

  const emailBody = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  ${preheader ? `
  <div style="display: none; max-height: 0px; overflow: hidden;">
    ${preheader}
    &nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>
  ` : ''}
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: ${DCVC_BG}; margin: 0; padding: 24px; color: #1e293b;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 640px; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 30px rgba(90, 30, 101, 0.08); border: 1px solid #e2e8f0;">
    
    <!-- Top Pride Color Band -->
    <tr>
      <td style="height: 6px; background: linear-gradient(90deg, #e11d48 0%, #ea580c 20%, #eab308 40%, #16a34a 60%, #0284c7 80%, #7c3aed 100%); line-height: 6px; font-size: 6px;">&nbsp;</td>
    </tr>

    <!-- Header Banner -->
    <tr>
      <td style="padding: 36px 36px 28px 36px; background: linear-gradient(135deg, ${DCVC_PURPLE} 0%, ${DCVC_PURPLE_DARK} 100%);">
        <div style="display: inline-block; padding: 4px 12px; background-color: rgba(255,255,255,0.15); border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 1.2px; color: #fef08a; text-transform: uppercase;">
          COMMUNITY DISPATCH · VENTURA COUNTY
        </div>
        <h1 style="color: #ffffff; font-size: 26px; line-height: 1.25; margin: 16px 0 10px 0; font-weight: 800; letter-spacing: -0.5px;">
          ${displayTitle}
        </h1>
        <div style="display: flex; align-items: center; gap: 8px; font-size: 12px; color: #e9d5ff; padding-top: 4px;">
          <span>By <strong>${authorName}</strong>${authorTitle ? ` · ${authorTitle}` : ''}</span>
        </div>
      </td>
    </tr>

    <!-- Main Content Area -->
    <tr>
      <td style="padding: 36px 36px 28px 36px; font-size: 15px; line-height: 1.7; color: #334155;">
        ${contentHtml}

        ${ctaText && ctaUrl ? `
        <div style="text-align: center; margin: 36px 0 20px 0;">
          <a href="${ctaUrl}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #e11d48 0%, ${DCVC_PURPLE} 50%, #6b21a8 100%); color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 700; padding: 16px 36px; border-radius: 14px; box-shadow: 0 6px 18px rgba(90, 30, 101, 0.28); text-align: center;">
            ${ctaText} →
          </a>
        </div>
        ` : ''}

        <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 36px 0 20px 0;">

        <!-- Community Mutual Aid & Giving Callout -->
        <div style="background-color: #faf5ff; border: 1px solid #e9d5ff; border-radius: 14px; padding: 18px 20px; font-size: 13px; line-height: 1.6; color: #581c87;">
          <strong>Support Community Center:</strong> Diversity Collective is Ventura County's only LGBTQ+ Community Resource Center. Our free services are funded by community members like you. <a href="${DCVC_WEBSITE}/donate" style="color: #7c2d12; font-weight: 700; text-decoration: underline;">Make a tax-deductible gift today</a>.
        </div>
      </td>
    </tr>

    <!-- CAN-SPAM Compliant Footer with Unsubscribe -->
    <tr>
      <td style="padding: 24px 36px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; font-size: 11px; line-height: 1.6; color: #94a3b8;">
        <p style="margin: 0 0 6px 0; font-weight: 700; color: #475569;">
          Diversity Collective Ventura County, Inc.
        </p>
        <p style="margin: 0 0 6px 0;">
          ${DCVC_ADDRESS} · Tel: ${DCVC_PHONE} · 501(c)(3) Nonprofit
        </p>
        <p style="margin: 0 0 10px 0;">
          <a href="${DCVC_WEBSITE}" style="color: #6b21a8; text-decoration: underline;">diversitycollective.org</a> · <a href="${DCVC_WEBSITE}/events" style="color: #6b21a8; text-decoration: underline;">Upcoming Events</a> · <a href="${DCVC_WEBSITE}/donate" style="color: #6b21a8; text-decoration: underline;">Donate</a>
        </p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; width: 60%; margin: 12px auto;">
        <p style="margin: 0; color: #64748b;">
          You received this email because you subscribed to community announcements from Diversity Collective Ventura County.<br>
          <a href="${unsubscribeUrl}" style="color: #dc2626; text-decoration: underline; font-weight: 600;">Unsubscribe from this list</a> · <a href="${DCVC_WEBSITE}/privacy" style="color: #64748b; text-decoration: underline;">Privacy Policy</a>
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
  `;

  return {
    subject,
    html: emailBody,
    text: `${headline || subject}\nBy ${authorName}\n\n${contentHtml.replace(/<[^>]+>/g, ' ')}\n\n${ctaText ? `${ctaText}: ${ctaUrl}\n\n` : ''}To unsubscribe: ${unsubscribeUrl}\nDiversity Collective Ventura County, Inc. ${DCVC_ADDRESS}`
  };
}

// 14. Admin 2FA One-Time Verification Code
export function templateAdmin2faOtp({ email, otpCode }) {
  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; margin: 0 0 16px 0; color: #334155;">
      A sign-in attempt was initiated for the <strong>DCVC Administrative Portal</strong> for account <code>${email}</code>.
    </p>
    <p style="font-size: 15px; line-height: 1.6; margin: 0 0 20px 0; color: #334155;">
      Use the secure one-time verification code below to complete your administrative authentication:
    </p>

    <div style="background-color: #f1f5f9; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0;">
      <span style="font-size: 36px; font-weight: 800; letter-spacing: 8px; color: ${DCVC_PURPLE}; font-family: monospace;">
        ${otpCode}
      </span>
    </div>

    <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; padding: 14px 18px; margin: 20px 0; font-size: 13px; line-height: 1.6; color: #991b1b;">
      <strong>Security Notice:</strong> This code is strictly single-use and expires in <strong>5 minutes</strong>. If you did not initiate this sign-in attempt, someone may have obtained your password. Please notify the DCVC security team immediately.
    </div>
  `;

  const html = baseEmailWrapper({
    title: 'DCVC Admin Verification Code',
    headerSubtitle: 'Two-Factor Authentication Security Code',
    contentHtml
  });

  return {
    subject: `Your DCVC Admin Verification Code: ${otpCode}`,
    html,
    text: `Your DCVC Admin verification code is: ${otpCode}\n\nThis code is valid for 5 minutes.\nIf you did not initiate this request, notify DCVC staff immediately.`
  };
}

// 14b. Admin Passwordless Email + OTP Sign-In Code
export function templateAdminLoginOtp({ email, otpCode }) {
  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; margin: 0 0 16px 0; color: #334155;">
      A passwordless sign-in code was requested for the <strong>DCVC Administrative Portal</strong> for account <code>${email}</code>.
    </p>
    <p style="font-size: 15px; line-height: 1.6; margin: 0 0 20px 0; color: #334155;">
      Enter the secure 6-digit one-time passcode below to authenticate:
    </p>

    <div style="background-color: #f1f5f9; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0;">
      <span style="font-size: 38px; font-weight: 800; letter-spacing: 10px; color: ${DCVC_PURPLE}; font-family: monospace;">
        ${otpCode}
      </span>
    </div>

    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 18px; margin: 20px 0; font-size: 13px; line-height: 1.6; color: #475569;">
      <strong>Security Notice:</strong> This single-use passcode expires in <strong>10 minutes</strong>. Never share this code with anyone. DCVC staff will never ask for your code.
    </div>
  `;

  const html = baseEmailWrapper({
    title: 'DCVC Admin Sign-In Passcode',
    headerSubtitle: 'Staff & Board Secure Access',
    contentHtml
  });

  return {
    subject: `Your DCVC Admin Sign-In Code: ${otpCode}`,
    html,
    text: `Your DCVC Admin sign-in passcode is: ${otpCode}\n\nThis single-use code is valid for 10 minutes.\nIf you did not request this code, you can safely ignore this email.`
  };
}

// 14c. Admin User Onboarding & Invitation OTP Code
export function templateAdminUserInviteOtp({ name, email, role, sectionLabels, otpCode, panelUrl }) {
  const cleanName = name || email.split('@')[0];
  const roleLabels = {
    admin: 'Administrator (Full Access & Team Management)',
    approver: 'Approver (Directory & Program Moderation)',
    editor: 'Editor (Content & Media Management)',
    read_only: 'Auditor (Read-Only Access)'
  };
  const roleDisplay = sectionLabels
    ? `${roleLabels[role] || role} — Sections: ${sectionLabels}`
    : (roleLabels[role] || (role ? role.toUpperCase() : 'Staff Member'));
  const targetUrl = panelUrl || `${DCVC_WEBSITE}/admin`;

  const contentHtml = `
    <p style="font-size: 16px; line-height: 1.6; margin: 0 0 16px 0; color: #1e293b;">
      Hello <strong>${cleanName}</strong>,
    </p>
    <p style="font-size: 15px; line-height: 1.6; margin: 0 0 16px 0; color: #334155;">
      You have been granted access to the <strong>Diversity Collective Ventura County Administrative Suite</strong> as <strong>${roleDisplay}</strong>.
    </p>
    <p style="font-size: 15px; line-height: 1.6; margin: 0 0 20px 0; color: #334155;">
      Here is your single-use 6-digit one-time activation and sign-in passcode:
    </p>

    <div style="background-color: #f8fafc; border: 2px dashed ${DCVC_PURPLE}; border-radius: 12px; padding: 22px; text-align: center; margin: 24px 0;">
      <span style="font-size: 40px; font-weight: 800; letter-spacing: 12px; color: ${DCVC_PURPLE}; font-family: monospace;">
        ${otpCode}
      </span>
      <div style="font-size: 12px; color: #64748b; margin-top: 8px; font-weight: 600;">
        Account: <code>${email}</code> · Valid for 24 Hours
      </div>
    </div>

    <div style="text-align: center; margin: 28px 0 20px 0;">
      <a href="${targetUrl}" style="display: inline-block; background: linear-gradient(135deg, ${DCVC_PURPLE} 0%, #7c3aed 100%); color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 13px 28px; border-radius: 10px; box-shadow: 0 4px 12px rgba(90, 30, 101, 0.25);">
        Open DCVC Admin Portal &rarr;
      </a>
    </div>

    <div style="background-color: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 18px; margin: 20px 0; font-size: 13px; line-height: 1.6; color: #475569;">
      <strong>How to sign in:</strong> Go to the Admin Portal, select the <em>Email + OTP</em> tab, enter your registered email address <code>${email}</code>, and enter this 6-digit passcode when prompted.
    </div>
  `;

  const html = baseEmailWrapper({
    title: 'Welcome to the DCVC Admin Team!',
    headerSubtitle: 'Staff & Board Administrative Portal Access',
    contentHtml
  });

  return {
    subject: `Your DCVC Admin Access Code: ${otpCode}`,
    html,
    text: `Hello ${cleanName},\n\nYou have been granted ${roleDisplay} access to the DCVC Administrative Portal for account ${email}.\n\nYour 6-digit activation code is: ${otpCode}\n\nSign in at: ${targetUrl}\n\nThis single-use code is valid for 24 hours.`
  };
}

/**
 * 15. Event RSVP Confirmation Email (to Attendee)
 */
export function templateEventRsvpConfirmation({
  attendeeName,
  eventTitle,
  eventDate = '',
  eventTime = '',
  location = 'DCVC Community Resource Center (2471 Portola Rd, Suite 100, Ventura)',
  attendeeCount = 1,
  accommodations = '',
  reference = ''
}) {
  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; margin-top: 0; color: #334155;">
      Hi <strong>${attendeeName}</strong>,
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      We are thrilled to save your spot for <strong>${eventTitle}</strong>! You are warmly welcome here.
    </p>

    <div style="background: linear-gradient(135deg, #faf5ff 0%, #f0fdf4 100%); border: 1px solid #d8b4fe; border-radius: 16px; padding: 20px; margin: 20px 0;">
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Event:</strong> ${eventTitle}</p>
      ${eventDate ? `<p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Date:</strong> ${eventDate}</p>` : ''}
      ${eventTime ? `<p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Time:</strong> ${eventTime}</p>` : ''}
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Location:</strong> ${location}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Reserved Seats:</strong> ${attendeeCount}</p>
      ${accommodations ? `<p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Accommodations Noted:</strong> ${accommodations}</p>` : ''}
      ${reference ? `<p style="margin: 0; font-size: 12px; color: #64748b;"><strong>RSVP Confirmation ID:</strong> ${reference}</p>` : ''}
    </div>

    <p style="font-size: 14px; line-height: 1.6; color: #475569;">
      Need to update your RSVP or request additional accessibility support? Simply reply to this email or reach us at <a href="mailto:${DCVC_EMAIL}" style="color: ${DCVC_PURPLE}; font-weight: 700;">${DCVC_EMAIL}</a>.
    </p>
  `;

  return {
    subject: `You're Confirmed: ${eventTitle} · Diversity Collective VC`,
    html: baseEmailWrapper({
      title: 'Event RSVP Confirmed',
      headerSubtitle: eventTitle,
      contentHtml
    }),
    text: `Hi ${attendeeName},\n\nYour RSVP for "${eventTitle}" is confirmed!\n${eventDate ? `Date: ${eventDate}\n` : ''}${eventTime ? `Time: ${eventTime}\n` : ''}Location: ${location}\nReserved Seats: ${attendeeCount}\n${accommodations ? `Accommodations: ${accommodations}\n` : ''}${reference ? `Confirmation ID: ${reference}\n` : ''}\nWe look forward to seeing you!\nDiversity Collective Ventura County`
  };
}

/**
 * 16. Event RSVP Notification Email (to DCVC Staff / Organizer)
 */
export function templateEventRsvpStaffNotification({
  attendeeName,
  attendeeEmail,
  attendeePhone = '',
  eventTitle,
  eventDate = '',
  eventTime = '',
  attendeeCount = 1,
  accommodations = '',
  reference = ''
}) {
  const contentHtml = `
    <div style="background-color: #faf5ff; border: 1px solid #d8b4fe; border-radius: 12px; padding: 18px; margin-bottom: 18px;">
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Event:</strong> ${eventTitle}</p>
      ${eventDate || eventTime ? `<p style="margin: 0 0 8px 0; font-size: 14px;"><strong>When:</strong> ${[eventDate, eventTime].filter(Boolean).join(' · ')}</p>` : ''}
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Attendee:</strong> ${attendeeName} (&lt;${attendeeEmail}&gt;)</p>
      ${attendeePhone ? `<p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Phone:</strong> ${attendeePhone}</p>` : ''}
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Party Size:</strong> ${attendeeCount}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Accommodations / Notes:</strong> ${accommodations || 'None specified'}</p>
      ${reference ? `<p style="margin: 0; font-size: 12px; color: #64748b;"><strong>Reference ID:</strong> ${reference}</p>` : ''}
    </div>
  `;

  return {
    subject: `[Event RSVP] ${eventTitle} — ${attendeeName} (${attendeeCount} ${attendeeCount === 1 ? 'seat' : 'seats'})`,
    html: baseEmailWrapper({
      title: 'New Event RSVP',
      headerSubtitle: 'Calendar Attendance Update',
      contentHtml
    }),
    text: `New Event RSVP for ${eventTitle}\nAttendee: ${attendeeName} (${attendeeEmail})\nSeats: ${attendeeCount}\nAccommodations: ${accommodations || 'None'}\nReference: ${reference}`
  };
}

/**
 * 17. Specialized Inquiry Acknowledgment (Appointments, Resource Submit, Community Circles)
 */
export function templateInquiryAcknowledgment({ type = 'general', name = 'Community Friend', subject = 'Your Submission', date = '', slot = '', service = '', appointmentType = '', reference = '', email = '', frontendBaseUrl = 'https://diversitycollective.org' }) {
  if (type === 'appointment') {
    let resolvedDate = String(date || '').trim();
    let resolvedSlot = String(slot || '').trim();
    if ((!resolvedDate || !resolvedSlot) && subject) {
      const m = String(subject).match(/(\d{4}-\d{2}-\d{2})\s*\(([^)]+)\)/);
      if (m) {
        if (!resolvedDate) resolvedDate = m[1];
        if (!resolvedSlot) resolvedSlot = m[2];
      }
    }

    const rawApptType = String(appointmentType || '').trim().toLowerCase();
    const rawSvc = String(service || '').trim();
    const rawSubj = String(subject || '').trim();
    const hasPrep =
      rawApptType === 'prep' ||
      rawApptType === 'sti_prep' ||
      /prep/i.test(rawSvc) ||
      /prep/i.test(rawSubj);
    const hasSti =
      rawApptType === 'sti_prep' ||
      (/sti|hiv/i.test(rawSvc) && hasPrep) ||
      (/sti|hiv/i.test(rawSubj) && hasPrep) ||
      !hasPrep;
    const isCombined = hasPrep && hasSti;
    const isPrepOnly = hasPrep && !hasSti;

    const appointmentTypeDisplay = isCombined
      ? 'STI Screening + PrEP Navigation'
      : isPrepOnly
        ? 'PrEP Navigation'
        : 'STI Screening';
    const serviceDisplay = isCombined
      ? 'Comprehensive STI and HIV Screenings + PrEP Navigation'
      : isPrepOnly
        ? 'PrEP Navigation'
        : 'Comprehensive STI and HIV Screenings';
    const heading = isCombined
      ? 'Confidential STI Screening & PrEP Navigation Appointment Confirmation'
      : isPrepOnly
        ? 'Confidential PrEP Navigation Appointment Confirmation'
        : 'Confidential STI and HIV Screening Appointment Confirmation';

    const baseUrl = String(frontendBaseUrl || 'https://diversitycollective.org').replace(/\/+$/, '');
    const cancelParams = new URLSearchParams();
    if (reference) cancelParams.set('cancel', reference);
    if (email) cancelParams.set('email', email);
    if (resolvedDate) cancelParams.set('date', resolvedDate);
    const cancelUrl = `${baseUrl}/appointments${cancelParams.toString() ? `?${cancelParams.toString()}` : ''}#cancel`;

    const contentHtml = `
      <p style="font-size: 15px; line-height: 1.6; margin-top: 0; color: #334155;">
        Hi <strong>${name}</strong>,
      </p>
      <p style="font-size: 15px; line-height: 1.6; color: #334155;">
        Your confidential <strong>${serviceDisplay}</strong> appointment has been successfully scheduled and confirmed.
      </p>
      <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px 18px; margin: 18px 0; font-size: 14px; color: #1e293b;">
        <p style="margin: 0 0 8px 0;"><strong>Appointment Type:</strong> ${appointmentTypeDisplay}</p>
        <p style="margin: 0 0 8px 0;"><strong>Service:</strong> ${serviceDisplay} (Free &amp; Confidential)</p>
        ${resolvedDate ? `<p style="margin: 0 0 8px 0;"><strong>Appointment Date:</strong> ${resolvedDate}</p>` : ''}
        ${resolvedSlot ? `<p style="margin: 0 0 8px 0;"><strong>Appointment Time:</strong> ${resolvedSlot}</p>` : ''}
        ${reference ? `<p style="margin: 0 0 8px 0;"><strong>Confirmation ID:</strong> <code style="background:#e2e8f0;padding:2px 6px;border-radius:4px;font-size:12px;">${reference}</code></p>` : ''}
        <p style="margin: 0;"><strong>Location:</strong> ${DCVC_ADDRESS}</p>
      </div>
      <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 14px 18px; margin: 18px 0; font-size: 13px; color: #166534;">
        <strong>Privacy Notice:</strong> Your appointment is handled confidentially by our certified Wellness Navigation team. We never share personal or clinical contact information with external parties.
      </div>
      <p style="font-size: 14px; line-height: 1.6; color: #475569;">
        Please arrive a few minutes before your scheduled time. Need to cancel or pick a different slot? You can cancel online anytime—no need to contact DCVC staff:
      </p>
      <div style="margin: 16px 0 20px 0;">
        <a href="${cancelUrl}" style="display: inline-block; padding: 11px 22px; background-color: #ffffff; color: #be123c; border: 1.5px solid #fda4af; border-radius: 10px; font-size: 13px; font-weight: 700; text-decoration: none;">
          Cancel Appointment Online
        </a>
      </div>
      <p style="font-size: 14px; line-height: 1.6; color: #475569;">
        Warmly,<br/>
        <strong>Diversity Collective Ventura County</strong><br/>
        ${DCVC_ADDRESS}
      </p>
    `;

    const dateLine = resolvedDate ? `\nAppointment Date: ${resolvedDate}` : '';
    const timeLine = resolvedSlot ? `\nAppointment Time: ${resolvedSlot}` : '';
    const refLine = reference ? `\nConfirmation ID: ${reference}` : '';

    return {
      subject: heading,
      html: baseEmailWrapper({ title: heading, headerSubtitle: 'Confirmed Appointment Details', contentHtml }),
      text: `Hi ${name},\n\nYour confidential ${serviceDisplay} appointment has been successfully scheduled and confirmed.\n\nAppointment Type: ${appointmentTypeDisplay}\nService: ${serviceDisplay} (Free & Confidential)${dateLine}${timeLine}${refLine}\nLocation: ${DCVC_ADDRESS}\n\nPrivacy Notice: Your appointment is handled confidentially by our certified Wellness Navigation team. We never share personal or clinical contact information with external parties.\n\nPlease arrive a few minutes before your scheduled time. Need to cancel? You can cancel online anytime without contacting staff:\n${cancelUrl}\n\nWarmly,\nDiversity Collective Ventura County\n${DCVC_ADDRESS}`
    };
  }

  const labels = {
    resource: 'Ventura County Community Resource Submission',
    community_join: 'Community Circle Welcome & RSVP',
    group_proposal: 'New Community Circle Proposal',
    safer_sex_kit: 'Safer Sex Kit Mail Order Request',
    general: 'Community Inquiry'
  };
  const heading = labels[type] || labels.general;

  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; margin-top: 0; color: #334155;">
      Hi <strong>${name}</strong>,
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Thank you for reaching out regarding <strong>${subject}</strong>. We have securely received your ${heading.toLowerCase()} and our Diversity Collective Ventura County care &amp; operations team will respond promptly.
    </p>
    <p style="font-size: 14px; line-height: 1.6; color: #475569;">
      Warmly,<br/>
      <strong>Diversity Collective Ventura County</strong><br/>
      2471 Portola Rd, Suite 100, Ventura, CA 93003
    </p>
  `;

  return {
    subject: `${heading} Received · Diversity Collective VC`,
    html: baseEmailWrapper({ title: heading, headerSubtitle: 'Confirmation & Next Steps', contentHtml }),
    text: `Hi ${name},\n\nThank you for your ${heading.toLowerCase()} regarding "${subject}". Our team has received it and will follow up shortly.\n\nWarmly,\nDiversity Collective Ventura County`
  };
}

/**
 * 18. Specialized Inquiry Staff Notification
 */
export function templateInquiryStaffNotification({ type = 'general', name, email, phone = '', subject, message, reference = '' }) {
  const tag = String(type || 'general').toUpperCase();
  const contentHtml = `
    <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 18px; margin-bottom: 18px;">
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Category:</strong> ${tag}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Name:</strong> ${name || 'Not provided'}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Email:</strong> ${email}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Phone:</strong> ${phone || 'Not provided'}</p>
      <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Subject:</strong> ${subject}</p>
      ${reference ? `<p style="margin: 0; font-size: 12px; color: #64748b;"><strong>Reference ID:</strong> ${reference}</p>` : ''}
    </div>
    <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; font-size: 14px; line-height: 1.6; color: #1e293b; white-space: pre-wrap;">
      ${message}
    </div>
  `;

  return {
    subject: `[${tag}] ${subject || 'New Submission'} — from ${name || email}`,
    html: baseEmailWrapper({ title: `New ${tag} Submission`, headerSubtitle: 'DCVC Operations Queue', contentHtml }),
    text: `New ${tag} Submission\nName: ${name}\nEmail: ${email}\nPhone: ${phone || 'None'}\nSubject: ${subject}\nRef: ${reference}\n\n${message}`
  };
}

/**
 * 19. Self-Service Testing Appointment Cancellation Confirmation (to Client)
 */
export function templateAppointmentCancellationConfirmation({ name = 'Community Friend', date = '', slot = '', reference = '', frontendBaseUrl = 'https://diversitycollective.org' }) {
  const baseUrl = String(frontendBaseUrl || 'https://diversitycollective.org').replace(/\/+$/, '');
  const rebookUrl = `${baseUrl}/appointments`;
  const heading = 'STI & HIV Screening Appointment Cancelled';
  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; margin-top: 0; color: #334155;">
      Hi <strong>${name}</strong>,
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Your confidential <strong>Comprehensive STI and HIV Screenings</strong> appointment has been cancelled as requested, and the time slot has been released.
    </p>
    <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px 18px; margin: 18px 0; font-size: 14px; color: #1e293b;">
      ${date ? `<p style="margin: 0 0 8px 0;"><strong>Cancelled Date:</strong> ${date}</p>` : ''}
      ${slot ? `<p style="margin: 0 0 8px 0;"><strong>Cancelled Time Slot:</strong> ${slot}</p>` : ''}
      ${reference ? `<p style="margin: 0;"><strong>Confirmation ID:</strong> ${reference}</p>` : ''}
    </div>
    <p style="font-size: 14px; line-height: 1.6; color: #475569;">
      If you would like to book a different date or time, you can schedule online anytime at <a href="${rebookUrl}" style="color: #5A1E65; font-weight: 700;">${rebookUrl}</a>.
    </p>
  `;

  return {
    subject: 'STI & HIV Screening Appointment Cancelled · Diversity SHINES',
    html: baseEmailWrapper({ title: heading, headerSubtitle: 'Self-Service Cancellation Confirmed', contentHtml }),
    text: `Hi ${name},\n\nYour confidential Comprehensive STI and HIV Screenings appointment${date ? ` on ${date}` : ''}${slot ? ` (${slot})` : ''} has been cancelled and the time slot has been released.\n\nIf you would like to book another slot, visit ${rebookUrl}.\n\nWarmly,\nDiversity Collective Ventura County`
  };
}

export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function templateCommunityExchangeSubmissionAck({
  authorName = 'Community Member',
  title = '',
  postTypeLabel = 'Community Post',
  category = '',
  reference = '',
  frontendBaseUrl = 'https://diversitycollective.org'
}) {
  const safeName = escapeHtml(authorName);
  const safeTitle = escapeHtml(title);
  const safeType = escapeHtml(postTypeLabel);
  const safeCategory = escapeHtml(category);
  const safeRef = escapeHtml(reference);
  const boardUrl = `${String(frontendBaseUrl || 'https://diversitycollective.org').replace(/\/+$/, '')}/community-exchange`;

  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; margin-top: 0; color: #334155;">
      Hi <strong>${safeName}</strong>,
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Thank you for contributing to the <strong>DCVC Community Exchange</strong>. Your post has been received and queued for review by our team before becoming publicly visible.
    </p>
    <div style="background-color: #faf5ff; border: 1px solid #e9d5ff; border-radius: 12px; padding: 16px 18px; margin: 18px 0; font-size: 14px; color: #1e293b;">
      <p style="margin: 0 0 6px 0;"><strong>Post Title:</strong> ${safeTitle}</p>
      <p style="margin: 0 0 6px 0;"><strong>Post Type:</strong> ${safeType}</p>
      <p style="margin: 0 0 6px 0;"><strong>Category:</strong> ${safeCategory}</p>
      ${safeRef ? `<p style="margin: 0; font-size: 12px; color: #64748b;"><strong>Reference ID:</strong> ${safeRef}</p>` : ''}
    </div>
    <p style="font-size: 13px; line-height: 1.6; color: #475569;">
      Your private email and phone number are never displayed on the public board. Once approved, neighbors can respond through our private relay form and their messages will be forwarded right to your inbox.
    </p>
  `;

  return {
    subject: `Community Exchange Submission Received: ${title}`,
    html: baseEmailWrapper({
      title: 'Community Exchange Post Received',
      headerSubtitle: 'Pending Moderator Approval',
      contentHtml,
      actionButton: { text: 'Visit Community Exchange', url: boardUrl }
    }),
    text: `Hi ${authorName},\n\nThank you for submitting "${title}" (${postTypeLabel} · ${category}) to the DCVC Community Exchange.\n\nYour post is pending review by Diversity Collective staff before becoming publicly visible. Your email and phone number are never shown publicly.\n\nReference ID: ${reference}\nBoard: ${boardUrl}\n\nWarmly,\nDiversity Collective Ventura County`
  };
}

export function templateCommunityExchangeStaffAlert({
  authorName = 'Community Member',
  contactEmail = '',
  contactPhone = '',
  preferredContactLabel = 'Private Email Relay',
  title = '',
  postTypeLabel = 'Community Post',
  category = '',
  location = '',
  description = '',
  reference = '',
  frontendBaseUrl = 'https://diversitycollective.org'
}) {
  const safeName = escapeHtml(authorName);
  const safeEmail = escapeHtml(contactEmail);
  const safePhone = escapeHtml(contactPhone);
  const safeMethod = escapeHtml(preferredContactLabel);
  const safeTitle = escapeHtml(title);
  const safeType = escapeHtml(postTypeLabel);
  const safeCategory = escapeHtml(category);
  const safeLoc = escapeHtml(location);
  const safeDesc = escapeHtml(description);
  const safeRef = escapeHtml(reference);
  const adminUrl = `${String(frontendBaseUrl || 'https://diversitycollective.org').replace(/\/+$/, '')}/admin`;

  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; margin-top: 0; color: #334155;">
      A new Community Exchange submission is waiting for moderator review and approval.
    </p>
    <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px 18px; margin: 16px 0; font-size: 14px; color: #1e293b;">
      <p style="margin: 0 0 6px 0;"><strong>Post Type:</strong> ${safeType}</p>
      <p style="margin: 0 0 6px 0;"><strong>Category:</strong> ${safeCategory}</p>
      <p style="margin: 0 0 6px 0;"><strong>Title:</strong> ${safeTitle}</p>
      ${safeLoc ? `<p style="margin: 0 0 6px 0;"><strong>Location:</strong> ${safeLoc}</p>` : ''}
      <p style="margin: 0 0 6px 0;"><strong>Author Display Name:</strong> ${safeName}</p>
      <p style="margin: 0 0 6px 0;"><strong>Private Email:</strong> ${safeEmail}</p>
      ${safePhone ? `<p style="margin: 0 0 6px 0;"><strong>Private Phone:</strong> ${safePhone}</p>` : ''}
      <p style="margin: 0 0 6px 0;"><strong>Preferred Contact:</strong> ${safeMethod}</p>
      ${safeRef ? `<p style="margin: 0; font-size: 12px; color: #64748b;"><strong>Post ID:</strong> ${safeRef}</p>` : ''}
    </div>
    <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; font-size: 14px; line-height: 1.6; color: #1e293b; white-space: pre-wrap;">${safeDesc}</div>
  `;

  return {
    subject: `[Community Exchange Review] ${postTypeLabel}: ${title}`,
    html: baseEmailWrapper({
      title: 'New Community Exchange Post',
      headerSubtitle: 'Requires Admin Approval Before Publishing',
      contentHtml,
      actionButton: { text: 'Review in Admin Panel', url: adminUrl }
    }),
    text: `New Community Exchange submission awaiting approval:\n\nType: ${postTypeLabel}\nCategory: ${category}\nTitle: ${title}\nLocation: ${location || 'Not specified'}\nAuthor: ${authorName} (${contactEmail}${contactPhone ? `, ${contactPhone}` : ''})\nPreferred Contact: ${preferredContactLabel}\n\n${description}\n\nReview in Admin Panel: ${adminUrl}`
  };
}

export function templateCommunityExchangeModerationNotice({
  authorName = 'Community Member',
  title = '',
  status = 'approved',
  adminNotes = '',
  postUrl = 'https://diversitycollective.org/community-exchange'
}) {
  const safeName = escapeHtml(authorName);
  const safeTitle = escapeHtml(title);
  const safeNotes = escapeHtml(adminNotes);
  const isApproved = status === 'approved';
  const isRejected = status === 'rejected';
  const heading = isApproved
    ? 'Your Community Exchange Post is Live'
    : isRejected
      ? 'Update on Your Community Exchange Submission'
      : 'Your Community Exchange Post Status Updated';

  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; margin-top: 0; color: #334155;">
      Hi <strong>${safeName}</strong>,
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      ${isApproved
        ? `Great news! Your Community Exchange post <strong>"${safeTitle}"</strong> has been reviewed and approved. It is now visible to the Ventura County community.`
        : isRejected
          ? `Thank you for submitting <strong>"${safeTitle}"</strong>. After review, this submission was not approved for publication on the Community Exchange board.`
          : `Your Community Exchange post <strong>"${safeTitle}"</strong> has been updated to status: <strong>${escapeHtml(status)}</strong>.`
      }
    </p>
    ${safeNotes ? `
      <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px 16px; margin: 16px 0; font-size: 13px; color: #334155;">
        <strong>Moderator Note:</strong><br />${safeNotes}
      </div>
    ` : ''}
  `;

  return {
    subject: `${heading}: ${title}`,
    html: baseEmailWrapper({
      title: heading,
      headerSubtitle: 'DCVC Community Exchange Moderation',
      contentHtml,
      actionButton: isApproved ? { text: 'View Your Post', url: postUrl } : null
    }),
    text: `Hi ${authorName},\n\n${isApproved ? `Your post "${title}" has been approved and is now live at: ${postUrl}` : `Your post "${title}" status was updated to ${status}.`}${adminNotes ? `\n\nModerator Note: ${adminNotes}` : ''}\n\nWarmly,\nDiversity Collective Ventura County`
  };
}

export function templateCommunityExchangeResponseToAuthor({
  authorName = 'Community Member',
  postTitle = '',
  responderName = 'A Neighbor',
  responderEmail = '',
  responderPhone = '',
  message = '',
  postUrl = 'https://diversitycollective.org/community-exchange'
}) {
  const safeAuthor = escapeHtml(authorName);
  const safeTitle = escapeHtml(postTitle);
  const safeResponder = escapeHtml(responderName);
  const safeResponderEmail = escapeHtml(responderEmail);
  const safeResponderPhone = escapeHtml(responderPhone);
  const safeMessage = escapeHtml(message);

  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; margin-top: 0; color: #334155;">
      Hi <strong>${safeAuthor}</strong>,
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Someone responded to your Community Exchange post: <strong>"${safeTitle}"</strong>.
    </p>
    <div style="background-color: #faf5ff; border: 1px solid #e9d5ff; border-radius: 12px; padding: 16px 18px; margin: 16px 0; font-size: 14px; color: #1e293b;">
      <p style="margin: 0 0 6px 0;"><strong>From:</strong> ${safeResponder}</p>
      <p style="margin: 0 0 6px 0;"><strong>Reply Email:</strong> <a href="mailto:${safeResponderEmail}" style="color: #5A1E65; font-weight: 700;">${safeResponderEmail}</a></p>
      ${safeResponderPhone ? `<p style="margin: 0;"><strong>Phone (shared privately with you):</strong> ${safeResponderPhone}</p>` : ''}
    </div>
    <div style="background-color: #ffffff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px; font-size: 14px; line-height: 1.65; color: #0f172a; white-space: pre-wrap;">${safeMessage}</div>
    <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 14px 16px; margin: 18px 0; font-size: 12px; color: #166534;">
      <strong>Community Safety Reminder:</strong> Simply reply directly to this email to reach ${safeResponder}. Your email address remains completely hidden on the public board. When meeting in person, consider choosing a well-lit public location or our Ventura Community Resource Center.
    </div>
  `;

  return {
    subject: `New Community Exchange Response to: ${postTitle}`,
    html: baseEmailWrapper({
      title: 'New Response to Your Post',
      headerSubtitle: 'DCVC Community Exchange Private Relay',
      contentHtml,
      actionButton: { text: 'View Post on Board', url: postUrl }
    }),
    text: `Hi ${authorName},\n\n${responderName} responded to your Community Exchange post "${postTitle}".\n\nFrom: ${responderName}\nEmail: ${responderEmail}${responderPhone ? `\nPhone: ${responderPhone}` : ''}\n\nMessage:\n${message}\n\nYou can reply directly to this email to connect with ${responderName}. Your contact info was never displayed publicly.\n\nView Post: ${postUrl}`
  };
}

export function templateCommunityExchangeResponseAck({
  responderName = 'Friend',
  postTitle = '',
  authorName = 'the post author',
  postUrl = 'https://diversitycollective.org/community-exchange'
}) {
  const safeResponder = escapeHtml(responderName);
  const safeTitle = escapeHtml(postTitle);
  const safeAuthor = escapeHtml(authorName);

  const contentHtml = `
    <p style="font-size: 15px; line-height: 1.6; margin-top: 0; color: #334155;">
      Hi <strong>${safeResponder}</strong>,
    </p>
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">
      Thank you for reaching out! Your message regarding <strong>"${safeTitle}"</strong> has been privately relayed via email to <strong>${safeAuthor}</strong>.
    </p>
    <p style="font-size: 13px; line-height: 1.6; color: #475569;">
      To protect everyone's privacy, personal contact info is never posted publicly. ${safeAuthor} has received your message and can reply directly to your email if they'd like to connect.
    </p>
  `;

  return {
    subject: `Response Delivered: ${postTitle} · Community Exchange`,
    html: baseEmailWrapper({
      title: 'Response Safely Delivered',
      headerSubtitle: 'DCVC Community Exchange',
      contentHtml,
      actionButton: { text: 'Back to Community Exchange', url: postUrl }
    }),
    text: `Hi ${responderName},\n\nYour response to "${postTitle}" has been privately forwarded to ${authorName}. They can reply directly to your email.\n\nPost: ${postUrl}\n\nWarmly,\nDiversity Collective Ventura County`
  };
}




