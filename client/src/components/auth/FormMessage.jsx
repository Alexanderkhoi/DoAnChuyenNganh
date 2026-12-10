export default function FormMessage({ children, success = false }) {
  if (!children) return null;
  return <p className={`mt-3 whitespace-pre-line text-xs leading-5 ${success ? 'text-green-700' : 'text-red-700'}`} role="status">{children}</p>;
}
