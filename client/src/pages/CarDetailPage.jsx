import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Navbar from '../components/home/Navbar.jsx';
import Footer from '../components/home/Footer.jsx';
import { checkCarAvailability, getCarDetail } from '../lib/carApi.js';
import { getBookingQuote } from '../lib/bookingApi.js';
import { createCarReview, getCarReviews } from '../lib/extraApi.js';
import { formatDateTime, formatVnd, resolveAssetUrl } from '../lib/api.js';
import { useFavorites } from '../lib/favorites.js';
import { useAuth } from '../context/AuthContext.jsx';

const RATING_LABELS = {
  5: 'Tuyệt vời',
  4: 'Hài lòng',
  3: 'Bình thường',
  2: 'Chưa tốt',
  1: 'Rất tệ',
};

const DEFAULT_PICKUP_LOCATIONS = [
  'Sân bay Quốc tế Đà Nẵng',
  'Trung tâm TP. Đà Nẵng (Hải Châu)',
  'Cầu Rồng - Sơn Trà, Đà Nẵng',
  'Phố cổ Hội An, Quảng Nam',
  'Giao xe tận nơi theo yêu cầu',
];

export default function CarDetailPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [car, setCar] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const [startAt, setStartAt] = useState(params.get('from') || '');
  const [endAt, setEndAt] = useState(params.get('to') || '');
  const [pickupType, setPickupType] = useState('BRANCH');
  const [pickupLocation, setPickupLocation] = useState('');
  const [customDeliveryAddress, setCustomDeliveryAddress] = useState('');
  const [quote, setQuote] = useState(null);
  const [available, setAvailable] = useState(true);
  const [quoteError, setQuoteError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reviewsData, setReviewsData] = useState({ reviews: [], averageRating: 0, totalReviews: 0 });
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const { isFavorite, toggleFavorite } = useFavorites();

  function handleShare() {
    const url = window.location.href;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  }

  function loadReviews(carKey) {
    getCarReviews(carKey).then(setReviewsData).catch(() => {});
  }

  useEffect(() => {
    setLoading(true);
    getCarDetail(id)
      .then((res) => {
        setCar(res.car);
        setSelectedImage(res.car?.images?.[0] || '');
        loadReviews(id);
      })
      .catch(() => setCar(null))
      .finally(() => setLoading(false));
  }, [id]);

  async function submitReview(e) {
    e.preventDefault();
    if (!car) return;
    setReviewMsg('');
    try {
      await createCarReview(car.id, { rating, comment });
      setComment('');
      setReviewMsg('Cảm ơn bạn đã gửi đánh giá.');
      loadReviews(car.id);
    } catch (err) {
      setReviewMsg(err.message);
    }
  }

  useEffect(() => {
    if (!car || !startAt || !endAt) {
      setQuote(null);
      setQuoteError('');
      return;
    }
    Promise.all([
      getBookingQuote({ vehicleId: car.id, startAt, endAt, pickupType }),
      checkCarAvailability(car.id, startAt, endAt),
    ])
      .then(([qRes, aRes]) => {
        setQuote(qRes.quote);
        setAvailable(Boolean(aRes.available));
        setQuoteError(aRes.available ? '' : 'Xe đã có lịch đặt trong khoảng thời gian này.');
      })
      .catch((err) => {
        setQuote(null);
        setQuoteError(err.message);
      });
  }, [car, startAt, endAt, pickupType]);

  function proceedBooking() {
    if (!startAt || !endAt) {
      setQuoteError('Vui lòng chọn ngày giờ nhận và trả xe.');
      return;
    }
    if (!pickupLocation) {
      setQuoteError('Vui lòng chọn địa điểm nhận xe.');
      return;
    }
    const finalLocation =
      pickupLocation === 'Giao xe tận nơi theo yêu cầu' ? customDeliveryAddress.trim() : pickupLocation;
    if (pickupLocation === 'Giao xe tận nơi theo yêu cầu' && !finalLocation) {
      setQuoteError('Vui lòng nhập địa chỉ giao xe tận nơi.');
      return;
    }
    if (!available) return;
    const qs = new URLSearchParams({
      car: car.slug || String(car.id),
      from: startAt,
      to: endAt,
      pickupType,
      pickupLocation: finalLocation,
    });
    navigate(`/booking/confirm?${qs.toString()}`);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-800">
        <Navbar />
        <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-12 text-center text-sm text-slate-500">Đang tải thông tin xe…</main>
        <Footer />
      </div>
    );
  }

  if (!car) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-800">
        <Navbar />
        <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-12 text-center">
          <p className="text-base font-bold text-slate-900">Không tìm thấy xe.</p>
          <Link to="/cars" className="mt-4 inline-block text-sm font-semibold text-carent hover:underline">Quay lại danh sách xe</Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-800">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 lg:px-8">
        <div className="text-xs text-slate-500">
          <Link to="/" className="hover:text-carent">Trang chủ</Link> /{' '}
          <Link to="/cars" className="hover:text-carent">Thuê xe</Link> /{' '}
          <span className="font-medium text-slate-800">{car.name}</span>
        </div>

        <div className="mt-5 grid gap-8 lg:grid-cols-[1.55fr_1fr]">
          <div className="space-y-6">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4">
              <div className="relative h-72 overflow-hidden rounded-xl bg-slate-100 sm:h-96">
                {selectedImage && <img src={resolveAssetUrl(selectedImage)} alt={car.name} className="h-full w-full object-cover" />}
                <span className="absolute left-4 top-4 rounded-full bg-slate-900/75 px-3 py-1 text-xs font-medium text-white">
                  {car.status === 'AVAILABLE' ? 'Xe sẵn sàng' : car.status}
                </span>
              </div>
              {car.images?.length > 1 && (
                <div className="mt-3 grid grid-cols-4 gap-3">
                  {car.images.map((img) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => setSelectedImage(img)}
                      className={`h-20 overflow-hidden rounded-lg border-2 ${selectedImage === img ? 'border-carent' : 'border-transparent'}`}
                    >
                      <img src={resolveAssetUrl(img)} alt={car.name} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-carent">{car.type_name || car.brand}</p>
                  <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">{car.name}</h1>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFavorite(car.id)}
                    aria-label={isFavorite(car.id) ? 'Bỏ yêu thích' : 'Yêu thích'}
                    aria-pressed={isFavorite(car.id)}
                    title={isFavorite(car.id) ? 'Đã thích' : 'Yêu thích'}
                    className={`flex h-10 w-10 items-center justify-center rounded-full border transition ${
                      isFavorite(car.id)
                        ? 'border-rose-200 bg-rose-50 text-rose-500'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-rose-500'
                    }`}
                  >
                    <svg viewBox="0 0 24 24" fill={isFavorite(car.id) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="Chia sẻ"
                    title={shareCopied ? 'Đã sao chép liên kết' : 'Chia sẻ'}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-carent hover:text-carent"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
                      <circle cx="18" cy="5" r="2.5" fill="currentColor" stroke="none" />
                      <circle cx="6" cy="12" r="2.5" fill="currentColor" stroke="none" />
                      <circle cx="18" cy="19" r="2.5" fill="currentColor" stroke="none" />
                      <path strokeLinecap="round" d="M8.3 10.9 15.7 6.1M8.3 13.1l7.4 4.8" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">
                  {reviewsData.totalReviews > 0
                    ? `Đánh giá ${reviewsData.averageRating}/5 (${reviewsData.totalReviews})`
                    : 'Chưa có đánh giá'}
                </span>
                <span>·</span>
                <span>{car.trip_count ?? car.trips ?? 0} chuyến</span>
                <span>·</span>
                <span>{car.location}</span>
                <span>·</span>
                <span>Biển số {car.license_plate || '—'}</span>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-5">
                <h2 className="text-base font-bold text-slate-900">Thông số kỹ thuật</h2>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-400">Số chỗ</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800">{car.seats} chỗ</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-400">Truyền động</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800">{car.transmission}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-400">Nhiên liệu</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800">{car.fuel}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-400">Mức tiêu thụ</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800">
                      {car.fuel_consumption || car.consumption
                        ? `${car.fuel_consumption || car.consumption} L/100km`
                        : car.fuel === 'Điện'
                          ? '0 L/100km'
                          : '7.2 L/100km'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-400">Năm sản xuất</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800">{car.year}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-400">Kiểu dáng</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800">{car.type_name || car.brand}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h2 className="text-base font-bold text-slate-900">Mô tả xe</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{car.description}</p>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-bold text-slate-900">Tiện nghi</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {(car.amenities || []).map((item) => (
                  <div key={item} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
                    {item}
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Điều kiện thuê xe</h2>
                <Link to="/guide" className="text-xs font-semibold text-carent hover:underline">Xem đầy đủ điều khoản</Link>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600">{car.rental_terms}</p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">Đánh giá &amp; Bình luận từ khách hàng</h2>
                <span className="text-xs font-semibold text-slate-500">
                  {reviewsData.totalReviews} đánh giá thực tế trên hệ thống
                </span>
              </div>

              <div className="mt-4 grid gap-6 rounded-xl border border-slate-100 bg-slate-50/70 p-5 sm:grid-cols-[170px_1fr] sm:items-center">
                <div className="text-center sm:border-r sm:border-slate-200 sm:pr-5">
                  <p className="text-3xl font-extrabold text-carent">
                    {reviewsData.totalReviews > 0 ? Number(reviewsData.averageRating).toFixed(1) : '5.0'}
                    <span className="text-base font-semibold text-slate-400"> / 5</span>
                  </p>
                  <div className="mt-1.5 flex items-center justify-center gap-1 text-amber-400">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <svg key={star} viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 0 0 .95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.448a1 1 0 0 0-.364 1.118l1.287 3.957c.3.921-.755 1.688-1.54 1.118l-3.368-2.448a1 1 0 0 0-1.175 0l-3.368 2.448c-.784.57-1.838-.197-1.539-1.118l1.287-3.957a1 1 0 0 0-.364-1.118L2.05 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 0 0 .95-.69l1.286-3.957Z" />
                      </svg>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">Dựa trên {reviewsData.totalReviews} lượt đánh giá</p>
                </div>

                <div className="space-y-1.5">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = (reviewsData.reviews || []).filter((r) => Number(r.rating) === star).length;
                    const pct = reviewsData.totalReviews > 0 ? Math.round((count / reviewsData.totalReviews) * 100) : 0;
                    return (
                      <div key={star} className="flex items-center gap-3 text-xs">
                        <span className="flex w-8 items-center justify-end gap-1 font-semibold text-slate-700">
                          {star}
                          <span className="text-amber-400">★</span>
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200/80">
                          <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-6 text-right text-slate-500">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={submitReview} className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-800">Viết đánh giá &amp; bình luận của bạn</p>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          aria-label={`${star} sao`}
                          className={`transition ${star <= rating ? 'text-amber-400' : 'text-slate-300 hover:text-amber-300'}`}
                        >
                          <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 0 0 .95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.448a1 1 0 0 0-.364 1.118l1.287 3.957c.3.921-.755 1.688-1.54 1.118l-3.368-2.448a1 1 0 0 0-1.175 0l-3.368 2.448c-.784.57-1.838-.197-1.539-1.118l1.287-3.957a1 1 0 0 0-.364-1.118L2.05 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 0 0 .95-.69l1.286-3.957Z" />
                          </svg>
                        </button>
                      ))}
                    </div>
                    <span className="text-xs font-bold text-amber-600">{RATING_LABELS[rating]}</span>
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={
                    user
                      ? `Chia sẻ trải nghiệm hoặc đặt câu hỏi về xe với tư cách ${user.fullName}...`
                      : 'Đăng nhập để chia sẻ trải nghiệm hoặc đặt câu hỏi về xe...'
                  }
                  className="mt-3 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700 outline-none focus:border-carent"
                />

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[11px] text-slate-500">
                    {user ? `Đang bình luận với tên: ${user.fullName}` : 'Vui lòng đăng nhập để gửi đánh giá.'}
                  </p>
                  <button
                    type="submit"
                    className="rounded-xl bg-carent px-5 py-2 text-xs font-bold text-white transition hover:bg-[#0d244f]"
                  >
                    Gửi đánh giá
                  </button>
                </div>
                {reviewMsg && <p className="mt-2 text-xs font-medium text-slate-600">{reviewMsg}</p>}
              </form>

              <div className="mt-4 space-y-3">
                {reviewsData.reviews.length === 0 ? (
                  <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-6 text-center text-xs text-slate-500">
                    Chưa có đánh giá nào cho xe này. Hãy là người đầu tiên chia sẻ cảm nhận!
                  </div>
                ) : (
                  reviewsData.reviews.map((r) => (
                    <div key={r.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs">
                      <div className="flex justify-between font-bold text-slate-800">
                        <span>{r.author_name}</span>
                        <span className="text-amber-600">{r.rating}/5 ★</span>
                      </div>
                      <p className="mt-1.5 text-slate-600">{r.comment}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(r.created_at)}</p>
                      {(r.replies || []).map((rep) => (
                        <div key={rep.id} className="mt-2 rounded-lg border border-slate-100 bg-white p-2.5 text-slate-600">
                          <p className="font-bold text-carent">{rep.author_name}</p>
                          <p className="mt-0.5">{rep.comment}</p>
                        </div>
                      ))}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
            <div className="border-b border-slate-100 pb-4">
              <p className="text-2xl font-extrabold text-slate-900">
                {formatVnd(car.price_per_day)} <span className="text-sm font-normal text-slate-500">/ ngày</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">Giá minh bạch, an tâm đặt xe</p>
            </div>

            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Nhận xe</span>
                <input
                  type="datetime-local"
                  value={startAt}
                  onChange={(e) => setStartAt(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Trả xe</span>
                <input
                  type="datetime-local"
                  value={endAt}
                  onChange={(e) => setEndAt(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">
                  Địa điểm nhận xe <span className="text-red-500">*</span>
                </span>
                <select
                  value={pickupLocation}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPickupLocation(val);
                    setPickupType(val === 'Giao xe tận nơi theo yêu cầu' ? 'DELIVERY' : 'BRANCH');
                    if (val !== 'Giao xe tận nơi theo yêu cầu') setCustomDeliveryAddress('');
                  }}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-carent"
                >
                  <option value="">-- Chọn địa điểm nhận xe --</option>
                  {car.location && <option value={car.location}>Bãi xe: {car.location}</option>}
                  {DEFAULT_PICKUP_LOCATIONS.filter((loc) => loc !== car.location).map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </label>
              {pickupLocation === 'Giao xe tận nơi theo yêu cầu' && (
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-700">
                    Địa chỉ giao xe tận nơi <span className="text-red-500">*</span>
                  </span>
                  <input
                    type="text"
                    value={customDeliveryAddress}
                    onChange={(e) => setCustomDeliveryAddress(e.target.value)}
                    placeholder="Nhập số nhà, tên đường, phường/xã, quận/huyện..."
                    className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-carent"
                  />
                </label>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50/70 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <span className="shrink-0 rounded bg-[#ff6600] px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-white">
                  VOUCHER
                </span>
                <span className="text-xs font-bold leading-snug text-[#4a2208]">Áp dụng mã khuyến mãi ở bước sau</span>
              </div>
              <span className="shrink-0 text-xs font-bold text-[#ff6600]">Bước 2 &rsaquo;</span>
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Thời gian thuê</span>
                <span className="font-semibold text-slate-800">{quote ? `${quote.days} ngày` : '—'}</span>
              </div>
              <div className="flex justify-between">
                <span>Phí thuê xe</span>
                <span className="font-semibold text-slate-800">{quote ? formatVnd(quote.rentalAmount) : '—'}</span>
              </div>
              <div className="flex justify-between">
                <span>Phí giao nhận</span>
                <span className="font-semibold text-slate-800">{quote ? formatVnd(quote.deliveryFee) : '—'}</span>
              </div>
              <div className="flex justify-between">
                <span>Cọc giữ xe (thu khi nhận xe)</span>
                <span className="font-semibold text-slate-800">{formatVnd(car.deposit_amount)}</span>
              </div>
            </div>

            <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-4">
              <span className="text-sm font-bold text-slate-900">Tổng tiền thuê</span>
              <span className="text-xl font-extrabold text-carent">{quote ? formatVnd(quote.totalAmount) : '—'}</span>
            </div>

            {quoteError && <p className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{quoteError}</p>}

            <button
              type="button"
              onClick={proceedBooking}
              disabled={!available || car.status !== 'AVAILABLE'}
              className="mt-5 block w-full rounded-lg bg-carent py-3 text-center text-sm font-semibold text-white hover:bg-[#0d244f] disabled:opacity-50"
            >
              Đặt xe ngay
            </button>
            <p className="mt-3 text-center text-xs text-slate-500">
              Bạn cần hoàn tất <Link to="/ekyc" className="font-semibold text-carent hover:underline">xác thực eKYC</Link> trước khi đặt xe.
            </p>
            <div className="mt-3 text-center">
              <Link to="/policies" className="text-xs font-semibold text-carent hover:underline">
                Xem chính sách hủy xe
              </Link>
            </div>
            <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <p className="font-semibold text-slate-800">An tâm mỗi chuyến đi</p>
              <p>Hỗ trợ suốt hành trình</p>
            </div>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
