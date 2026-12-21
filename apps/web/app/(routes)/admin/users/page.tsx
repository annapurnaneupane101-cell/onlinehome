// Updated UsersPage.tsx with phone and is_number_verified fields in table, edit modal, and filters
"use client";
import React, { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import {
  Mail,
  Phone,
  MoreVertical,
  User,
  UserCheck,
  UserX,
  Search,
  Trash2,
  AlertCircle,
  RefreshCw,
  Pencil,
  MapPin,
  ShieldCheck,
  ShieldOff,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import AdminDashboard from "@/components/admin/AdminDashboard";

interface UserProfile {
  id: string;
  user_id?: string | null;
  full_name: string | null;
  email: string;
  avatar_url: string | null;
  email_verified: boolean;
  password_updated_at: string | null;
  latitude: number | null;
  longitude: number | null;
  location_updated_at: string | null;
  location_permission: boolean;
  full_address: string | null;
  address: string | null;
  created_at: string | null;
  updated_at: string | null;
  user_role: "Admin" | "Agent" | "Buyer";
  auth_provider: string;
  phone?: string | null;
  is_number_verified?: boolean;
  exact_location_approved?: boolean;
  exact_location_approved_at?: string | null;
  exact_location_expires_at?: string | null;
  exact_location_approved_by?: string | null;
  exact_location_note?: string | null;
}

const UsersPage: React.FC = () => {
  const supabase = createClient();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [filterEmailVerified, setFilterEmailVerified] = useState<string>("all");
  const [filterPhoneVerified, setFilterPhoneVerified] = useState<string>("all");
  const [filterLocationApproved, setFilterLocationApproved] = useState<string>("all");
  const [approvalModalUser, setApprovalModalUser] = useState<UserProfile | null>(null);
  const [approvalDuration, setApprovalDuration] = useState<string>("30");
  const [approvalNote, setApprovalNote] = useState<string>("");
  const [savingApproval, setSavingApproval] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.from("profiles").select("*");
      if (error) throw error;
      setUsers(data || []);
    } catch (err) {
      console.error(err);
      setError("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (user: UserProfile) => {
    setEditingUser(user);
    setShowEditModal(true);
  };

  const closeEditModal = () => {
    setShowEditModal(false);
    setEditingUser(null);
  };

  const handleDelete = async (userId: string) => {
    if (!confirm("Delete this user?")) return;
    try {
      const { error } = await supabase.from("profiles").delete().eq("id", userId);
      if (error) throw error;
      fetchUsers();
    } catch (err) {
      console.error(err);
      alert("Failed to delete user");
    }
  };

  const handleUpdateUser = async () => {
    if (!editingUser) return;
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: editingUser.full_name,
          email: editingUser.email,
          avatar_url: editingUser.avatar_url,
          email_verified: editingUser.email_verified,
          latitude: editingUser.latitude,
          longitude: editingUser.longitude,
          location_permission: editingUser.location_permission,
          full_address: editingUser.full_address,
          address: editingUser.address,
          user_role: editingUser.user_role,
          auth_provider: editingUser.auth_provider,
          phone: editingUser.phone,
          is_number_verified: editingUser.is_number_verified,
          updated_at: new Date().toISOString(),
        })
        .eq("id", editingUser.id);
      if (error) throw error;
      closeEditModal();
      fetchUsers();
    } catch (err) {
      console.error(err);
      alert("Failed to update user");
    }
  };

  const isUserLocationApproved = (u: UserProfile) => {
    if (!u.exact_location_approved) return false;
    if (!u.exact_location_expires_at) return true;
    return new Date(u.exact_location_expires_at).getTime() > Date.now();
  };

  const openApprovalModal = (u: UserProfile) => {
    setApprovalModalUser(u);
    setApprovalDuration("30");
    setApprovalNote(u.exact_location_note || "");
  };

  const handleSaveLocationApproval = async (
    targetUser: UserProfile,
    approved: boolean,
    durationDays: number | null,
    note?: string | null,
  ) => {
    const targetId = targetUser.user_id || targetUser.id;
    setSavingApproval(true);
    try {
      const res = await fetch(`/api/v1/admin/location-approvals/${encodeURIComponent(targetId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          approved,
          durationDays,
          note: note?.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Failed to update exact location access.");
        return;
      }
      toast.success(
        approved
          ? `Exact location access approved for ${targetUser.full_name || targetUser.email}`
          : `Exact location access revoked for ${targetUser.full_name || targetUser.email}`,
      );
      setApprovalModalUser(null);
      await fetchUsers();
    } catch {
      toast.error("Network error updating exact location access.");
    } finally {
      setSavingApproval(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      user.full_name?.toLowerCase().includes(q) ||
      user.email?.toLowerCase().includes(q) ||
      user.phone?.toLowerCase().includes(q) ||
      user.full_address?.toLowerCase().includes(q) ||
      user.address?.toLowerCase().includes(q);
    const matchesEmail =
      filterEmailVerified === "all" ||
      (filterEmailVerified === "verified" && user.email_verified) ||
      (filterEmailVerified === "unverified" && !user.email_verified);
    const matchesPhone =
      filterPhoneVerified === "all" ||
      (filterPhoneVerified === "verified" && user.is_number_verified) ||
      (filterPhoneVerified === "unverified" && !user.is_number_verified);
    const approvedNow = isUserLocationApproved(user);
    const matchesLoc =
      filterLocationApproved === "all" ||
      (filterLocationApproved === "approved" && approvedNow) ||
      (filterLocationApproved === "not_approved" && !approvedNow);
    return matchesSearch && matchesEmail && matchesPhone && matchesLoc;
  });

  return (
    <AdminDashboard>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between justify-between">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">Users</h2>

          <div className="mt-4 md:mt-0 flex items-center space-x-3">
            <input
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-3 py-2 border border-gray-300 rounded-md"
            />
            <select
              value={filterEmailVerified}
              onChange={(e) => setFilterEmailVerified(e.target.value)}
              className="py-2 px-2 border rounded"
            >
              <option value="all">All Emails</option>
              <option value="verified">Email Verified</option>
              <option value="unverified">Email Unverified</option>
            </select>
            <select
              value={filterPhoneVerified}
              onChange={(e) => setFilterPhoneVerified(e.target.value)}
              className="py-2 px-2 border rounded"
            >
              <option value="all">All Phones</option>
              <option value="verified">Phone Verified</option>
              <option value="unverified">Phone Unverified</option>
            </select>
            <select
              value={filterLocationApproved}
              onChange={(e) => setFilterLocationApproved(e.target.value)}
              className="py-2 px-2 border rounded"
            >
              <option value="all">All Location Access</option>
              <option value="approved">Exact Location Approved</option>
              <option value="not_approved">Not Approved</option>
            </select>
            <button
              onClick={fetchUsers}
              className="p-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              title="Refresh Users"
            >
              <RefreshCw className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* TABLE */}
        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
              <p>{error}</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Saved GPS Location</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Exact Location Access</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          {user.avatar_url ? (
                            <img
                              src={user.avatar_url}
                              alt={user.full_name || "User avatar"}
                              className="h-10 w-10 rounded-full"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center">
                              <User className="h-6 w-6 text-indigo-500" />
                            </div>
                          )}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{user.full_name || "Unnamed User"}</div>
                          <div className="text-sm text-gray-500">ID: {user.id.substring(0, 8)}...</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 flex items-center">
                        <Mail className="h-4 w-4 mr-1 text-gray-400" />
                        {user.email}
                      </div>
                      {user.phone && (
                        <div className="text-sm text-gray-500 flex items-center">
                          <Phone className="h-4 w-4 mr-1 text-gray-400" />
                          {user.phone}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs font-medium text-gray-800 max-w-[210px] truncate">
                        {user.full_address || user.address || "Not captured yet"}
                      </div>
                      {typeof user.latitude === "number" && typeof user.longitude === "number" ? (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${user.latitude}&mlon=${user.longitude}#map=17/${user.latitude}/${user.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline mt-0.5"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          <span>
                            {user.latitude.toFixed(4)}, {user.longitude.toFixed(4)}
                          </span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-gray-400">No GPS pin</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {isUserLocationApproved(user) ? (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Approved
                          </span>
                          <div className="text-[11px] text-gray-500">
                            {user.exact_location_expires_at
                              ? `Until ${new Date(user.exact_location_expires_at).toLocaleDateString()}`
                              : "Permanent"}
                          </div>
                          {user.exact_location_note && (
                            <div className="text-[11px] text-slate-500 max-w-[170px] truncate" title={user.exact_location_note}>
                              Note: {user.exact_location_note}
                            </div>
                          )}
                          <button
                            type="button"
                            disabled={savingApproval}
                            onClick={() => handleSaveLocationApproval(user, false, null)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-800 cursor-pointer"
                          >
                            <ShieldOff className="h-3.5 w-3.5" />
                            Revoke
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openApprovalModal(user)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Approve Exact
                        </button>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-purple-100 text-purple-800">
                        {user.user_role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        user.email_verified ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"
                      }`}>
                        {user.email_verified ? (
                          <span className="flex items-center">
                            <UserCheck className="h-4 w-4 mr-1" /> Verified
                          </span>
                        ) : (
                          <span className="flex items-center">
                            <UserX className="h-4 w-4 mr-1" /> Unverified
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 flex space-x-3">
                      <button onClick={() => openEditModal(user)} title="Edit">
                        <Pencil className="h-5 w-5 text-blue-600 hover:text-blue-800" />
                      </button>
                      <button onClick={() => handleDelete(user.id)} title="Delete">
                        <Trash2 className="h-5 w-5 text-red-600 hover:text-red-800" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}


        {/* Edit Modal */}
        {approvalModalUser && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Approve Exact Location Access
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Grant verified exact house &amp; business coordinates to{" "}
                  <strong>{approvalModalUser.full_name || approvalModalUser.email}</strong> (
                  {approvalModalUser.email}).
                </p>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Access Duration
                  </label>
                  <select
                    value={approvalDuration}
                    onChange={(e) => setApprovalDuration(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="30">30 Days</option>
                    <option value="90">90 Days</option>
                    <option value="365">1 Year</option>
                    <option value="permanent">Permanent (Until Revoked)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Internal Kalanki Office Note (Admin-only, never shown publicly)
                  </label>
                  <input
                    type="text"
                    value={approvalNote}
                    onChange={(e) => setApprovalNote(e.target.value)}
                    placeholder="e.g., Office visit verified · receipt #..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setApprovalModalUser(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingApproval}
                  onClick={() =>
                    handleSaveLocationApproval(
                      approvalModalUser,
                      true,
                      approvalDuration === "permanent" ? null : Number(approvalDuration),
                      approvalNote,
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
                >
                  {savingApproval ? "Saving..." : "Confirm Approval"}
                </button>
              </div>
            </div>
          </div>
        )}

        {showEditModal && editingUser && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg shadow-lg w-[95%] max-w-6xl">
              <h2 className="text-xl font-bold mb-4">Edit User</h2>
              <div className="grid grid-cols-2 gap-4 max-h-[70vh] overflow-y-auto">
                {["full_name", "email", "avatar_url", "phone", "latitude", "longitude", "full_address", "address", "auth_provider"].map((key) => (
                  <input
                    key={key}
                    type="text"
                    placeholder={key}
                    value={(editingUser as any)[key] || ""}
                    onChange={(e) => setEditingUser({ ...editingUser, [key]: e.target.value })}
                    className="w-full border p-2 rounded"
                  />
                ))}

                <div className="flex items-center space-x-2">
                  <label>Email Verified</label>
                  <input
                    type="checkbox"
                    checked={editingUser.email_verified}
                    onChange={(e) => setEditingUser({ ...editingUser, email_verified: e.target.checked })}
                  />
                </div>
                  <div className="flex items-center space-x-2">
                  <label>Phone Number</label>
                  <input
                    type="text"
                    value={editingUser.phone || ""}
                    onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                    className="w-full border p-2 rounded"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <label>Phone Verified</label>
                  <input
                    type="checkbox"
                    checked={editingUser.is_number_verified || false}
                    onChange={(e) => setEditingUser({ ...editingUser, is_number_verified: e.target.checked })}
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <label>Location Permission</label>
                  <input
                    type="checkbox"
                    checked={editingUser.location_permission}
                    onChange={(e) => setEditingUser({ ...editingUser, location_permission: e.target.checked })}
                  />
                </div>
                <div>
                  <label>User Role</label>
                  <select
                    value={editingUser.user_role}
                    onChange={(e) => setEditingUser({ ...editingUser, user_role: e.target.value as any })}
                    className="w-full border p-2 rounded"
                  >
                    <option value="Admin">Admin</option>
                    <option value="Agent">Agent</option>
                    <option value="Buyer">Buyer</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button onClick={closeEditModal} className="px-4 py-2 bg-gray-200 rounded">Cancel</button>
                <button onClick={handleUpdateUser} className="px-4 py-2 bg-indigo-600 text-white rounded">Save</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminDashboard>
  );
};

export default UsersPage;
