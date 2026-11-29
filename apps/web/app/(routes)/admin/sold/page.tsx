"use client";

import React, { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { MapPin, Trash2, Edit, ImageIcon, AlertCircle } from "lucide-react";
import AdminDashboard from "@/components/admin/AdminDashboard";
import Image from "next/image";
import { formatCurrency } from "@/components/helpers/formatCurrency";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface ListingImage {
  id: number;
  url: string;
  listing_id: number;
}
interface Listing {
  id: number;
  post_title?: string | null;
  created_at: string;
  address?: string | null;
  price?: number | null;
  action?: string | null;
  sold?: boolean | null;
  active?: boolean | null;
  propertyType?: string | null;
  rooms?: number | null;
  bathrooms?: string | null;
  area?: string | null;
  listingImages?: ListingImage[];

  // Additional features
  isFeatured?: boolean | null;
  petsAllowed?: string | null;
  waterType?: string[] | null;
  roomType?: string | null;
  admin_status?: string | null;
}

const SoldListingsPage: React.FC = () => {
  const supabase = createClient();
  const router = useRouter();

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Additional Features modal state
  const [showFeaturesModal, setShowFeaturesModal] = useState<boolean>(false);
  const [featuresListing, setFeaturesListing] = useState<Listing | null>(null);
  const [featuresForm, setFeaturesForm] = useState({
    isFeatured: false,
    petsAllowed: "",
    waterType: "",
    roomType: "",
    admin_status: "pending",
    active: "true", // stored as string in form, convert to boolean on save
  });
  const [featuresSaving, setFeaturesSaving] = useState<boolean>(false);

  useEffect(() => {
    fetchSoldListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchSoldListings() {
    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from("listing")
        .select("*, listingImages(id, url, listing_id)")
        .eq("sold", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setListings((data as Listing[]) || []);
    } catch (err) {
      console.error("Failed to fetch sold listings", err);
      setError("Failed to load sold listings.");
    } finally {
      setLoading(false);
    }
  }

  const filtered = listings.filter((l) => {
    const q = searchTerm.trim().toLowerCase();
    return (
      !q ||
      (l.post_title || "").toLowerCase().includes(q) ||
      (l.address || "").toLowerCase().includes(q)
    );
  });

  const openDeleteModal = (id: number) => {
    setDeletingId(id);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      setLoading(true);

      const { error: imgErr } = await supabase
        .from("listingImages")
        .delete()
        .eq("listing_id", deletingId);
      if (imgErr) console.warn("Image delete error", imgErr);

      const { error } = await supabase.from("listing").delete().eq("id", deletingId);
      if (error) throw error;

      setListings((prev) => prev.filter((p) => p.id !== deletingId));
      setShowDeleteModal(false);
      setDeletingId(null);
      toast.success("Listing deleted");
    } catch (err) {
      console.error("Delete failed", err);
      toast.error("Failed to delete listing.");
    } finally {
      setLoading(false);
    }
  };

  const toggleSold = async (id: number, current: boolean | undefined) => {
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

  // Keep original edit route behavior
  const handleEdit = (id: number) => {
    router.replace(`/edit-listing/${id}?returnToAdmin=true`);
  };

  // ---------- Additional Features modal handlers ----------
  const openFeaturesModal = (listing: Listing) => {
    setFeaturesListing(listing);
    setFeaturesForm({
      isFeatured: !!listing.isFeatured,
      petsAllowed: listing.petsAllowed || "",
      waterType: Array.isArray(listing.waterType) ? (listing.waterType as string[]).join(", ") : (listing.waterType ?? ""),
      roomType: listing.roomType || "",
      admin_status: listing.admin_status || "pending",
      active: typeof listing.active === "boolean" ? String(listing.active) : "true",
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

  // helper to render water types
  const renderWaterType = (wt?: string[] | null) => {
    if (!wt || wt.length === 0) return null;
    return <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 text-xs font-medium">{wt.join(", ")}</span>;
  };

  return (
    <AdminDashboard>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Sold Properties</h2>
          <div className="w-72">
            <div className="relative">
              <input
                type="text"
                placeholder="Search sold properties..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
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
            {filtered.length === 0 && (
              <div className="col-span-full bg-white rounded-lg shadow-sm border p-12 text-center text-gray-500">No sold properties found.</div>
            )}

            {filtered.map((listing) => (
              <div key={listing.id} className="bg-white rounded-lg shadow-sm border overflow-hidden">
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
                          alt={listing.post_title || "image"}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center justify-center h-full text-gray-400">
                        <ImageIcon className="h-12 w-12" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Additional Features inline (immediately after image) */}
                <div className="px-4 -mt-2">
                  <div className="bg-white px-3 py-2 rounded-md shadow-sm flex flex-wrap gap-2 text-xs">
                    {listing.isFeatured && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-800 font-medium">Featured</span>
                    )}
                    {listing.petsAllowed && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 text-gray-800 font-medium">Pets: {listing.petsAllowed}</span>
                    )}
                    {listing.waterType && listing.waterType.length > 0 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 text-gray-800 font-medium">Water: {listing.waterType.join(", ")}</span>
                    )}
                    {listing.roomType && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 text-gray-800 font-medium">Room: {listing.roomType}</span>
                    )}
                    {listing.admin_status && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-medium">{listing.admin_status}</span>
                    )}
                    {!listing.isFeatured && !listing.petsAllowed && (!listing.waterType || listing.waterType.length === 0) && !listing.roomType && !listing.admin_status && (
                      <span className="text-gray-400">No additional features</span>
                    )}
                  </div>
                </div>

                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900 line-clamp-1">{listing.post_title}</h3>
                      <div className="mt-1 flex items-center text-sm text-gray-500">
                        <MapPin className="h-4 w-4 mr-1" />
                        <span className="line-clamp-1">{listing.address}</span>
                      </div>
                    </div>
                    <div className="ml-2">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">Sold</span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-end justify-between">
                    <div>
                      <p className="text-sm text-gray-500">
                        <span className="font-medium text-gray-900">Rs {formatCurrency(listing.price || 0)}</span>
                      </p>

                      <div className="mt-1 flex items-center space-x-2 text-xs text-gray-500">
                        {listing.rooms && <span>{listing.rooms} Rooms</span>}
                        {listing.bathrooms && <span>{listing.bathrooms} Bath</span>}
                        {listing.area && <span>{listing.area}</span>}
                      </div>
                    </div>

                    <div className="flex flex-col items-end text-xs text-gray-500">
                      <span>
                        {new Date(listing.created_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <button onClick={() => toggleSold(listing.id, listing.sold ?? false)} className="mt-2 text-sm underline">
                        Mark as Unsold
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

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
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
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
              <button onClick={() => closeFeaturesModal()} className="px-4 py-2 border rounded-md bg-white">Cancel</button>
              <button
                onClick={() => saveFeatures()}
                disabled={featuresSaving}
                className="px-4 py-2 rounded-md bg-indigo-600 text-white"
              >
                {featuresSaving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete modal */}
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

export default SoldListingsPage;
