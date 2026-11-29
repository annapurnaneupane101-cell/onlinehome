
"use client"
import { useState, useEffect } from "react"
import { supabase } from "@/utils/supabase/client"
import {
  Check,
  X,
  Eye,
  Calendar,
  MapPin,
  DollarSign,
  RefreshCw,
  Edit,
  Trash2,
  Search,
  Filter,
  Phone,
  Copy,
  ImageIcon,
  MoreHorizontal,
} from "lucide-react"
import AdminDashboard from "@/components/admin/AdminDashboard"

const PostedListingsPage = () => {
  const [listings, setListings] = useState([])
  const [allListings, setAllListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [updating, setUpdating] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)

  // Filters
  const [statusFilter, setStatusFilter] = useState("pending")
  const [searchQuery, setSearchQuery] = useState("")
  const [priceRange, setPriceRange] = useState({ min: "", max: "" })
  const [showFilters, setShowFilters] = useState(false)

  // Modals
  const [editModal, setEditModal] = useState({ show: false, listing: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, listing: null })

  // Edit form
  const [editForm, setEditForm] = useState({ post_title: "", description: "", price: "", location: "" })

  const fetchAllListings = async () => {
    setIsInitialLoading(true)
    try {
      const { data, error } = await supabase
        .from("listing")
        .select("*, listingImages(url, listing_id)")
        .order("created_at", { ascending: false })
      if (error) throw error
      setAllListings(data || [])
      setListings(data || [])
    } catch (error) {
      console.error("Error fetching listings:", error)
      setAllListings([])
      setListings([])
    } finally {
      setIsInitialLoading(false)
      setLoading(false)
    }
  }

  const getFilteredListings = () => {
    let filtered = allListings

    if (statusFilter !== "all") {
      filtered = filtered.filter((l) => (l.admin_status || "pending") === statusFilter)
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (l) =>
          (l.post_title || "").toLowerCase().includes(q) ||
          (l.description || "").toLowerCase().includes(q) ||
          (l.location || "").toLowerCase().includes(q),
      )
    }

    if (priceRange.min || priceRange.max) {
      filtered = filtered.filter((l) => {
        const price = Number(l.price) || 0
        const min = priceRange.min ? Number(priceRange.min) : 0
        const max = priceRange.max ? Number(priceRange.max) : Number.POSITIVE_INFINITY
        return price >= min && price <= max
      })
    }

    return filtered
  }

  const displayListings = getFilteredListings()
  const totalPages = Math.max(1, Math.ceil(displayListings.length / itemsPerPage))
  const indexOfLastItem = currentPage * itemsPerPage
  const indexOfFirstItem = indexOfLastItem - itemsPerPage
  const currentItems = displayListings.slice(indexOfFirstItem, indexOfLastItem)

  const updateListingStatus = async (listingId, status) => {
    setUpdating(listingId)
    try {
      const { error } = await supabase.from("listing").update({ admin_status: status }).eq("id", listingId)
      if (error) throw error
      const updateInArray = (arr) => arr.map((i) => (i.id === listingId ? { ...i, admin_status: status } : i))
      setAllListings(updateInArray)
      setListings(updateInArray)
    } catch (error) {
      console.error("Update error:", error)
    } finally {
      setUpdating(null)
    }
  }

  const handleEdit = (listing) => {
    setEditForm({
      post_title: listing.post_title || "",
      description: listing.description || "",
      price: listing.price?.toString() || "",
      location: listing.location || "",
    })
    setEditModal({ show: true, listing })
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    if (!editModal.listing) return
    setUpdating(editModal.listing.id)
    try {
      const { error } = await supabase
        .from("listing")
        .update({
          post_title: editForm.post_title,
          description: editForm.description,
          price: Number.parseFloat(editForm.price) || 0,
          location: editForm.location,
        })
        .eq("id", editModal.listing.id)
      if (error) throw error

      const updateInArray = (arr) =>
        arr.map((item) =>
          item.id === editModal.listing.id
            ? { ...item, post_title: editForm.post_title, description: editForm.description, price: Number.parseFloat(editForm.price) || 0, location: editForm.location }
            : item,
        )

      setAllListings(updateInArray)
      setListings(updateInArray)
      setEditModal({ show: false, listing: null })
    } catch (error) {
      console.error("Edit error:", error)
    } finally {
      setUpdating(null)
    }
  }

  const handleDelete = async () => {
    if (!deleteModal.listing) return
    setDeleting(deleteModal.listing.id)
    try {
      const { error } = await supabase.from("listing").delete().eq("id", deleteModal.listing.id)
      if (error) throw error
      const filterArray = (arr) => arr.filter((i) => i.id !== deleteModal.listing.id)
      setAllListings(filterArray)
      setListings(filterArray)
      setDeleteModal({ show: false, listing: null })
    } catch (error) {
      console.error("Delete error:", error)
    } finally {
      setDeleting(null)
    }
  }

  const clearFilters = () => {
    setSearchQuery("")
    setPriceRange({ min: "", max: "" })
    setStatusFilter("pending")
    setCurrentPage(1)
  }

  const getStatusColor = (status) => {
    switch (status) {
      case "approved":
        return "bg-green-50 text-green-700"
      case "rejected":
        return "bg-red-50 text-red-700"
      default:
        return "bg-yellow-50 text-yellow-700"
    }
  }

  const getStatusCounts = () => {
    const all = allListings.length
    const pending = allListings.filter((l) => (l.admin_status || "pending") === "pending").length
    const approved = allListings.filter((l) => l.admin_status === "approved").length
    const rejected = allListings.filter((l) => l.admin_status === "rejected").length
    return { all, pending, approved, rejected }
  }

  const statusCounts = getStatusCounts()

  const handlePageChange = (page) => {
    setCurrentPage(Math.min(Math.max(page, 1), totalPages))
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  useEffect(() => {
    fetchAllListings()
  }, [])

  useEffect(() => {
    setCurrentPage(1)
  }, [statusFilter, searchQuery, priceRange])

  return (
    <AdminDashboard>
      <div className="px-4 sm:px-6 lg:px-8 py-6">
        {/* Loading */}
        {(loading || isInitialLoading) && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-sm mx-4 text-center shadow">
              <div className="flex flex-col items-center gap-3">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-blue-500"></div>
                <h3 className="text-lg font-semibold text-gray-900">Loading Posted Listings...</h3>
                <p className="text-sm text-gray-600">Fetching all property listings</p>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900">Posted Listings</h1>
            <p className="text-sm text-gray-600">Manage all listings ({statusCounts.all} total, {displayListings.length} filtered)</p>
          </div>

          <div className="flex gap-2 items-center">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
            >
              <Filter className="h-4 w-4" />
              Filters
            </button>
            <button
              onClick={fetchAllListings}
              disabled={loading}
              className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Filters panel */}
        {showFilters && (
          <div className="mb-6 bg-white rounded-lg shadow p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="col-span-1 md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by title, description, or location..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-end gap-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Min</label>
                  <input
                    type="number"
                    value={priceRange.min}
                    onChange={(e) => setPriceRange((p) => ({ ...p, min: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Max</label>
                  <input
                    type="number"
                    value={priceRange.max}
                    onChange={(e) => setPriceRange((p) => ({ ...p, max: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg"
                  />
                </div>
                <div className="flex items-center">
                  <button onClick={clearFilters} className="px-3 py-2 border rounded-lg text-gray-700 hover:bg-gray-50">
                    Clear
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Status tabs */}
        <div className="mb-4">
          <div className="flex gap-2 flex-wrap">
            {Object.entries({ all: statusCounts.all, pending: statusCounts.pending, rejected: statusCounts.rejected,  approved: statusCounts.approved }).map(
              ([key, count]) => (
                <button
                  key={key}
                  onClick={() => setStatusFilter(key)}
                  className={`px-3 py-1 rounded-lg text-sm font-medium ${statusFilter === key ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
                >
                  {key.charAt(0).toUpperCase() + key.slice(1)} ({count})
                </button>
              ),
            )}
          </div>
        </div>

        {/* Listings: grid on mobile, table on large */}
        <div className="space-y-4">
          {/* Grid / Cards for small screens */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:hidden gap-4">
            {currentItems.map((listing) => (
              <article key={listing.id} className="bg-white rounded-lg shadow p-4 flex gap-4">
                <div className="w-24 h-20 flex-shrink-0 rounded-md overflow-hidden bg-gray-50 flex items-center justify-center">
                  {listing.listingImages?.[0]?.url ? (
                    <img src={listing.listingImages[0].url} alt={listing.post_title || "thumb"} className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="h-8 w-8 text-gray-300" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between">
                    <h3 className="text-sm font-semibold text-gray-900 truncate">{listing.post_title || "Untitled"}</h3>
                    <div className="text-xs text-gray-500">{new Date(listing.created_at).toLocaleDateString()}</div>
                  </div>
                  {/* <p className="text-sm text-gray-500 mt-1 truncate">{listing.description || "No description"}</p> */}

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className={`inline-flex items-center px-2 py-1 text-xs font-semibold rounded ${getStatusColor(listing.admin_status)}`}>
                        {listing.admin_status || "pending"}
                      </div>
                      <div className="text-sm text-gray-700 font-medium">Rs {Number(listing.price || 0).toLocaleString()}</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <a href={`tel:${listing.gharbeti_number || ""}`} className="text-sm text-blue-600 flex items-center gap-1">
                        <Phone className="h-4 w-4" />
                        <span className="truncate max-w-[90px]">{listing.gharbeti_number || "No phone"}</span>
                      </a>

                      <button
                        onClick={() => listing.gharbeti_number && navigator.clipboard.writeText(listing.gharbeti_number).catch(() => {})}
                        className="p-1 rounded bg-gray-100 hover:bg-gray-200"
                        aria-label="Copy"
                      >
                        <Copy className="h-4 w-4" />
                      </button>

                      <div className="relative">
                        <button className="p-1 rounded bg-gray-100 hover:bg-gray-200">
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Table for large screens */}
          <div className="hidden lg:block bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Property</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Owner</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Price & Location</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Created</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {currentItems.map((listing) => (
                    <tr key={listing.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-12 rounded-md overflow-hidden bg-gray-50 flex items-center justify-center">
                            {listing.listingImages?.[0]?.url ? (
                              <img src={listing.listingImages[0].url} alt="thumb" className="w-full h-full object-cover" />
                            ) : (
                              <ImageIcon className="h-6 w-6 text-gray-300" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-gray-900 truncate">{listing.post_title || "Untitled"}</div>
                            {/* <div className="text-sm text-gray-500 truncate">{listing.description || "No description"}</div> */}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{listing.gharbeti_name || "—"}</div>
                        <div className="text-sm text-gray-500 flex items-center gap-2 mt-1">
                          <Phone className="h-4 w-4 text-green-600" />
                          {listing.gharbeti_number ? (
                            <div className="flex items-center gap-2">
                              <a href={`tel:${listing.gharbeti_number}`} className="text-sm text-blue-600">{listing.gharbeti_number}</a>
                              <button onClick={() => navigator.clipboard.writeText(listing.gharbeti_number).catch(() => {})} className="p-1 rounded bg-gray-100 hover:bg-gray-200">
                                <Copy className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-gray-400">No phone</span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="text-sm font-medium">Rs {Number(listing.price || 0).toLocaleString()}</div>
                        <div className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                          <MapPin className="h-4 w-4" /> {listing.location || "No location"}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className={`inline-flex px-2 py-1 text-xs font-semibold rounded ${getStatusColor(listing.admin_status)}`}>{listing.admin_status || "pending"}</div>
                      </td>

                      <td className="px-4 py-3 text-sm text-gray-500 whitespace-nowrap">
                        <div className="flex items-center gap-2"><Calendar className="h-4 w-4" />{listing.created_at ? new Date(listing.created_at).toLocaleDateString() : 'N/A'}</div>
                      </td>

                      <td className="px-4 py-3 text-right text-sm font-medium flex items-center justify-end gap-2">
                        {listing.admin_status !== 'approved' && (
                          <>
                            <button onClick={() => updateListingStatus(listing.id, 'approved')} disabled={updating === listing.id} className="px-2 py-1 text-xs text-white bg-green-600 rounded hover:bg-green-700 disabled:opacity-50">
                              <Check className="h-3 w-3" />
                            </button>
                            <button onClick={() => updateListingStatus(listing.id, 'rejected')} disabled={updating === listing.id} className="px-2 py-1 text-xs text-white bg-red-600 rounded hover:bg-red-700 disabled:opacity-50">
                              <X className="h-3 w-3" />
                            </button>
                          </>
                        )}

                        <button onClick={() => handleEdit(listing)} className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">
                          <Edit className="h-3 w-3" />
                        </button>
                        <button onClick={() => setDeleteModal({ show: true, listing })} className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <div className="text-sm text-gray-700">Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, displayListings.length)} of {displayListings.length} results</div>
            <div className="flex items-center gap-2">
              <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="px-3 py-2 border rounded disabled:opacity-50">Previous</button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button key={p} onClick={() => handlePageChange(p)} className={`px-3 py-2 border rounded ${currentPage === p ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-50'}`}>{p}</button>
              ))}
              <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages} className="px-3 py-2 border rounded disabled:opacity-50">Next</button>
            </div>
          </div>
        )}

        {/* Edit Modal (same UX) */}
        {editModal.show && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Edit Listing</h3>
                <form onSubmit={handleEditSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                    <input type="text" value={editForm.post_title} onChange={(e) => setEditForm((p) => ({ ...p, post_title: e.target.value }))} className="w-full px-3 py-2 border rounded" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <textarea value={editForm.description} onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))} rows={3} className="w-full px-3 py-2 border rounded" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Price</label>
                      <input type="number" value={editForm.price} onChange={(e) => setEditForm((p) => ({ ...p, price: e.target.value }))} className="w-full px-3 py-2 border rounded" required />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                      <input type="text" value={editForm.location} onChange={(e) => setEditForm((p) => ({ ...p, location: e.target.value }))} className="w-full px-3 py-2 border rounded" required />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button type="submit" disabled={updating === editModal.listing?.id} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded">{updating === editModal.listing?.id ? 'Saving...' : 'Save Changes'}</button>
                    <button type="button" onClick={() => setEditModal({ show: false, listing: null })} className="flex-1 px-4 py-2 border rounded">Cancel</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Delete modal */}
        {deleteModal.show && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Delete Listing</h3>
                <p className="text-gray-600 mb-6">Are you sure you want to delete "{deleteModal.listing?.post_title}"? This action cannot be undone.</p>
                <div className="flex gap-3">
                  <button onClick={handleDelete} disabled={deleting === deleteModal.listing?.id} className="flex-1 px-4 py-2 bg-red-600 text-white rounded">{deleting === deleteModal.listing?.id ? 'Deleting...' : 'Delete'}</button>
                  <button onClick={() => setDeleteModal({ show: false, listing: null })} className="flex-1 px-4 py-2 border rounded">Cancel</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminDashboard>
  )
}

export default PostedListingsPage
