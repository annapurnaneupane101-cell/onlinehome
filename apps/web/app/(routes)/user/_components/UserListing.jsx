// "use client"
// import { Button } from "@/components/ui/button"
// import { supabase } from "@/utils/supabase/client"
// import { Bath, BedDouble, MapPin, Ruler, ShieldAlert, Trash2, Edit } from "lucide-react"
// import Image from "next/image"
// import Link from "next/link"
// import { useEffect, useState } from "react"
// import { toast } from "sonner"
// import { formatCurrency } from "@/components/helpers/formatCurrency"
// import { useAuth } from "@/contexts/AuthContext"

// function UserListing() {
//   const { user, profile, loading: authLoading } = useAuth()
//   const [listing, setListing] = useState([])
//   const [loading, setLoading] = useState(true)
//   const [deletingId, setDeletingId] = useState(null)

//   useEffect(() => {
//     if (user) {
//       // If admin, fetch all listings, otherwise fetch only user's listings
//       const fetchListing = async () => {
//         try {
//           let query = supabase.from("listing").select(`*, listingImages(url, listing_id)`)
//           // If not admin, only show user's listings (agents can only see their own)
//           if (!isAdmin) {
//             query = query.eq("createdBy", user?.email)
//           }
//           const { data, error } = await query
//           if (error) throw error
//           setListing(data || [])
//         } catch (error) {
//           console.error("Error fetching listings:", error)
//           toast.error("Failed to load listings")
//         } finally {
//           setLoading(false)
//         }
//       }

//       fetchListing()
//     }
//   }, [user])

//   // Check user roles (using the enum values from database)
//   const isAdmin = profile?.user_role === "Admin" || user?.email === "ashokabrother@gmail.com"
//   const isAgent = profile?.user_role === "Agent"
//   const isBuyer = profile?.user_role === "Buyer"

//   const handleDeleteClick = async (itemId, itemTitle) => {
//     // Extra security check - only admins can delete
//     if (!isAdmin) {
//       if (isBuyer) {
//         toast.error("Buyers cannot delete listings", {
//           description: "Only administrators can delete listings. Please contact the administrator for any changes.",
//           duration: 4000,
//         })
//       } else {
//         toast.error("Only administrators can delete listings", {
//           description: "Please contact the administrator for any changes.",
//           duration: 4000,
//         })
//       }
//       return
//     }

//     if (!confirm(`Are you sure you want to delete "${itemTitle}"? This action cannot be undone.`)) {
//       return
//     }

//     setDeletingId(itemId)
//     try {
//       const { error } = await supabase.from("listing").delete().eq("id", itemId)
//       if (error) throw error
//       toast.success("Listing deleted successfully")
//       // Remove the deleted item from the list
//       setListing((prev) => prev.filter((item) => item.id !== itemId))
//     } catch (error) {
//       console.error("Error deleting listing:", error)
//       toast.error("Failed to delete listing")
//     } finally {
//       setDeletingId(null)
//     }
//   }

//   if (loading || authLoading) {
//     return (
//       <div className="flex justify-center items-center py-8">
//         <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
//       </div>
//     )
//   }

//   const getListingHeader = () => {
//     if (isAdmin) {
//       return "Manage All Listings"
//     }
//     if (isAgent) {
//       return "Your Listings"
//     }
//     return "Your Listings"
//   }

//   const getRoleBadge = () => {
//     if (isAdmin) {
//       return <div className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs sm:text-sm">Admin Access</div>
//     }
//     if (isAgent) {
//       return <div className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs sm:text-sm">Agent Access</div>
//     }
//     if (isBuyer) {
//       return <div className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs sm:text-sm">Buyer Access</div>
//     }
//     return null
//   }

//   const getPermissionMessage = () => {
//     if (isAdmin) {
//       return "You have full access to edit and delete all listings."
//     }
//     if (isAgent) {
//       return "You can view your listings. Only administrators can edit or delete listings."
//     }
//     if (isBuyer) {
//       return "You can view your listings. Only administrators can edit or delete listings."
//     }
//     return "You can view listings. Only administrators can edit or delete listings."
//   }

//   return (
//     <div className="space-y-4">
//       <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
//         <h2 className="font-bold text-lg sm:text-xl">{getListingHeader()}</h2>
//         {getRoleBadge()}
//       </div>

//       <div
//         className={`border-l-4 p-3 rounded-r-lg ${
//           isAdmin
//             ? "bg-green-50 border-green-400"
//             : isAgent
//               ? "bg-blue-50 border-blue-400"
//               : isBuyer
//                 ? "bg-yellow-50 border-yellow-400"
//                 : "bg-gray-50 border-gray-400"
//         }`}
//       >
//         <div className="flex items-start">
//           <ShieldAlert
//             className={`h-4 w-4 mr-2 mt-0.5 flex-shrink-0 ${
//               isAdmin ? "text-green-400" : isAgent ? "text-blue-400" : isBuyer ? "text-yellow-400" : "text-gray-400"
//             }`}
//           />
//           <p
//             className={`text-xs sm:text-sm ${
//               isAdmin ? "text-green-700" : isAgent ? "text-blue-700" : isBuyer ? "text-yellow-700" : "text-gray-700"
//             }`}
//           >
//             {getPermissionMessage()}
//           </p>
//         </div>
//       </div>

//       {listing.length === 0 ? (
//         <div className="text-center py-8">
//           <p className="text-gray-500">No listings found.</p>
//         </div>
//       ) : (
//         <div className="grid gap-4">
//           {listing.map((item) => (
//             <div key={item.id} className="border rounded-lg p-4 bg-white shadow-sm">
//               <div className="flex flex-col sm:flex-row gap-4">
//                 {/* Image */}
//                 <div className="w-full sm:w-32 h-32 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0">
//                   {item.listingImages && item.listingImages.length > 0 ? (
//                     <Image
//                       src={item.listingImages[0].url}
//                       alt={item.post_title || "Property"}
//                       width={128}
//                       height={128}
//                       className="w-full h-full object-cover"
//                     />
//                   ) : (
//                     <div className="w-full h-full flex items-center justify-center text-gray-400">
//                       No Image
//                     </div>
//                   )}
//                 </div>

//                 {/* Content */}
//                 <div className="flex-1 min-w-0">
//                   <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-2">
//                     <h3 className="font-semibold text-lg truncate">
//                       {item.post_title || `Listing ${item.id}`}
//                     </h3>
//                     <div className="text-lg font-bold text-green-600">
//                       {formatCurrency(item.price)}
//                     </div>
//                   </div>

//                   <div className="flex items-center gap-2 text-gray-600 mb-2">
//                     <MapPin className="h-4 w-4" />
//                     <span className="truncate">{item.full_address || item.address || "Location not specified"}</span>
//                   </div>

//                   <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-3">
//                     {item.propertyType === "House" && (
//                       <>
//                         {item.rooms && (
//                           <div className="flex items-center gap-1">
//                             <BedDouble className="h-4 w-4" />
//                             <span>{item.rooms} Rooms</span>
//                           </div>
//                         )}
//                         {item.bathrooms && (
//                           <div className="flex items-center gap-1">
//                             <Bath className="h-4 w-4" />
//                             <span>{item.bathrooms} Bath</span>
//                           </div>
//                         )}
//                       </>
//                     )}
//                     {item.area && (
//                       <div className="flex items-center gap-1">
//                         <Ruler className="h-4 w-4" />
//                         <span>{item.area}</span>
//                       </div>
//                     )}
//                   </div>

//                   <div className="flex items-center justify-between">
//                     <div className="text-xs text-gray-500">
//                       <span className={`px-2 py-1 rounded-full ${
//                         item.admin_status === "Approved" 
//                           ? "bg-green-100 text-green-800" 
//                           : item.admin_status === "Pending"
//                             ? "bg-yellow-100 text-yellow-800"
//                             : "bg-red-100 text-red-800"
//                       }`}>
//                         {item.admin_status || "Pending"}
//                       </span>
//                     </div>
//                   </div>
//                 </div>
//               </div>

//               {/* Action Buttons */}
//               <div className="flex gap-2 mt-4">
//                 <Link href={`/view-listing/${item.id}`} className="flex-1">
//                   <Button
//                     className="w-full bg-green-600 hover:bg-green-700"
//                     size="sm"
//                   >
//                     View
//                   </Button>
//                 </Link>

//                 {/* Only show edit and delete buttons for admins */}
//                 {isAdmin && (
//                   <>
//                     <Link href={`/edit-listing/${item.id}`} className="flex-1">
//                       <Button
//                         className="w-full bg-blue-600 hover:bg-blue-700 flex items-center justify-center gap-1"
//                         size="sm"
//                       >
//                         <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
//                         <span className="hidden sm:inline">Edit as Admin</span>
//                         <span className="sm:hidden">Edit</span>
//                       </Button>
//                     </Link>

//                     <Button
//                       className="w-full bg-red-600 hover:bg-red-700 flex items-center justify-center gap-1"
//                       size="sm"
//                       onClick={() => handleDeleteClick(item.id, item.post_title || `Listing ${item.id}`)}
//                       disabled={deletingId === item.id}
//                     >
//                       <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
//                       <span className="hidden sm:inline">Delete</span>
//                       <span className="sm:hidden">Delete</span>
//                     </Button>
//                   </>
//                 )}
//               </div>
//             </div>
//           ))}
//         </div>
//       )}
//     </div>
//   )
// }

// export default UserListing
"use client"

import { Button } from "@/components/ui/button"
import { supabase } from "@/utils/supabase/client"
import { Bath, BedDouble, MapPin, Ruler, ShieldAlert, Trash2, Edit } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { formatCurrency } from "@/components/helpers/formatCurrency"
import { useAuth } from "@/contexts/AuthContext"

function UserListing() {
  const { user, profile, loading: authLoading } = useAuth()
  const [listing, setListing] = useState([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState(null)
  const [tab, setTab] = useState("All") // All | Sell | Rent

  // Role checks: define before effects
  const isAdmin = profile?.user_role === "Admin" || user?.email === "ashokabrother@gmail.com"
  const isAgent = profile?.user_role === "Agent"
  const isBuyer = profile?.user_role === "Buyer"

  // fetch listings (memoized for subscription)
  const fetchListing = useCallback(async () => {
    if (!user) {
      setListing([])
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      let query = supabase
        .from("listing")
        .select(`*, listingImages(url, listing_id)`)

      // If not admin, only show user's listings
      if (!isAdmin) {
        query = query.eq("createdBy", user?.email)
      }

      // Apply tab filter
      if (tab === "Sell") {
        query = query.eq("action", "Sell")
      } else if (tab === "Rent") {
        query = query.eq("action", "Rent")
      }

      // order by newest first (adjust if your column differs)
      const { data, error } = await query.order("created_at", { ascending: false })

      if (error) throw error
      setListing(data || [])
    } catch (err) {
      console.error("Error fetching listings:", err)
      toast.error("Failed to load listings")
    } finally {
      setLoading(false)
    }
  }, [user, isAdmin, tab])

  // Realtime subscription using Supabase v2 API
  useEffect(() => {
    // Always do an initial fetch
    fetchListing()

    // Defensive: ensure the supabase client supports channel
    if (!supabase || !supabase.channel) {
      // if channel not available, just return (no realtime)
      return
    }

    // Create a channel for listing changes.
    // The name 'public:listing_changes' is arbitrary.
    const channel = supabase
      .channel("public:listing_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "listing" },
        (payload) => {
          // Simplest approach: re-fetch whenever listing table changes.
          // This ensures the UI respects the current tab & permissions.
          // If you prefer optimization, inspect payload.eventType and payload.new/old and update state incrementally.
          try {
            fetchListing()
          } catch (err) {
            console.error("Realtime handler error:", err)
          }
        }
      )
      .subscribe()

    // cleanup: unsubscribe the channel when component unmounts or deps change
    return () => {
      try {
        // channel.unsubscribe may return a promise; we call it (no await inside cleanup)
        if (channel?.unsubscribe) {
          channel.unsubscribe()
        } else if (supabase?.removeChannel) {
          // fallback for some v2 variants
          supabase.removeChannel(channel)
        }
      } catch (err) {
        console.warn("Error cleaning up Supabase channel:", err)
      }
    }
  }, [fetchListing]) // re-run when fetchListing changes (tab/user changes)

  const handleDeleteClick = async (itemId, itemTitle) => {
    if (!isAdmin) {
      toast.error(isBuyer ? "Buyers cannot delete listings" : "Only administrators can delete listings", {
        description: "Please contact the administrator for any changes.",
        duration: 4000,
      })
      return
    }

    if (!confirm(`Are you sure you want to delete "${itemTitle}"? This action cannot be undone.`)) {
      return
    }

    setDeletingId(itemId)
    try {
      const { error } = await supabase.from("listing").delete().eq("id", itemId)
      if (error) throw error
      toast.success("Listing deleted successfully")
      // optimistic update
      setListing((prev) => prev.filter((it) => it.id !== itemId))
    } catch (err) {
      console.error("Error deleting listing:", err)
      toast.error("Failed to delete listing")
    } finally {
      setDeletingId(null)
    }
  }

  if (loading || authLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
      </div>
    )
  }

  const getListingHeader = () => (isAdmin ? "Manage All Listings" : isAgent ? "Your Listings" : "Your Listings")

  const getRoleBadge = () => {
    if (isAdmin) return <div className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs sm:text-sm">Admin Access</div>
    if (isAgent) return <div className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs sm:text-sm">Agent Access</div>
    if (isBuyer) return <div className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs sm:text-sm">Buyer Access</div>
    return null
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
        <h2 className="font-bold text-lg sm:text-2xl">{getListingHeader()}</h2>
        {getRoleBadge()}
      </div>

      {/* Permission info */}
      <div
        className={`border-l-4 p-3 rounded-r-lg ${
          isAdmin ? "bg-green-50 border-green-400" : isAgent ? "bg-blue-50 border-blue-400" : "bg-gray-50 border-gray-400"
        }`}
      >
        <div className="flex items-start gap-3">
          <ShieldAlert className={`h-4 w-4 mt-0.5 flex-shrink-0 ${isAdmin ? "text-green-400" : isAgent ? "text-blue-400" : "text-gray-400"}`} />
          <p className={`text-sm ${isAdmin ? "text-green-700" : isAgent ? "text-blue-700" : "text-gray-700"}`}>
            {isAdmin ? "You have full access to edit and delete all listings." : "You can view your listings. Only administrators can edit or delete listings."}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3">
        {["All", "Sell", "Rent"].map((t) => {
          const isActive = (t === "All" && tab === "All") || (t !== "All" && tab === t)
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                isActive ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-800 hover:bg-gray-200"
              }`}
            >
              {t === "Sell" ? "For Sale" : t === "Rent" ? "For Rent" : "All"}
            </button>
          )
        })}
        <div className="ml-auto text-sm text-gray-500">Showing: {listing.length} result{listing.length !== 1 ? "s" : ""}</div>
      </div>

      {/* Empty state */}
      {listing.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500">No listings found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {listing.map((item) => (
            <article key={item.id} className="bg-white border rounded-xl shadow-sm overflow-hidden flex flex-col">
              {/* Image */}
              <div className="relative w-full h-48 sm:h-44 lg:h-48 bg-gray-100">
                {item.listingImages && item.listingImages.length > 0 ? (
                  <Image
                    src={item.listingImages[0].url}
                    alt={item.post_title || `Listing ${item.id}`}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover"
                    priority={false}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">No Image</div>
                )}
              </div>

              {/* Card content */}
              <div className="p-4 flex-1 flex flex-col">
                {/* Title row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold truncate">{item.post_title || `Listing ${item.id}`}</h3>
                    <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                      <MapPin className="h-4 w-4" />
                      <span className="truncate">{item.full_address || item.address || "Location not specified"}</span>
                    </div>
                  </div>
                </div>

                {/* Price row (left) and status badge (right) */}
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="text-xl font-bold text-green-600">{formatCurrency(item.price)}</div>

                  <div>
                    <span
                      className={`inline-block px-2 py-1 text-xs rounded-full ${
                        item.admin_status === "Approved"
                          ? "bg-green-100 text-green-800"
                          : item.admin_status === "Pending"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {item.admin_status || "Pending"}
                    </span>
                  </div>
                </div>

                {/* Meta */}
                <div className="flex flex-wrap gap-3 text-sm text-gray-600 mt-3">
                  {item.propertyType === "House" && (
                    <>
                      {item.rooms && (
                        <div className="flex items-center gap-1">
                          <BedDouble className="h-4 w-4" />
                          <span>{item.rooms} Rooms</span>
                        </div>
                      )}
                      {item.bathrooms && (
                        <div className="flex items-center gap-1">
                          <Bath className="h-4 w-4" />
                          <span>{item.bathrooms} Bath</span>
                        </div>
                      )}
                    </>
                  )}
                  {item.area && (
                    <div className="flex items-center gap-1">
                      <Ruler className="h-4 w-4" />
                      <span>{item.area}</span>
                    </div>
                  )}
                </div>

                {/* Buttons row (single row; will wrap only on tiny screens) */}
                <div className="mt-4 flex items-center gap-2">
                  <Link href={`/view-listing/${item.id}`} className="flex-1">
                    <Button className="w-full" size="sm" aria-label={`View ${item.post_title || item.id}`}>
                      View
                    </Button>
                  </Link>

                  {isAdmin && (
                    <>
                      <Link href={`/edit-listing/${item.id}`} className="flex-1 bg-blue-500 rounded rounded-lg text-gray-50">
                        <Button className="w-full flex items-center justify-center gap-2 bg-blue-500 rounded rounded-lg" size="sm" aria-label={`Edit ${item.post_title || item.id}`}>
                          <Edit className="h-4 w-4 " />
                          <span className="hidden sm:inline text-gray-50">Edit as Admin</span>
                          <span className="sm:hidden text-gray-50 ">Edit</span>
                        </Button>
                      </Link>

                      <Button
                        className="w-full flex items-center justify-center gap-2 bg-red-600"
                        size="sm"
                        onClick={() => handleDeleteClick(item.id, item.post_title || `Listing ${item.id}`)}
                        disabled={deletingId === item.id}
                        aria-label={`Delete ${item.post_title || item.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                        <span className="hidden sm:inline text-gray-50">Delete</span>
                        <span className="sm:hidden text-gray-50">Delete</span>
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export default UserListing
