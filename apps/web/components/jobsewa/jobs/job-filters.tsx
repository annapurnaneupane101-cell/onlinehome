"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/jobsewa/ui/input";
import { Button } from "@/components/jobsewa/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/jobsewa/ui/select";
import {
  JOB_TYPE,
  WORK_TYPE,
  JOB_LEVEL,
  NEPAL_LOCATIONS,
  JOB_CATEGORIES,
} from "@/lib/jobsewa/validators";
import { useJobPath } from "@/components/jobsewa/portal-link";

export const JobFilters = () => {
  const router = useRouter();
  const jp = useJobPath();
  const searchParams = useSearchParams();

  // Local state for immediate UI feedback
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [jobType, setJobType] = useState(searchParams.get("jobType") || "");
  const [jobLevel, setJobLevel] = useState(searchParams.get("jobLevel") || "");
  const [workType, setWorkType] = useState(searchParams.get("workType") || "");
  const [minSalary, setMinSalary] = useState(searchParams.get("minSalary") || "");
  const [maxSalary, setMaxSalary] = useState(searchParams.get("maxSalary") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "");

  useEffect(() => {
    setSearch(searchParams.get("search") || "");
    setCategory(searchParams.get("category") || "");
    setLocation(searchParams.get("location") || "");
    setJobType(searchParams.get("jobType") || "");
    setJobLevel(searchParams.get("jobLevel") || "");
    setWorkType(searchParams.get("workType") || "");
    setMinSalary(searchParams.get("minSalary") || "");
    setMaxSalary(searchParams.get("maxSalary") || "");
    setSort(searchParams.get("sort") || "");
  }, [searchParams]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      updateFilters({ search: search });
    }, 450);

    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  // const updateFilters = (newParams: Record<string, string | null>) => {
  //   const params = new URLSearchParams(searchParams.toString());
  //   console.log("params: ", params);

  //   Object.entries(newParams).forEach(([key, value]) => {
  //     const actualValue = value?.trim();

  //     if (!actualValue || actualValue === "all") {
  //       params.delete(key);
  //     } else {
  //       params.set(key, actualValue);
  //     }
  //   });

  //   // params.delete("page");
  //   // or params.set("page", "1");
  //   // params.set("page", "1");

  //   router.push(`?${params.toString()}`, { scroll: false });
  // };

  const updateFilters = (newParams: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());

    // 1. Create a tracker to see if anything actually changed
    let filtersChanged = false;

    Object.entries(newParams).forEach(([key, value]) => {
      const actualValue = value?.trim();
      const currentValue = params.get(key) || "";

      if (!actualValue || actualValue === "all") {
        if (params.has(key)) {
          params.delete(key);
          filtersChanged = true;
        }
      } else {
        if (currentValue !== actualValue) {
          params.set(key, actualValue);
          filtersChanged = true;
        }
      }
    });

    // 2. ONLY reset the page and push to the router if a filter ACTUALLY changed
    if (filtersChanged) {
      // params.delete("page");
      params.set("page", "1");
      router.push(`?${params.toString()}`, { scroll: false });
    }
  };

  const clearFilters = () => {
    setSearch("");
    setCategory("");
    setLocation("");
    setJobType("");
    setJobLevel("");
    setWorkType("");
    setMinSalary("");
    setMaxSalary("");
    setSort("");

    router.push(jp("/jobs/browse")); // Reset to base URL
  };

  const hasActiveFilters = Boolean(
    search ||
      category ||
      location ||
      jobType ||
      jobLevel ||
      workType ||
      minSalary ||
      maxSalary ||
      sort
  );

  return (
    <div className="space-y-3 sm:space-y-4 rounded-xl bg-white p-3.5 sm:p-4 shadow-sm border border-gray-100">
      {/* --- Row 1: Search --- */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input
          placeholder="Search by job title, organization, skill, or location..."
          className="pl-10 h-11 sm:h-12 bg-gray-50/60 text-base"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* --- Row 2: Filters --- */}
      <div className="grid grid-cols-1 sm:grid-cols-3 md:flex md:flex-wrap items-center gap-2.5 sm:gap-3">
        {/* Category / Function Dropdown */}
        <Select
          value={category}
          onValueChange={(val) => {
            setCategory(val);
            updateFilters({ category: val });
          }}
        >
          <SelectTrigger className="w-full md:w-[190px] h-10 sm:h-11 text-sm font-semibold">
            <SelectValue placeholder="Function / Industry" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Functions</SelectItem>
            {JOB_CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat} className="text-sm font-medium">
                {cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Location Dropdown */}
        <Select
          value={location}
          onValueChange={(val) => {
            setLocation(val);
            updateFilters({ location: val });
          }}
        >
          <SelectTrigger className="w-full md:w-[170px] h-10 sm:h-11 text-sm font-semibold">
            <SelectValue placeholder="Location" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Nepal</SelectItem>
            {NEPAL_LOCATIONS.map((loc) => (
              <SelectItem key={loc} value={loc} className="text-sm font-medium">
                {loc}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Job Type Dropdown */}
        <Select
          value={jobType}
          onValueChange={(val) => {
            setJobType(val);
            updateFilters({ jobType: val });
          }}
        >
          <SelectTrigger className="w-full md:w-[165px] h-10 sm:h-11 text-sm font-semibold">
            <SelectValue placeholder="Job Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {JOB_TYPE.map((type) => (
              <SelectItem key={type} value={type} className="capitalize text-sm font-medium">
                {type.replace(/-/g, " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Job Level Dropdown */}
        <Select
          value={jobLevel}
          onValueChange={(val) => {
            setJobLevel(val);
            updateFilters({ jobLevel: val });
          }}
        >
          <SelectTrigger className="w-full md:w-[165px] h-10 sm:h-11 text-sm font-semibold">
            <SelectValue placeholder="Job Level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            {JOB_LEVEL.map((type) => (
              <SelectItem key={type} value={type} className="capitalize text-sm font-medium">
                {type.replace(/-/g, " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Work Type Dropdown */}
        <Select
          value={workType}
          onValueChange={(val) => {
            setWorkType(val);
            updateFilters({ workType: val });
          }}
        >
          <SelectTrigger className="w-full md:w-[165px] h-10 sm:h-11 text-sm font-semibold">
            <SelectValue placeholder="Work Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Work Styles</SelectItem>
            {WORK_TYPE.map((type) => (
              <SelectItem key={type} value={type} className="capitalize text-sm font-medium">
                {type.replace(/-/g, " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Min Salary Dropdown */}
        <Select
          value={minSalary}
          onValueChange={(val) => {
            setMinSalary(val);
            updateFilters({ minSalary: val });
          }}
        >
          <SelectTrigger className="w-full md:w-[165px] h-10 sm:h-11 text-sm font-semibold">
            <SelectValue placeholder="Min Salary (NPR)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any Min Salary</SelectItem>
            <SelectItem value="15000">Rs. 15,000+</SelectItem>
            <SelectItem value="25000">Rs. 25,000+</SelectItem>
            <SelectItem value="40000">Rs. 40,000+</SelectItem>
            <SelectItem value="60000">Rs. 60,000+</SelectItem>
            <SelectItem value="100000">Rs. 1,00,000+</SelectItem>
          </SelectContent>
        </Select>

        {/* Max Salary Dropdown */}
        <Select
          value={maxSalary}
          onValueChange={(val) => {
            setMaxSalary(val);
            updateFilters({ maxSalary: val });
          }}
        >
          <SelectTrigger className="w-full md:w-[165px] h-10 sm:h-11 text-sm font-semibold">
            <SelectValue placeholder="Max Salary (NPR)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any Max Salary</SelectItem>
            <SelectItem value="25000">Up to Rs. 25,000</SelectItem>
            <SelectItem value="40000">Up to Rs. 40,000</SelectItem>
            <SelectItem value="60000">Up to Rs. 60,000</SelectItem>
            <SelectItem value="100000">Up to Rs. 1,00,000</SelectItem>
          </SelectContent>
        </Select>

        {/* Sort By Dropdown */}
        <Select
          value={sort}
          onValueChange={(val) => {
            setSort(val);
            updateFilters({ sort: val });
          }}
        >
          <SelectTrigger className="w-full md:w-[160px] h-10 sm:h-11 text-sm font-semibold">
            <SelectValue placeholder="Sort By" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Featured First</SelectItem>
            <SelectItem value="latest">Newest First</SelectItem>
            <SelectItem value="salary_high">Highest Salary</SelectItem>
          </SelectContent>
        </Select>

        {/* Reset Button (Only show if filters are active) */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="w-full sm:col-span-3 md:w-auto md:ml-auto text-red-600 hover:text-red-700 hover:bg-red-50 text-sm font-bold cursor-pointer"
          >
            <X className="mr-2 h-4 w-4" />
            Reset Filters
          </Button>
        )}
      </div>
    </div>
  );
};
