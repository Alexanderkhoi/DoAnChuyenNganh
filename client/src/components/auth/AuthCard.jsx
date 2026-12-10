export default function AuthCard({ children, wide = false }) {
  return (
    <section className={`w-full rounded-xl border border-slate-200 bg-white p-5 shadow-[0_8px_28px_rgba(26,47,79,0.08)] sm:p-6 ${wide ? 'max-w-[440px]' : 'max-w-[420px]'}`}>
      {children}
    </section>
  );
}
