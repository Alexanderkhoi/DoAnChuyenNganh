import { CHAT_TOOL_DECLARATIONS, executeChatTool } from './tools.js';

function hasGeminiKey() {
  return Boolean(process.env.GEMINI_API_KEY);
}

async function fallbackDbReply(userMessage, context) {
  const text = userMessage.toLowerCase();

  if (text.includes('nhân viên') || text.includes('tư vấn') || text.includes('gặp người')) {
    await executeChatTool('request_handoff', {}, context);
    return {
      reply: 'Tôi đã chuyển cuộc trò chuyện sang nhân viên hỗ trợ. Nhân viên sẽ phản hồi bạn trong giây lát.',
      cars: [],
      handedOff: true,
    };
  }

  if (text.includes('đơn') || text.includes('lịch sử') || text.includes('gia hạn')) {
    const res = await executeChatTool('get_my_bookings', {}, context);
    if (res.error) {
      return { reply: res.error, cars: [] };
    }
    if (!res.bookings?.length) {
      return { reply: 'Bạn chưa có đơn thuê nào trên hệ thống.', cars: [] };
    }
    const summary = res.bookings
      .map((b) => `- ${b.code}: ${b.vehicle_name} (${b.status})`)
      .join('\n');
    return { reply: `Các đơn thuê gần đây của bạn:\n${summary}`, cars: [] };
  }

  if (text.includes('ekyc') || text.includes('xác thực')) {
    const res = await executeChatTool('get_my_ekyc_status', {}, context);
    if (res.error) return { reply: res.error, cars: [] };
    return { reply: `Trạng thái eKYC hiện tại của bạn: ${res.ekyc?.status || 'NONE'}.`, cars: [] };
  }

  if (text.includes('điều kiện') || text.includes('chính sách') || text.includes('cọc') || text.includes('hủy') || text.includes('giấy tờ')) {
    const res = await executeChatTool('search_policies', { keyword: text.includes('cọc') ? 'cọc' : text.includes('hủy') ? 'hủy' : '' }, context);
    const lines = [
      ...(res.policies || []).slice(0, 2).map((p) => `${p.title}: ${p.body}`),
      ...(res.faqs || []).slice(0, 2).map((f) => `${f.question} — ${f.answer}`),
    ];
    return { reply: lines.join('\n\n') || 'Bạn có thể xem chi tiết tại trang Hướng dẫn thuê xe.', cars: [] };
  }

  if (text.includes('liên hệ') || text.includes('hotline') || text.includes('địa chỉ')) {
    const res = await executeChatTool('get_contact_info', {}, context);
    return { reply: res.contact?.body || 'Hotline: 1900 1234', cars: [] };
  }

  const seats = text.includes('7 chỗ') ? 7 : text.includes('4 chỗ') ? 4 : text.includes('5 chỗ') ? 5 : undefined;
  const fuel = text.includes('điện') ? 'Điện' : text.includes('dầu') ? 'Dầu diesel' : undefined;
  const brands = ['toyota', 'mazda', 'kia', 'hyundai', 'vinfast', 'vf3', 'vf5', 'vf6', 'vf7', 'vf8', 'vf9', 'raize', 'camry', 'fortuner', 'veloz', 'seltos', 'sorento', 'carnival', 'tucson', 'accent', 'elantra', 'sportage', 'custin', 'stargazer', 'cerato'];
  const matchedBrand = brands.find((b) => text.includes(b));

  const toVnd = (numStr, unitHint = '') => {
    const raw = Number(String(numStr).replace(/[.,]/g, ''));
    if (!Number.isFinite(raw) || raw <= 0) return undefined;
    if (unitHint.includes('triệu') || unitHint.includes('tr')) return raw * 1000000;
    if (raw < 50) return raw * 1000000;
    if (raw < 10000) return raw * 1000;
    return raw;
  };

  let minPrice;
  let maxPrice;
  const rangeMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|triệu|tr)?\s*(?:-|–|đến|tới)\s*(\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|triệu|tr)?/i);
  if (rangeMatch) {
    const unitFallback = rangeMatch[4] || rangeMatch[2] || '';
    minPrice = toVnd(rangeMatch[1], rangeMatch[2] || unitFallback);
    maxPrice = toVnd(rangeMatch[3], unitFallback);
  } else {
    const underMatch = text.match(/(?:dưới|tối đa|<=|không quá)\s*(\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|triệu|tr)?/i);
    if (underMatch) maxPrice = toVnd(underMatch[1], underMatch[2] || '');
    const overMatch = text.match(/(?:trên|từ|tối thiểu|>=)\s*(\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|triệu|tr)?/i);
    if (overMatch) minPrice = toVnd(overMatch[1], overMatch[2] || '');
  }

  const hasFilter = Boolean(seats || fuel || matchedBrand || minPrice || maxPrice || text.includes('xe') || text.includes('giá') || text.includes('thuê'));
  if (hasFilter) {
    const searchRes = await executeChatTool('search_cars', { q: matchedBrand, seats, fuel, minPrice, maxPrice }, context);
    if (searchRes.cars?.length) {
      return {
        reply: `Tôi tìm thấy ${searchRes.cars.length} xe phù hợp với yêu cầu của bạn:`,
        cars: searchRes.cars,
      };
    }
    if (seats || fuel || matchedBrand || minPrice || maxPrice) {
      return {
        reply: 'Hiện tại không có xe nào khớp đúng tiêu chí/khoảng giá bạn vừa yêu cầu. Bạn có thể mở rộng khoảng giá hoặc xem tất cả xe tại trang Thuê xe.',
        cars: [],
      };
    }
  }
  return {
    reply: 'Tôi có thể hỗ trợ tìm xe, báo giá, giải đáp điều kiện thuê hoặc kiểm tra đơn thuê của bạn.',
    cars: [],
  };
}

export async function generateChatbotReply({ history, userMessage, settings, context }) {
  if (!hasGeminiKey()) {
    return fallbackDbReply(userMessage, context);
  }

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;

  const systemInstruction = [
    'Bạn là trợ lý ảo CARRENT AI hỗ trợ thuê xe tự lái bằng tiếng Việt, lịch sự, trả lời đúng trọng tâm câu hỏi của khách.',
    'CARRENT AI hiện chỉ cung cấp dịch vụ thuê xe tự lái tại khu vực Đà Nẵng và Quảng Nam (văn phòng: 208 Núi Thành, Hải Châu, TP. Đà Nẵng).',
    'Chỉ trả lời dựa trên dữ liệu từ các công cụ (tools). Không tự bịa giá xe, lịch trống hoặc trạng thái đơn.',
    'Khi khách hỏi khoảng giá (ví dụ "700-800", "700k-800k", "từ 700 đến 800"), hiểu là 700.000đ - 800.000đ/ngày và truyền đầy đủ minPrice, maxPrice (tính bằng VND) vào search_cars. Nếu không có xe nào khớp đúng tiêu chí thì báo rõ là không có xe phù hợp.',
    'Không thực hiện đặt xe hay thanh toán thay người dùng; chỉ cung cấp thông tin và hướng dẫn.',
    settings?.system_prompt_extra || '',
  ]
    .filter(Boolean)
    .join('\n');

  const contents = [
    ...history.slice(-16).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: userMessage }] },
  ];

  let attachedCars = [];
  let handedOff = false;

  for (let step = 0; step < 3; step += 1) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        tools: [{ functionDeclarations: CHAT_TOOL_DECLARATIONS }],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error('Gemini chatbot HTTP error:', res.status, errBody.slice(0, 300));
      return fallbackDbReply(userMessage, context);
    }

    const data = await res.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    const fnCall = parts.find((p) => p.functionCall);

    if (!fnCall) {
      const textReply = parts.map((p) => p.text).filter(Boolean).join('\n').trim();
      return { reply: textReply || 'Tôi có thể hỗ trợ gì thêm cho bạn?', cars: attachedCars, handedOff };
    }

    const { name, args } = fnCall.functionCall;
    const toolResult = await executeChatTool(name, args || {}, context);
    if (toolResult.cars) attachedCars = toolResult.cars;
    if (toolResult.handedOff) handedOff = true;

    contents.push({ role: 'model', parts });
    contents.push({
      role: 'user',
      parts: [{ functionResponse: { name, response: toolResult } }],
    });
  }

  return fallbackDbReply(userMessage, context);
}
