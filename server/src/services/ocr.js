function normalizeDob(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  return null;
}

async function extractWithGemini({
  cccdFrontBuffer,
  cccdFrontMime,
  cccdBackBuffer,
  cccdBackMime,
  licenseBuffer,
  licenseMime,
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const parts = [
    {
      text: [
        'Bạn là hệ thống kiểm tra và trích xuất thông tin eKYC (CCCD & GPLX Việt Nam).',
        'Người dùng tải lên 3 ảnh theo đúng thứ tự: Ảnh 1 (Mặt trước CCCD), Ảnh 2 (Mặt sau CCCD), Ảnh 3 (Mặt trước GPLX).',
        'QUY TẮC KIỂM TRA:',
        '- CHẤP NHẬN (true) cả giấy tờ thật lẫn ảnh mẫu / ảnh mô phỏng / ảnh thiết kế giả lập (mock/demo) miễn là có hình thức, bố cục và nội dung nhận diện được là:',
        '  + Ảnh 1 (Mặt trước CCCD): thẻ Căn cước công dân / CMND có quốc huy, tiêu đề CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM / CĂN CƯỚC CÔNG DÂN, số CCCD, họ tên, ảnh chân dung.',
        '  + Ảnh 2 (Mặt sau CCCD): mặt sau thẻ CCCD có đặc điểm nhận dạng, vân tay hoặc chip điện tử, dòng mã MRZ (IDVNM...) hoặc phần ký của Cục Cảnh sát QLHC về TTXH.',
        '  + Ảnh 3 (Mặt trước GPLX): thẻ Giấy phép lái xe có tiêu đề GIẤY PHÉP LÁI XE / DRIVER\'S LICENSE, số GPLX, hạng bằng lái (A1, B1, B2, C...).',
        '- TỪ CHỐI (false) nếu ảnh là ảnh chụp màn hình tin nhắn/web, mã QR chuyển khoản/VietQR, phong cảnh, đồ vật, ảnh chân dung thông thường không phải thẻ giấy tờ, ảnh không đọc được, hoặc đặt nhầm vị trí (ví dụ đưa mặt sau CCCD vào ô mặt trước, hoặc đưa CCCD vào ô GPLX).',
        'Trả về DUY NHẤT một JSON hợp lệ (không markdown) với cấu trúc:',
        '{',
        '  "validation": {',
        '    "isCccdFront": true,',
        '    "isCccdBack": true,',
        '    "isLicense": true,',
        '    "cccdFrontReason": "",',
        '    "cccdBackReason": "",',
        '    "licenseReason": ""',
        '  },',
        '  "fullName": "",',
        '  "idNumber": "",',
        '  "dateOfBirth": "YYYY-MM-DD",',
        '  "address": "",',
        '  "licenseNumber": "",',
        '  "licenseClass": ""',
        '}',
        'Nếu ảnh nào bị false, hãy ghi lý do ngắn gọn, rõ ràng bằng tiếng Việt vào trường *Reason tương ứng. Nếu true thì để *Reason là chuỗi rỗng "".',
        'Nếu trường thông tin OCR nào không đọc được thì để chuỗi rỗng "".',
      ].join('\n'),
    },
  ];

  if (cccdFrontBuffer) {
    parts.push({ text: 'Ảnh 1 (Mặt trước CCCD):' });
    parts.push({
      inlineData: {
        mimeType: cccdFrontMime || 'image/jpeg',
        data: cccdFrontBuffer.toString('base64'),
      },
    });
  }
  if (cccdBackBuffer) {
    parts.push({ text: 'Ảnh 2 (Mặt sau CCCD):' });
    parts.push({
      inlineData: {
        mimeType: cccdBackMime || 'image/jpeg',
        data: cccdBackBuffer.toString('base64'),
      },
    });
  }
  if (licenseBuffer) {
    parts.push({ text: 'Ảnh 3 (Mặt trước GPLX):' });
    parts.push({
      inlineData: {
        mimeType: licenseMime || 'image/jpeg',
        data: licenseBuffer.toString('base64'),
      },
    });
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error('Gemini OCR HTTP error:', res.status, errText.slice(0, 300));
    return null;
  }

  const data = await res.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  const v = parsed.validation || {};
  return {
    validation: {
      isCccdFront: v.isCccdFront !== false,
      isCccdBack: v.isCccdBack !== false,
      isLicense: v.isLicense !== false,
      cccdFrontReason: String(v.cccdFrontReason || '').trim(),
      cccdBackReason: String(v.cccdBackReason || '').trim(),
      licenseReason: String(v.licenseReason || '').trim(),
    },
    fullName: String(parsed.fullName || '').trim(),
    idNumber: String(parsed.idNumber || '').trim(),
    dateOfBirth: normalizeDob(parsed.dateOfBirth),
    address: String(parsed.address || '').trim(),
    licenseNumber: String(parsed.licenseNumber || '').trim(),
    licenseClass: String(parsed.licenseClass || 'B2').trim() || 'B2',
    raw: { mode: 'gemini', parsed, data },
  };
}

export async function extractOcrFromDocuments({
  cccdFrontBuffer,
  cccdFrontMime,
  cccdBackBuffer,
  cccdBackMime,
  licenseBuffer,
  licenseMime,
}) {
  const provider = (process.env.OCR_PROVIDER || 'gemini').toLowerCase();

  if (provider === 'gemini' && process.env.GEMINI_API_KEY) {
    try {
      const geminiResult = await extractWithGemini({
        cccdFrontBuffer,
        cccdFrontMime,
        cccdBackBuffer,
        cccdBackMime,
        licenseBuffer,
        licenseMime,
      });
      if (geminiResult) return geminiResult;
    } catch (error) {
      console.error('Gemini OCR error:', error.message);
    }
  }

  if (provider === 'fpt' && process.env.FPT_AI_API_KEY) {
    try {
      const result = { fullName: '', idNumber: '', dateOfBirth: null, address: '', licenseNumber: '', licenseClass: '', raw: {} };
      if (cccdFrontBuffer) {
        const form = new FormData();
        form.append('image', new Blob([cccdFrontBuffer], { type: cccdFrontMime || 'image/jpeg' }), 'cccd.jpg');
        const res = await fetch('https://api.fpt.ai/vision/idr/vnm', {
          method: 'POST',
          headers: { 'api-key': process.env.FPT_AI_API_KEY },
          body: form,
        });
        const data = await res.json();
        const item = data?.data?.[0] || {};
        result.fullName = item.name || '';
        result.idNumber = item.id || '';
        result.dateOfBirth = normalizeDob(item.dob);
        result.address = item.address || '';
        result.raw.cccd = data;
      }
      if (licenseBuffer) {
        const form = new FormData();
        form.append('image', new Blob([licenseBuffer], { type: licenseMime || 'image/jpeg' }), 'gplx.jpg');
        const res = await fetch('https://api.fpt.ai/vision/dlr/vnm', {
          method: 'POST',
          headers: { 'api-key': process.env.FPT_AI_API_KEY },
          body: form,
        });
        const data = await res.json();
        const item = data?.data?.[0] || {};
        result.licenseNumber = item.id || '';
        result.licenseClass = item.class || '';
        result.raw.license = data;
      }
      return result;
    } catch (error) {
      console.error('FPT OCR error:', error.message);
    }
  }

  return {
    fullName: '',
    idNumber: '',
    dateOfBirth: null,
    address: '',
    licenseNumber: '',
    licenseClass: 'B2',
    raw: { mode: 'manual', note: 'Chưa điền GEMINI_API_KEY hoặc FPT_AI_API_KEY, người dùng tự xác nhận thông tin.' },
  };
}
