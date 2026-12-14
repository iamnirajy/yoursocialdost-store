// Your Social Dost: email alerts for new call bookings, order enquiries and online payments.
// Supabase posts each new row here; this script emails you from your own Gmail.
const OWNER = 'yoursocialdost@gmail.com';
const ADMIN = 'https://www.yoursocialdost.in/admin';
const SITE = 'https://www.yoursocialdost.in';

function doPost(e) {
  let d = {};
  try { d = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return done_(); }
  if (!d.secret || !d.record || !d.record.id) return done_();
  const props = PropertiesService.getScriptProperties();
  const saved = props.getProperty('SECRET');
  if (!saved) props.setProperty('SECRET', String(d.secret));          // the first real alert pairs this script with your database
  else if (saved !== String(d.secret)) return done_();
  const cache = CacheService.getScriptCache(), key = d.table + ':' + d.record.id;
  if (cache.get(key)) return done_();
  cache.put(key, '1', 21600);
  if (d.table === 'bookings') bookingMail_(d.record);
  else if (d.table === 'enquiries') enquiryMail_(d.record);
  else if (d.table === 'pay_orders' && d.record.status === 'paid') paymentMail_(d.record);
  return done_();
}

function done_() { return ContentService.createTextOutput('ok'); }
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function ist_(d, f) { return Utilities.formatDate(new Date(d), 'Asia/Kolkata', f); }
function inr_(n) { return '₹' + String(Math.round(+n || 0)).replace(/(\d)(?=(\d\d)+\d$)/g, '$1,'); }
function num_(s) { let d = String(s || '').replace(/[^0-9]/g, ''); if (d.length === 10) d = '91' + d; return d; }

function card_(title, lines, buttons) {
  const rows = lines.filter(function (l) { return l[1]; }).map(function (l) {
    return '<tr><td style="padding:6px 12px 6px 0;color:#8c8c84;font-size:13px;vertical-align:top">' + esc_(l[0]) + '</td><td style="padding:6px 0;font-size:15px;color:#0d0d0b">' + l[1] + '</td></tr>';
  }).join('');
  const btns = buttons.map(function (b) {
    return '<a href="' + b[1] + '" style="display:inline-block;margin:0 8px 8px 0;padding:11px 16px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;background:' + (b[2] || '#0d0d0b') + ';color:' + (b[3] || '#ffffff') + '">' + esc_(b[0]) + '</a>';
  }).join('');
  return '<div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:520px;margin:0 auto;border:1px solid #e6e4dc;border-radius:14px;overflow:hidden">' +
    '<div style="background:#0d0d0b;color:#f5f2ea;padding:16px 20px;font-size:20px;font-family:Georgia,serif">dost<span style="color:#ccff00">.</span> <span style="font-size:14px;color:#a3a39a;font-family:-apple-system,Arial,sans-serif">' + esc_(title) + '</span></div>' +
    '<div style="padding:16px 20px"><table style="border-collapse:collapse;width:100%">' + rows + '</table><div style="margin-top:14px">' + btns + '</div></div></div>';
}

function bookingMail_(r) {
  const when = ist_(r.slot_start, "EEE d MMM, h:mm a");
  const num = num_(r.whatsapp);
  const start = Utilities.formatDate(new Date(r.slot_start), 'UTC', "yyyyMMdd'T'HHmmss'Z'");
  const end = Utilities.formatDate(new Date(new Date(r.slot_start).getTime() + 15 * 60000), 'UTC', "yyyyMMdd'T'HHmmss'Z'");
  const cal = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Growth call: ' + r.name) +
    '&dates=' + start + '/' + end + '&details=' + encodeURIComponent('WhatsApp: +' + num + (r.business ? '\nBusiness: ' + r.business : '') + (r.note ? '\nNote: ' + r.note : ''));
  const wa = 'https://wa.me/' + num + '?text=' + encodeURIComponent('Hi ' + r.name + ', this is Niraj from Your Social Dost. See you on our call on ' + when + '.');
  MailApp.sendEmail({
    to: OWNER, name: 'dost. alerts',
    subject: '📅 New call booked: ' + r.name + ' · ' + when,
    body: 'New call booked\n' + when + ' (India time)\n' + r.name + ' · +' + num + (r.business ? '\n' + r.business : '') + (r.note ? '\nNote: ' + r.note : '') + '\n\nAdmin: ' + ADMIN,
    htmlBody: card_('New call booked', [
      ['When', '<b style="font-size:18px">' + esc_(when) + '</b> <span style="color:#8c8c84">India time</span>'],
      ['Name', esc_(r.name)], ['WhatsApp', '+' + esc_(num)], ['Business', esc_(r.business)], ['Note', esc_(r.note)], ['Came from', esc_(r.source)]
    ], [['WhatsApp them', wa, '#1faa59'], ['Add to Calendar', cal, '#ccff00', '#0d0d0b'], ['Open admin', ADMIN]])
  });
}

function enquiryMail_(r) {
  const items = (r.items || []).map(function (i) {
    return esc_((i.qty || 1) + ' × ' + i.name + (i.plan ? ' (' + i.plan + ')' : '')) + ' — ' + inr_((+i.price || 0) * (+i.qty || 1));
  }).join('<br>');
  const num = r.phone ? num_(r.phone) : '';
  const who = r.name || r.email || (num ? '+' + num : 'A visitor');
  const btns = [['Open admin', ADMIN]];
  if (num) btns.unshift(['WhatsApp them', 'https://wa.me/' + num, '#1faa59']);
  MailApp.sendEmail({
    to: OWNER, name: 'dost. alerts',
    subject: '🛒 New order enquiry: ' + inr_(r.total) + ' · ' + who,
    body: 'New order enquiry: ' + inr_(r.total) + '\n' + who + (r.business ? '\n' + r.business : '') + '\n\nAdmin: ' + ADMIN,
    htmlBody: card_('New order enquiry', [
      ['Total', '<b style="font-size:18px">' + inr_(r.total) + '</b>'], ['Packages', items],
      ['Name', esc_(r.name)], ['WhatsApp', num ? '+' + esc_(num) : ''], ['Email', esc_(r.email)], ['Business / note', esc_(r.business)],
      ['When', esc_(ist_(r.created_at || new Date(), "EEE d MMM, h:mm a"))]
    ], btns)
  });
}

function paymentMail_(r) {
  const items = (r.items || []).map(function (i) {
    return esc_((i.qty || 1) + ' × ' + i.name + (i.plan ? ' (' + i.plan + ')' : '')) + ' — ' + inr_((+i.price || 0) * (+i.qty || 1));
  }).join('<br>');
  const num = r.phone ? num_(r.phone) : '';
  const who = r.name || r.email || 'A customer';
  const tick = (r.items || []).some(function (i) { return i.id === 'tickdost'; });
  const btns = [['View receipt', SITE + '/receipt?o=' + encodeURIComponent(r.id), '#ccff00', '#0d0d0b'], ['Open admin', ADMIN + '#orders']];
  if (num) btns.unshift(['WhatsApp them', 'https://wa.me/' + num + '?text=' + encodeURIComponent('Hi ' + String(r.name || '').split(' ')[0] + ', thank you for your payment! Your receipt: ' + SITE + '/receipt?o=' + r.id), '#1faa59']);
  MailApp.sendEmail({
    to: OWNER, name: 'dost. alerts',
    subject: '💰 Payment received: ' + inr_(r.amount) + ' · ' + who,
    body: 'Payment received: ' + inr_(r.amount) + '\n' + who + (r.email ? '\n' + r.email : '') + (num ? '\n+' + num : '') + '\nReceipt ' + (r.receipt_no || '') + '\n\nAdmin: ' + ADMIN,
    htmlBody: card_('Payment received', [
      ['Amount', '<b style="font-size:18px">' + inr_(r.amount) + '</b>'], ['For', items],
      ['Name', esc_(r.name)], ['Email', esc_(r.email)], ['WhatsApp', num ? '+' + esc_(num) : ''],
      ['Receipt', esc_(r.receipt_no)], ['Paid by', esc_(r.method)],
      ['TickDost', tick ? 'Switched on automatically for ' + esc_(r.email) : ''],
      ['Note', esc_(r.note)], ['When', esc_(ist_(r.paid_at || new Date(), "EEE d MMM, h:mm a"))]
    ], btns)
  });
}

// Run this once from the editor to give the script permission to send email, and to see a sample.
function sendTestEmail() {
  bookingMail_({ id: 0, slot_start: new Date(Date.now() + 864e5).toISOString(), name: 'Test booking', whatsapp: '919999999999', business: 'Sample business', note: 'This is a test email from your alerts script.', source: 'test' });
}
