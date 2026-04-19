const { sendMail } = require('../mailer');
const R = require('../utils/response');

/* ─── Section-specific email subject & description generators ─── */
const SECTION_META = {
  1:  { label: 'Safety – Accident / Incident / Near Miss', urgency: 'high',
       describe: (d) => d.count > 0 ? `${d.count} ${d.type || 'incident'}(s) reported (${d.incidentType || 'general'}).` : 'No incidents reported.' },
  2:  { label: 'Customer Rejection', urgency: 'high',
       describe: (d) => `${d.customerRejectionCount || 0} customer rejection(s) recorded.` },
  3:  { label: 'Production Output', urgency: 'medium',
       describe: (d) => Array.isArray(d) ? d.map(p => `${p.partTypeName || p.partTypeId}: Target ${p.target}, Actual ${p.actual}`).join('; ') : 'Production data attached.' },
  4:  { label: 'Cycle Time', urgency: 'medium',
       describe: (d) => `Front: ${d.front || 0} min, Rear: ${d.rear || 0} min.` },
  5:  { label: 'Per Man Per Day Output', urgency: 'medium',
       describe: (d) => `Target: ${d.target || 0}, Actual: ${d.actual || 0}.` },
  6:  { label: 'Overtime', urgency: 'low',
       describe: (d) => Array.isArray(d) ? `${d.length} overtime entries totalling ${d.reduce((s, e) => s + (e.hours || 0), 0)} hrs.` : 'Overtime data attached.' },
  7:  { label: 'Cumulative Overtime', urgency: 'low',
       describe: (d) => `Previous: ${d.previousTotal || 0} hrs, Yesterday OT: ${d.yesterdayOT || 0} hrs, Today Cumulative: ${d.todayCumulative || 0} hrs.` },
  8:  { label: 'Dispatch', urgency: 'medium',
       describe: (d) => Array.isArray(d) ? `${d.length} dispatch entries.` : 'Dispatch data attached.' },
  9:  { label: 'Production Plan Adherence', urgency: 'high',
       describe: (d) => `Target: ${d.target || 0}%, Actual: ${d.actual || 0}%.` },
  10: { label: 'Schedule Adherence', urgency: 'high',
       describe: (d) => `Target: ${d.target || 0}%, Actual: ${d.actual || 0}%.` },
  11: { label: 'Material Shortage Loss', urgency: 'high',
       describe: (d) => `Target: ${d.target || 0}%, Actual: ${d.actual || 0}%.` },
  12: { label: 'Line Quality Issues', urgency: 'high',
       describe: (d) => `Target: ${d.target || 0}, Actual: ${d.actual || 0}.` },
  13: { label: 'Incoming Material Quality Impact', urgency: 'high',
       describe: (d) => `Target: ${d.target || 0}, Actual: ${d.actual || 0}.` },
  14: { label: 'Absenteeism', urgency: 'medium',
       describe: (d) => `Target: ${d.target || 0}%, Actual: ${d.actual || 0}%.` },
  15: { label: 'Machine Breakdown', urgency: 'high',
       describe: (d) => `Target: ${d.target || 0} min, Actual: ${d.actual || 0} min.` },
  16: { label: 'Utilities – Electricity', urgency: 'low',
       describe: (d) => `Electricity: ${d.electricityKVAH || 0} KVAH (Shift ${d.electricityShift || '-'}), Power Factor: ${d.powerFactor || 0}%.` },
  17: { label: 'Utilities – Diesel', urgency: 'low',
       describe: (d) => `Diesel: ${d.dieselLTR || 0} LTR (Shift ${d.dieselShift || '-'}).` },
  18: { label: 'Utilities – Cumulative', urgency: 'low',
       describe: (d) => `Cumulative Electricity: ${d.cumulativeElectricity || 0} KVAH, Cumulative Diesel: ${d.cumulativeDiesel || 0} LTR.` },
  19: { label: 'Sales', urgency: 'medium',
       describe: (d) => `Daily Sales: ₹${d.dailySales || 0} L, Cumulative: ₹${d.cumulativeSales || 0} L.` },
  20: { label: 'Training', urgency: 'low',
       describe: (d) => `Daily: ${d.dailyHours || 0} hrs, Cumulative: ${d.cumulativeHours || 0} hrs. Topic: ${d.topic || 'N/A'}.` },
  21: { label: 'Quality – First Pass OK Ratio', urgency: 'high',
       describe: (d) => `First Pass OK Ratio: ${d.firstPassOKRatio || 0}%.` },
  22: { label: 'Quality – PDI Ratio', urgency: 'high',
       describe: (d) => `PDI Ratio: ${d.pdiRatio || 0}%.` },
  23: { label: 'Supplier Rejection', urgency: 'high',
       describe: (d) => `${d.supplierRejectionCount || 0} supplier rejection(s).` },
  24: { label: 'PDI Issues', urgency: 'high',
       describe: (d) => d.hasIssue ? `Issue reported${d.quantity ? ` (Qty: ${d.quantity})` : ''}.` : 'No issues.' },
  25: { label: 'Field Complaints', urgency: 'high',
       describe: (d) => d.hasIssue ? `Issue reported${d.quantity ? ` (Qty: ${d.quantity})` : ''}.` : 'No issues.' },
  26: { label: 'SOP Non-Adherence', urgency: 'high',
       describe: (d) => d.hasIssue ? 'Non-adherence reported.' : 'No issues.' },
  27: { label: 'Fixture Issues', urgency: 'medium',
       describe: (d) => d.hasIssue ? 'Issue reported.' : 'No issues.' },
  28: { label: 'Pallet/Trolley Issues', urgency: 'medium',
       describe: (d) => d.hasIssue ? 'Issue reported.' : 'No issues.' },
  29: { label: 'Material Shortage Issue', urgency: 'high',
       describe: (d) => d.hasIssue ? `Shortage reported${d.quantity ? ` (Qty: ${d.quantity})` : ''}.` : 'No shortage.' },
  30: { label: 'Other Critical Issue', urgency: 'high',
       describe: (d) => d.hasIssue ? 'Critical issue flagged.' : 'No issues.' },
};

const URGENCY_COLORS = {
  high:   { bg: '#dc2626', text: '#fff', label: '🔴 HIGH PRIORITY' },
  medium: { bg: '#f59e0b', text: '#1A1A1A', label: '🟡 MEDIUM PRIORITY' },
  low:    { bg: '#22c55e', text: '#fff', label: '🟢 LOW PRIORITY' },
};

/* ─── Format data into an HTML table ─── */
function formatDataToHtmlTable(data) {
  if (!data) return '<p>No additional data provided.</p>';

  if (Array.isArray(data)) {
    if (data.length === 0) return '<p>No data entries.</p>';

    const headers = Object.keys(data[0]).filter(k => k !== 'causeActions');

    let html = '<table border="1" cellpadding="8" cellspacing="0" style="border-collapse: collapse; width: 100%; text-align: left; margin-bottom: 20px; font-family: sans-serif; font-size: 14px;">';
    html += '<thead style="background-color: #f8f9fa;"><tr>';
    headers.forEach(h => {
      const label = h.charAt(0).toUpperCase() + h.slice(1).replace(/([A-Z])/g, ' $1');
      html += `<th style="padding: 10px 12px; border: 1px solid #e2e8f0;">${label}</th>`;
    });
    html += '</tr></thead><tbody>';

    data.forEach((row, idx) => {
      const rowBg = idx % 2 === 0 ? '#ffffff' : '#f8f9fa';
      html += `<tr style="background-color: ${rowBg};">`;
      headers.forEach(h => {
        let val = row[h];
        if (typeof val === 'object' && val !== null) val = JSON.stringify(val);
        html += `<td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${val !== undefined && val !== null ? val : ''}</td>`;
      });
      html += '</tr>';
    });
    html += '</tbody></table>';
    return html;

  } else if (typeof data === 'object') {
    let html = '<table border="1" cellpadding="8" cellspacing="0" style="border-collapse: collapse; text-align: left; width: 100%; font-family: sans-serif; font-size: 14px;">';
    html += '<thead style="background-color: #f8f9fa;"><tr><th style="width: 35%; padding: 10px 12px; border: 1px solid #e2e8f0;">Field</th><th style="padding: 10px 12px; border: 1px solid #e2e8f0;">Value</th></tr></thead><tbody>';
    for (const [key, value] of Object.entries(data)) {
      if (key === 'causeActions') continue;
      const label = key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1');
      const displayVal = typeof value === 'object' ? JSON.stringify(value) : value;
      html += `<tr><td style="padding: 8px 12px; border: 1px solid #e2e8f0;"><strong>${label}</strong></td><td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${displayVal}</td></tr>`;
    }
    html += '</tbody></table>';
    return html;
  }

  return `<p>${data}</p>`;
}

/* ─── Format cause/action rows ─── */
function formatCauseActions(causeActions) {
  if (!causeActions || !Array.isArray(causeActions) || causeActions.length === 0) return '';

  let html = '<h4 style="margin: 16px 0 8px 0; font-size: 14px; color: #d97706;">📋 Cause & Action Details</h4>';
  html += '<table border="1" cellpadding="8" cellspacing="0" style="border-collapse: collapse; width: 100%; text-align: left; font-family: sans-serif; font-size: 13px;">';
  html += '<thead style="background-color: #fef3c7;"><tr>';
  html += '<th style="padding: 8px 10px; border: 1px solid #e2e8f0;">#</th>';
  html += '<th style="padding: 8px 10px; border: 1px solid #e2e8f0;">Cause / Why</th>';
  html += '<th style="padding: 8px 10px; border: 1px solid #e2e8f0;">Action</th>';
  html += '<th style="padding: 8px 10px; border: 1px solid #e2e8f0;">Responsible</th>';
  html += '<th style="padding: 8px 10px; border: 1px solid #e2e8f0;">Target Date</th>';
  html += '</tr></thead><tbody>';

  causeActions.forEach((ca, idx) => {
    html += `<tr>
      <td style="padding: 6px 10px; border: 1px solid #e2e8f0; text-align: center;">${idx + 1}</td>
      <td style="padding: 6px 10px; border: 1px solid #e2e8f0;">${ca.cause || '-'}</td>
      <td style="padding: 6px 10px; border: 1px solid #e2e8f0;">${ca.action || '-'}</td>
      <td style="padding: 6px 10px; border: 1px solid #e2e8f0;">${ca.responsible || '-'}</td>
      <td style="padding: 6px 10px; border: 1px solid #e2e8f0;">${ca.targetDate || '-'}</td>
    </tr>`;
  });

  html += '</tbody></table>';
  return html;
}

/* ─── Extract causeActions from nested data ─── */
function extractCauseActions(data) {
  if (!data) return [];

  // Direct causeActions property
  if (data.causeActions && Array.isArray(data.causeActions)) return data.causeActions;

  // Quality ratios have nested cause actions
  if (data.firstPassCauseActions) return [...(data.firstPassCauseActions || []), ...(data.pdiCauseActions || [])];

  // Array of items each with causeActions
  if (Array.isArray(data)) {
    return data.flatMap(item => item.causeActions || []);
  }

  return [];
}

/* ═════════════════════ CONTROLLER ═════════════════════ */
async function notifyOwner(req, res) {
  try {
    const { ownerName, ownerEmail, sectionNumber, sectionTitle, date, data } = req.body;

    if (!ownerEmail) {
      return R.error(res, "Owner email is required.");
    }

    // Determine section metadata
    const meta = SECTION_META[sectionNumber] || { label: sectionTitle || 'Section', urgency: 'medium', describe: () => 'Please review the details below.' };
    const urgency = URGENCY_COLORS[meta.urgency];

    // Generate section-specific description
    let sectionDescription = '';
    try {
      sectionDescription = meta.describe(data);
    } catch {
      sectionDescription = 'Please review the attached data.';
    }

    // Extract cause actions if present
    const causeActions = extractCauseActions(data);

    const htmlContent = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; color: #333; max-width: 800px; margin: 0 auto; line-height: 1.6; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
      
      <!-- Header -->
      <div style="background: linear-gradient(135deg, #1A1A1A 0%, #2d2d2d 100%); padding: 28px 24px; text-align: center;">
        <h2 style="margin: 0 0 6px 0; color: #C9A962; font-size: 22px; letter-spacing: 0.5px;">Daily Report Notification</h2>
        <p style="margin: 0; color: rgba(255,255,255,0.6); font-size: 13px;">RSB Global – Daily Work Management</p>
      </div>

      <!-- Urgency Badge -->
      <div style="background-color: ${urgency.bg}; color: ${urgency.text}; text-align: center; padding: 8px 16px; font-size: 12px; font-weight: 700; letter-spacing: 1px;">
        ${urgency.label} — ACTION REQUIRED
      </div>
      
      <!-- Body -->
      <div style="padding: 28px 24px; background: #ffffff;">
        <p style="margin: 0 0 16px 0;">Dear <strong>${ownerName || 'Owner'}</strong>,</p>
        
        <p style="margin: 0 0 8px 0;">This is a notification regarding the following section of the <strong>Daily Report</strong> for <strong>${date || new Date().toISOString().split('T')[0]}</strong>:</p>
        
        <!-- Section Info Card -->
        <div style="background: linear-gradient(135deg, #fef3c7 0%, #fef9c3 100%); border-left: 4px solid #C9A962; border-radius: 8px; padding: 16px 20px; margin: 20px 0;">
          <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #92400e; font-weight: 700; margin-bottom: 6px;">Section #${sectionNumber || '-'}</div>
          <div style="font-size: 18px; font-weight: 700; color: #1A1A1A; margin-bottom: 8px;">${meta.label}</div>
          <div style="font-size: 14px; color: #78350f;">${sectionDescription}</div>
        </div>
        
        <!-- Data Table -->
        <h3 style="margin: 24px 0 12px 0; font-size: 15px; color: #1A1A1A; border-bottom: 2px solid #C9A962; padding-bottom: 6px;">📊 Section Details</h3>
        ${formatDataToHtmlTable(data)}
        
        <!-- Cause/Action Table (if any) -->
        ${formatCauseActions(causeActions)}
        
        <!-- CTA -->
        <div style="margin: 28px 0 0 0; padding: 16px; background: #fef2f2; border-radius: 8px; border: 1px solid #fecaca;">
          <p style="margin: 0; color: #991b1b; font-weight: 600; font-size: 14px;">⚠️ Please review and take necessary corrective actions at the earliest.</p>
        </div>
        
        <br/>
        <p style="margin-bottom: 0;">Best regards,<br/><strong style="color: #C9A962;">Daily Report System</strong></p>
      </div>
      
      <!-- Footer -->
      <div style="background-color: #f8f9fa; padding: 14px 24px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
        This is an automated message from RSB Global – DWM System. Please do not reply directly.
      </div>
    </div>
    `;

    await sendMail({
      to: ownerEmail,
      subject: `[${meta.urgency.toUpperCase()}] Daily Report – ${meta.label} (${date || 'Today'})`,
      html: htmlContent,
    });

    return R.ok(res, { message: `Email sent successfully to ${ownerName} (${ownerEmail}).` });
  } catch (error) {
    console.error("Notify Owner Error:", error);
    return R.serverError(res, error);
  }
}

module.exports = { notifyOwner };
