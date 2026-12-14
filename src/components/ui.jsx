// Small shared UI pieces so every page looks the same (Apple-style glass design).

export const inputClass =
  'w-full rounded-xl border border-white/80 bg-white/70 px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink-3 shadow-[inset_0_1px_2px_rgb(0_0_0/0.04)] transition focus:border-accent/60 focus:bg-white focus:outline-none focus:ring-4 focus:ring-accent/15'

export function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[13px] font-medium text-ink-2">{label}</span>
      {children}
    </label>
  )
}

export function Button({ variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-accent text-white shadow-[0_6px_20px_-6px_rgb(0_122_255/0.6)] hover:bg-accent-dark',
    secondary: 'bg-white/70 text-ink border border-white/80 shadow-sm hover:bg-white',
    danger: 'bg-white/60 text-[#ff3b30] border border-white/80 shadow-sm hover:bg-[#ff3b30]/10',
  }
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-[15px] font-medium backdrop-blur transition active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 ${styles[variant]} ${className}`}
      {...props}
    />
  )
}

export function Card({ className = '', ...props }) {
  return <div className={`glass rounded-3xl ${className}`} {...props} />
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[34px] font-bold tracking-tight leading-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-ink-2">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

export function ErrorMessage({ children }) {
  if (!children) return null
  return (
    <p className="rounded-xl border border-[#ff3b30]/20 bg-[#ff3b30]/10 px-3.5 py-2.5 text-sm text-[#d70015]">
      {children}
    </p>
  )
}

export function Loading() {
  return (
    <div className="flex items-center gap-2 text-ink-2">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink-3/40 border-t-accent" />
      Loading…
    </div>
  )
}

export function EmptyState({ children }) {
  return <Card className="p-10 text-center text-ink-2">{children}</Card>
}

export function AppIcon({ size = 'h-9 w-9' }) {
  return (
    <span
      className={`${size} inline-grid place-items-center rounded-[28%] bg-gradient-to-br from-[#5ac8fa] via-[#007aff] to-[#af52de] text-white shadow-[0_6px_16px_-4px_rgb(0_122_255/0.55)]`}
    >
      <svg viewBox="0 0 24 24" className="h-[55%] w-[55%]" fill="currentColor" aria-hidden="true">
        <path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9L12 2zm7 11l.9 2.6 2.6.9-2.6.9L19 20l-.9-2.6-2.6-.9 2.6-.9L19 13z" />
      </svg>
    </span>
  )
}
