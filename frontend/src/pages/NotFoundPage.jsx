import { Link, useNavigate } from 'react-router-dom';

function UnpluggedCableIllustration() {
  return (
    <svg
      viewBox="0 0 460 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="my-8 w-full max-w-[360px]"
      aria-hidden="true"
    >
      {/* Left wavy cable: outer dark stroke + inner white fill for uniform line-art ribbon */}
      <path
        d="M 18 112 C 64 114, 72 88, 60 64 C 46 36, 74 16, 108 22 C 142 28, 128 96, 156 96 C 174 96, 184 82, 194 74"
        stroke="#1e293b"
        strokeWidth="13"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 18 112 C 64 114, 72 88, 60 64 C 46 36, 74 16, 108 22 C 142 28, 128 96, 156 96 C 174 96, 184 82, 194 74"
        stroke="#ffffff"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Left female socket connector */}
      <g transform="translate(204 71) rotate(14)">
        <rect
          x="-20"
          y="-9"
          width="10"
          height="18"
          rx="4"
          fill="#f5f3ff"
          stroke="#1e293b"
          strokeWidth="2.8"
        />
        <path
          d="M -12 -14 H 8 C 12 -14 14 -11 14 -8 V 8 C 14 11 12 14 8 14 H -12 C -14 14 -15 11 -15 0 C -15 -11 -14 -14 -12 -14 Z"
          fill="#ffffff"
          stroke="#1e293b"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <line x1="8" y1="-13" x2="8" y2="13" stroke="#7c3aed" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      {/* Right wavy cable */}
      <path
        d="M 442 66 C 412 50, 382 54, 372 78 C 362 104, 384 124, 344 120 C 310 116, 330 34, 294 34 C 276 34, 268 54, 258 64"
        stroke="#1e293b"
        strokeWidth="13"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 442 66 C 412 50, 382 54, 372 78 C 362 104, 384 124, 344 120 C 310 116, 330 34, 294 34 C 276 34, 268 54, 258 64"
        stroke="#ffffff"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Right male plug with two prongs */}
      <g transform="translate(248 67) rotate(14)">
        {/* Two prongs */}
        <rect
          x="-24"
          y="-9"
          width="13"
          height="5"
          rx="2.5"
          fill="#f5f3ff"
          stroke="#1e293b"
          strokeWidth="2.6"
        />
        <rect
          x="-24"
          y="4"
          width="13"
          height="5"
          rx="2.5"
          fill="#f5f3ff"
          stroke="#1e293b"
          strokeWidth="2.6"
        />
        {/* Plug body */}
        <path
          d="M -11 -14 H 6 C 12 -14 16 -8 16 0 C 16 8 12 14 6 14 H -11 C -13 14 -14 11 -14 0 C -14 -11 -13 -14 -11 -14 Z"
          fill="#ffffff"
          stroke="#1e293b"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <rect
          x="13"
          y="-7"
          width="9"
          height="14"
          rx="3.5"
          fill="#f5f3ff"
          stroke="#1e293b"
          strokeWidth="2.8"
        />
        <line x1="-6" y1="-13" x2="-6" y2="13" stroke="#7c3aed" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export default function NotFoundPage({
  code = '404',
  title = 'Page not found',
  description = "Sorry, we couldn't find the page you were looking for :(",
  primaryActionLabel = 'Home',
  primaryActionTo = '/projects',
  secondaryActionLabel = 'Back',
  showBackButton = true,
}) {
  const navigate = useNavigate();

  return (
    <section className="mx-auto my-6 flex min-h-[520px] max-w-2xl flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-6 py-12 text-center shadow-xs sm:px-12">
      <p className="text-6xl leading-none font-black tracking-tight text-slate-900 sm:text-7xl">
        {code}
      </p>

      <h1 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
        {title}
      </h1>

      <p className="mt-2.5 max-w-md text-sm text-slate-500 sm:text-base">{description}</p>

      <UnpluggedCableIllustration />

      <div className="mt-2 flex flex-wrap items-center justify-center gap-4">
        {showBackButton && (
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="min-w-[120px] rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:-translate-y-0.5 hover:bg-slate-800"
          >
            {secondaryActionLabel}
          </button>
        )}

        <Link
          to={primaryActionTo}
          className="inline-flex min-w-[120px] items-center justify-center rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:-translate-y-0.5 hover:bg-violet-700"
        >
          {primaryActionLabel}
        </Link>
      </div>
    </section>
  );
}
