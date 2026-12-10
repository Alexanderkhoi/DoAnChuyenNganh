export default function FormField({ label, className = '', ...inputProps }) {
  return (
    <label className={`mt-3 block ${className}`}>
      <span className="mb-1.5 block text-xs font-medium text-slate-700">{label}</span>
      <input {...inputProps} className="h-[38px] w-full rounded-md border border-slate-200 px-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#31568e] focus:ring-4 focus:ring-blue-900/10" />
    </label>
  );
}
