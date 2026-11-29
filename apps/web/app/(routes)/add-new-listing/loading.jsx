"use client";

import { Button } from "@/components/ui/button";
import { supabase } from "@/utils/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Loader } from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import Image from "next/image";
import EnhancedGooglePlacesSearch from '@/app/_components/GoogleAddressSearch';

function AddNewListing() {
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [coordinates, setCoordinates] = useState({ lat: null, lng: null });
  const { user, loading: authLoading } = useAuth();
  const [loader, setLoader] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  const trimNepalFromAddress = (address) => {
    return address.replace(/,?\s*Nepal\s*$/i, '').trim();
  };

  const nextHandler = async () => {
    try {
      setLoader(true);
      
      if (!selectedAddress?.label) {
        toast.error("Please select a location from the search results");
        return;
      }
      
      if (!coordinates?.lat || !coordinates?.lng) {
        toast.error("Unable to get coordinates for selected location. Please try selecting again.");
        return;
      }
      
      if (!user?.email) {
        toast.error("User authentication error. Please log in again.");
        return;
      }

      const trimmedAddress = trimNepalFromAddress(selectedAddress.label);

      const { data, error } = await supabase
        .from("listing")
        .insert({
          address: trimmedAddress,
          coordinates: coordinates,
          createdBy: user.email,
          active: true
        })
        .select('id')
        .single();

      if (error) {
        console.error("Supabase error:", error);
        toast.error("Failed to create listing. Please try again.");
        return;
      }

      if (data) {
        toast.success("नयाँ ठेगाना थपियो, फोटोहरू र विवरण अपलोड गर्नुहोस् र अगाडि बढ्नुहोस्...");
        router.replace("/edit-listing/" + data.id);
      }

    } catch (error) {
      console.error("Error creating listing:", error);
      toast.error("An unexpected error occurred");
    } finally {
      setLoader(false);
    }
  };

  if (authLoading || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="flex flex-col h-screen">
        {/* Image Section - Full width and height on mobile, half on desktop */}
        <div className="relative flex-1 md:flex-initial md:h-1/2">
          <Image 
            src="/handShake.jpg" 
            alt="Property Listing" 
            fill
            priority
            className="object-cover"
            sizes="100vw"
            quality={90}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-6">
            <div className="text-white">
              <h2 className="text-2xl font-bold mb-1">Sell or Rent Your Property</h2>
              <p className="text-blue-100 text-sm">Reach thousands of potential buyers and tenants</p>
            </div>
          </div>
        </div>

        {/* Form Section - Scrollable on mobile */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="max-w-md mx-auto w-full">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold text-gray-800">
                बेच्न तथा भाडामा लगाउन पोस्ट गर्नुहोस्
              </h2>
              <p className="text-gray-600 mt-1 text-sm">
                Search for any place in Nepal and click Next
              </p>
            </div>

            <div className="space-y-4">
              <EnhancedGooglePlacesSearch
                selectedAddress={(value) => {
                  console.log('Address selected:', value);
                  setSelectedAddress(value);
                }}
                setCoordinates={(value) => {
                  console.log('Coordinates set:', value);
                  setCoordinates(value);
                }}
              />

              <Button
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg text-base font-medium disabled:opacity-50"
                disabled={!selectedAddress || !coordinates.lat || !coordinates.lng || loader}
                onClick={nextHandler}
              >
                {loader ? (
                  <span className="flex items-center justify-center">
                    <Loader className="animate-spin mr-2 h-4 w-4" />
                    Creating Listing...
                  </span>
                ) : (
                  selectedAddress && coordinates.lat 
                    ? "Continue to Next Step →" 
                    : "Select a Location First"
                )}
              </Button>

              <div className="text-center text-xs text-gray-500 mt-2">
                Try searching for: "Kathmandu", "Pokhara", or any specific address
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AddNewListing;