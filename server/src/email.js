import nodemailer from 'nodemailer';

export async function sendRegistrationOtp(to, code) {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    const error = new Error('SMTP_NOT_CONFIGURED');
    error.code = 'SMTP_NOT_CONFIGURED';
    throw error;
  }

  const port = Number(process.env.SMTP_PORT || 465);
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  await transporter.sendMail({
    from: process.env.SMTP_FROM || SMTP_USER,
    to,
    subject: 'Mã xác nhận đăng ký Carent AI',
    text: `Mã xác nhận của bạn là ${code}. Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu đăng ký, hãy bỏ qua email này.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#14213b"><h2>Xác nhận email Carent AI</h2><p>Mã xác nhận đăng ký của bạn:</p><p style="font-size:30px;font-weight:bold;letter-spacing:8px;color:#142f63">${code}</p><p>Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu đăng ký, hãy bỏ qua email này.</p></div>`,
  });
}
