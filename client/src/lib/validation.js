const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const PHONE_PATTERN = /^\+?[0-9\s().-]{8,20}$/;

export function validateEmail(email) {
  if (!email.trim()) return 'Email không được để trống.';
  if (!EMAIL_PATTERN.test(email.trim())) return 'Email chưa đúng định dạng.';
  return '';
}

export function getPasswordErrors(password) {
  const errors = [];
  if (!password.trim()) return ['Mật khẩu không được để trống.'];
  if (password.length < 8) errors.push('Mật khẩu phải có ít nhất 8 ký tự.');
  if (!/\p{Lu}/u.test(password)) errors.push('Mật khẩu cần có ít nhất một chữ hoa.');
  if (!/[^\p{L}\p{N}\s]/u.test(password)) errors.push('Mật khẩu cần có ít nhất một ký tự đặc biệt.');
  return errors;
}

export function validateLoginForm(email, password) {
  const errors = [validateEmail(email), ...getPasswordErrors(password)].filter(Boolean);
  return errors;
}

export function validateRegisterForm(form) {
  const errors = [];
  if (form.fullName.trim().length < 2) errors.push('Họ và tên cần có ít nhất 2 ký tự.');
  const emailError = validateEmail(form.email);
  if (emailError) errors.push(emailError);
  if (!PHONE_PATTERN.test(form.phone.trim())) errors.push('Số điện thoại chưa đúng định dạng.');
  errors.push(...getPasswordErrors(form.password));
  if (form.password !== form.confirm) errors.push('Mật khẩu xác nhận chưa khớp.');
  if (!form.terms) errors.push('Bạn cần đồng ý với điều khoản và chính sách bảo mật.');
  return errors;
}
