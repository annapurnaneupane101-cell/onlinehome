"use client"
import React, { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { toast } from "sonner";
import {
  Search, Phone, Mail, User, MapPin, DollarSign,
  CheckCircle, XCircle, Calendar, Trash2, X, AlertCircle,
  CheckSquare, SquarePen
} from 'lucide-react';
import AdminDashboard from '@/components/admin/AdminDashboard';


interface PropertyRequest {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  property_type: string | null;
  location: string | null;
  budget: string | null;
  status: string | null;
  created_at: string | null;
  area?: string | null;
  area_unit?: string | null;
  road_width?: string | null;
  road_width_unit?: string | null;
  number_of_rooms?: number | null;
  number_of_people?: number | null;
  additional_requirements?: string | null;
  financing?: boolean;
  [key: string]: any;
}

const RequestsPage: React.FC = () => {
  const [requests, setRequests] = useState<PropertyRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [showStatusModal, setShowStatusModal] = useState<boolean>(false);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [selectedRequest, setSelectedRequest] = useState<PropertyRequest | null>(null);
  const [statusNotes, setStatusNotes] = useState<string>('');
  const [editFormData, setEditFormData] = useState<Partial<PropertyRequest>>({});

  const supabase = createClient();

  const statusOptions = [
    { value: 'pending', label: 'Pending', color: 'bg-yellow-100 text-yellow-800', icon: <AlertCircle className="h-3 w-3" /> },
    { value: 'processed', label: 'Processed', color: 'bg-blue-100 text-blue-800', icon: <CheckSquare className="h-3 w-3" /> },
    { value: 'contacted', label: 'Contacted', color: 'bg-indigo-100 text-indigo-800', icon: <Phone className="h-3 w-3" /> },
    { value: 'completed', label: 'Completed', color: 'bg-green-100 text-green-800', icon: <CheckCircle className="h-3 w-3" /> },
    { value: 'cancelled', label: 'Cancelled', color: 'bg-red-100 text-red-800', icon: <XCircle className="h-3 w-3" /> },
  ];

  useEffect(() => {
    fetchRequests();
  }, []);

  const autoApproveAdminRequests = async (allRequests: PropertyRequest[]) => {
    const emails = Array.from(new Set(allRequests.map(r => (r.email || "").trim()).filter(Boolean)));
    if (emails.length === 0) return;

    try {
      const { data: adminProfiles, error: profilesError } = await supabase
        .from('profiles')
        .select('email')
        .in('email', emails)
        .eq('role', 'admin');

      if (profilesError) {
        console.error('Error fetching admin profiles for auto-approve:', profilesError);
        return;
      }

      const adminEmails = new Set((adminProfiles || []).map((p: any) => (p.email || "").trim()));
      const toApprove = allRequests.filter(r => r.email && adminEmails.has(r.email.trim()) && r.status !== 'processed');

      if (toApprove.length === 0) return;

      const idsToUpdate = toApprove.map(r => r.id);
      const updatePayload: any = {
        status: 'processed',
        status_updated_at: new Date().toISOString(),
      };

      const { error: updateError } = await supabase
        .from('property_requests')
        .update(updatePayload)
        .in('id', idsToUpdate);

      if (updateError) {
        console.error('Error bulk-updating requests for admin auto-approve:', updateError);
      } else {
        setRequests(prev =>
          prev.map(r => (idsToUpdate.includes(r.id) ? { ...r, ...updatePayload } : r))
        );
        toast.success(`Auto-approved ${idsToUpdate.length} request(s) from admin accounts`);
      }
    } catch (err) {
      console.error('Unexpected error in autoApproveAdminRequests:', err);
    }
  };

  async function fetchRequests() {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('property_requests').select('*');
      if (error) throw error;
      const rows: PropertyRequest[] = (data || []) as PropertyRequest[];
      setRequests(rows);
      await autoApproveAdminRequests(rows);
    } catch (error) {
      console.error('Error fetching property requests:', error);
      toast.error('Failed to load property requests');
    } finally {
      setLoading(false);
    }
  }

  const filteredRequests = requests.filter(request => {
    const matchesSearch =
      (request.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (request.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (request.location || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || request.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleStatusUpdateClick = (request: PropertyRequest) => {
    setSelectedRequest(request);
    setStatusNotes('');
    setShowStatusModal(true);
  };

  async function updateRequestStatus(id: string, status: string, notes?: string) {
    try {
      const updateData: { status: string; status_notes?: string; status_updated_at?: string } = {
        status,
        status_updated_at: new Date().toISOString()
      };
      if (notes) updateData.status_notes = notes;
      const { error } = await supabase.from('property_requests').update(updateData).eq('id', id);
      if (error) throw error;
      setRequests(requests.map(req => req.id === id ? { ...req, ...updateData } : req));
      setShowStatusModal(false);
      setSelectedRequest(null);
      toast.success('Status updated');
    } catch (error) {
      console.error('Error updating request status:', error);
      toast.error('Failed to update status');
    }
  }

  const handleDeleteClick = (request: PropertyRequest) => {
    setSelectedRequest(request);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!selectedRequest) return;
    try {
      const { error } = await supabase.from('property_requests').delete().eq('id', selectedRequest.id);
      if (error) throw error;
      setRequests(requests.filter(request => request.id !== selectedRequest.id));
      setShowDeleteModal(false);
      setSelectedRequest(null);
      toast.success('Request deleted successfully');
    } catch (error) {
      console.error('Error deleting request:', error);
      toast.error('Failed to delete request');
    }
  };

  const getStatusColorClass = (status: string | null) => {
    const statusOption = statusOptions.find(option => option.value === status);
    return statusOption?.color || 'bg-gray-100 text-gray-800';
  };

  const handleEditClick = (request: PropertyRequest) => {
    setSelectedRequest(request);
    setEditFormData(request);
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;
    try {
      const { error } = await supabase
        .from('property_requests')
        .update({ ...editFormData, updated_at: new Date().toISOString() })
        .eq('id', selectedRequest.id);
      if (error) throw error;
      setRequests(requests.map(req => req.id === selectedRequest.id ? { ...req, ...editFormData } : req));
      setShowEditModal(false);
      setSelectedRequest(null);
      toast.success('Request updated successfully');
    } catch (err) {
      console.error('Error updating request:', err);
      toast.error('Failed to update request');
    }
  };

  return (
    <>
      <AdminDashboard>
        <div className="w-full space-y-4 p-2">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h2 className="text-lg font-bold text-gray-900">Property Requests</h2>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 pr-2 py-1.5 text-xs border border-gray-300 rounded-md w-40 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="py-1.5 px-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="all">All</option>
                {statusOptions.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="flex justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
            </div>
          ) : (
            <div className="w-full border border-gray-200 rounded-lg shadow-sm overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-2 py-2 text-left font-medium text-gray-500 uppercase">Client</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-500 uppercase w-20">Date</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-500 uppercase">Property</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-500 uppercase">Budget/Loc</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-500 uppercase w-20">Status</th>
                    <th className="px-2 py-2 text-center font-medium text-gray-500 uppercase w-16">Act</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {filteredRequests.map((request) => (
                    <tr key={request.id} className="hover:bg-gray-50">
                      {/* Client */}
                      <td className="px-2 py-2">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                            <User className="h-3.5 w-3.5 text-indigo-500" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium text-gray-900 truncate max-w-[100px]">{request.full_name}</div>
                            <div className="text-gray-500 truncate max-w-[100px]">{request.email}</div>
                            <div className="text-gray-500">{request.phone}</div>
                          </div>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="px-2 py-2 text-gray-500">
                        {request.created_at ? new Date(request.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '-'}
                      </td>

                      {/* Property */}
                      <td className="px-2 py-2">
                        <div className="font-medium text-gray-900">{request.property_type}</div>
                        <div className="text-gray-500 truncate max-w-[80px]">
                          {request.property_type === 'Room/Flat' 
                            ? `${request.number_of_rooms || '-'} rm` 
                            : `${request.area || '-'} ${request.area_unit || ''}`
                          }
                        </div>
                      </td>

                      {/* Budget/Location */}
                      <td className="px-2 py-2">
                        <div className="text-gray-900 flex items-center gap-0.5">
                          <DollarSign className="h-3 w-3 text-gray-400" />
                          <span className="truncate max-w-[60px]">{request.budget}</span>
                          {request.financing && <span className="ml-1 px-1 py-0.5 text-[10px] bg-blue-100 text-blue-700 rounded">Fin</span>}
                        </div>
                        <div className="text-gray-500 flex items-center gap-0.5">
                          <MapPin className="h-3 w-3 text-gray-400" />
                          <span className="truncate max-w-[70px]">{request.location}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-2 py-2">
                        <button
                          onClick={() => handleStatusUpdateClick(request)}
                          className={`px-1.5 py-0.5 text-[10px] font-medium rounded-full ${getStatusColorClass(request.status)}`}
                        >
                          {(request.status || 'pending').slice(0, 4)}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="px-2 py-2">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleEditClick(request)}
                            className="p-1 text-green-600 hover:bg-green-50 rounded"
                          >
                            <SquarePen className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(request)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredRequests.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-2 py-8 text-center text-gray-500">
                        No requests found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Status Modal */}
        {showStatusModal && selectedRequest && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg w-full max-w-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-900">Update Status</h3>
                <button onClick={() => setShowStatusModal(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2">
                {statusOptions.map(option => (
                  <button
                    key={option.value}
                    onClick={() => updateRequestStatus(selectedRequest.id, option.value, statusNotes)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded border text-sm ${
                      selectedRequest.status === option.value ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <span className={`p-1 rounded-full ${option.color}`}>{option.icon}</span>
                    <span>{option.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Edit Modal */}
        {showEditModal && selectedRequest && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b px-4 py-3 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Edit Request</h3>
                <button onClick={() => setShowEditModal(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleEditSubmit} className="p-4">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {[
                    ['Full Name', 'full_name'],
                    ['Email', 'email'],
                    ['Phone', 'phone'],
                    ['Location', 'location'],
                    ['Budget', 'budget'],
                    ['Area', 'area'],
                    ['Coordinates', 'coordinates'],
                    ['Admin Notes', 'admin_notes'],
                    ['Road Width', 'road_width'],
                    ['No. of Rooms', 'number_of_rooms'],
                    ['No. of People', 'number_of_people'],
                  ].map(([label, key]) => (
                    <div key={key}>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
                      <input
                        type="text"
                        value={(editFormData[key as keyof PropertyRequest]?.toString() ?? '')}
                        onChange={(e) => setEditFormData(prev => ({ ...prev, [key]: e.target.value }))}
                        className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                      />
                    </div>
                  ))}

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Property Type</label>
                    <select
                      value={editFormData.property_type || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, property_type: e.target.value })}
                      className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                    >
                      <option value="">Select</option>
                      <option value="Land">Land</option>
                      <option value="House">House</option>
                      <option value="Room/Flat">Room/Flat</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Area Unit</label>
                    <select
                      value={editFormData.area_unit || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, area_unit: e.target.value })}
                      className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                    >
                      <option value="">Select</option>
                      <option value="Sq.ft">Sq.ft</option>
                      <option value="Ropani">Ropani</option>
                      <option value="Aana">Aana</option>
                      <option value="Paisa">Paisa</option>
                      <option value="Daam">Daam</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Road Width Unit</label>
                    <select
                      value={editFormData.road_width_unit || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, road_width_unit: e.target.value })}
                      className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                    >
                      <option value="">Select</option>
                      <option value="ft">ft</option>
                      <option value="m">m</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
                    <select
                      value={editFormData.status || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                      className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                    >
                      <option value="">Select</option>
                      <option value="pending">Pending</option>
                      <option value="processed">Processed</option>
                      <option value="contacted">Contacted</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div className="col-span-2 md:col-span-3 lg:col-span-4">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Additional Requirements</label>
                    <textarea
                      value={editFormData.additional_requirements || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, additional_requirements: e.target.value })}
                      className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                      rows={2}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 mt-4 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-3 py-1.5 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-sm text-white bg-indigo-600 hover:bg-indigo-700 rounded"
                    style={{
                      backgroundColor: "@f2f2f2",
                      border: "2px solid #f2f2f2",
                      color: "black",
                    }}
                  >
                    Save
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg max-w-sm w-full p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-gray-900">Confirm Delete</h3>
                <button onClick={() => setShowDeleteModal(false)} className="text-gray-400 hover:text-gray-500">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mb-4">
                <div className="flex items-center gap-2 text-yellow-600 mb-2">
                  <AlertCircle className="h-5 w-5" />
                  <p className="font-medium text-sm">Delete this request?</p>
                </div>
                <p className="text-xs text-gray-500">
                  This will permanently delete the request from <span className="font-medium">{selectedRequest?.full_name}</span>.
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="px-3 py-1.5 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="px-3 py-1.5 text-sm text-white bg-red-600 hover:bg-red-700 rounded"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </AdminDashboard>
    </>
  );
};

export default RequestsPage;