"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  User,
  Edit,
  LogOut,
  Camera,
  Save,
  X,
  Phone,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { createClient } from "@/utils/supabase/client";
import UserListing from "./_components/UserListing";

function LoadingSpinner({ light = false }) {
  return (
    <div
      className={`h-8 w-8 animate-spin rounded-full border-4 border-t-transparent ${
        light ? "border-white" : "border-primary"
      }`}
      role="status"
      aria-label="Loading"
    />
  );
}

function UserProfile() {
  const { user, profile, loading, signOut } = useAuth();
  const isAuthenticated = !!user;
  const isLoading = loading;
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("my-listing");

  // Profile state
  const [profileData, setProfileData] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Editable fields
  const [editFullName, setEditFullName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editFullAddress, setEditFullAddress] = useState("");

  // Avatar upload
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState(null);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const fileInputRef = useRef(null);

  const supabase = createClient();

  const compressImage = (file) => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const img = new window.Image();

      img.onload = () => {
        canvas.width = 255;
        canvas.height = 255;

        let sourceX = 0;
        let sourceY = 0;
        let sourceWidth = img.width;
        let sourceHeight = img.height;

        if (img.width > img.height) {
          sourceX = (img.width - img.height) / 2;
          sourceWidth = img.height;
        } else {
          sourceY = (img.height - img.width) / 2;
          sourceHeight = img.width;
        }

        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, 255, 255);
        ctx.drawImage(
          img,
          sourceX,
          sourceY,
          sourceWidth,
          sourceHeight,
          0,
          0,
          255,
          255
        );

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: "image/jpeg",
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              reject(new Error("Failed to compress image"));
            }
          },
          "image/jpeg",
          0.85
        );
      };

      img.onerror = () => reject(new Error("Failed to load image"));

      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });
  };

  const fetchProfile = useCallback(async () => {
    if (!user?.email) return;

    setProfileLoading(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("email", user.email)
        .single();

      if (error) {
        console.error("Error fetching profile:", error);
        toast.error("Failed to load profile data");
      } else if (data) {
        setProfileData(data);
        setCurrentAvatarUrl(data.avatar_url);
        setEditFullName(data.full_name || "");
        setEditPhone(data.phone || "");
        setEditAddress(data.address || "");
        setEditFullAddress(data.full_address || "");
      }
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setProfileLoading(false);
    }
  }, [user?.email, supabase]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchProfile();
    }
  }, [isAuthenticated, fetchProfile]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!profileData?.user_id) return;

    const channel = supabase
      .channel("profile-avatar-changes")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `user_id=eq.${profileData.user_id}`,
        },
        (payload) => {
          if (payload.new.avatar_url) {
            setCurrentAvatarUrl(payload.new.avatar_url);
            setProfileData((prev) => ({
              ...prev,
              avatar_url: payload.new.avatar_url,
            }));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profileData?.user_id, supabase]);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image size should be less than 10MB");
      return;
    }

    try {
      const toastId = toast.loading("Compressing image...");
      const compressedFile = await compressImage(file);
      toast.dismiss(toastId);

      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(compressedFile);

      await uploadAvatar(compressedFile);
    } catch (error) {
      toast.dismiss();
      console.error("Error processing image:", error);
      toast.error("Failed to process image");
    }
  };

  const uploadAvatar = async (file) => {
    if (!profileData?.user_id) return;

    setAvatarUploading(true);
    try {
      const fileName = `${profileData.user_id}-${Date.now()}.jpg`;
      const filePath = `avatars/${fileName}`;

      if (profileData.avatar_url && profileData.avatar_url.includes("avatars/")) {
        try {
          const oldPath = profileData.avatar_url.split("/avatars/")[1];
          if (oldPath) {
            await supabase.storage.from("avatars").remove([`avatars/${oldPath}`]);
          }
        } catch (e) {
          console.log("Could not delete old avatar:", e);
        }
      }

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      const avatarUrl = urlData.publicUrl;

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          avatar_url: avatarUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", profileData.user_id);

      if (updateError) throw updateError;

      setCurrentAvatarUrl(avatarUrl);
      setProfileData((prev) =>
        prev ? { ...prev, avatar_url: avatarUrl } : null
      );

      toast.success("Avatar updated successfully!");
      setIsAvatarModalOpen(false);
      setAvatarPreview(null);
    } catch (error) {
      console.error("Error uploading avatar:", error);
      toast.error(error.message || "Failed to upload avatar");
      setAvatarPreview(null);
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!profileData?.user_id) return;

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: editFullName,
          phone: editPhone,
          address: editAddress,
          full_address: editFullAddress,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", profileData.user_id);

      if (error) throw error;

      setProfileData((prev) =>
        prev
          ? {
              ...prev,
              full_name: editFullName,
              phone: editPhone,
              address: editAddress,
              full_address: editFullAddress,
            }
          : null
      );

      setIsEditing(false);
      toast.success("Profile updated successfully!");
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error(error.message || "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setEditFullName(profileData?.full_name || "");
    setEditPhone(profileData?.phone || "");
    setEditAddress(profileData?.address || "");
    setEditFullAddress(profileData?.full_address || "");
    setIsEditing(false);
  };

  const getAvatarUrl = () => {
    if (currentAvatarUrl) return currentAvatarUrl;
    if (profileData?.avatar_url) return profileData.avatar_url;
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(
      profileData?.full_name || user?.name || "User"
    )}&background=AFE1AF&color=fff&size=255`;
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[200px]">
        <LoadingSpinner />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const roleLower = profile?.user_role?.toLowerCase();
  const dashboardPath =
    roleLower === "admin" ? "/admin" : roleLower === "agent" ? "/agent" : roleLower === "user" ? "/" : null;

  return (
    <div className="px-3 sm:px-4 md:px-6 lg:px-8 py-4 max-w-7xl mx-auto">
      <h2 className="font-bold text-xl sm:text-2xl mb-4">Profile</h2>

      <div className="rounded-xl bg-white shadow-sm border border-gray-200 overflow-hidden">
        {/* Profile Header */}
        <div className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
            <div className="flex-shrink-0 self-center sm:self-start relative group">
              <img
                src={getAvatarUrl()}
                alt={profileData?.full_name || "User"}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover ring-2 ring-emerald-500 ring-offset-2"
              />
              <button
                type="button"
                onClick={() => setIsAvatarModalOpen(true)}
                className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                aria-label="Change avatar"
              >
                <Camera className="h-6 w-6 text-white" />
              </button>
            </div>

            <div className="flex-1 text-center sm:text-left">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                {profileData?.full_name || user?.name}
              </h1>
              <p className="text-gray-500 text-sm sm:text-base">
                {profileData?.email || user?.email}
              </p>

              <div className="mt-3 flex flex-col sm:flex-row gap-2 sm:gap-3">
                {dashboardPath && (
                  <button
                    type="button"
                    onClick={() => router.push(dashboardPath)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-700 hover:bg-green-800 px-3.5 py-2 text-sm font-medium text-white transition-colors w-full sm:w-auto cursor-pointer"
                  >
                    <Building2 className="h-4 w-4" />
                    <span>Dashboard</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 px-3.5 py-2 text-sm font-medium text-white transition-colors w-full sm:w-auto cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <hr className="border-gray-200" />

        {/* Tabs Section */}
        <div className="px-3 sm:px-6 pt-2">
          <div className="flex border-b border-gray-200 gap-4" role="tablist" aria-label="Profile tabs">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "profile"}
              onClick={() => setActiveTab("profile")}
              className={`flex items-center gap-2 px-3 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                activeTab === "profile"
                  ? "border-green-700 text-green-700"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">Profile</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "my-listing"}
              onClick={() => setActiveTab("my-listing")}
              className={`flex items-center gap-2 px-3 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                activeTab === "my-listing"
                  ? "border-green-700 text-green-700"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <Building2 className="h-4 w-4" />
              <span className="hidden sm:inline">My Listings</span>
            </button>
          </div>

          {activeTab === "profile" ? (
            <div className="p-3 sm:p-6">
              {profileLoading ? (
                <div className="flex justify-center py-8">
                  <LoadingSpinner />
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Edit/Save Buttons */}
                  <div className="flex justify-end gap-2">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          disabled={isSaving}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                          <span>Cancel</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveProfile}
                          disabled={isSaving}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-green-700 hover:bg-green-800 text-white px-3.5 py-1.5 text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
                        >
                          <Save className="h-4 w-4" />
                          <span>{isSaving ? "Saving..." : "Save Changes"}</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-800 px-3.5 py-1.5 text-sm font-medium transition-colors cursor-pointer"
                      >
                        <Edit className="h-4 w-4" />
                        <span>Edit Profile</span>
                      </button>
                    )}
                  </div>

                  {/* Account Information */}
                  <div>
                    <h3 className="text-base sm:text-lg font-medium mb-3">
                      Account Information
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="block text-xs sm:text-sm font-medium text-gray-500">
                          Email
                        </label>
                        <div className="text-sm sm:text-base text-gray-900 break-all bg-gray-50 p-2 rounded-lg">
                          {profileData?.email}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs sm:text-sm font-medium text-gray-500">
                          Role
                        </label>
                        <div className="bg-gray-50 p-2 rounded-lg">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              profileData?.user_role === "Admin"
                                ? "bg-red-100 text-red-800"
                                : profileData?.user_role === "Agent"
                                ? "bg-green-100 text-green-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {profileData?.user_role === "Admin"
                              ? "Administrator"
                              : profileData?.user_role === "Agent"
                              ? "Agent"
                              : profileData?.user_role || "User"}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs sm:text-sm font-medium text-gray-500">
                          Account Status
                        </label>
                        <div className="bg-gray-50 p-2 rounded-lg">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              profileData?.email_verified
                                ? "bg-green-100 text-green-800"
                                : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            {profileData?.email_verified ? "Verified" : "Unverified"}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs sm:text-sm font-medium text-gray-500">
                          Phone Verified
                        </label>
                        <div className="bg-gray-50 p-2 rounded-lg">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              profileData?.is_number_verified
                                ? "bg-green-100 text-green-800"
                                : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            {profileData?.is_number_verified ? "Verified" : "Not Verified"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <hr className="border-gray-200" />

                  {/* Editable Personal Information */}
                  <div>
                    <h3 className="text-base sm:text-lg font-medium mb-3">
                      Personal Information
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="block text-xs sm:text-sm font-medium text-gray-500">
                          Full Name
                        </label>
                        {isEditing ? (
                          <input
                            type="text"
                            value={editFullName}
                            onChange={(e) => setEditFullName(e.target.value)}
                            placeholder="Enter your full name"
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
                          />
                        ) : (
                          <div className="text-sm sm:text-base text-gray-900 bg-gray-50 p-2 rounded-lg">
                            {profileData?.full_name || "Not set"}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs sm:text-sm font-medium text-gray-500">
                          Phone Number
                        </label>
                        {isEditing ? (
                          <div className="relative">
                            <Phone className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={editPhone}
                              onChange={(e) => setEditPhone(e.target.value)}
                              placeholder="Enter your phone number"
                              className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
                            />
                          </div>
                        ) : (
                          <div className="text-sm sm:text-base text-gray-900 bg-gray-50 p-2 rounded-lg flex items-center gap-2">
                            <Phone className="h-4 w-4 text-gray-400" />
                            {profileData?.phone || "Not set"}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs sm:text-sm font-medium text-gray-500">
                          Address
                        </label>
                        {isEditing ? (
                          <div className="relative">
                            <MapPin className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={editAddress}
                              onChange={(e) => setEditAddress(e.target.value)}
                              placeholder="Enter your address"
                              className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
                            />
                          </div>
                        ) : (
                          <div className="text-sm sm:text-base text-gray-900 bg-gray-50 p-2 rounded-lg flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-gray-400" />
                            {profileData?.address || "Not set"}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1 sm:col-span-2">
                        <label className="block text-xs sm:text-sm font-medium text-gray-500">
                          Full Address
                        </label>
                        {isEditing ? (
                          <div className="relative">
                            <MapPin className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={editFullAddress}
                              onChange={(e) => setEditFullAddress(e.target.value)}
                              placeholder="Enter your full address"
                              className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-700/20"
                            />
                          </div>
                        ) : (
                          <div className="text-sm sm:text-base text-gray-900 bg-gray-50 p-2 rounded-lg flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-gray-400" />
                            {profileData?.full_address || "Not set"}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <hr className="border-gray-200" />

                  {/* Account Meta Information */}
                  <div>
                    <h3 className="text-base sm:text-lg font-medium mb-3">
                      Account Details
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="block text-xs sm:text-sm font-medium text-gray-500">
                          Member Since
                        </label>
                        <div className="text-sm sm:text-base text-gray-900 bg-gray-50 p-2 rounded-lg">
                          {profileData?.created_at
                            ? new Date(profileData.created_at).toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                              })
                            : "N/A"}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs sm:text-sm font-medium text-gray-500">
                          Last Updated
                        </label>
                        <div className="text-sm sm:text-base text-gray-900 bg-gray-50 p-2 rounded-lg">
                          {profileData?.updated_at
                            ? new Date(profileData.updated_at).toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                              })
                            : "N/A"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 sm:p-6">
              <UserListing />
            </div>
          )}
        </div>
      </div>

      {/* Avatar Upload Modal */}
      {isAvatarModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => {
            if (!avatarUploading) {
              setAvatarPreview(null);
              setIsAvatarModalOpen(false);
            }
          }}
        >
          <div
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setAvatarPreview(null);
                setIsAvatarModalOpen(false);
              }}
              aria-label="Close"
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 className="text-lg font-semibold text-slate-900 pr-10">
              Update Profile Picture
            </h2>

            <div className="mt-5 flex flex-col items-center gap-5">
              <div className="relative rounded-full bg-slate-50 p-1 shadow-sm">
                <img
                  src={avatarPreview || getAvatarUrl()}
                  alt="Avatar preview"
                  className="h-28 w-28 rounded-full object-cover ring-2 ring-emerald-500"
                />

                {avatarUploading && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
                    <LoadingSpinner light />
                  </div>
                )}
              </div>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleAvatarChange}
                accept="image/*"
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={avatarUploading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70 transition-colors cursor-pointer"
              >
                <Camera className="h-4 w-4" />
                <span>Choose Image</span>
              </button>

              <p className="text-xs text-slate-500 text-center leading-relaxed">
                Supported formats: JPG, PNG, GIF, WebP
                <br />
                Image will be resized to 255×255 pixels
                <br />
                Maximum size: 10MB
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setAvatarPreview(null);
                  setIsAvatarModalOpen(false);
                }}
                disabled={avatarUploading}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-70 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserProfile;
