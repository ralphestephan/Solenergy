"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";

// Project reel, cropped above the white logo strip the source carries along its
// bottom edge and cut down from a 4K master (~850 MB) to 1280x624. AV1 first
// (~21 MB) for browsers that decode it; H.264 (~33 MB) for everyone else.
const VIDEO = {
  av1: "/videos/hero.av1.mp4",
  h264: "/videos/hero.mp4",
  poster: "/videos/hero-poster.jpg",
} as const;

function useInView<T extends HTMLElement>(opts: IntersectionObserverInit = { threshold: 0.1 }) {
  const ref = useRef<T | null>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) setShow(true);
    }, opts);
    io.observe(el);
    return () => io.disconnect();
  }, [opts]);
  return { ref, show } as const;
}

export default function HeroPremium() {
  const { ref } = useInView<HTMLDivElement>({ threshold: 0.15 });
  const videoRef = useRef<HTMLVideoElement | null>(null);
  // Owner order, 30 Nov 2026: the film ALWAYS plays (Low Power Mode, Save-Data, slow connections). Only Reduce Motion keeps the poster.
  // When Safari/WebKit refuses play(), the SAME clip is swapped in as a looping image (Safari plays an MP4 inside an image).
  const [asImage, setAsImage] = useState<string | null>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || asImage) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      v.pause();
      return;
    }
    // <source> fallback only covers a file the browser refuses up front. One that
    // claims AV1 and then fails to decode it errors on the element and stays
    // blank, so drop to the H.264 file by hand.
    const toH264 = () => {
      if (!v.currentSrc.endsWith(VIDEO.av1)) return;
      v.src = VIDEO.h264;
      v.play().catch(() => {});
    };
    v.addEventListener("error", toH264);
    if (v.error) toH264();
    // SPEED (PageSpeed 19 Nov 2026): the film no longer downloads before the page is usable. It starts after the load
    // event, and the element carries preload="none" and no autoPlay attribute, so nothing is fetched until this runs.
    const webkit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Android|Edg|Firefox/.test(navigator.userAgent);
    let visible = true;
    const swap = () => setAsImage(v.currentSrc || VIDEO.h264);
    // React does not emit the `muted` attribute in server HTML, and iOS refuses
    // to autoplay a video it cannot see is muted -- set it and start playback here.
    let budget = 0;
    const start = () => {
      v.muted = true;
      v.preload = "auto";
      v.play().catch((e: unknown) => {
        if (webkit && e instanceof DOMException && e.name === "NotAllowedError") swap();
      });
      // 1.5 s budget on WebKit: a clip that has not started by then is refused (Low Power Mode).
      window.clearTimeout(budget);
      budget = window.setTimeout(() => {
        if (visible && v.paused && webkit) swap();
      }, 1500);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    // Watchdog: a stalled clip restarts; off screen it pauses silently and resumes in view.
    const dog = window.setInterval(() => {
      if (visible && !document.hidden && v.paused && v.src !== "" && v.preload === "auto") v.play().catch(() => {});
    }, 2000);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) v.pause();
      else if (v.preload === "auto") v.play().catch(() => {});
    });
    io.observe(v);
    return () => {
      window.clearTimeout(budget);
      window.clearInterval(dog);
      io.disconnect();
      v.removeEventListener("error", toH264);
      window.removeEventListener("load", start);
    };
  }, [asImage]);

  return (
    <section
      id="hero"
      ref={ref}
      className="relative min-h-[85vh] lg:min-h-[90vh] flex items-center overflow-hidden"
    >
      {/* Background video, unshaded */}
      <div className="absolute inset-0 bg-zinc-900">
        {asImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="absolute inset-0 h-full w-full object-cover md:object-left"
            src={asImage}
            width={1920}
            height={1080}
            alt=""
            aria-hidden="true"
          />
        ) : (
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover md:object-left"
          poster={VIDEO.poster}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
        >
          <source src={VIDEO.av1} type='video/mp4; codecs="av01.0.05M.08"' />
          <source src={VIDEO.h264} type="video/mp4" />
        </video>
        )}
      </div>

      {/* Content */}
      <div
        className={[
          "relative z-10 mx-auto max-w-7xl px-6 lg:px-8 py-20",
          // No shade over the footage, so the copy carries its own shadow to stay
          // legible on the bright frames (white rooftops, concrete).
          "[text-shadow:0_2px_14px_rgba(0,0,0,0.65),0_1px_3px_rgba(0,0,0,0.5)]",
          // No reveal on the hero (PageSpeed 19 Nov 2026: with the copy at opacity 0 until the hero scrolled into view and then a
          // 1.3 s fade, Lighthouse found no largest-contentful-paint at all on a phone: NO_LCP, no mobile score). The first screen
          // is finished at first paint.
        ].join(" ")}
      >
        <div className="max-w-3xl">
          {/* Tag line: the page badge, drawn as on the Portfolio, Industry Insights and FAQ heroes */}
          <span className="inline-flex items-center px-4 py-2 rounded-full bg-brand-yellow/20 text-brand-yellow text-sm font-semibold uppercase mb-6">
            Powering Lebanon&apos;s Future
          </span>

          {/* Main headline with split color */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold leading-[1.1] tracking-tight text-white mb-6">
            ENERGY SHOULDN&apos;T FAIL.{" "}
            <span className="text-brand-yellow">IT SHOULD THINK.</span>
          </h1>

          {/* Yellow accent line */}
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-1 bg-brand-yellow rounded-full" />
            <div className="w-4 h-1 bg-brand-orange rounded-full" />
          </div>

          {/* Subtitle */}
          <p className="text-lg md:text-xl text-white max-w-2xl mb-10 leading-relaxed">
            At Solenergy, we build smart energy ecosystems—not just solar panels or generators. 
            Welcome to your complete Energy Solutions.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap gap-4">
            <Link
              href="/solutions"
              className="group relative inline-flex items-center gap-3 px-8 py-4 bg-brand-yellow text-zinc-900 font-bold rounded-lg overflow-hidden [text-shadow:none] transition-all duration-300 hover:shadow-[0_0_40px_rgba(244,180,26,0.4)] hover:scale-[1.02]"
            >
              <span className="relative z-10">Explore Solutions</span>
              <svg className="relative z-10 w-5 h-5 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
              {/* Shine effect */}
              <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
            </Link>

            <Link
              href="/contact"
              className="inline-flex items-center gap-3 px-8 py-4 bg-black/25 backdrop-blur-sm text-white font-bold rounded-lg border-2 border-white/40 transition-all duration-300 hover:bg-white/10 hover:border-white/50"
            >
              Get Free Quote
            </Link>
          </div>

          {/* Trust indicators */}
          <div className="mt-12 flex flex-wrap items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-brand-yellow/20 flex items-center justify-center">
                <span className="text-brand-yellow font-bold text-lg">30</span>
              </div>
              <div className="text-white/90 text-sm">
                <div className="font-semibold text-white">Years</div>
                Experience
              </div>
            </div>
            <div className="w-px h-10 bg-white/20 hidden sm:block" />
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-brand-yellow/20 flex items-center justify-center">
                <span className="text-brand-yellow font-bold text-lg">50+</span>
              </div>
              <div className="text-white/90 text-sm">
                <div className="font-semibold text-white">MW</div>
                Installed
              </div>
            </div>
            <div className="w-px h-10 bg-white/20 hidden sm:block" />
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-brand-yellow/20 flex items-center justify-center">
                <span className="text-brand-yellow font-bold text-lg">24/7</span>
              </div>
              <div className="text-white/90 text-sm">
                <div className="font-semibold text-white">Support</div>
                Available
              </div>
            </div>
          </div>
        </div>
      </div>

    </section>
  );
}
