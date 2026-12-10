import nodemailer from 'nodemailer';

function createTransporter() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    const error = new Error('SMTP_NOT_CONFIGURED');
    error.code = 'SMTP_NOT_CONFIGURED';
    throw error;
  }

  const port = Number(process.env.SMTP_PORT || 465);
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

export async function sendRegistrationOtp(to, code) {
  const transporter = createTransporter();
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: 'Mã xác nhận đăng ký Carent AI',
    text: `Mã xác nhận của bạn là ${code}. Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu đăng ký, hãy bỏ qua email này.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#14213b"><h2>Xác nhận email Carent AI</h2><p>Mã xác nhận đăng ký của bạn:</p><p style="font-size:30px;font-weight:bold;letter-spacing:8px;color:#142f63">${code}</p><p>Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu đăng ký, hãy bỏ qua email này.</p></div>`,
  });
}

export async function sendWalletOtp(to, code, { provider, accountIdentifier }) {
  const transporter = createTransporter();
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: `Mã OTP liên kết ví ${provider} - CARRENT AI`,
    text: `Mã OTP xác thực liên kết ví ${provider} (${accountIdentifier}) của bạn là ${code}. Mã có hiệu lực trong 2 phút.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#14213b"><h2>Xác thực liên kết ví ${provider}</h2><p>Bạn đang liên kết tài khoản/ví: <strong>${accountIdentifier}</strong></p><p>Mã OTP của bạn:</p><p style="font-size:30px;font-weight:bold;letter-spacing:8px;color:#142f63">${code}</p><p>Mã có hiệu lực trong 2 phút. Không chia sẻ mã này cho bất kỳ ai.</p></div>`,
  });
}
