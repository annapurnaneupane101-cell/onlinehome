"use client";

import React, { useState } from "react";
import {
  MagnifyingGlassIcon,
  AdjustmentsHorizontalIcon,
  XMarkIcon,
  ChevronDownIcon,
} from "@heroicons/react/24/outline";
import OpenStreetMapSearch from "./OpenStreetMapSearch";
import FilterSection from "./FilterSection";

const PropertySearch = ({
  currentAction,
  setCurrentAction,
  propertyType,
  setPropertyType,
  onSearch,
  isLoading,
  setCoordinates,
  onAddressChange,
  // Advanced filter props
  setBathRoomsCount,
  setRoomsCount,
  setParkingCount,
  setPriceRange,
  setArea,
  roomsCount = 0,
  bathRoomsCount = 0,
  parkingCount = 0,
  priceRange = null,
  area = null,
}) => {
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [isFilterApplied, setIsFilterApplied] = useState(false);

  const propertyTypes = ["All", "Room/Flat", "House", "Land", "Shop"];

  // Count active filters
  const getActiveFiltersCount = () => {
    let count = 0;
    if (roomsCount > 0) count++;
    if (bathRoomsCount > 0) count++;
    if (parkingCount > 0) count++;
    if (priceRange && (priceRange[0] > 0 || priceRange[1] < Infinity)) count++;
    if (area && (area[0] > 0 || area[1] < Infinity)) count++;
    return count;
  };

  const activeFiltersCount = getActiveFiltersCount();

  return (
    <div
      className="relative min-h-[650px] bg-cover bg-center bg-no-repeat mb-0 flex items-center"
      style={{
        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.7), rgba(0, 0, 0, 0.5)), 
        url("https://images.unsplash.com/photo-1600585154340-be6161a56a0c?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1920&q=80")`,
      }}
    >
      <div className="container mx-auto px-4 py-10 relative z-10">
        <div className="max-w-3xl mx-auto text-center mb-8">
          <h1 className="text-2xl md:text-4xl font-bold text-white mb-4">
            नेपालको #1 🏚️ घर,जग्गा किनबेच तथा भाडा सेवा!
          </h1>
          <p className="text-xl text-white/90 font-medium max-w-2xl mx-auto">
            अनलाईन मार्फत घरजग्गा र पसल खरीद बिक्री गर्न तथा भाडामा लगाउन
          </p>
        </div>

        <div className="max-w-4xl mx-auto backdrop-blur-md bg-white/15 p-5 sm:p-7 rounded-2xl shadow-2xl border-2 border-emerald-400/40">
          {/* Search Tabs */}
          <div className="flex mb-5 bg-slate-950/35 rounded-xl p-1.5 border border-white/15">
            <button
              type="button"
              onClick={() => setCurrentAction("Sell")}
              className={`flex-1 py-2.5 sm:py-3 rounded-lg text-center text-base font-extrabold transition-all cursor-pointer ${
                currentAction === "Sell"
                  ? "bg-emerald-600 text-white shadow-md"
                  : "text-white/90 hover:bg-white/15"
              }`}
            >
              Buy Property
            </button>
            <button
              type="button"
              onClick={() => setCurrentAction("Rent")}
              className={`flex-1 py-2.5 sm:py-3 rounded-lg text-center text-base font-extrabold transition-all cursor-pointer ${
                currentAction === "Rent"
                  ? "bg-emerald-600 text-white shadow-md"
                  : "text-white/90 hover:bg-white/15"
              }`}
            >
              Rent Property
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5 sm:gap-4 mb-4 items-end">
            {/* Property Type */}
            <div className="col-span-1">
              <label className="block text-emerald-100 text-sm font-bold mb-1.5">
                Property Type
              </label>
              <select
                className="w-full h-14 px-3.5 rounded-xl border-2 border-emerald-500/70 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 bg-white text-slate-900 text-base font-bold shadow-md"
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value)}
              >
                {propertyTypes.map((type) => (
                  <option key={type} value={type}>
                    {type === "All" ? "All Properties" : type}
                  </option>
                ))}
              </select>
            </div>

            {/* Location Search (JobSewa-style Animated Typewriter) */}
            <div className="col-span-1 md:col-span-3">
              <label className="block text-emerald-100 text-sm font-bold mb-1.5">
                Location / Keyword
              </label>
              <OpenStreetMapSearch
                selectedAddress={onAddressChange}
                setCoordinates={setCoordinates}
              />
            </div>
          </div>

          {/* Advanced Filters Toggle */}
          <div className="flex justify-between items-center mb-4">
            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className="flex items-center gap-2 text-white hover:text-blue-200 transition-colors"
            >
              <AdjustmentsHorizontalIcon className="h-5 w-5" />
              <span>
                {showAdvancedFilters
                  ? "Hide Advanced Filters"
                  : "Show Advanced Filters"}
                {activeFiltersCount > 0 && (
                  <span className="ml-2 bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
                    {activeFiltersCount}
                  </span>
                )}
              </span>
              {showAdvancedFilters ? (
                <XMarkIcon className="h-4 w-4" />
              ) : (
                <ChevronDownIcon className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Advanced Filters */}
          {showAdvancedFilters && (
            <div className="bg-white/20 rounded-lg p-4 mb-4">
              <FilterSection
                setBathRoomsCount={setBathRoomsCount}
                setRoomsCount={setRoomsCount}
                setParkingCount={setParkingCount}
                setPriceRange={setPriceRange}
                setArea={setArea}
                currentAction={currentAction}
                propertyType={propertyType}
                onFilterChange={() => setIsFilterApplied(true)}
              />
            </div>
          )}

          {/* Active Filters Display */}
          {activeFiltersCount > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {roomsCount > 0 && (
                <span className="bg-blue-50 text-blue-800 px-2 py-1 rounded-md text-xs">
                  {roomsCount}+ rooms
                </span>
              )}
              {bathRoomsCount > 0 && (
                <span className="bg-cyan-50 text-cyan-800 px-2 py-1 rounded-md text-xs">
                  {bathRoomsCount}+ baths
                </span>
              )}
              {parkingCount > 0 && (
                <span className="bg-orange-50 text-orange-800 px-2 py-1 rounded-md text-xs">
                  {parkingCount}+ parking
                </span>
              )}
              {priceRange &&
                (priceRange[0] > 0 || priceRange[1] < Infinity) && (
                  <span className="bg-emerald-50 text-emerald-800 px-2 py-1 rounded-md text-xs">
                    Rs {priceRange[0]?.toLocaleString()} - Rs{" "}
                    {priceRange[1] === Infinity
                      ? "∞"
                      : priceRange[1]?.toLocaleString()}
                  </span>
                )}
              {area && (area[0] > 0 || area[1] < Infinity) && (
                <span className="bg-purple-50 text-purple-800 px-2 py-1 rounded-md text-xs">
                  {area[0]} - {area[1] === Infinity ? "∞" : area[1]} sq ft
                </span>
              )}
            </div>
          )}

          {/* Search Button */}
          <button
            type="button"
            className="w-full h-14 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-extrabold text-lg sm:text-xl px-6 rounded-xl transition-all duration-200 shadow-xl hover:shadow-2xl ring-2 ring-emerald-300/40 cursor-pointer"
            onClick={onSearch}
            disabled={isLoading}
          >
            <div className="flex items-center justify-center gap-2.5">
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <MagnifyingGlassIcon className="h-6 w-6 stroke-[2.5]" />
                  <span>Search Properties</span>
                </>
              )}
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default PropertySearch;
