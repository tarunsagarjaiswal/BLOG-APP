import React from "react";

// Skeleton for a list of blog cards (Home, Search, Profile)
export function BlogListSkeleton({ count = 4 }) {
  return (
    <div className="flex flex-col divide-y divide-gray-200">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="py-6 flex flex-col-reverse sm:flex-row items-start sm:items-center justify-between gap-6 animate-pulse"
        >
          {/* Left text content placeholder */}
          <div className="w-full sm:flex-1 flex flex-col gap-3">
            {/* Author row */}
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-gray-200"></div>
              <div className="h-3.5 w-28 bg-gray-200 rounded"></div>
            </div>

            {/* Title lines */}
            <div className="h-6 w-3/4 bg-gray-200 rounded"></div>

            {/* Description lines */}
            <div className="h-4 w-full bg-gray-200 rounded"></div>
            <div className="h-4 w-5/6 bg-gray-200 rounded"></div>

            {/* Date + stats row */}
            <div className="flex items-center gap-5 mt-2">
              <div className="h-3.5 w-20 bg-gray-200 rounded"></div>
              <div className="h-3.5 w-10 bg-gray-200 rounded"></div>
              <div className="h-3.5 w-10 bg-gray-200 rounded"></div>
            </div>
          </div>

          {/* Right thumbnail placeholder */}
          <div className="w-full sm:w-52 md:w-60 aspect-video sm:aspect-[16/10] bg-gray-200 rounded-xl shrink-0"></div>
        </div>
      ))}
    </div>
  );
}

// Skeleton for the single Blog reading page
export function BlogPageSkeleton() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6 animate-pulse">
      {/* Title */}
      <div className="h-10 w-5/6 bg-gray-200 rounded"></div>
      <div className="h-10 w-2/3 bg-gray-200 rounded"></div>

      {/* Description */}
      <div className="h-5 w-full bg-gray-200 rounded"></div>

      {/* Author row */}
      <div className="flex items-center gap-3 my-2">
        <div className="w-11 h-11 rounded-full bg-gray-200"></div>
        <div className="flex flex-col gap-2">
          <div className="h-4 w-36 bg-gray-200 rounded"></div>
          <div className="h-3.5 w-28 bg-gray-200 rounded"></div>
        </div>
      </div>

      {/* Cover Image */}
      <div className="w-full aspect-video bg-gray-200 rounded-xl"></div>

      {/* Body text lines */}
      <div className="flex flex-col gap-3 mt-4">
        <div className="h-4 w-full bg-gray-200 rounded"></div>
        <div className="h-4 w-full bg-gray-200 rounded"></div>
        <div className="h-4 w-11/12 bg-gray-200 rounded"></div>
        <div className="h-4 w-4/5 bg-gray-200 rounded"></div>
      </div>
    </div>
  );
}

// Skeleton for the Profile page
export function ProfileSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col-reverse lg:flex-row gap-10 animate-pulse">
      {/* Left column: Name + Tabs + Blog list */}
      <div className="w-full lg:w-[68%] flex flex-col gap-6">
        <div className="h-9 w-48 bg-gray-200 rounded"></div>
        <div className="flex gap-6 border-b border-gray-200 pb-3">
          <div className="h-4 w-14 bg-gray-200 rounded"></div>
          <div className="h-4 w-24 bg-gray-200 rounded"></div>
          <div className="h-4 w-24 bg-gray-200 rounded"></div>
        </div>
        <BlogListSkeleton count={3} />
      </div>

      {/* Right column: Profile info */}
      <div className="w-full lg:w-[32%] lg:border-l border-gray-200 lg:pl-8 flex flex-col gap-4">
        <div className="w-20 h-20 rounded-full bg-gray-200"></div>
        <div className="h-5 w-36 bg-gray-200 rounded"></div>
        <div className="h-4 w-24 bg-gray-200 rounded"></div>
        <div className="h-4 w-full bg-gray-200 rounded"></div>
        <div className="h-9 w-28 bg-gray-200 rounded-full mt-2"></div>
      </div>
    </div>
  );
}