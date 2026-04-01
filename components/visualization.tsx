'use client';

import React from "react";
import { VisualizationOutput } from "@/types";

// Helper for Tailwind background colors
const getBgColor = (level: string) => {
  const mapping: { [key: string]: string } = {
    high: "bg-red-500",
    medium: "bg-amber-500",
    low: "bg-green-500",
  };
  return mapping[level] || "bg-gray-400";
};

export default function UXVisualization({ data }: { data?: VisualizationOutput }) {
  // Guard clause for loading state
  if (!data || !data.friction_zones) {
    return <div className="p-5 text-gray-500 italic">No analysis data available.</div>;
  }

  const { structural, semantic, overall } = data.friction_zones;

  return (
    <div className="p-6 bg-white rounded-xl shadow-sm border border-gray-100">
      <h2 className="text-xl font-bold mb-6 text-gray-800">UX Friction Analysis</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Structural Card */}
        <div className={`${getBgColor(structural)} p-5 rounded-lg text-white shadow-md transition-transform hover:scale-105`}>
          <p className="text-xs uppercase tracking-wider opacity-80 mb-1">Structural</p>
          <p className="text-lg font-semibold capitalize">{structural}</p>
        </div>

        {/* Semantic Card */}
        <div className={`${getBgColor(semantic)} p-5 rounded-lg text-white shadow-md transition-transform hover:scale-105`}>
          <p className="text-xs uppercase tracking-wider opacity-80 mb-1">Semantic</p>
          <p className="text-lg font-semibold capitalize">{semantic}</p>
        </div>

        {/* Overall Card */}
        <div className={`${getBgColor(overall)} p-5 rounded-lg text-white shadow-md transition-transform hover:scale-105 ring-4 ring-offset-2 ring-gray-100`}>
          <p className="text-xs uppercase tracking-wider opacity-80 mb-1">Overall UX</p>
          <p className="text-lg font-bold capitalize">{overall}</p>
        </div>
      </div>
    </div>
  );
}