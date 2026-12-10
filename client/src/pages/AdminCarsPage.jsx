import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { getCars, getCarTypes } from '../lib/carApi.js';
import {
  createAdminCar,
  createCarType,
  deleteAdminCar,
  deleteCarType,
  updateAdminCar,
  updateCarStatus,
  updateCarType,
} from '../lib/adminApi.js';
import { formatDateTime, formatVnd, resolveAssetUrl } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES } from '../lib/roles.js';

const DN_QN_LOCATIONS = [
  'Hải Châu, Đà Nẵng',
  'Sơn Trà, Đà Nẵng',
  'Ngũ Hành Sơn, Đà Nẵng',
  'Cẩm Lệ, Đà Nẵng',
  'Sân bay Quốc tế Đà Nẵng',
  'TP. Hội An, Quảng Nam',
  'TP. Tam Kỳ, Quảng Nam',
];

const EMPTY_CAR_FORM = {
  name: '',
  brand: 'Toyota',
  licensePlate: '',
  seats: '5',
  transmission: 'Số tự động',
  fuel: 'Xăng',
  location: 'Hải Châu, Đà Nẵng',
  pricePerDay: '800000',
  depositAmount: '3000000',
  vehicleTypeId: '',
  description: '',
};

const EMPTY_TYPE_FORM = {
  name: '',
  seats: 5,
  description: '',
};

export default function AdminCarsPage({ mode, initialTab = 'cars' }) {
  const { user } = useAuth();
  const location = useLocation();
  const isAdmin = mode !== 'staff' && user?.role === ROLES.ADMIN;

  const resolvedInitialTab = location.pathname === '/admin/car-types' ? 'types' : initialTab;
  const [activeTab, setActiveTab] = useState(resolvedInitialTab);

  const [cars, setCars] = useState([]);
  const [carTypes, setCarTypes] = useState([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [addOpen, setAddOpen] = useState(false);
  const [editCar, setEditCar] = useState(null);
  const [form, setForm] = useState(EMPTY_CAR_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [error, setError] = useState('');

  const [typeForm, setTypeForm] = useState(EMPTY_TYPE_FORM);
  const [editingTypeId, setEditingTypeId] = useState(null);

  useEffect(() => {
    setActiveTab(location.pathname === '/admin/car-types' ? 'types' : initialTab);
  }, [initialTab, location.pathname]);

  function loadCars() {
    getCars({ q, availableOnly: false, limit: 50 })
      .then((res) => setCars(res.cars || []))
      .catch(() => {});
  }

  function loadCarTypes() {
    getCarTypes()
      .then((res) => setCarTypes(res.carTypes || []))
      .catch(() => {});
  }

  useEffect(() => {
    loadCarTypes();
  }, []);

  useEffect(() => {
    loadCars();
  }, [q]);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (imageFile) fd.append('images', imageFile);
      await createAdminCar(fd);
      setAddOpen(false);
      setForm(EMPTY_CAR_FORM);
      setImageFile(null);
      loadCars();
    } catch (err) {
      setError(err.message);
    }
  }

  function openEditModal(car) {
    setError('');
    setEditCar({
      id: car.id,
      name: car.name || '',
      brand: car.brand || '',
      licensePlate: car.license_plate || '',
      vehicleTypeId: car.vehicle_type_id ? String(car.vehicle_type_id) : '',
      seats: car.seats ? String(car.seats) : '5',
      transmission: car.transmission || 'Số tự động',
      fuel: car.fuel || 'Xăng',
      location: car.location || 'Hải Châu, Đà Nẵng',
      pricePerDay: car.price_per_day !== undefined ? String(car.price_per_day) : '0',
      depositAmount: car.deposit_amount !== undefined ? String(car.deposit_amount) : '0',
      status: car.status || 'AVAILABLE',
      description: car.description || '',
    });
  }

  async function handleUpdate(e) {
    e.preventDefault();
    if (!editCar) return;
    setError('');
    try {
      await updateAdminCar(editCar.id, {
        name: editCar.name,
        brand: editCar.brand,
        licensePlate: editCar.licensePlate,
        vehicleTypeId: editCar.vehicleTypeId ? Number(editCar.vehicleTypeId) : null,
        seats: Number(editCar.seats || 5),
        transmission: editCar.transmission,
        fuel: editCar.fuel,
        location: editCar.location,
        pricePerDay: Number(editCar.pricePerDay || 0),
        depositAmount: Number(editCar.depositAmount || 0),
        status: editCar.status,
        description: editCar.description,
      });
      setEditCar(null);
      loadCars();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleStatusChange(carId, status) {
    setError('');
    try {
      await updateCarStatus(carId, status);
      loadCars();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteCar(carId) {
    setError('');
    try {
      await deleteAdminCar(carId);
      loadCars();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveType(e) {
    e.preventDefault();
    setError('');
    try {
      if (editingTypeId) {
        await updateCarType(editingTypeId, typeForm);
      } else {
        await createCarType(typeForm);
      }
      setTypeForm(EMPTY_TYPE_FORM);
      setEditingTypeId(null);
      loadCarTypes();
      loadCars();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEditType(typeItem) {
    setEditingTypeId(typeItem.id);
    setTypeForm({
      name: typeItem.name || '',
      seats: typeItem.seats || 5,
      description: typeItem.description || '',
    });
  }

  function cancelEditType() {
    setEditingTypeId(null);
    setTypeForm(EMPTY_TYPE_FORM);
  }

  async function handleDeleteType(id) {
    setError('');
    try {
      await deleteCarType(id);
      if (editingTypeId === id) cancelEditType();
      loadCarTypes();
      loadCars();
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    setPage(1);
  }, [q, statusFilter, typeFilter]);

  const carStats = {
    total: cars.length,
    available: cars.filter((c) => c.status === 'AVAILABLE').length,
    rented: cars.filter((c) => c.status === 'RENTED').length,
    maintenance: cars.filter((c) => c.status === 'MAINTENANCE').length,
  };

  const filteredCars = cars.filter((c) => {
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    if (typeFilter !== 'ALL' && String(c.vehicle_type_id || '') !== String(typeFilter)) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredCars.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedCars = filteredCars.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <AdminLayout breadcrumb={activeTab === 'types' ? 'Quản lý xe / Loại xe' : 'Quản lý xe'} mode={mode}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quản lý xe</h1>
          <p className="mt-1 text-xs text-slate-500">Quản lý đội xe, phân loại xe, giá thuê và tình trạng vận hành.</p>
        </div>
        {isAdmin && activeTab === 'cars' && (
          <button
            type="button"
            onClick={() => {
              setError('');
              setAddOpen(true);
            }}
            className="rounded-lg bg-carent px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0d244f]"
          >
            Thêm xe
          </button>
        )}
      </div>

      {isAdmin && (
        <div className="mt-5 flex gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('cars')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'cars' ? 'bg-carent text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Danh sách xe
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('types')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'types' ? 'bg-carent text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Loại xe
          </button>
        </div>
      )}

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}

      {activeTab === 'cars' ? (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Tổng số xe</p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">{carStats.total}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Đang rảnh</p>
              <p className="mt-2 text-2xl font-extrabold text-emerald-700">{carStats.available}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Đang cho thuê</p>
              <p className="mt-2 text-2xl font-extrabold text-carent">{carStats.rented}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Đang bảo trì</p>
              <p className="mt-2 text-2xl font-extrabold text-amber-600">{carStats.maintenance}</p>
            </div>
          </div>

          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Tìm tên xe hoặc biển số..."
                  className="h-10 w-64 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-carent"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none"
                >
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="AVAILABLE">Đang rảnh</option>
                  <option value="RENTED">Đang cho thuê</option>
                  <option value="MAINTENANCE">Đang bảo trì</option>
                  <option value="INACTIVE">Ngừng hoạt động</option>
                </select>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none"
                >
                  <option value="ALL">Tất cả loại xe</option>
                  {carTypes.map((ct) => (
                    <option key={ct.id} value={ct.id}>
                      {ct.name}
                    </option>
                  ))}
                </select>
              </div>
              <span className="text-xs text-slate-400">{filteredCars.length} xe</span>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400">
                    <th className="pb-3 font-semibold">Ảnh xe</th>
                    <th className="pb-3 font-semibold">Tên xe</th>
                    <th className="pb-3 font-semibold">Biển số</th>
                    <th className="pb-3 font-semibold">Loại xe</th>
                    <th className="pb-3 font-semibold">Giá/ngày</th>
                    <th className="pb-3 font-semibold">Trạng thái</th>
                    <th className="pb-3 font-semibold">Ngày cập nhật</th>
                    <th className="pb-3 font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedCars.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="py-10 text-center text-slate-400">
                        Không tìm thấy xe phù hợp.
                      </td>
                    </tr>
                  ) : (
                    paginatedCars.map((car) => (
                      <tr key={car.id}>
                        <td className="py-3">
                          {car.images?.[0] && (
                            <img src={resolveAssetUrl(car.images[0])} alt={car.name} className="h-11 w-16 rounded-lg object-cover" />
                          )}
                        </td>
                        <td className="py-3">
                          <p className="font-bold text-slate-900">{car.name}</p>
                          <p className="text-[11px] text-slate-400">
                            {car.seats} chỗ · {car.transmission} · {car.fuel}
                          </p>
                        </td>
                        <td className="py-3 text-slate-600">{car.license_plate || '—'}</td>
                        <td className="py-3 text-slate-600">{car.type_name || car.brand}</td>
                        <td className="py-3 font-semibold text-slate-800">{formatVnd(car.price_per_day)}</td>
                        <td className="py-3">
                          <select
                            value={car.status}
                            onChange={(e) => handleStatusChange(car.id, e.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold"
                          >
                            <option value="AVAILABLE">Đang rảnh</option>
                            <option value="RENTED">Đang cho thuê</option>
                            <option value="MAINTENANCE">Đang bảo trì</option>
                            <option value="INACTIVE">Ngừng hoạt động</option>
                          </select>
                        </td>
                        <td className="py-3 text-slate-500">{formatDateTime(car.updated_at || car.created_at)}</td>
                        <td className="py-3">
                          <div className="flex gap-2">
                            <Link
                              to={`/cars/${car.slug || car.id}`}
                              className="rounded border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                            >
                              Xem
                            </Link>
                            {isAdmin && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(car)}
                                  className="rounded border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                                >
                                  Sửa
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCar(car.id)}
                                  className="rounded border border-red-200 px-2.5 py-1 text-[11px] font-medium text-red-600"
                                >
                                  Xóa
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
                <span className="text-slate-500">
                  Trang {safePage} / {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </section>
        </>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.5fr]">
          <form onSubmit={handleSaveType} className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {editingTypeId ? 'Cập nhật loại xe' : 'Thêm loại xe mới'}
              </h2>
              {editingTypeId && (
                <button type="button" onClick={cancelEditType} className="text-xs font-medium text-slate-500 hover:underline">
                  Hủy sửa
                </button>
              )}
            </div>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-500">Tên loại xe *</span>
              <input
                required
                value={typeForm.name}
                onChange={(e) => setTypeForm({ ...typeForm, name: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-500">Số chỗ mặc định</span>
              <input
                type="number"
                min="2"
                value={typeForm.seats}
                onChange={(e) => setTypeForm({ ...typeForm, seats: Number(e.target.value) })}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-500">Mô tả</span>
              <textarea
                rows="3"
                value={typeForm.description}
                onChange={(e) => setTypeForm({ ...typeForm, description: e.target.value })}
                className="w-full rounded-lg border border-slate-200 p-3 text-sm"
              />
            </label>
            <button type="submit" className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">
              {editingTypeId ? 'Lưu loại xe' : 'Thêm loại xe'}
            </button>
          </form>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400">
                  <th className="pb-3 font-semibold">Loại xe</th>
                  <th className="pb-3 font-semibold">Số chỗ</th>
                  <th className="pb-3 font-semibold">Mô tả</th>
                  <th className="pb-3 font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {carTypes.map((t) => (
                  <tr key={t.id}>
                    <td className="py-3 font-bold text-slate-900">{t.name}</td>
                    <td className="py-3">{t.seats}</td>
                    <td className="py-3 text-slate-500">{t.description || '—'}</td>
                    <td className="py-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => startEditType(t)}
                          className="rounded border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteType(t.id)}
                          className="rounded border border-red-200 px-2.5 py-1 text-[11px] text-red-600"
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Thêm xe mới</h2>
              <button type="button" onClick={() => setAddOpen(false)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs">
                Đóng
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Tên xe *</span>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Hãng xe *</span>
                  <input required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Biển số</span>
                  <input value={form.licensePlate} onChange={(e) => setForm({ ...form, licensePlate: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Loại xe</span>
                  <select value={form.vehicleTypeId} onChange={(e) => setForm({ ...form, vehicleTypeId: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                    <option value="">Chọn loại xe</option>
                    {carTypes.map((ct) => (
                      <option key={ct.id} value={ct.id}>
                        {ct.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Số chỗ</span>
                  <input type="number" min="2" value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Hộp số</span>
                  <select value={form.transmission} onChange={(e) => setForm({ ...form, transmission: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                    <option value="Số tự động">Số tự động</option>
                    <option value="Số sàn">Số sàn</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Nhiên liệu</span>
                  <select value={form.fuel} onChange={(e) => setForm({ ...form, fuel: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                    <option value="Xăng">Xăng</option>
                    <option value="Dầu">Dầu</option>
                    <option value="Điện">Điện</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Khu vực nhận xe</span>
                  <select value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                    {DN_QN_LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>{loc}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Giá thuê/ngày *</span>
                  <input required type="number" value={form.pricePerDay} onChange={(e) => setForm({ ...form, pricePerDay: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Tiền cọc *</span>
                  <input required type="number" value={form.depositAmount} onChange={(e) => setForm({ ...form, depositAmount: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
              </div>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Mô tả</span>
                <textarea rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-slate-200 p-3 text-sm" />
              </label>
              <label className="block rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-600">
                {imageFile ? imageFile.name : 'Chọn ảnh xe (JPG/PNG)'}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAddOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold">
                  Hủy
                </button>
                <button type="submit" className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">
                  Thêm xe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editCar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Cập nhật xe: {editCar.name}</h2>
              <button type="button" onClick={() => setEditCar(null)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs">
                Đóng
              </button>
            </div>
            <form onSubmit={handleUpdate} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Tên xe *</span>
                  <input required value={editCar.name} onChange={(e) => setEditCar({ ...editCar, name: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Hãng xe *</span>
                  <input required value={editCar.brand} onChange={(e) => setEditCar({ ...editCar, brand: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Biển số</span>
                  <input value={editCar.licensePlate} onChange={(e) => setEditCar({ ...editCar, licensePlate: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Loại xe</span>
                  <select value={editCar.vehicleTypeId} onChange={(e) => setEditCar({ ...editCar, vehicleTypeId: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                    <option value="">Chọn loại xe</option>
                    {carTypes.map((ct) => (
                      <option key={ct.id} value={ct.id}>
                        {ct.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Số chỗ</span>
                  <input type="number" min="2" value={editCar.seats} onChange={(e) => setEditCar({ ...editCar, seats: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Hộp số</span>
                  <select value={editCar.transmission} onChange={(e) => setEditCar({ ...editCar, transmission: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                    <option value="Số tự động">Số tự động</option>
                    <option value="Số sàn">Số sàn</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Nhiên liệu</span>
                  <select value={editCar.fuel} onChange={(e) => setEditCar({ ...editCar, fuel: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                    <option value="Xăng">Xăng</option>
                    <option value="Dầu">Dầu</option>
                    <option value="Điện">Điện</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Khu vực nhận xe</span>
                  <select value={editCar.location} onChange={(e) => setEditCar({ ...editCar, location: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                    {DN_QN_LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>{loc}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Trạng thái</span>
                  <select value={editCar.status} onChange={(e) => setEditCar({ ...editCar, status: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                    <option value="AVAILABLE">Đang rảnh</option>
                    <option value="RENTED">Đang cho thuê</option>
                    <option value="MAINTENANCE">Đang bảo trì</option>
                    <option value="INACTIVE">Ngừng hoạt động</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Giá thuê/ngày *</span>
                  <input required type="number" value={editCar.pricePerDay} onChange={(e) => setEditCar({ ...editCar, pricePerDay: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Tiền cọc *</span>
                  <input required type="number" value={editCar.depositAmount} onChange={(e) => setEditCar({ ...editCar, depositAmount: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
              </div>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Mô tả</span>
                <textarea rows="3" value={editCar.description} onChange={(e) => setEditCar({ ...editCar, description: e.target.value })} className="w-full rounded-lg border border-slate-200 p-3 text-sm" />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditCar(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold">
                  Hủy
                </button>
                <button type="submit" className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
