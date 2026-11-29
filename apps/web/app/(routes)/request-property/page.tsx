// "use client";

// import React, { useRef, useState, useEffect } from "react";
// import { toast } from "sonner";
// import Link from "next/link";
// import {
//     MapPin,
//     Home,
//     Building,
//     Leaf,
//     ShoppingBag,
//     Banknote,
// } from "lucide-react";
// import { supabase } from "@/utils/supabase/client";
// import {
//     useLoadScript,
//     Autocomplete,
// } from "@react-google-maps/api";

// const libraries: ("places")[] = ["places"];

// // Define the missing constants
// const propertyTypes = [
//     { key: "Land" },
//     { key: "House" },
//     { key: "Room/Flat" },
//     { key: "Shop" }
// ];

// const landBudgetOptions = [
//     "Under 50 Lakhs",
//     "50 Lakhs - 1 Crore",
//     "1 Crore - 2 Crores",
//     "2 Crores - 5 Crores",
//     "Above 5 Crores"
// ];

// const roomBudgetOptions = [
//     "Under 10k",
//     "10k - 15k",
//     "15k - 20k",
//     "20k - 25k",
//     "Above 25k"
// ];

// const areaUnits = ["Aana", "Ropani", "Dhur", "Kattha", "Bigha", "Hectare", "Square Feet", "Square Meter"];

// const PropertyRequestForm: React.FC = () => {
//     const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
//     const inputRef = useRef<HTMLInputElement | null>(null);
//     const [loading, setLoading] = useState(false);
//     const [success, setSuccess] = useState(false);
//     const [error, setError] = useState("");
//     const [coordinates, setCoordinates] = useState<{ lat: number | null; lng: number | null }>({ lat: null, lng: null });
//     const [address, setAddress] = useState("");

//     const { isLoaded } = useLoadScript({
//         googleMapsApiKey: "AIzaSyDUO3oOP7ICjWw3Kv8jfh-n0JgynO-iPeM",
//         libraries,
//     });

//     const [formData, setFormData] = useState({
//         fullName: "",
//         email: "",
//         phone: "",
//         propertyType: "",
//         location: "",
//         coordinates: "",
//         budget: "",
//         financing: false,
//         area: "",
//         areaUnit: "Aana",
//         roadWidth: "",
//         roadWidthUnit: "Feet",
//         numberOfRooms: "",
//         numberOfPeople: "",
//         additionalRequirements: "",
        
//     });

//     // Function to scroll to top
//     const scrollToTop = () => {
//         window.scrollTo({ top: 0, behavior: 'smooth' });
//     };

//     // Effect to scroll to top when success or error state changes
//     useEffect(() => {
//         if (success || error) {
//             scrollToTop();
//         }
//     }, [success, error]);

//     const handleChange = (name: string, value: string | boolean) => {
//         setFormData((prev) => ({ ...prev, [name]: value }));
//     };

//     const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
//         e.preventDefault();

       
//         if (!coordinates.lat || !coordinates.lng) return toast.error("Invalid location.");
//         if (!formData.propertyType) return toast.error("Select a property type.");
//         if (!formData.budget) return toast.error("Select a budget range.");

//         setLoading(true);
//         setError("");
//         setSuccess(false);

//         try {
//             const formattedCoords = {
//                 lat: parseFloat(coordinates.lat!.toFixed(6)),
//                 lng: parseFloat(coordinates.lng!.toFixed(6)),
//             };

//             const submitData = {
//                 full_name: formData.fullName,
//                 email: formData.email,
//                 phone: formData.phone,
//                 property_type: formData.propertyType,
//                 location: address || formData.location,
//                 coordinates: JSON.stringify(formattedCoords),
//                 budget: formData.budget,
//                 financing: formData.financing,
//                 area: formData.area,
//                 area_unit: formData.areaUnit,
//                 road_width: formData.roadWidth,
//                 road_width_unit: formData.roadWidthUnit,
//                 number_of_rooms: formData.numberOfRooms,
//                 number_of_people: formData.numberOfPeople,
//                 additional_requirements: formData.additionalRequirements,
                
//                 created_at: new Date().toISOString(),
//             };

//             const { error: supabaseError } = await supabase
//                 .from("property_requests")
//                 .insert([submitData]);

//             if (supabaseError) {
//                 console.error("Supabase insert error:", supabaseError);
//                 toast.error(supabaseError.message);
//                 setError(supabaseError.message);
//             } else {
//                 setSuccess(true);
//                 toast.success("Your request has been submitted successfully.");
//                 setFormData({
//                     fullName: "",
//                     email: "",
//                     phone: "",
//                     propertyType: "",
//                     location: "",
//                     coordinates: "",
//                     budget: "",
//                     financing: false,
//                     area: "",
//                     areaUnit: "Aana",
//                     roadWidth: "",
//                     roadWidthUnit: "Feet",
//                     numberOfRooms: "",
//                     numberOfPeople: "",
//                     additionalRequirements: "",
                    
//                 });
//                 setAddress("");
//                 setCoordinates({ lat: null, lng: null });
//             }
//         } catch (err) {
//             console.error("Unexpected error:", err);
//             toast.error("An unexpected error occurred. Please try again.");
//             setError("An unexpected error occurred.");
//         } finally {
//             setLoading(false);
//         }
//     };

//     const handlePlaceChanged = () => {
//         if (!autocompleteRef.current) return;

//         const place = autocompleteRef.current.getPlace();
//         if (!place || !place.geometry || !place.geometry.location) {
//             toast.error("Invalid place selected");
//             return;
//         }

//         const lat = place.geometry.location.lat();
//         const lng = place.geometry.location.lng();
//         const formatted = place.formatted_address || place.name || "";

//         setAddress(formatted);
//         setCoordinates({ lat, lng });
//         setFormData((prev) => ({
//             ...prev,
//             location: formatted,
//             coordinates: JSON.stringify({ lat, lng }),
//         }));
//     };

//     return (
//         <div className="max-w-4xl mx-auto my-8 bg-white rounded-lg shadow-md overflow-hidden">
//             {/* Header */}
//             <div className="bg-green-600 text-white p-6">
//                 <h1 className="text-2xl font-bold">Property Request Form</h1>
//                 <p className="text-green-100">Fill out the form to request your desired property</p>
//             </div>

//             {success ? (
//                 <div className="p-8 text-center">
//                     <div className="flex flex-col items-center gap-4">
//                         <div className="rounded-full bg-green-100 p-4">
//                             <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
//                             </svg>
//                         </div>
//                         <h2 className="text-2xl font-semibold text-green-600">Request Submitted Successfully!</h2>
//                         <p className="text-gray-600 mb-4">Thank you for your property request. Our team will contact you soon.</p>
//                         <Link href="/">
//                             <button
//                                 className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
//                                 onClick={() => setSuccess(false)}
//                             >
//                                 Return Home
//                             </button>
//                         </Link>
//                     </div>
//                 </div>
//             ) : (
//                 <form onSubmit={handleSubmit} className="divide-y divide-gray-200">
//                     {error && (
//                         <div className="bg-red-100 text-red-700 p-4">
//                             {error}
//                         </div>
//                     )}

//                     {/* Personal Information */}
//                     <div className="p-6">
//                         <h3 className="flex items-center text-lg font-semibold text-gray-800">
//                             <span className="w-2 h-2 bg-green-600 rounded-full mr-2"></span>
//                             Personal Information
//                             <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">Required</span>
//                         </h3>

//                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
//                             <div>
//                                 <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
//                                 <div className="relative">
//                                     <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                         <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
//                                         </svg>
//                                     </div>
//                                     <input
//                                         required
//                                         type="text"
//                                         className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
//                                         placeholder="Enter your full name"
//                                         value={formData.fullName}
//                                         onChange={(e) => handleChange('fullName', e.target.value)}
//                                     />
//                                 </div>
//                             </div>

//                             <div>
//                                 <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
//                                 <div className="relative">
//                                     <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                         <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
//                                         </svg>
//                                     </div>
//                                     <input
//                                         required
//                                         type="email"
//                                         className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
//                                         placeholder="Enter your email"
//                                         value={formData.email}
//                                         onChange={(e) => handleChange('email', e.target.value)}
//                                     />
//                                 </div>
//                             </div>

//                             <div>
//                                 <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
//                                 <div className="relative">
//                                     <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                         <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path>
//                                         </svg>
//                                     </div>
//                                     <input
//                                         required
//                                         type="tel"
//                                         className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
//                                         placeholder="Enter your phone number"
//                                         value={formData.phone}
//                                         onChange={(e) => handleChange('phone', e.target.value)}
//                                     />
//                                 </div>
//                             </div>
//                         </div>
//                     </div>

//                     {/* Property Location */}
//                     <div className="p-6 relative" style={{ zIndex: 30 }}>
//                         <h3 className="flex items-center text-lg font-semibold text-gray-800">
//                             <span className="w-2 h-2 bg-green-600 rounded-full mr-2"></span>
//                             Location you are looking for
//                             <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">Required</span>
//                         </h3>

//                         <div className="mt-4">
//                             <div className="bg-white rounded-lg border border-gray-300 overflow-visible">
//                                 <div className="w-full">
//                                     {isLoaded && (
//                                         <Autocomplete
//                                             onLoad={(auto) => (autocompleteRef.current = auto)}
//                                             onPlaceChanged={handlePlaceChanged}
//                                         >
//                                             <input
//                                                 ref={inputRef}
//                                                 type="text"
//                                                 placeholder="Search for location"
//                                                 className="block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500"
//                                             />
//                                         </Autocomplete>
//                                     )}

//                                     {address && (
//                                         <div className="text-sm text-gray-700 flex items-center gap-2">
//                                             <MapPin size={16} className="text-green-600" />
//                                             {address}
//                                         </div>
//                                     )}
//                                 </div>
//                             </div>

//                             {address && (
//                                 <div className="mt-3 p-3 bg-green-50 rounded-md border border-green-100">
//                                     <div className="flex items-start">
//                                         <MapPin size={16} className="text-green-600 mt-0.5 mr-2 flex-shrink-0" />
//                                         <p className="text-sm text-gray-700">{address}</p>
//                                     </div>
//                                 </div>
//                             )}
//                         </div>
//                     </div>

//                     {/* Property Requirements */}
//                     <div className="p-6">
//                         <h3 className="flex items-center text-lg font-semibold text-gray-800">
//                             <span className="w-2 h-2 bg-green-600 rounded-full mr-2"></span>
//                             Property Requirements
//                             <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">Required</span>
//                         </h3>

//                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
//                             <div>
//                                 <label className="block text-sm font-medium text-gray-700 mb-1">Property Type</label>
//                                 <select
//                                     required
//                                     className="block w-full pl-3 pr-10 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
//                                     value={formData.propertyType}
//                                     onChange={(e) => handleChange('propertyType', e.target.value)}
//                                 >
//                                     <option value="">Select property type</option>
//                                     {propertyTypes?.map((type: { key: string }) => (
//                                         <option key={type.key} value={type.key}>
//                                             {type.key}
//                                         </option>
//                                     ))}
//                                 </select>
//                             </div>

//                             {(formData.propertyType === "Land" || formData.propertyType === "House") &&
//                                 <div>
//                                     <label className="block text-sm font-medium text-gray-700 mb-1">Budget</label>
//                                     <select
//                                         required
//                                         className="block w-full pl-3 pr-10 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
//                                         value={formData.budget}
//                                         onChange={(e) => handleChange('budget', e.target.value)}
//                                     >
//                                         <option value="">Select budget range</option>
//                                         {landBudgetOptions.map((option) => (
//                                             <option key={option} value={option}>
//                                                 {option}
//                                             </option>
//                                         ))}
//                                     </select>
//                                 </div>
//                             }
//                             {(formData.propertyType === "Room/Flat" || formData.propertyType === "Shop") &&
//                                 <div>
//                                     <label className="block text-sm font-medium text-gray-700 mb-1">Budget</label>
//                                     <select
//                                         required
//                                         className="block w-full pl-3 pr-10 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
//                                         value={formData.budget}
//                                         onChange={(e) => handleChange('budget', e.target.value)}
//                                     >
//                                         <option value="">Select budget range</option>
//                                         {roomBudgetOptions.map((option) => (
//                                             <option key={option} value={option}>
//                                                 {option}
//                                             </option>
//                                         ))}
//                                     </select>
//                                 </div>
//                             }


//                             {(formData.propertyType === "House" || formData.propertyType === "Land") &&
//                                 <div className="flex items-center p-4 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300 bg-white">
//                                     <label className="flex items-center w-full cursor-pointer">
//                                         <div className="relative">
//                                             <input
//                                                 type="checkbox"
//                                                 className="sr-only"
//                                                 checked={formData.financing}
//                                                 onChange={(e) => handleChange('financing', e.target.checked)}
//                                             />
//                                             <div
//                                                 className={`relative w-12 h-6 flex items-center rounded-full transition-colors duration-300 ease-in-out ${formData.financing ? 'bg-green-500' : 'bg-gray-300'
//                                                     }`}
//                                             >
//                                                 <div
//                                                     className={`absolute ml-1 bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${formData.financing && 'right-0 mr-1'
//                                                         }`}
//                                                 ></div>
//                                             </div>

//                                         </div>
//                                         <div className="ml-4 flex-1">
//                                             <div className="flex items-center">
//                                                 <Banknote size={18} className={`${formData.financing ? 'text-green-500' : 'text-gray-500'} mr-2`} />
//                                                 <span className="text-sm font-medium">Bank Financing</span>
//                                             </div>
//                                             <p className="text-xs text-gray-500 mt-1">Enable if you need financing options for this property</p>
//                                         </div>
//                                         <div className={`ml-auto px-3 py-1 rounded-full text-xs font-medium transition-colors duration-300 ${formData.financing
//                                                 ? 'bg-green-100 text-green-700 border border-green-200'
//                                                 : 'bg-gray-100 text-gray-600 border border-gray-200'
//                                             }`}>
//                                             {formData.financing ? "Enabled" : "Disabled"}
//                                         </div>
//                                     </label>
//                                 </div>
//                             }

//                         </div>

//                         {/* Conditional Fields Based on Property Type */}
//                         {formData.propertyType === "Land" && (
//                             <div className="mt-6">
//                                 <div className="p-4 rounded-md bg-gray-50 border border-gray-200">
//                                     <h4 className="font-medium text-gray-700 text-sm mb-3">Land Details</h4>
//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                                         <div className="flex gap-2">
//                                             <div className="flex-grow">
//                                                 <label className="block text-sm font-medium text-gray-700 mb-1">Land Area</label>
//                                                 <input
//                                                     required
//                                                     type="number"
//                                                     className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
//                                                     placeholder="Enter area"
//                                                     value={formData.area}
//                                                     onChange={(e) => handleChange('area', e.target.value)}
//                                                     min="0"
//                                                     step="0.01"
//                                                 />
//                                             </div>
//                                             <div className="w-1/3">
//                                                 <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
//                                                 <select
//                                                     className="block w-full pl-3 pr-10 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
//                                                     value={formData.areaUnit}
//                                                     onChange={(e) => handleChange('areaUnit', e.target.value)}
//                                                 >
//                                                     {areaUnits.map((unit) => (
//                                                         <option key={unit} value={unit}>
//                                                             {unit}
//                                                         </option>
//                                                     ))}
//                                                 </select>
//                                             </div>
//                                         </div>

//                                         <div className="flex gap-2">
//                                             <div className="flex-grow">
//                                                 <label className="block text-sm font-medium text-gray-700 mb-1">Road Width</label>
//                                                 <input
//                                                     type="number"
//                                                     className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
//                                                     placeholder="Enter road width"
//                                                     value={formData.roadWidth}
//                                                     onChange={(e) => handleChange('roadWidth', e.target.value)}
//                                                     min="0"
//                                                     step="0.01"
//                                                 />
//                                             </div>
//                                             <div className="w-1/3">
//                                                 <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
//                                                 <select
//                                                     className="block w-full pl-3 pr-10 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
//                                                     value={formData.roadWidthUnit}
//                                                     onChange={(e) => handleChange('roadWidthUnit', e.target.value)}
//                                                 >
//                                                     <option value="Feet">Feet</option>
//                                                     <option value="Meter">Meter</option>
//                                                 </select>
//                                             </div>
//                                         </div>
//                                     </div>
//                                 </div>
//                             </div>
//                         )}

//                         {formData.propertyType === "Room/Flat" && (
//                             <div className="mt-6">
//                                 <div className="p-4 rounded-md bg-gray-50 border border-gray-200">
//                                     <h4 className="font-medium text-gray-700 text-sm mb-3">Room/Flat Details</h4>
//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                                         <div>
//                                             <label className="block text-sm font-medium text-gray-700 mb-1">Number of Rooms</label>
//                                             <input
//                                                 required
//                                                 type="number"
//                                                 className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
//                                                 placeholder="Enter number of rooms"
//                                                 value={formData.numberOfRooms}
//                                                 onChange={(e) => handleChange('numberOfRooms', e.target.value)}
//                                                 min="1"
//                                             />
//                                         </div>
//                                         <div>
//                                             <label className="block text-sm font-medium text-gray-700 mb-1">Expected number of people</label>
//                                             <input
//                                                 required
//                                                 type="number"
//                                                 className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
//                                                 placeholder="Enter number of people"
//                                                 value={formData.numberOfPeople}
//                                                 onChange={(e) => handleChange('numberOfPeople', e.target.value)}
//                                                 min="1"
//                                             />
//                                         </div>
//                                     </div>
//                                 </div>
//                             </div>
//                         )}

//                         <div className="mt-6">
//                             <label className="block text-sm font-medium text-gray-700 mb-1">Additional Requirements</label>
//                             <textarea
//                                 className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
//                                 placeholder="Please specify any additional requirements or preferences..."
//                                 value={formData.additionalRequirements}
//                                 onChange={(e) => handleChange('additionalRequirements', e.target.value)}
//                                 rows={4}
//                             ></textarea>
//                         </div>
//                     </div>

//                     {/* Terms and Conditions */}
//                     <div className="p-6 bg-gray-50">
//                         <label className="flex items-start">
//                             <input
//                                 type="checkbox"
//                                 className="mt-1 mr-2 h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                        
//                                 onChange={(e) => handleChange('agreeToTerms', e.target.checked)}
//                             />
//                             <span className="text-sm text-gray-700">
//                                 I agree to the <a href="/terms-and-conditions" className="text-green-600 hover:underline">Terms and Conditions</a> and consent to the processing of my personal data as described in the <a href="/privacy-policy" className="text-green-600 hover:underline">Privacy Policy</a>.
//                             </span>
//                         </label>
//                     </div>

//                     {/* Submit Button */}
//                     <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end">
//                         <button
//                             type="submit"
//                             disabled={loading}
//                             className={`px-6 py-2 rounded-md text-white font-medium ${loading ? 'bg-green-400' : 'bg-green-600 hover:bg-green-700'} transition-colors flex items-center`}
//                         >
//                             {loading ? (
//                                 <>
//                                     <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                         <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                                         <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                                     </svg>
//                                     Processing...
//                                 </>
//                             ) : (
//                                 "Submit Request"
//                             )}
//                         </button>
//                     </div>
//                 </form>
//             )}
//         </div>
//     );
// };

// export default PropertyRequestForm;


"use client";

import React, { useRef, useState, useEffect } from "react";
import { toast } from "sonner";
import Link from "next/link";
import {
  MapPin,
  Home,
  Building,
  Leaf,
  ShoppingBag,
  Banknote,
} from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import {
  useLoadScript,
  Autocomplete,
} from "@react-google-maps/api";

const libraries: ("places")[] = ["places"];

const propertyTypes = [
  { key: "Land" },
  { key: "House" },
  { key: "Room/Flat" },
  { key: "Shop" }
];

const landBudgetOptions = [
  "Under 50 Lakhs",
  "50 Lakhs - 1 Crore",
  "1 Crore - 2 Crores",
  "2 Crores - 5 Crores",
  "Above 5 Crores"
];

const roomBudgetOptions = [
  "Under 10k",
  "10k - 15k",
  "15k - 20k",
  "20k - 25k",
  "Above 25k"
];

const areaUnits = ["Aana", "Ropani", "Dhur", "Kattha", "Bigha", "Hectare", "Square Feet", "Square Meter"];

const PropertyRequestForm: React.FC = () => {
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [coordinates, setCoordinates] = useState<{ lat: number | null; lng: number | null }>({ lat: null, lng: null });
  const [address, setAddress] = useState("");

  const { isLoaded } = useLoadScript({
    googleMapsApiKey: "AIzaSyDUO3oOP7ICjWw3Kv8jfh-n0JgynO-iPeM",
    libraries,
  });

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    propertyType: "",
    location: "",
    coordinates: "",
    budget: "",
    financing: false,
    area: "",
    areaUnit: "Aana",
    roadWidth: "",
    roadWidthUnit: "Feet",
    numberOfRooms: "",
    numberOfPeople: "",
    additionalRequirements: "",
    agreeToTerms: false,
  });

  // Function to scroll to top
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Effect to scroll to top when success or error state changes
  useEffect(() => {
    if (success || error) {
      scrollToTop();
    }
  }, [success, error]);

  const handleChange = (name: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Basic client-side validation
    if (!address && (!coordinates.lat || !coordinates.lng)) return toast.error("Invalid location.");
    if (!formData.propertyType) return toast.error("Select a property type.");
    if (!formData.budget) return toast.error("Select a budget range.");
    if (!formData.fullName) return toast.error("Please enter your full name.");
    if (!formData.email) return toast.error("Please enter your email.");
    if (!formData.phone) return toast.error("Please enter your phone number.");
    if (!formData.agreeToTerms) return toast.error("You must agree to the Terms and Conditions.");

    setLoading(true);
    setError("");
    setSuccess(false);

    try {
      // --- CLEAN & COERCE DATA BEFORE SENDING TO DB ---
      // numeric fields that might map to integer/numeric columns in DB:
      const numericFields: Record<string, string> = {
        area: "area",
        roadWidth: "road_width",
        numberOfRooms: "number_of_rooms",
        numberOfPeople: "number_of_people",
      };

      // helper to convert a possible numeric string to Number or null
      const toNumberOrNull = (val: any) => {
        if (val === null || val === undefined) return null;
        if (typeof val === "number") return isNaN(val) ? null : val;
        const trimmed = String(val).trim();
        if (trimmed === "") return null;
        const n = Number(trimmed);
        return isNaN(n) ? null : n;
      };

      const formattedCoords = (coordinates.lat !== null && coordinates.lng !== null)
        ? { lat: parseFloat(coordinates.lat!.toFixed(6)), lng: parseFloat(coordinates.lng!.toFixed(6)) }
        : null;

      // Build submitData ensuring types are correct
      const submitData: any = {
        full_name: formData.fullName || null,
        email: formData.email || null,
        phone: formData.phone || null,
        property_type: formData.propertyType || null,
        location: address || formData.location || null,
        coordinates: formattedCoords ? JSON.stringify(formattedCoords) : null,
        budget: formData.budget || null,
        financing: !!formData.financing,
        area: toNumberOrNull(formData.area),
        area_unit: formData.areaUnit || null,
        road_width: toNumberOrNull(formData.roadWidth),
        road_width_unit: formData.roadWidthUnit || null,
        number_of_rooms: toNumberOrNull(formData.numberOfRooms),
        number_of_people: toNumberOrNull(formData.numberOfPeople),
        additional_requirements: formData.additionalRequirements || null,
        created_at: new Date().toISOString(),
      };

      // OPTIONAL: remove keys that are null so DB defaults can apply (Supabase/Postgres will accept NULL too).
      // If you prefer to send keys with null, you can skip this step. I'll keep keys but ensure types are safe (no "").
      // Insert
      const { error: supabaseError } = await supabase
        .from("property_requests")
        .insert([submitData]);

      if (supabaseError) {
        console.error("Supabase insert error:", supabaseError);
        toast.error(supabaseError.message);
        setError(supabaseError.message);
      } else {
        setSuccess(true);
        toast.success("Your request has been submitted successfully.");
        setFormData({
          fullName: "",
          email: "",
          phone: "",
          propertyType: "",
          location: "",
          coordinates: "",
          budget: "",
          financing: false,
          area: "",
          areaUnit: "Aana",
          roadWidth: "",
          roadWidthUnit: "Feet",
          numberOfRooms: "",
          numberOfPeople: "",
          additionalRequirements: "",
          agreeToTerms: false,
        });
        setAddress("");
        setCoordinates({ lat: null, lng: null });
      }
    } catch (err) {
      console.error("Unexpected error:", err);
      toast.error("An unexpected error occurred. Please try again.");
      setError("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handlePlaceChanged = () => {
    if (!autocompleteRef.current) return;

    const place = autocompleteRef.current.getPlace();
    if (!place || !place.geometry || !place.geometry.location) {
      toast.error("Invalid place selected");
      return;
    }

    const lat = place.geometry.location.lat();
    const lng = place.geometry.location.lng();
    const formatted = place.formatted_address || place.name || "";

    setAddress(formatted);
    setCoordinates({ lat, lng });
    setFormData((prev) => ({
      ...prev,
      location: formatted,
      coordinates: JSON.stringify({ lat, lng }),
    }));
  };

  return (
    <div className="max-w-4xl mx-auto my-8 bg-white rounded-lg shadow-md overflow-hidden">
      {/* Header */}
      <div className="bg-green-600 text-white p-6">
        <h1 className="text-2xl font-bold">Property Request Form</h1>
        <p className="text-green-100">Fill out the form to request your desired property</p>
      </div>

      {success ? (
        <div className="p-8 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="rounded-full bg-green-100 p-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
            </div>
            <h2 className="text-2xl font-semibold text-green-600">Request Submitted Successfully!</h2>
            <p className="text-gray-600 mb-4">Thank you for your property request. Our team will contact you soon.</p>
            <Link href="/">
              <button
                className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                onClick={() => setSuccess(false)}
              >
                Return Home
              </button>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="divide-y divide-gray-200">
          {error && (
            <div className="bg-red-100 text-red-700 p-4">
              {error}
            </div>
          )}

          {/* Personal Information */}
          <div className="p-6">
            <h3 className="flex items-center text-lg font-semibold text-gray-800">
              <span className="w-2 h-2 bg-green-600 rounded-full mr-2"></span>
              Personal Information
              <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">Required</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                    </svg>
                  </div>
                  <input
                    required
                    type="text"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChange={(e) => handleChange('fullName', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
                    </svg>
                  </div>
                  <input
                    required
                    type="email"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path>
                    </svg>
                  </div>
                  <input
                    required
                    type="tel"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                    placeholder="Enter your phone number"
                    value={formData.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Property Location */}
          <div className="p-6 relative" style={{ zIndex: 30 }}>
            <h3 className="flex items-center text-lg font-semibold text-gray-800">
              <span className="w-2 h-2 bg-green-600 rounded-full mr-2"></span>
              Location you are looking for
              <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">Required</span>
            </h3>

            <div className="mt-4">
              <div className="bg-white rounded-lg border border-gray-300 overflow-visible">
                <div className="w-full">
                  {isLoaded && (
                    <Autocomplete
                      onLoad={(auto) => (autocompleteRef.current = auto)}
                      onPlaceChanged={handlePlaceChanged}
                    >
                      <input
                        ref={inputRef}
                        type="text"
                        placeholder="Search for location"
                        className="block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500"
                      />
                    </Autocomplete>
                  )}

                  {address && (
                    <div className="text-sm text-gray-700 flex items-center gap-2">
                      <MapPin size={16} className="text-green-600" />
                      {address}
                    </div>
                  )}
                </div>
              </div>

              {address && (
                <div className="mt-3 p-3 bg-green-50 rounded-md border border-green-100">
                  <div className="flex items-start">
                    <MapPin size={16} className="text-green-600 mt-0.5 mr-2 flex-shrink-0" />
                    <p className="text-sm text-gray-700">{address}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Property Requirements */}
          <div className="p-6">
            <h3 className="flex items-center text-lg font-semibold text-gray-800">
              <span className="w-2 h-2 bg-green-600 rounded-full mr-2"></span>
              Property Requirements
              <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">Required</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Property Type</label>
                <select
                  required
                  className="block w-full pl-3 pr-10 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                  value={formData.propertyType}
                  onChange={(e) => handleChange('propertyType', e.target.value)}
                >
                  <option value="">Select property type</option>
                  {propertyTypes?.map((type: { key: string }) => (
                    <option key={type.key} value={type.key}>
                      {type.key}
                    </option>
                  ))}
                </select>
              </div>

              {(formData.propertyType === "Land" || formData.propertyType === "House") &&
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Budget</label>
                  <select
                    required
                    className="block w-full pl-3 pr-10 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                    value={formData.budget}
                    onChange={(e) => handleChange('budget', e.target.value)}
                  >
                    <option value="">Select budget range</option>
                    {landBudgetOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              }
              {(formData.propertyType === "Room/Flat" || formData.propertyType === "Shop") &&
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Budget</label>
                  <select
                    required
                    className="block w-full pl-3 pr-10 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                    value={formData.budget}
                    onChange={(e) => handleChange('budget', e.target.value)}
                  >
                    <option value="">Select budget range</option>
                    {roomBudgetOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              }


              {(formData.propertyType === "House" || formData.propertyType === "Land") &&
                <div className="flex items-center p-4 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300 bg-white">
                  <label className="flex items-center w-full cursor-pointer">
                    <div className="relative">
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={formData.financing}
                        onChange={(e) => handleChange('financing', e.target.checked)}
                      />
                      <div
                        className={`relative w-12 h-6 flex items-center rounded-full transition-colors duration-300 ease-in-out ${formData.financing ? 'bg-green-500' : 'bg-gray-300'
                          }`}
                      >
                        <div
                          className={`absolute ml-1 bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${formData.financing && 'right-0 mr-1'
                            }`}
                        ></div>
                      </div>

                    </div>
                    <div className="ml-4 flex-1">
                      <div className="flex items-center">
                        <Banknote size={18} className={`${formData.financing ? 'text-green-500' : 'text-gray-500'} mr-2`} />
                        <span className="text-sm font-medium">Bank Financing</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Enable if you need financing options for this property</p>
                    </div>
                    <div className={`ml-auto px-3 py-1 rounded-full text-xs font-medium transition-colors duration-300 ${formData.financing
                      ? 'bg-green-100 text-green-700 border border-green-200'
                      : 'bg-gray-100 text-gray-600 border border-gray-200'
                      }`}>
                      {formData.financing ? "Enabled" : "Disabled"}
                    </div>
                  </label>
                </div>
              }

            </div>

            {/* Conditional Fields Based on Property Type */}
            {formData.propertyType === "Land" && (
              <div className="mt-6">
                <div className="p-4 rounded-md bg-gray-50 border border-gray-200">
                  <h4 className="font-medium text-gray-700 text-sm mb-3">Land Details</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex gap-2">
                      <div className="flex-grow">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Land Area</label>
                        <input
                          required
                          type="number"
                          className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                          placeholder="Enter area"
                          value={formData.area}
                          onChange={(e) => handleChange('area', e.target.value)}
                          min="0"
                          step="0.01"
                        />
                      </div>
                      <div className="w-1/3">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                        <select
                          className="block w-full pl-3 pr-10 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                          value={formData.areaUnit}
                          onChange={(e) => handleChange('areaUnit', e.target.value)}
                        >
                          {areaUnits.map((unit) => (
                            <option key={unit} value={unit}>
                              {unit}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <div className="flex-grow">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Road Width</label>
                        <input
                          type="number"
                          className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                          placeholder="Enter road width"
                          value={formData.roadWidth}
                          onChange={(e) => handleChange('roadWidth', e.target.value)}
                          min="0"
                          step="0.01"
                        />
                      </div>
                      <div className="w-1/3">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                        <select
                          className="block w-full pl-3 pr-10 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                          value={formData.roadWidthUnit}
                          onChange={(e) => handleChange('roadWidthUnit', e.target.value)}
                        >
                          <option value="Feet">Feet</option>
                          <option value="Meter">Meter</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {formData.propertyType === "Room/Flat" && (
              <div className="mt-6">
                <div className="p-4 rounded-md bg-gray-50 border border-gray-200">
                  <h4 className="font-medium text-gray-700 text-sm mb-3">Room/Flat Details</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Number of Rooms</label>
                      <input
                        required
                        type="number"
                        className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                        placeholder="Enter number of rooms"
                        value={formData.numberOfRooms}
                        onChange={(e) => handleChange('numberOfRooms', e.target.value)}
                        min="1"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Expected number of people</label>
                      <input
                        required
                        type="number"
                        className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                        placeholder="Enter number of people"
                        value={formData.numberOfPeople}
                        onChange={(e) => handleChange('numberOfPeople', e.target.value)}
                        min="1"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-1">Additional Requirements</label>
              <textarea
                className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                placeholder="Please specify any additional requirements or preferences..."
                value={formData.additionalRequirements}
                onChange={(e) => handleChange('additionalRequirements', e.target.value)}
                rows={4}
              ></textarea>
            </div>
          </div>

          {/* Terms and Conditions */}
          <div className="p-6 bg-gray-50">
            <label className="flex items-start">
              <input
                type="checkbox"
                className="mt-1 mr-2 h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                checked={formData.agreeToTerms}
                onChange={(e) => handleChange('agreeToTerms', e.target.checked)}
              />
              <span className="text-sm text-gray-700">
                I agree to the <a href="/terms-and-conditions" className="text-green-600 hover:underline">Terms and Conditions</a> and consent to the processing of my personal data as described in the <a href="/privacy-policy" className="text-green-600 hover:underline">Privacy Policy</a>.
              </span>
            </label>
          </div>

          {/* Submit Button */}
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className={`px-6 py-2 rounded-md text-white font-medium ${loading ? 'bg-green-400' : 'bg-green-600 hover:bg-green-700'} transition-colors flex items-center`}
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </>
              ) : (
                "Submit Request"
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default PropertyRequestForm;
