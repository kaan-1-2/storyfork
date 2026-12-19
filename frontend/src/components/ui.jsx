import { Link } from 'react-router-dom';

const buttonVariants = {
  primary: 'button-primary',
  secondary: 'button-secondary',
  danger: 'bg-danger text-white hover:bg-red-900',
};

export function Button({
  children,
  variant = 'primary',
  type = 'button',
  className = '',
  ...props
}) {
  return (
    <button type={type} className={`button ${buttonVariants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function ButtonLink({ children, to, variant = 'primary', className = '', ...props }) {
  return (
    <Link to={to} className={`button ${buttonVariants[variant]} ${className}`} {...props}>
      {children}
    </Link>
  );
}

export function Card({ children, className = '', ...props }) {
  return (
    <article
      className={`rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6 ${className}`}
      {...props}
    >
      {children}
    </article>
  );
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}

        <h1 className="font-serif text-4xl leading-tight text-ink sm:text-5xl">{title}</h1>

        {description && <p className="mt-3 max-w-2xl leading-relaxed text-muted">{description}</p>}
      </div>

      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </header>
  );
}

const alertVariants = {
  error: 'border-danger bg-red-50 text-danger',
  success: 'border-green-700 bg-green-50 text-green-900',
  warning: 'border-amber-700 bg-amber-50 text-amber-950',
  info: 'border-plum bg-lilac text-plum',
};

export function Alert({ children, variant = 'info', title }) {
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border p-4 ${alertVariants[variant]}`}
    >
      {title && <p className="mb-1 font-semibold">{title}</p>}

      <div className="leading-relaxed">{children}</div>
    </div>
  );
}

export function LoadingState({ message = 'Loading...' }) {
  return (
    <div role="status" className="flex min-h-40 flex-col items-center justify-center gap-4 py-10">
      <span
        aria-hidden="true"
        className="h-8 w-8 animate-spin rounded-full border-4 border-lilac border-t-plum motion-reduce:animate-none"
      />

      <p className="text-muted">{message}</p>
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', description, action }) {
  return (
    <Card className="py-12 text-center">
      <h2 className="font-serif text-2xl text-ink">{title}</h2>

      {description && (
        <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">{description}</p>
      )}

      {action && <div className="mt-6">{action}</div>}
    </Card>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this content.',
  onRetry,
}) {
  return (
    <div className="space-y-4">
      <Alert variant="error" title={title}>
        {message}
      </Alert>

      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function StatusBadge({ status }) {
  const variants = {
    draft: 'bg-amber-50 text-amber-900',
    published: 'bg-green-50 text-green-900',
    hidden: 'bg-red-50 text-danger',
  };

  const labels = {
    draft: 'Draft',
    published: 'Published',
    hidden: 'Hidden',
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ${
        variants[status] || 'bg-lilac text-plum'
      }`}
    >
      {labels[status] || status}
    </span>
  );
}
