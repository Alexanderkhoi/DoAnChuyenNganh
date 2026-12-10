const benefits = [
  { title: 'Xe được xác thực', text: 'Thông tin và chất lượng xe được kiểm tra, để bạn an tâm cầm lái.' },
  { title: 'Chi phí minh bạch', text: 'Giá thuê và phụ phí hiển thị rõ ràng. Không bất ngờ khi thanh toán.' },
  { title: 'Hỗ trợ suốt hành trình', text: 'Đội ngũ hỗ trợ 24/7 luôn sẵn sàng, từ lúc đặt xe đến khi hoàn trả.' },
];

const steps = [
  { number: '01', title: 'Tìm xe', text: 'Chọn xe phù hợp với lịch trình và nhu cầu của bạn.' },
  { number: '02', title: 'Xác thực eKYC', text: 'Xác thực danh tính và giấy phép lái xe trực tuyến.' },
  { number: '03', title: 'Đặt xe & thanh toán', text: 'Kiểm tra thông tin, xác nhận và thanh toán an toàn.' },
  { number: '04', title: 'Nhận xe và khởi hành', text: 'Kiểm tra xe, nhận chìa khóa và bắt đầu hành trình.' },
];

export function BenefitSection() {
  return (
    <section id="benefits" className="scroll-mt-24 bg-white py-12 sm:py-16">
      <div className="mx-auto grid max-w-7xl gap-4 px-5 md:grid-cols-3 lg:px-8">
        {benefits.map((item) => (
          <article key={item.title} className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-bold text-slate-800">{item.title}</h3>
            <p className="mt-1.5 text-sm leading-6 text-slate-500">{item.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function StepsSection() {
  return (
    <section id="how-it-works" className="scroll-mt-24 bg-[#f3f6fb] py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-carent">Đơn giản từ bước đầu</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Thuê xe dễ dàng trong 4 bước</h2>
        <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((item, index) => (
            <article key={item.number} className="relative">
              <div className="flex items-center">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-carent text-xs font-bold text-white">
                  {item.number}
                </span>
                {index < steps.length - 1 && <span className="ml-4 hidden h-px flex-1 bg-slate-300 lg:block" />}
              </div>
              <h3 className="mt-4 font-bold text-slate-800">{item.title}</h3>
              <p className="mt-1.5 max-w-xs text-sm leading-6 text-slate-500">{item.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ReviewsSection() {
  return (
    <section className="py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-carent">Những hành trình đáng nhớ</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">An tâm cầm lái, trọn vẹn niềm vui</h2>
        <div className="mt-7 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center">
          <p className="text-sm font-medium text-slate-600">Chưa có đánh giá từ khách hàng.</p>
          <p className="mt-1 text-xs text-slate-400">Đánh giá thực tế sẽ được hiển thị sau khi khách hàng hoàn thành chuyến đi.</p>
        </div>
      </div>
    </section>
  );
}
