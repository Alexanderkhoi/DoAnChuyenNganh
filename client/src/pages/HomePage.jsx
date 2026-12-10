import { Link } from 'react-router-dom';
import Navbar from '../components/home/Navbar.jsx';
import Footer from '../components/home/Footer.jsx';
import SearchPanel from '../components/home/SearchPanel.jsx';
import FeaturedCars from '../components/home/FeaturedCars.jsx';
import { BenefitSection, ReviewsSection, StepsSection } from '../components/home/HomeSections.jsx';
import { HERO_CAR_IMAGE } from '../data/cars.js';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-slate-800">
      <Navbar />
      <main>
        <section className="bg-[#f3f6fb] pb-10 pt-10 sm:pb-12 sm:pt-14">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="grid items-center gap-9 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
              <div className="py-2">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-carent">
                  <span className="h-0.5 w-5 bg-carent" />
                  Thuê xe tự lái, theo cách của bạn
                </p>
                <h1 className="mt-5 max-w-xl text-4xl font-extrabold leading-[1.13] tracking-tight text-[#122e61] sm:text-5xl">
                  Chủ động mọi hành trình cùng CARRENT AI
                </h1>
                <p className="mt-5 max-w-lg text-base leading-7 text-slate-500">
                  Thuê xe tự lái nhanh chóng, minh bạch và an toàn. Chọn chiếc xe bạn thích, tận hưởng hành trình bạn muốn.
                </p>
                <p className="mt-5 text-sm font-medium text-slate-600">
                  Xe xác thực · Giá rõ ràng · Hỗ trợ 24/7
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link to="/cars" className="rounded-lg bg-carent px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#0d244f]">
                    Khám phá xe
                  </Link>
                  <Link to="/register" className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:border-carent hover:text-carent">
                    Tạo tài khoản
                  </Link>
                </div>
              </div>
              <div className="relative min-h-[280px] overflow-hidden rounded-3xl bg-slate-200 shadow-lg sm:min-h-[370px]">
                <img src={HERO_CAR_IMAGE} alt="Xe tự lái CARRENT AI" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 rounded-xl bg-white/95 px-4 py-3 text-sm font-semibold text-slate-800 shadow-lg">
                  Một chiếc xe. Vạn hành trình.
                </div>
              </div>
            </div>
            <div className="relative z-10 mt-9">
              <SearchPanel />
            </div>
          </div>
        </section>

        <BenefitSection />
        <FeaturedCars />
        <StepsSection />
        <ReviewsSection />

        <section className="pb-16">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-[#102a59] p-8 text-white sm:flex-row sm:items-center sm:p-10">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-200">Hành trình mới bắt đầu từ đây</p>
                <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Xe đã sẵn sàng cho hành trình của bạn</h2>
                <p className="mt-2 text-sm text-blue-100/80">Chọn xe phù hợp. Lên lịch yêu thích. Còn lại, cứ an tâm khởi hành.</p>
              </div>
              <Link to="/cars" className="shrink-0 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-[#102a59] hover:bg-blue-50">
                Tìm xe ngay
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
