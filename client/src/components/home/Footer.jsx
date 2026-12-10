import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-[#102a59] pb-24 pt-8 text-white sm:py-8">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-5 text-sm sm:flex-row sm:items-center sm:pr-48 lg:px-8 lg:pr-56">
        <div>
          <Link to="/" className="font-extrabold tracking-tight">
            CARRENT <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px]">AI</span>
          </Link>
          <p className="mt-1 text-xs text-blue-100/70">Chủ động hành trình tại Đà Nẵng &amp; Quảng Nam · 208 Núi Thành, Hải Châu, TP. Đà Nẵng</p>
        </div>
        <div className="flex flex-wrap gap-5 text-xs text-blue-100">
          <Link to="/cars" className="hover:text-white">Thuê xe</Link>
          <Link to="/guide" className="hover:text-white">Hướng dẫn thuê xe</Link>
          <Link to="/contact" className="hover:text-white">Liên hệ</Link>
          <Link to="/orders" className="hover:text-white">Đơn thuê của tôi</Link>
          <Link to="/profile" className="hover:text-white">Hồ sơ cá nhân</Link>
        </div>
        <p className="text-xs text-blue-100/70">© 2026 CARRENT AI</p>
      </div>
    </footer>
  );
}
