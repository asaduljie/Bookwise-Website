import React from "react";
import Link from "next/link";

export const metadata = {
  title: "Too Many Requests – BookWise",
  description: "You have made too many login attempts. Please wait before trying again.",
};

const Page = () => {
  return (
    <main className="root-container flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <h1 className="font-bebas-neue text-3xl font-bold text-light-100 sm:text-5xl">
        Whoa, Slow Down There, Speedy!
      </h1>
      <p className="mt-3 max-w-xl text-sm text-light-400 sm:text-base">
        You&apos;ve made too many login attempts in a short period. For your
        security, sign-in has been temporarily blocked for this IP address.
        🚦 Please wait <strong className="text-white">1 minute</strong> before
        trying again.
      </p>
      <div className="mt-6 flex gap-4">
        <Link
          href="/sign-in"
          className="rounded-md bg-primary px-5 py-2 text-sm font-semibold text-white transition hover:opacity-80"
        >
          Back to Sign In
        </Link>
      </div>
    </main>
  );
};

export default Page;
