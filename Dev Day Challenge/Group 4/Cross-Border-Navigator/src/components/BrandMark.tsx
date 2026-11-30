interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'w-7 h-7 shrink-0' }: BrandMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="#0F172A" />
      <rect x="1.5" y="1.5" width="29" height="29" rx="5.5" stroke="#1E293B" strokeWidth="1" />
      <path d="M16 5.5V26.5M5.5 16H26.5" stroke="#1E293B" strokeWidth="1.25" strokeLinecap="round" />
      <circle
        cx="16"
        cy="16"
        r="8.5"
        stroke="#334155"
        strokeWidth="1.25"
        strokeDasharray="2.5 2.5"
      />
      <path
        d="M9.5 21.5C11.5 14.5 15.5 11.2 22.5 10.5"
        stroke="#10B981"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M18.2 9.1L23 10.4L20.8 14.8"
        stroke="#34D399"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9.5" cy="21.5" r="2.6" fill="#F8FAFC" />
      <circle cx="22.5" cy="10.5" r="2" fill="#10B981" />
    </svg>
  );
}
