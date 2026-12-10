import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '../components/home/Navbar.jsx';
import Footer from '../components/home/Footer.jsx';
import { getCarTypes, getCars } from '../lib/carApi.js';
import { formatVnd, resolveAssetUrl } from '../lib/api.js';
import { useFavorites } from '../lib/favorites.js';

const BRANDS = ['Tất cả', 'Toyota', 'Kia', 'Hyundai', 'Mazda', 'VinFast'];
const SEATS = [
  { label: '4 chỗ', value: '4' },
  { label: '5 chỗ', value: '5' },
  { label: '7 chỗ', value: '7' },
];
const TRANSMISSIONS = ['Số tự động', 'Số sàn'];
const FUELS = ['Tất cả', 'Xăng', 'Dầu diesel', 'Điện'];
const LOCATIONS = [
  'Tất cả',
  'Hải Châu, Đà Nẵng',
  'Sơn Trà, Đà Nẵng',
  'Ngũ Hành Sơn, Đà Nẵng',
  'Cẩm Lệ, Đà Nẵng',
  'Sân bay Quốc tế Đà Nẵng',
  'TP. Hội An, Quảng Nam',
  'TP. Tam Kỳ, Quảng Nam',
];

function getRentalDays(from, to) {
  if (!from || !to) return 0;
  const start = new Date(from);
  const end = new Date(to);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return 0;
  return Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
}

export default function CarListPage() {
  const [searchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [brand, setBrand] = useState('Tất cả');
  const [seats, setSeats] = useState(searchParams.get('seats') || '');
  const [fuel, setFuel] = useState('Tất cả');
  const [typeId, setTypeId] = useState('');
  const [transmission, setTransmission] = useState('');
  const [locationFilter, setLocationFilter] = useState('Tất cả');
  const [maxPrice, setMaxPrice] = useState('');
  const [from, setFrom] = useState(searchParams.get('from') || '');
  const [to, setTo] = useState(searchParams.get('to') || '');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sort, setSort] = useState('default');
  const [page, setPage] = useState(1);

  const [carTypes, setCarTypes] = useState([]);
  const [cars, setCars] = useState([]);
  const [facetCars, setFacetCars] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    getCarTypes().then((res) => setCarTypes(res.carTypes || [])).catch(() => {});
    getCars({ limit: 100 }).then((res) => setFacetCars(res.cars || [])).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getCars({
      q,
      brand,
      seats,
      fuel,
      typeId,
      transmission,
      maxPrice,
      from,
      to,
      availableOnly,
      sort,
      page,
      limit: 9,
    })
      .then((res) => {
        if (!active) return;
        setCars(res.cars || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      })
      .catch(() => {
        if (active) setCars([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, brand, seats, fuel, typeId, transmission, maxPrice, from, to, availableOnly, sort, page]);

  function resetFilters() {
    setQ('');
    setBrand('Tất cả');
    setSeats('');
    setFuel('Tất cả');
    setTypeId('');
    setTransmission('');
    setLocationFilter('Tất cả');
    setMaxPrice('');
    setFrom('');
    setTo('');
    setAvailableOnly(true);
    setSort('default');
    setPage(1);
  }

  const rentalDays = getRentalDays(from, to);
  const countSource = facetCars.length > 0 ? facetCars : cars;
  const seatCounts = SEATS.reduce((acc, item) => {
    acc[item.value] = countSource.filter((c) => String(c.seats) === item.value).length;
    return acc;
  }, {});
  const transmissionCounts = TRANSMISSIONS.reduce((acc, item) => {
    acc[item] = countSource.filter((c) => c.transmission === item).length;
    return acc;
  }, {});

  const filteredCars = locationFilter === 'Tất cả'
    ? cars
    : cars.filter((c) => (c.location || '').toLowerCase().includes(locationFilter.toLowerCase()));
  const displayTotal = locationFilter === 'Tất cả' ? total : filteredCars.length;

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-800">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 lg:px-8">
        <div className="text-xs text-slate-500">
          <Link to="/" className="hover:text-carent">Trang chủ</Link> / <span className="font-medium text-slate-800">Thuê xe tự lái</span>
        </div>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Tìm xe phù hợp cho hành trình của bạn</h1>
            <p className="mt-1 text-sm text-slate-500">Thuê xe tự lái tại Đà Nẵng &amp; Quảng Nam · Tự do cầm lái. An tâm từng cây số.</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            Xe xác thực · Giá minh bạch
          </span>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr_auto]">
            <label className="block">
              <span className="mb-1 block text-xs text-slate-500">Tìm theo tên xe / hãng xe</span>
              <input
                type="text"
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
                placeholder="Mazda CX-5, Veloz, VF 8..."
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-500">Ngày, giờ nhận xe</span>
              <input
                type="datetime-local"
                value={from}
                onChange={(e) => { setFrom(e.target.value); setPage(1); }}
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-500">Ngày, giờ trả xe</span>
              <input
                type="datetime-local"
                value={to}
                onChange={(e) => { setTo(e.target.value); setPage(1); }}
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-500">Loại xe</span>
              <select
                value={typeId}
                onChange={(e) => { setTypeId(e.target.value); setPage(1); }}
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-carent"
              >
                <option value="">Tất cả loại xe</option>
                {carTypes.map((ct) => (
                  <option key={ct.id} value={ct.id}>{ct.name}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => setPage(1)}
              className="mt-auto h-11 rounded-lg bg-carent px-6 text-sm font-semibold text-white hover:bg-[#0d244f]"
            >
              Tìm xe
            </button>
          </div>

          {(rentalDays > 0 || maxPrice) && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
              {rentalDays > 0 && (
                <span className="rounded-full bg-blue-50 px-3 py-1 font-semibold text-carent">
                  Thời gian thuê: {rentalDays} ngày
                </span>
              )}
              {maxPrice && (
                <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">
                  Khoảng giá: ≤ {formatVnd(maxPrice)} / ngày
                </span>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900">Bộ lọc</h2>
              <button type="button" onClick={resetFilters} className="text-xs font-semibold text-carent hover:underline">
                Đặt lại
              </button>
            </div>

            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-700">Hãng xe</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {BRANDS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => { setBrand(item); setPage(1); }}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                      brand === item ? 'bg-carent text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold text-slate-700">Số chỗ</p>
              <div className="mt-2 space-y-2">
                {SEATS.map((item) => {
                  const checked = seats === item.value;
                  return (
                    <label key={item.value} className="flex cursor-pointer items-center justify-between text-xs text-slate-600">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => { setSeats(checked ? '' : item.value); setPage(1); }}
                          className="accent-carent"
                        />
                        {item.label}
                      </span>
                      <span className="text-[11px] text-slate-400">({seatCounts[item.value] || 0})</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold text-slate-700">Truyền động</p>
              <div className="mt-2 space-y-2">
                {TRANSMISSIONS.map((item) => {
                  const checked = transmission === item;
                  return (
                    <label key={item} className="flex cursor-pointer items-center justify-between text-xs text-slate-600">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => { setTransmission(checked ? '' : item); setPage(1); }}
                          className="accent-carent"
                        />
                        {item}
                      </span>
                      <span className="text-[11px] text-slate-400">({transmissionCounts[item] || 0})</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold text-slate-700">Khu vực (Đà Nẵng &amp; Quảng Nam)</p>
              <select
                value={locationFilter}
                onChange={(e) => { setLocationFilter(e.target.value); setPage(1); }}
                className="mt-2 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs outline-none focus:border-carent"
              >
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>{loc === 'Tất cả' ? 'Tất cả khu vực' : loc}</option>
                ))}
              </select>
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold text-slate-700">Nhiên liệu</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {FUELS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => { setFuel(item); setPage(1); }}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                      fuel === item ? 'bg-carent text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>Khoảng giá</span>
                <span className="text-carent">{maxPrice ? `≤ ${formatVnd(maxPrice)}` : 'Tất cả'}</span>
              </div>
              <input
                type="range"
                min="500000"
                max="2000000"
                step="50000"
                value={maxPrice || 2000000}
                onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
                className="mt-2 w-full accent-carent"
              />
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(e) => { setAvailableOnly(e.target.checked); setPage(1); }}
                  className="accent-carent"
                />
                Chỉ hiện xe sẵn sàng
              </label>
            </div>

            <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
              <p className="text-xs font-semibold text-slate-900">Cần tư vấn chọn xe?</p>
              <p className="mt-1 text-base font-extrabold text-carent">1900 6868</p>
              <Link to="/contact" className="mt-2 inline-block text-[11px] font-semibold text-carent hover:underline">
                Liên hệ hỗ trợ
              </Link>
            </div>
          </aside>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{displayTotal} xe phù hợp</h2>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <span>Sắp xếp:</span>
                <select
                  value={sort}
                  onChange={(e) => { setSort(e.target.value); setPage(1); }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none"
                >
                  <option value="default">Đề xuất</option>
                  <option value="price_asc">Giá thấp đến cao</option>
                  <option value="price_desc">Giá cao đến thấp</option>
                </select>
              </label>
            </div>

            {loading ? (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Đang tải danh sách xe…
              </div>
            ) : filteredCars.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Không tìm thấy xe phù hợp tiêu chí lọc.
              </div>
            ) : (
              <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredCars.map((car) => {
                  const isBooked = car.status === 'RENTED' || Boolean(car.has_active_booking);
                  const isUnavailable = isBooked || car.status !== 'AVAILABLE';
                  return (
                  <article key={car.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="relative h-44 bg-slate-100">
                      {car.images?.[0] && (
                        <img src={resolveAssetUrl(car.images[0])} alt={car.name} className="h-full w-full object-cover" />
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
                        {(car.promo_label || (car.original_price && Number(car.original_price) > Number(car.price_per_day))) && (
                          <span className="rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                            {car.promo_label || 'Ưu đãi'}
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
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>{car.type_name || car.brand}</span>
                        <span>{car.trip_count ?? 0} chuyến · {car.year}</span>
                      </div>
                      <h3 className="mt-1 text-base font-bold text-slate-900">{car.name}</h3>
                      <p className="mt-1 text-xs text-slate-500">{car.location}</p>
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
                        {car.original_price && Number(car.original_price) > Number(car.price_per_day) && (
                          <span className="mr-2 text-xs text-slate-400 line-through">{formatVnd(car.original_price)}</span>
                        )}
                        <span className="text-base font-bold text-slate-900">{formatVnd(car.price_per_day)}</span>
                        <span className="ml-1 text-xs text-slate-400">/ ngày</span>
                      </div>
                      {isUnavailable ? (
                        <button
                          type="button"
                          disabled
                          className="block w-full cursor-not-allowed rounded-lg bg-slate-200 py-2 text-center text-xs font-semibold text-slate-500"
                        >
                          {isBooked ? 'Đã có lịch' : 'Đang bảo trì'}
                        </button>
                      ) : (
                        <Link
                          to={`/cars/${car.slug || car.id}${from && to ? `?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}` : ''}`}
                          className="block rounded-lg border border-slate-200 py-2 text-center text-xs font-semibold text-slate-700 hover:border-carent hover:text-carent"
                        >
                          Xem chi tiết
                        </Link>
                      )}
                    </div>
                  </article>
                  );
                })}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between">
              <p className="text-xs text-slate-500">
                Trang {page} / {totalPages} ({total} xe)
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 disabled:opacity-50"
                >
                  Trước
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setPage(num)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      page === num ? 'bg-carent text-white' : 'border border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {num}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 disabled:opacity-50"
                >
                  Tiếp
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
