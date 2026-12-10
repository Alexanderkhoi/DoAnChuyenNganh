import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCars } from '../../lib/carApi.js';
import { formatVnd, resolveAssetUrl } from '../../lib/api.js';
import { useFavorites } from '../../lib/favorites.js';

const filters = [
  { id: 'all', label: 'Tất cả', params: {} },
  { id: '5', label: '4–5 chỗ', params: { seats: 5 } },
  { id: '7', label: '7 chỗ', params: { seats: 7 } },
  { id: 'electric', label: 'Xe điện', params: { fuel: 'Điện' } },
];

export default function FeaturedCars() {
  const [active, setActive] = useState('all');
  const [cars, setCars] = useState([]);
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    const selected = filters.find((f) => f.id === active) || filters[0];
    getCars({ ...selected.params, limit: 3 })
      .then((res) => setCars(res.cars || []))
      .catch(() => setCars([]));
  }, [active]);

  return (
    <section id="featured" className="scroll-mt-24 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-carent">Chọn xe, chọn trải nghiệm</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">Xe nổi bật</h2>
            <p className="mt-2 text-sm text-slate-500">Một mình khám phá hay cả nhà vi vu, luôn có chiếc xe dành cho bạn.</p>
          </div>
          <div className="flex gap-2" role="tablist" aria-label="Lọc xe theo loại">
            {filters.map((filter) => (
              <button
                key={filter.id}
                role="tab"
                aria-selected={active === filter.id}
                onClick={() => setActive(filter.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                  active === filter.id ? 'bg-carent text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {cars.map((car) => {
            const isBooked = car.status === 'RENTED' || Boolean(car.has_active_booking);
            const isUnavailable = isBooked || car.status !== 'AVAILABLE';
            return (
            <article key={car.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="relative h-52 overflow-hidden bg-slate-100">
                {car.images?.[0] && (
                  <img src={resolveAssetUrl(car.images[0])} alt={car.name} loading="lazy" className="h-full w-full object-cover transition duration-500 hover:scale-105" />
                )}
                <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      isBooked
                        ? 'bg-amber-500 text-white'
                        : car.status === 'AVAILABLE'
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-600 text-white'
                    }`}
                  >
                    {isBooked ? 'Đang cho thuê' : car.status === 'AVAILABLE' ? 'Còn xe' : 'Bảo trì'}
                  </span>
                  {car.license_plate && (
                    <span className="rounded-full bg-slate-800/85 px-2.5 py-1 text-[11px] font-semibold text-white">
                      {car.license_plate}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => toggleFavorite(car.id)}
                  aria-label={isFavorite(car.id) ? 'Bỏ yêu thích' : 'Yêu thích'}
                  aria-pressed={isFavorite(car.id)}
                  title={isFavorite(car.id) ? 'Đã thích' : 'Yêu thích'}
                  className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border bg-white/95 shadow-sm transition ${
                    isFavorite(car.id)
                      ? 'border-rose-200 text-rose-500'
                      : 'border-slate-200 text-slate-500 hover:border-rose-200 hover:text-rose-500'
                  }`}
                >
                  <svg viewBox="0 0 24 24" fill={isFavorite(car.id) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" className="h-4.5 w-4.5" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                  </svg>
                </button>
              </div>
              <div className="p-4">
                <div className="flex justify-between text-[10px] font-semibold tracking-wide text-slate-400">
                  <span>{car.type_name || car.brand}</span>
                  <span>{car.year}</span>
                </div>
                <h3 className="mt-1 text-lg font-bold text-slate-900">{car.name}</h3>
                <p className="mt-2 text-xs text-slate-500">{car.location}</p>
                <div className="mt-3 flex justify-between border-b border-slate-100 pb-3 text-xs text-slate-500">
                  <span>{car.seats} chỗ</span>
                  <span>{car.transmission}</span>
                  <span>{car.fuel}</span>
                </div>
                {isBooked && (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
                    Xe đã có lịch đặt trong khung giờ này
                  </div>
                )}
                <div className="py-3">
                  <span className="text-lg font-bold text-slate-900">{formatVnd(car.price_per_day)}</span>
                  <span className="ml-1 text-xs text-slate-400">/ ngày</span>
                </div>
                {isUnavailable ? (
                  <button
                    type="button"
                    disabled
                    className="block w-full cursor-not-allowed rounded-lg bg-slate-200 py-2.5 text-center text-xs font-semibold text-slate-500"
                  >
                    {isBooked ? 'Đã có lịch' : 'Đang bảo trì'}
                  </button>
                ) : (
                  <Link
                    to={`/cars/${car.slug || car.id}`}
                    className="block rounded-lg border border-slate-200 py-2.5 text-center text-xs font-semibold text-slate-700 transition hover:border-carent hover:text-carent"
                  >
                    Xem chi tiết
                  </Link>
                )}
              </div>
            </article>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <Link to="/cars" className="inline-block rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:border-carent hover:text-carent">
            Xem tất cả xe
          </Link>
        </div>
      </div>
    </section>
  );
}
