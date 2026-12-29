"use client";

interface Props {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, onChange }: Props) {
  if (totalPages <= 1) return null;

  // Tampilkan halaman pertama, terakhir, dan sekitar halaman aktif
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1
  );

  const base =
    "min-w-8 h-8 px-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-default";
  const idle = "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800";

  return (
    <nav className="flex flex-wrap items-center justify-center gap-1">
      <button type="button" className={`${base} ${idle}`} disabled={page === 1} onClick={() => onChange(page - 1)}>
        ‹
      </button>
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-1">
          {i > 0 && p - pages[i - 1] > 1 && <span className="text-slate-400">…</span>}
          <button
            type="button"
            className={`${base} ${p === page ? "bg-emerald-600 text-white" : idle}`}
            onClick={() => onChange(p)}
          >
            {p}
          </button>
        </span>
      ))}
      <button type="button" className={`${base} ${idle}`} disabled={page === totalPages} onClick={() => onChange(page + 1)}>
        ›
      </button>
    </nav>
  );
}
