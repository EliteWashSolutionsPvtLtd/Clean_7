"use client";

import { useState } from "react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/sections/Footer";
import { ScrollReveal } from "../components/ui/ScrollReveal";
import { useGetReviewsQuery } from "@/redux/api/orderApi";

const LIMIT = 12;

function ReviewCardSkeleton() {
  return (
    <div
      className="bg-[var(--card)] rounded-[24px] p-[32px] sm:p-[40px] border border-[var(--line)] h-full"
      aria-hidden
    >
      <div className="h-5 w-28 rounded-lg bg-[var(--ink)]/10 mb-4" />
      <div className="space-y-2 mb-[32px]">
        <div className="h-4 w-full rounded-lg bg-[var(--ink)]/10" />
        <div className="h-4 w-11/12 rounded-lg bg-[var(--ink)]/10" />
        <div className="h-4 w-2/3 rounded-lg bg-[var(--ink)]/10" />
      </div>
      <div className="pt-[24px] border-t border-[var(--line)] flex items-center gap-[16px]">
        <div className="w-[48px] h-[48px] rounded-full bg-[var(--ink)]/10" />
        <div className="space-y-2">
          <div className="h-4 w-32 rounded-lg bg-[var(--ink)]/10" />
          <div className="h-3 w-20 rounded-lg bg-[var(--ink)]/10" />
        </div>
      </div>
    </div>
  );
}

/** One page of reviews. The last page shows "Load More" while pages come back full. */
function ReviewsPageBlock({
  page,
  isLast,
  onMore,
}: {
  page: number;
  isLast: boolean;
  onMore: () => void;
}) {
  const { data, isLoading, isFetching } = useGetReviewsQuery({ page, limit: LIMIT });
  const reviews = data?.reviews ?? [];
  const hasMore = data?.totalPages
    ? page < data.totalPages
    : reviews.length >= LIMIT;

  return (
    <>
      <div
        className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[24px] ${page > 1 ? "mt-[24px]" : ""}`}
      >
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => <ReviewCardSkeleton key={i} />)
          : reviews.map((r, idx) => {
              const name = r.order?.customer?.fullName || "Verified Customer";
              const avatar = name
                .split(" ")
                .map((n: string) => n[0])
                .join("")
                .substring(0, 2)
                .toUpperCase();

              return (
                <ScrollReveal delay={(idx % 12) * 50} key={r.id || idx} className="h-full">
                  <div className="bg-[var(--card)] rounded-[24px] p-[32px] sm:p-[40px] shadow-sm border border-[var(--line)] flex flex-col justify-between h-full">
                    <div>
                      <div className="flex gap-1 mb-4">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <svg
                            key={star}
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill={star <= r.rating ? "var(--gold)" : "none"}
                            stroke={star <= r.rating ? "var(--gold)" : "var(--line)"}
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                          </svg>
                        ))}
                      </div>
                      <p className="text-[15px] text-[var(--ink)] leading-[1.6] mb-[32px]">
                        &quot;{r.description || "Excellent service, highly recommended!"}&quot;
                      </p>
                    </div>
                    <div className="pt-[24px] border-t border-[var(--line)] flex items-center gap-[16px]">
                      <div className="w-[48px] h-[48px] rounded-full bg-[var(--gold)]/10 flex items-center justify-center text-[var(--gold)] font-medium text-[16px]">
                        {avatar}
                      </div>
                      <div>
                        <h4
                          className="text-[17px] text-[var(--ink)] font-medium mb-[2px]"
                          style={{ fontFamily: "var(--font-fraunces)" }}
                        >
                          {name}
                        </h4>
                        {r.createdAt && (
                          <p className="text-[13px] text-[var(--ink-soft)]">
                            {new Date(r.createdAt).toLocaleDateString("en-IN", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
      </div>

      {!isLoading && page === 1 && reviews.length === 0 && (
        <div className="text-center py-20 text-[var(--ink-soft)] text-lg">
          No reviews available yet.
        </div>
      )}

      {isLast && !isLoading && hasMore && (
        <div className="flex justify-center mt-16">
          <button
            onClick={onMore}
            disabled={isFetching}
            className="bg-[var(--gold)] text-[var(--card)] px-[32px] py-[16px] rounded-[16px] font-bold text-[16px] hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            Load More
          </button>
        </div>
      )}
    </>
  );
}

export default function ReviewsClient() {
  const [pages, setPages] = useState(1);

  return (
    <>
      <Navbar />
      <main className="pt-[120px] pb-[100px] px-[24px] md:px-[48px] bg-[var(--ground)] min-h-screen">
        <div className="max-w-[1400px] mx-auto">
          <div className="text-center mb-[64px]">
            <h1
              className="text-[40px] md:text-[56px] lg:text-[72px] text-[var(--ink)] mb-[24px] leading-[1.05]"
              style={{ fontFamily: "var(--font-fraunces)" }}
            >
              Customer Reviews
            </h1>
            <p className="text-[var(--ink-soft)] text-[18px] leading-[1.7] max-w-[600px] mx-auto">
              See what our customers are saying about their Clean7 experience.
            </p>
          </div>

          {Array.from({ length: pages }).map((_, i) => (
            <ReviewsPageBlock
              key={i + 1}
              page={i + 1}
              isLast={i + 1 === pages}
              onMore={() => setPages((n) => n + 1)}
            />
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
