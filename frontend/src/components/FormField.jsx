function FormField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  error,
  placeholder,
  autoComplete,
  hint,
  rightElement,
  disabled = false,
  // "app": the quieter signed-in style (sentence-case label, hairline input).
  variant,
  // Any other <input> attribute (inputMode, autoCapitalize, spellCheck, maxLength...).
  ...inputProps
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className={variant === 'app' ? 'mb-1.5 block text-[13px] font-medium text-ink/80' : 'mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink/60'}
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          {...inputProps}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={`w-full rounded-lg border text-sm ${variant === 'app' ? 'h-10 bg-navy-900 px-3' : 'bg-navy-900/60 px-4 py-2.5'} text-ink outline-none transition-all duration-200 placeholder:text-ink/30 focus:bg-navy-900 disabled:cursor-not-allowed disabled:opacity-50 ${
            error
              ? 'border-red-400/60 focus:border-red-400 focus:ring-2 focus:ring-red-400/20'
              : variant === 'app'
                ? 'border-[var(--app-line-strong)] focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20'
                : 'border-ink/15 focus:border-gold-500/70 focus:ring-2 focus:ring-gold-500/20'
          } ${rightElement ? 'pr-11' : ''}`}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">{rightElement}</div>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-red-400">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className={`mt-1.5 text-xs ${variant === 'app' ? 'text-ink/50' : 'text-ink/35'}`}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export default FormField
