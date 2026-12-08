"use client";

import { ScrollReveal } from "../ui/ScrollReveal";


import { useEffect, useState, useRef } from "react";
import { useGetReviewsQuery, type Review } from "@/redux/api/orderApi";

type DisplayReview = {
  quote: string;
  name: string;
  location: string;
  avatar: string;
};

export default function Reviews() {
  const { data: reviewsData } = useGetReviewsQuery({ limit: 6 });
  const realReviews: Review[] = reviewsData?.reviews ?? [];
  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Only real reviews from the API are shown (no static fallback).
  const displayReviews: DisplayReview[] = realReviews.slice(0, 6).map((r: Review): DisplayReview => {
      const name = r.order?.customer?.fullName || "Verified Customer";
      const avatar = name.split(" ").map((n: string) => n[0]).join("").substring(0, 2).toUpperCase();
      return {
        quote: r.description || "Excellent service, highly recommended!",
        name: name,
        location: r.order?.serviceCategoryName || "India",
        avatar: avatar,
      };
  });

  useEffect(() => {
    const track = trackRef.current;
    const activeCard = cardRefs.current[activeIndex];
    if (!track || !activeCard) return;
    const wrapWidth = track.parentElement?.clientWidth || 0;
    const offset =
      activeCard.offsetLeft - (wrapWidth / 2 - activeCard.clientWidth / 2);
    track.style.transform = `translateX(${-offset}px)`;
  }, [activeIndex, displayReviews]);

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + displayReviews.length) % displayReviews.length);
    resetAutoplay();
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % displayReviews.length);
    resetAutoplay();
  };

  // Autoplay: advance every 3s, pause briefly after manual interaction
  const autoplayRef = useRef<NodeJS.Timeout | null>(null);
  const resetAutoplay = () => {
    if (autoplayRef.current) clearInterval(autoplayRef.current);
    autoplayRef.current = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % displayReviews.length);
    }, 3000);
  };
  useEffect(() => {
    if (displayReviews.length === 0) return;
    resetAutoplay();
    return () => {
      if (autoplayRef.current) clearInterval(autoplayRef.current);
    };
  }, [displayReviews.length]);

  const hasReviews = displayReviews.length > 0;

  return (
    <section
      id="reviews"
      className="py-[100px] px-[24px] md:px-[48px] bg-[var(--ground)]"
    >
      <div className="max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="text-center mb-[48px] md:mb-[80px]">
          <ScrollReveal delay={0}>
            <p className="text-[15px] sm:text-[20px] font-bold tracking-[0.15em] text-[var(--gold)] uppercase mb-[16px] md:mb-[24px]">
              WHAT OUR CUSTOMERS SAY
            </p>
          </ScrollReveal>
          <ScrollReveal delay={150}>
            <h2
              className="text-[36px] md:text-[48px] lg:text-[64px] text-[var(--ink)] mb-[16px] md:mb-[24px] leading-[1.05]"
              style={{ fontFamily: "var(--font-fraunces)" }}
            >
              Real experiences.
              <br />
              <span className="italic text-[var(--gold)] font-light">
                Real care.
              </span>
            </h2>
          </ScrollReveal>
          <ScrollReveal delay={300}>
            <p className="text-[var(--ink-soft)] text-[17px] leading-[1.7] max-w-[500px] mx-auto">
              We&apos;re just getting started, and every piece of feedback
              <br className="hidden md:block" />
              helps us keep raising the bar.
            </p>
          </ScrollReveal>
        </div>

        {/* Testimonials Grid */}
        {!hasReviews ? (
          <p className="text-center text-[var(--ink-soft)] text-[17px] py-[40px]">
            No reviews yet.
          </p>
        ) : (
        <div className="relative overflow-hidden py-[20px] max-w-[1000px] mx-auto">
           <div
             ref={trackRef}
             className="flex transition-transform duration-700 ease-[cubic-bezier(0.65,0,0.35,1)] w-max"
           >
          {/* <div
            ref={trackRef}
            className="flex transition-transform duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] w-max"
          > */}
            {displayReviews.map((rev, idx) => (
              <div
                key={idx}
                ref={(el) => { cardRefs.current[idx] = el; }}
                onClick={() => setActiveIndex(idx)}
                className={`relative w-[340px] sm:w-[600px] -ml-[60px] sm:-ml-[90px] first:ml-0 cursor-pointer transition-all duration-500 ${idx === activeIndex
                    ? "opacity-100 scale-100 z-10"
                    : "opacity-50 scale-[0.86] z-0"
                  }`}
              >
                <div
                  className={`bg-[var(--ground-soft)] rounded-[24px] p-[32px] sm:p-[40px] border border-[var(--line)] flex flex-col justify-between h-full transition-shadow duration-500 ${idx === activeIndex ? "shadow-[0_18px_40px_rgba(30,27,22,0.12)]" : ""
                    }`}
                >
                  <div>
                    <span
                      className="text-[64px] leading-[0.5] text-[var(--gold)] block mb-[20px] mt-[10px]"
                      style={{ fontFamily: "var(--font-fraunces)" }}
                    >
                      “
                    </span>
                    <p className="text-[15px] text-[var(--ink-soft)] leading-[1.6] mb-[32px]">
                      {rev.quote}
                    </p>
                  </div>
                  <div className="pt-[24px] border-t border-[var(--line)] flex items-center gap-[16px]">
                    <div className="w-[48px] h-[48px] rounded-full bg-[var(--gold)]/10 flex items-center justify-center text-[var(--gold)] font-medium text-[16px]">
                      {rev.avatar}
                    </div>
                    <div>
                      <h4
                        className="text-[17px] text-[var(--ink)] font-medium mb-[2px]"
                        style={{ fontFamily: "var(--font-fraunces)" }}
                      >
                        {rev.name}
                      </h4>
                      <p className="text-[13px] text-[var(--ink-soft)]">
                        {rev.location}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-center gap-[16px] mt-[32px]">
            <button
              onClick={goPrev}
              aria-label="Previous review"
              className="w-[40px] h-[40px] rounded-full border border-[var(--gold)] text-[var(--gold)] flex items-center justify-center hover:bg-[var(--gold)] hover:text-[var(--card)] transition-colors duration-300"
            >
              ‹
            </button>
            <button
              onClick={goNext}
              aria-label="Next review"
              className="w-[40px] h-[40px] rounded-full border border-[var(--gold)] text-[var(--gold)] flex items-center justify-center hover:bg-[var(--gold)] hover:text-[var(--card)] transition-colors duration-300"
            >
              ›
            </button>
          </div>
        </div>
        )}

        {/* Footer Thanks */}
        {hasReviews && (
        <ScrollReveal delay={0}>
          <div className="mt-[80px] flex flex-col sm:flex-row items-center justify-center gap-[12px] sm:gap-[16px] text-center">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--gold)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            <p className="text-[15px] text-[var(--ink-soft)]">
              Thank you to our early customers.{" "}
              <span
                className="italic text-[var(--gold)]"
                style={{ fontFamily: "var(--font-fraunces)" }}
              >
                We&apos;re grateful to be part of your routine.
              </span>
            </p>
          </div>

          <div className="mt-8 flex justify-center">
            <a
              href="/reviews"
              className="px-8 py-3 rounded-full border border-[var(--gold)] text-[var(--gold)] font-medium hover:bg-[var(--gold)] hover:text-[var(--card)] transition-colors duration-300"
            >
              View All Reviews
            </a>
          </div>
        </ScrollReveal>
        )}
      </div>
    </section>
  );
}
