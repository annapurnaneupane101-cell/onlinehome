import React from "react";

export function RsBadge({
  className = "w-5.5 h-5.5 sm:w-6 sm:h-6",
}: {
  className?: string;
}) {
  return (
    <svg
      className={`${className} shrink-0 overflow-visible text-[#229544]`}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* 12-lobed perfectly symmetrical scalloped rosette */}
      <path
        d="M 23.50 14.00 Q 25.11 16.98 22.23 18.75 Q 22.13 22.13 18.75 22.23 Q 16.98 25.11 14.00 23.50 Q 11.02 25.11 9.25 22.23 Q 5.87 22.13 5.77 18.75 Q 2.89 16.98 4.50 14.00 Q 2.89 11.02 5.77 9.25 Q 5.87 5.87 9.25 5.77 Q 11.02 2.89 14.00 4.50 Q 16.98 2.89 18.75 5.77 Q 22.13 5.87 22.23 9.25 Q 25.11 11.02 23.50 14.00 Z"
        fill="currentColor"
      />
      {/* Centered Rs. text with ample padding, never cut off */}
      <text
        x="14"
        y="14.2"
        textAnchor="middle"
        dominantBaseline="central"
        fill="white"
        fontSize="8.5"
        fontWeight="900"
        letterSpacing="-0.3"
        style={{
          fontFamily:
            "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        }}
      >
        Rs.
      </text>
    </svg>
  );
}
