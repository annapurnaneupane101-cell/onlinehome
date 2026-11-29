"use client";

import React, { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import {
  Search,
  MapPin,
  Filter,
  Plus,
  AlertCircle,
  Trash2,
  Edit,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
} from "lucide-react";
import AdminDashboard from "@/components/admin/AdminDashboard";
import Image from "next/image";
import { formatCurrency } from "@/components/helpers/formatCurrency";
import { useRouter } from "next/navigation";

import { toast } from "sonner";

// Shared types
interface ListingImage {
  id: number;
  url: string;
  listing_id: number;
}
interface Listing {
  id: number;
  created_at: string;
  address: string;
  action?: string | null;
  active?: boolean | null;
  propertyType?: string | null;
  rooms?: number | null;
  bathrooms?: string | null;
  parking?: string | null;
  area?: string | null;
  price: number;
  description?: string | null;
  post_title: string;
  sold: boolean;
  listingImages?: ListingImage[];

  isFeatured?: boolean | null;
  petsAllowed?: string | null;
  waterType?: string[] | null;
  roomType?: string | null;
  admin_status?: string | null;

  // new fields
  recovered?: "Full" | "None" | "Partial" | null;
  total_rent_recovered?: number | null;
}

const listingsPerPage = 9;

const ListingsByActionPage: React.FC = () => {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [propertyFilter, setPropertyFilter] = useState<string>("all");
  const [actionFilter, setActionFilter] = useState<"all" | "Sell" | "Rent">("all");
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Additional features modal state
  const [showFeaturesModal, setShowFeaturesModal] = useState<boolean>(false);
  const [featuresListing, setFeaturesListing] = useState<Listing | null>(null);
  const [featuresForm, setFeaturesForm] = useState({
    isFeatured: false,
    petsAllowed: "",
    waterType: "",
    roomType: "",
    admin_status: "Pending",
    active: "true",
    recovered: "None",
    total_rent_recovered: "" as string,
  });
  const [featuresSaving, setFeaturesSaving] = useState<boolean>(false);

  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    fetchListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, propertyFilter, actionFilter]);

  async function fetchListings() {
    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from("listing")
        .select("*, listingImages(id, url, listing_id)")
        .in("action", ["Sell", "Rent"])
        .order("created_at", { ascending: false });

      if (error) throw error;
      setListings((data as Listing[]) || []);
    } catch (err) {
      console.error("Error fetching listings:", err);
      setError("Failed to load listings.");
      toast.error("Failed to load listings.");
    } finally {
      setLoading(false);
    }
  }

  // Client-side filtering (search + property type + action type)
  const filteredListings = listings.filter((listing) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      listing.post_title?.toLowerCase().includes(q) ||
      listing.address?.toLowerCase().includes(q);
    const matchesProperty =
      propertyFilter === "all" ||
      listing.propertyType?.toLowerCase() === propertyFilter.toLowerCase();
    const matchesAction = actionFilter === "all" || listing.action === actionFilter;
    return matchesSearch && matchesProperty && matchesAction;
  });

  const indexOfLastListing = currentPage * listingsPerPage;
  const indexOfFirstListing = indexOfLastListing - listingsPerPage;
  const currentListings = filteredListings.slice(indexOfFirstListing, indexOfLastListing);
  const totalPages = Math.max(1, Math.ceil(filteredListings.length / listingsPerPage));

  const paginate = (pageNumber: number) => {
    if (pageNumber > 0 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const propertyTypes = ["all", "house", "land", "apartment", "room", "commercial"];

  const openDeleteModal = (id: number) => {
    setDeletingId(id);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      setLoading(true);

      const { error: imagesError } = await supabase
        .from("listingImages")
        .delete()
        .eq("listing_id", deletingId);
      if (imagesError) console.warn("Failed to delete images:", imagesError);

      const { error } = await supabase.from("listing").delete().eq("id", deletingId);
      if (error) throw error;

      setListings((prev) => prev.filter((l) => l.id !== deletingId));
      setShowDeleteModal(false);
      setDeletingId(null);

      const newTotalPages = Math.ceil((filteredListings.length - 1) / listingsPerPage) || 1;
      if (currentPage > newTotalPages) setCurrentPage(newTotalPages);

      toast.success("Listing deleted successfully");
    } catch (err) {
      console.error("Error deleting listing:", err);
      toast.error("Failed to delete listing.");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (id: number) => {
    router.replace(`/edit-listing/${id}?returnToAdmin=true`);
  };

  const toggleSold = async (id: number, current: boolean) => {
    try {
      setLoading(true);
      const { error } = await supabase.from("listing").update({ sold: !current }).eq("id", id);
      if (error) throw error;

      setListings((prev) => prev.filter((p) => p.id !== id));
      toast.success(`Listing marked as ${!current ? "Sold" : "Unsold"}`);
    } catch (err) {
      console.error("Failed to toggle sold", err);
      toast.error("Failed to update status.");
    } finally {
      setLoading(false);
    }
  };

  // ---------- Additional Features modal handlers ----------
  const openFeaturesModal = (listing: Listing) => {
    setFeaturesListing(listing);
    setFeaturesForm({
      isFeatured: !!listing.isFeatured,
      petsAllowed: listing.petsAllowed || "",
      waterType: Array.isArray(listing.waterType) ? (listing.waterType as string[]).join(", ") : (listing.waterType ?? ""),
      roomType: listing.roomType || "",
      admin_status: listing.admin_status || "Pending",
      active: typeof listing.active === "boolean" ? String(listing.active) : "true",
      recovered: listing.recovered ?? "None",
      total_rent_recovered: listing.total_rent_recovered != null ? String(listing.total_rent_recovered) : "",
    });
    setShowFeaturesModal(true);
  };

  const closeFeaturesModal = () => {
    setShowFeaturesModal(false);
    setFeaturesListing(null);
    setFeaturesSaving(false);
  };

  const saveFeatures = async () => {
    if (!featuresListing) return;
    try {
      setFeaturesSaving(true);

      const arr = featuresForm.waterType
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload: Partial<Listing> = {
        isFeatured: featuresForm.isFeatured,
        petsAllowed: featuresForm.petsAllowed || null,
        waterType: arr.length > 0 ? arr : null,
        roomType: featuresForm.roomType || null,
        admin_status: featuresForm.admin_status || null,
        active: featuresForm.active === "true",
        recovered: (featuresForm as any).recovered || null,
        total_rent_recovered:
          featuresForm.total_rent_recovered === "" ? 0 : parseInt(featuresForm.total_rent_recovered, 10) || 0,
      };

      const { error } = await supabase.from("listing").update(payload).eq("id", featuresListing.id);
      if (error) throw error;

      setListings((prev) => prev.map((l) => (l.id === featuresListing.id ? ({ ...l, ...payload } as Listing) : l)));
      toast.success("Additional features updated");
      closeFeaturesModal();
    } catch (err) {
      console.error("Failed to save features", err);
      toast.error("Failed to save additional features.");
    } finally {
      setFeaturesSaving(false);
    }
  };

  // Helper for rendering waterType array
  const renderWaterType = (wt?: string[] | null) => {
    if (!wt || wt.length === 0) return null;
    return <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 text-xs font-medium">{wt.join(", ")}</span>;
  };

  return (
    <AdminDashboard>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">Listings (Sell / Rent)</h2>

          <div className="mt-4 md:mt-0 flex flex-col sm:flex-row items-center space-y-3 sm:space-y-0 sm:space-x-3">
            <div className="w-full sm:w-64">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder={`Search listings...`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500"
                />
              </div>
            </div>

            <div className="w-full sm:w-48">
              <div className="relative inline-flex">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Filter className="h-5 w-5 text-gray-400" />
                </div>
                <select
                  value={propertyFilter}
                  onChange={(e) => setPropertyFilter(e.target.value)}
                  className="block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-md leading-5 bg-white"
                >
                  {propertyTypes.map((type) => (
                    <option key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="w-full sm:w-80">
              <div className="relative inline-flex">
                <select
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value as any)}
                  className="block w-full pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white text-sm"
                >
                  <option value="all">All (Sell & Rent)</option>
                  <option value="Sell">Sell</option>
                  <option value="Rent">Rent</option>
                </select>
              </div>
            </div>

            <button
              onClick={() => (window.location.href = "/admin/listings/new")}
              className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4 mr-2" /> Add Listing
            </button>
          </div>
        </div>

        <div className="text-sm text-gray-500">
          {filteredListings.length > 0 && (
            <p>
              Showing {indexOfFirstListing + 1}-{Math.min(indexOfLastListing, filteredListings.length)} of{" "}
              {filteredListings.length} listing{filteredListings.length !== 1 ? "s" : ""}
            </p>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500" />
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
            <div className="flex">
              <div className="flex-shrink-0">
                <AlertCircle className="h-5 w-5 text-red-500" />
              </div>
              <div className="ml-3">
                <p className="text-sm">{error}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {currentListings.map((listing) => (
              <div key={listing.id} className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
                <div className="relative">
                  <div className="absolute top-2 right-2 z-10 flex space-x-2">
                    {/* EDIT (route) */}
                    <button onClick={() => handleEdit(listing.id)} className="bg-white p-1.5 rounded-full shadow hover:bg-gray-100">
                      <Edit className="h-4 w-4 text-blue-600" />
                    </button>

                    {/* ADDITIONAL FEATURES (modal) */}
                    <button
                      onClick={() => openFeaturesModal(listing)}
                      className="bg-white p-1.5 rounded-full shadow hover:bg-gray-100"
                      title="Edit Additional Features"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-600" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M12 20h9" />
                        <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4 12.5-12.5z" />
                      </svg>
                    </button>

                    {/* DELETE */}
                    <button onClick={() => openDeleteModal(listing.id)} className="bg-white p-1.5 rounded-full shadow hover:bg-gray-100">
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </button>
                  </div>

                  <div className="h-48 bg-gray-200">
                    {listing.listingImages && listing.listingImages.length > 0 ? (
                      <div className="relative h-full w-full">
                        <Image
                          src={listing.listingImages[0].url}
                          alt={listing.post_title}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          className="object-cover"
                        />
                        <div className="absolute bottom-2 right-2 bg-white bg-opacity-80 px-2 py-1 rounded-md text-xs font-medium text-gray-700">
                          {listing.listingImages.length} {listing.listingImages.length === 1 ? "photo" : "photos"}
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-gray-400">
                        <ImageIcon className="h-12 w-12 mb-2" />
                        <span className="text-sm">No images</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Additional features inline (immediately after image) */}
                <div className="px-4 -mt-2">
                  <div className="bg-white px-3 py-2 rounded-md shadow-sm flex flex-wrap gap-2 text-xs">
                    {listing.isFeatured && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-800 font-medium">Featured</span>
                    )}
                    {listing.petsAllowed && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 text-gray-800 font-medium">
                        Pets: {listing.petsAllowed}
                      </span>
                    )}
                    {listing.waterType && listing.waterType.length > 0 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 text-gray-800 font-medium">
                        Water: {listing.waterType.join(", ")}
                      </span>
                    )}
                    {listing.roomType && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 text-gray-800 font-medium">Room: {listing.roomType}</span>
                    )}
                    {listing.admin_status && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-medium">{listing.admin_status}</span>
                    )}
                    {listing.recovered && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 font-medium">Recovered: {listing.recovered}</span>
                    )}
                    {typeof listing.total_rent_recovered === "number" && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-50 text-gray-800 font-medium">Rent Recovered: {listing.total_rent_recovered}</span>
                    )}
                    {typeof listing.active === "boolean" && (
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${listing.active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}`}>
                        {listing.active ? "Active" : "Inactive"}
                      </span>
                    )}
                    {!listing.isFeatured &&
                      !listing.petsAllowed &&
                      (!listing.waterType || listing.waterType.length === 0) &&
                      !listing.roomType &&
                      !listing.admin_status &&
                      !listing.recovered &&
                      typeof listing.total_rent_recovered === "undefined" &&
                      typeof listing.active === "undefined" && <span className="text-gray-400">No additional features</span>}
                  </div>
                </div>

                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900 line-clamp-1">{listing.post_title}</h3>
                      <div className="mt-1 flex items-center text-sm text-gray-500">
                        <MapPin className="h-4 w-4 mr-1" /> <span className="line-clamp-1">{listing.address}</span>
                      </div>
                    </div>

                    <div className="ml-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          listing.sold ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"
                        }`}
                      >
                        {listing.sold ? "Sold" : "Active"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-end justify-between">
                    <div>
                      <p className="text-sm text-gray-500">
                        <span className="font-medium text-gray-900">Rs {formatCurrency(listing.price || 0)}</span>
                        {listing.action === "Rent" && <span className="ml-1">/month</span>}
                      </p>
                      <div className="mt-1 flex items-center space-x-2 text-xs text-gray-500">
                        {listing.rooms && <span>{listing.rooms} Rooms</span>}
                        {listing.bathrooms && <span>{listing.bathrooms} Bath</span>}
                        {listing.area && <span>{listing.area}</span>}
                      </div>
                    </div>

                    <div className="flex items-center text-xs text-gray-500">
                      <span>
                        {new Date(listing.created_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {filteredListings.length === 0 && (
              <div className="col-span-full bg-white rounded-lg shadow-sm border border-gray-100 p-12 text-center text-gray-500">
                {listings.length === 0 ? "No listings found." : "No matching listings found."}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center mt-8 space-x-2">
          <button
            onClick={() => paginate(currentPage - 1)}
            disabled={currentPage === 1}
            className={`p-2 rounded-md ${currentPage === 1 ? "text-gray-400 cursor-not-allowed" : "text-indigo-600 hover:bg-indigo-50"}`}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="flex items-center space-x-1">
            {[...Array(totalPages)].map((_, i) => {
              const pageNumber = i + 1;
              if (
                pageNumber === 1 ||
                pageNumber === totalPages ||
                (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)
              ) {
                return (
                  <button
                    key={i}
                    onClick={() => paginate(pageNumber)}
                    className={`h-8 w-8 rounded-md ${currentPage === pageNumber ? "bg-indigo-600 text-white" : "text-gray-700 hover:bg-indigo-50"}`}
                    aria-label={`Page ${pageNumber}`}
                    aria-current={currentPage === pageNumber ? "page" : undefined}
                  >
                    {pageNumber}
                  </button>
                );
              }
              if ((pageNumber === 2 && currentPage > 3) || (pageNumber === totalPages - 1 && currentPage < totalPages - 2)) {
                return <span key={i} className="px-1">...</span>;
              }
              return null;
            })}
          </div>
          <button
            onClick={() => paginate(currentPage + 1)}
            disabled={currentPage === totalPages}
            className={`p-2 rounded-md ${currentPage === totalPages ? "text-gray-400 cursor-not-allowed" : "text-indigo-600 hover:bg-indigo-50"}`}
            aria-label="Next page"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* ADDITIONAL FEATURES MODAL */}
      {showFeaturesModal && featuresListing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => closeFeaturesModal()}>
          <div className="bg-white rounded-lg w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-medium">Edit Additional Features — {featuresListing.post_title}</h3>

            <div className="mt-4 space-y-3 text-sm">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={featuresForm.isFeatured}
                  onChange={(e) => setFeaturesForm((f) => ({ ...f, isFeatured: e.target.checked }))}
                />
                <span>Featured</span>
              </label>

              <div>
                <label className="block text-xs text-gray-600">Active</label>
                <select
                  value={featuresForm.active}
                  onChange={(e) => setFeaturesForm((f) => ({ ...f, active: e.target.value }))}
                  className="mt-1 block w-full border rounded-md px-2 py-1 text-sm"
                >
                  <option value="true">True</option>
                  <option value="false">False</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-600">Admin Status</label>
                <select
                  value={featuresForm.admin_status}
                  onChange={(e) => setFeaturesForm((f) => ({ ...f, admin_status: e.target.value }))}
                  className="mt-1 block w-full border rounded-md px-2 py-1 text-sm"
                >
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-600">Recovered</label>
                <select
                  value={(featuresForm as any).recovered}
                  onChange={(e) => setFeaturesForm((f) => ({ ...f, recovered: e.target.value }))}
                  className="mt-1 block w-full border rounded-md px-2 py-1 text-sm"
                >
                  <option value="None">None</option>
                  <option value="Partial">Partial</option>
                  <option value="Full">Full</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-600">Total Rent Recovered</label>
                <input
                  type="number"
                  value={featuresForm.total_rent_recovered}
                  onChange={(e) => setFeaturesForm((f) => ({ ...f, total_rent_recovered: e.target.value }))}
                  className="mt-1 block w-full border rounded-md px-2 py-1"
                  placeholder="0"
                  min={0}
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600">Pets Allowed</label>
                <input
                  type="text"
                  value={featuresForm.petsAllowed}
                  onChange={(e) => setFeaturesForm((f) => ({ ...f, petsAllowed: e.target.value }))}
                  className="mt-1 block w-full border rounded-md px-2 py-1"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600">Water Type (comma separated)</label>
                <input
                  type="text"
                  value={featuresForm.waterType}
                  onChange={(e) => setFeaturesForm((f) => ({ ...f, waterType: e.target.value }))}
                  className="mt-1 block w-full border rounded-md px-2 py-1"
                  placeholder="e.g. well, borehole"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600">Room Type</label>
                <input
                  type="text"
                  value={featuresForm.roomType}
                  onChange={(e) => setFeaturesForm((f) => ({ ...f, roomType: e.target.value }))}
                  className="mt-1 block w-full border rounded-md px-2 py-1"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end space-x-3">
              <button onClick={() => closeFeaturesModal()} className="px-4 py-2 border rounded-md bg-red-500 text-white">
                Cancel
              </button>
              <button
                onClick={() => saveFeatures()}
                disabled={featuresSaving}
                className="px-4 py-2 rounded-md bg-indigo-600 text-black border border-black font-medium"
                style={{
                  backgroundColor: "lightblue",
                }}
              >
                {featuresSaving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={() => setShowDeleteModal(false)}>
          <div className="bg-white rounded-lg max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                <Trash2 className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-medium text-gray-900">Delete Listing</h3>
              <p className="mt-2 text-sm text-gray-500">Are you sure you want to delete this listing? This action cannot be undone.</p>
            </div>
            <div className="mt-6 flex justify-end gap-4">
              <button type="button" onClick={() => setShowDeleteModal(false)} className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 bg-white">
                Cancel
              </button>
              <button type="button" onClick={handleDelete} disabled={loading} className="px-4 py-2 border border-transparent rounded-md text-red-500">
                {loading ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminDashboard>
  );
};

export default ListingsByActionPage;
