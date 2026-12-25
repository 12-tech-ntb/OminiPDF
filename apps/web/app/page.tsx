import Image from "next/image";
import Link from "next/link";
import { LocaleRedirect } from "@/components/LocaleRedirect";

export default function RootPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f5f5fa] px-6 text-center">
      <LocaleRedirect />
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="flex items-center justify-center gap-2.5">
          <Image
            src="/logo.png"
            alt="OmniPDF"
            width={40}
            height={40}
            className="h-10 w-10 object-contain"
            priority
          />
          <h1 className="text-2xl font-extrabold tracking-tight text-[#16161a]">
            OmniPDF
          </h1>
        </div>
        <p className="mt-3 text-sm leading-6 text-[#64748b]">
          100% client-side PDF tools. Choose your preferred language:
        </p>
        <nav aria-label="Language selection" className="mt-6 flex justify-center gap-3">
          <Link
            href="/en"
            className="rounded-xl bg-[#e5322d] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#c8231e]"
          >
            English (/en)
          </Link>
          <Link
            href="/vi"
            className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#33333b] transition-colors hover:bg-gray-50"
          >
            Tiếng Việt (/vi)
          </Link>
        </nav>
      </div>
    </main>
  );
}
