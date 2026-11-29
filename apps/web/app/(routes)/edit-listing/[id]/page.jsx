// "use client";

// import React, { useEffect, useState } from "react";
// import { Label } from "@/components/ui/label";
// import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from "@/components/ui/select";
// import { Button } from "@/components/ui/button";
// import { Textarea } from "@/components/ui/textarea";
// import { Input } from "@/components/ui/input";
// import { Formik, Form } from "formik";
// import * as Yup from "yup";
// import { useRouter } from "next/navigation";
// import { supabase } from "@/utils/supabase/client";
// import { toast } from "sonner";
// import { useAuth } from "@/contexts/AuthContext";
// import FileUpload from "../_components/FileUpload";
// import CurrencyInput from "react-currency-input-field";
// import { formatCurrency } from "@/components/helpers/formatCurrency";
// import {
//   Building2,
//   Home,
//   Store,
//   Landmark,
//   BedDouble,
//   Bath,
//   Ruler,
//   ParkingCircle,
//   DollarSign,
//   Phone,
//   FileText,
//   Images,
//   Save,
//   Loader,
//   ArrowLeft,
//   Video,
// } from "lucide-react";

// const ListingSchema = Yup.object()
//   .shape({
//     action: Yup.string()
//       .required("Please select either Rent or Sell")
//       .oneOf(["Sell", "Rent"], "Invalid action"),
//     propertyType: Yup.string().required("Please select a property type"),
//     area: Yup.string().required("Please enter the area"),
//     price: Yup.number()
//       .typeError("Price must be a number")
//       .positive("Price must be a positive number")
//       .required("Please enter the price"),
//     phone: Yup.string()
//       .matches(/^(98|97)\d{8}$/, {
//         message: "Phone number must start with 98 or 97 and be 10 digits",
//         excludeEmptyString: true,
//       })
//       .required("Please enter your phone number"),
//     description: Yup.string()
//       .required("Please enter a description")
//       .max(2000, "Description must be at most 800 characters"),
//     post_title: Yup.string()
//       .required("Please enter an attractive Post Title")
//       .max(300, "Post Title must be less than 60 characters"),
//     rooms: Yup.number().when("propertyType", {
//       is: (propertyType) => propertyType === "House",
//       then: () =>
//         Yup.number()
//           .typeError("Number of rooms must be a number")
//           .positive("Number of rooms must be positive")
//           .required("Please enter number of rooms"),
//       otherwise: () => Yup.number().optional(),
//     }),
//     bathrooms: Yup.string().when("propertyType", {
//       is: (propertyType) => propertyType === "House",
//       then: () => Yup.string().required("Please enter bathroom details"),
//       otherwise: () => Yup.string().optional(),
//     }),
//     parking: Yup.string().when("propertyType", {
//       is: (propertyType) => propertyType === "House",
//       then: () => Yup.string().required("Please enter parking details"),
//       otherwise: () => Yup.string().optional(),
//     }),
//   })
//   .test("at-least-one-filled", null, function (obj) {
//     if (obj.propertyType === "Land" || obj.propertyType === "Shop") {
//       return true;
//     }
//     return obj.rooms || obj.bathrooms || obj.parking;
//   });

// function EditListing({ params: paramsPromise }) {
//   const params = React.use(paramsPromise);
//   const id = params.id;
//   const { user, loading: authLoading, profile } = useAuth();
//   const router = useRouter();
//   const [listing, setListing] = useState(null);
//   const [images, setImages] = useState([]);
//   const [videos, setVideos] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [saving, setSaving] = useState(false);
//   const [hasPermission, setHasPermission] = useState(false);
//   const [returnToAdmin, setReturnToAdmin] = useState(false);

//   // Check user roles
//   const isAdmin = profile?.user_role === "Admin" || user?.email === "ashokabrother@gmail.com";
//   const isAgent = profile?.user_role === "Agent";
//   const isBuyer = profile?.user_role === "Buyer";

//   useEffect(() => {
//     // Check if we should return to admin page
//     const queryParams = new URLSearchParams(window.location.search);
//     const adminReturn = queryParams.get('returnToAdmin');
//     if (adminReturn === 'true') {
//       setReturnToAdmin(true);
//     }

//     if (user) {
//       verifyUserPermissions();
//     }
//   }, [user]);

//   const verifyUserPermissions = async () => {
//     try {
//       // First check if user is a buyer - buyers cannot edit any listings
//       if (isBuyer) {
//         toast.error("Buyers cannot edit listings", {
//           description: "Only administrators and agents can edit listings. Please contact the administrator for any changes.",
//           duration: 4000,
//         });
//         router.push("/user");
//         return;
//       }

//       const { data, error } = await supabase
//         .from("listing")
//         .select("*,listingImages(listing_id,url),listingVideos(listing_id,url)")
//         .eq("id", id)
//         .single();

//       if (error) {
//         toast.error("Error: " + error.message);
//         throw error;
//       }

//       if (!data) {
//         toast.error("No listing found");
//         handleReturnNavigation();
//         return;
//       }

//       // Check permissions based on user role
//       let canEdit = false;

//       if (isAdmin) {
//         canEdit = true; // Admin can edit all listings
//       } else if (isAgent) {
//         canEdit = data.createdBy === user?.email; // Agent can only edit their own listings
//       } else {
//         canEdit = false; // Other users cannot edit
//       }

//       if (!canEdit) {
//         if (isAgent && data.createdBy !== user?.email) {
//           toast.error("You can only edit your own listings", {
//             description: "Please contact the administrator for changes to other listings.",
//             duration: 4000,
//           });
//         } else {
//           toast.error("You do not have permission to edit listings", {
//             description: "Only administrators and agents can edit listings.",
//             duration: 4000,
//           });
//         }
//         router.push("/user");
//         return;
//       }

//       setHasPermission(true);
//       setListing(data);
//       // Set existing videos
//       if (data.listingVideos) {
//         setVideos(data.listingVideos.map(video => video.url));
//       }
//     } catch (error) {
//       console.error("Error fetching listing:", error);
//       toast.error("Failed to load listing: " + error.message);
//       handleReturnNavigation();
//     } finally {
//       setLoading(false);
//     }
//   };

//   const uploadImages = async (listingId) => {
//     try {
//       for (const image of images) {
//         const fileName = `${Date.now()}-${Math.random()
//           .toString(36)
//           .substring(7)}.${image.name.split(".").pop()}`;

//         const { error: uploadError } = await supabase.storage
//           .from("listingImages")
//           .upload(fileName, image);

//         if (uploadError) {
//           console.error("Upload error:", uploadError);
//           toast.error("Image upload failed");
//           return false;
//         }

//         const { data: publicUrlData } = await supabase.storage
//           .from("listingImages")
//           .getPublicUrl(fileName);

//         const imageUrl = publicUrlData.publicUrl;

//         const { error: insertError } = await supabase
//           .from("listingImages")
//           .insert({
//             url: imageUrl,
//             listing_id: listingId,
//           });

//         if (insertError) {
//           console.error("DB insert error:", insertError);
//           toast.error("Failed to save image reference");
//           return false;
//         }
//       }
//       return true;
//     } catch (error) {
//       console.error("Upload process error:", error);
//       toast.error("Image upload process failed");
//       return false;
//     }
//   };

//   const updateVideos = async (listingId) => {
//     try {
//       // First, delete existing videos for this listing
//       const { error: deleteError } = await supabase
//         .from("listingVideos")
//         .delete()
//         .eq("listing_id", listingId);

//       if (deleteError) {
//         console.error("Error deleting existing videos:", deleteError);
//         toast.error("Failed to update videos");
//         return false;
//       }

//       // Then insert new videos
//       for (const videoUrl of videos) {
//         if (videoUrl && videoUrl.trim()) {
//           const { error: insertError } = await supabase
//             .from("listingVideos")
//             .insert({
//               url: videoUrl.trim(),
//               listing_id: listingId,
//             });

//           if (insertError) {
//             console.error("Video insert error:", insertError);
//             toast.error("Failed to save video");
//             return false;
//           }
//         }
//       }
//       return true;
//     } catch (error) {
//       console.error("Video update process error:", error);
//       toast.error("Video update process failed");
//       return false;
//     }
//   };

//   const handleReturnNavigation = () => {
//     if (returnToAdmin) {
//       router.push('/admin/listings');
//     } else {
//       // Get the appropriate redirect path based on listing type
//       const getRedirectPath = (action, propertyType) => {
//         if (!action || !propertyType) return "/";

//         const type = propertyType.toLowerCase();
//         const act = action.toLowerCase();

//         // Map specific routes
//         if (type === "house") {
//           return act === "rent" ? "/rent/house" : "/buy/house";
//         } else if (type === "land") {
//           return act === "rent" ? "/rent/land" : "/buy/land";
//         } else if (type === "shop") {
//           return act === "rent" ? "/rent/shop" : "/buy/shop";
//         }

//         return "/";
//       };

//       if (listing) {
//         router.push(getRedirectPath(listing.action, listing.propertyType));
//       } else {
//         router.push('/');
//       }
//     }
//   };

// // const onSubmitHandler = async (values, { setFieldError }) => {
// //   if (!user) {
// //     toast.error("You must be logged in to submit the form");
// //     return;
// //   }

// //   setSaving(true);

// //   try {
// //     if (images.length === 0) {
// //       toast.error("Please upload at least 1 image");
// //       setSaving(false);
// //       return;
// //     }

// //     const { data: insertedListing, error: insertError } = await supabase
// //       .from("pending_listings")
// //       .insert({
// //         action: values.action,
// //         propertytype: values.propertyType,
// //         rooms: values.propertyType === "Land" ? null : Number(values.rooms),
// //         bathrooms: values.propertyType === "Land" ? null : values.bathrooms,
// //         parking: values.propertyType === "Land" ? null : values.parking,
// //         area: values.area,
// //         price: Number(values.price),
// //         phone: values.phone,
// //         description: values.description,
// //         post_title: values.post_title,
// //         createdby: user.email,
// //         fullname: user.name || "",
// //         profileimage: user.image || "",
// //         active: true,
// //         status: "pending",
// //         views: 0,
// //         sold: false,
// //         khali_hune_date: null,
// //         coordinates: listing?.coordinates,
// //         address: listing?.address,
// //       })
// //       .select("id")
// //       .single();

// //     if (insertError) {
// //       console.error("Insert error:", insertError);
// //       toast.error("Failed to submit listing");
// //       setSaving(false);
// //       return;
// //     }

// //     const pendingId = insertedListing.id;

// //     for (const image of images) {
// //       if (!(image instanceof File)) {
// //         console.warn("Skipped invalid image:", image);
// //         continue;
// //       }

// //       const fileExt = image.name.split(".").pop();
// //       const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

// //       const { data: uploadData, error: uploadError } = await supabase
// //         .storage
// //         .from("pending_listing_images")
// //         .upload(fileName, image, {
// //           cacheControl: "3600",
// //           upsert: false,
// //           contentType: image.type,
// //         });

// //       if (uploadError) {
// //         console.error("Image upload failed:", uploadError);
// //         toast.error("One or more images failed to upload.");
// //         continue;
// //       }

// //       const { data: publicUrlData } = await supabase
// //         .storage
// //         .from("pending_listing_images")
// //         .getPublicUrl(fileName);

// //       const imageUrl = publicUrlData?.publicUrl;

// //       if (!imageUrl) {
// //         console.error("Image public URL not retrieved.");
// //         continue;
// //       }

// //       const { error: imageInsertError } = await supabase
// //         .from("pending_listing_images")
// //         .insert({
// //           pending_listing_id: pendingId,
// //           url: imageUrl,
// //         });

// //       if (imageInsertError) {
// //         console.error("Image DB insert error:", imageInsertError);
// //         toast.error("One or more images failed to save in database.");
// //       }
// //     }

// //     toast.success("Your listing has been submitted successfully!");
// //     setTimeout(() => {
// //       router.push("/");
// //     }, 1500);
// //   } catch (error) {
// //     console.error("Submission error:", error);
// //     toast.error("An unexpected error occurred during submission.");
// //   } finally {
// //     setSaving(false);
// //   }
// // };

// const onSubmitHandler = async (values, { setFieldError }) => {
//   if (!user) {
//     toast.error("You must be logged in to submit the form");
//     return;
//   }

//   setSaving(true);

//   try {
//     // Check if there are existing images or new images being uploaded
//     const existingImages = listing?.listingImages || [];
//     const hasExistingImages = existingImages.length > 0;
//     const hasNewImages = images.length > 0;

//     if (!hasExistingImages && !hasNewImages) {
//       toast.error("Please upload at least 1 image");
//       setSaving(false);
//       return;
//     }

//     // Update the listing
//     const { error: updateError } = await supabase
//       .from("listing")
//       .update({
//         action: values.action,
//         propertyType: values.propertyType,
//         rooms: values.propertyType === "Land" ? null : Number(values.rooms),
//         bathrooms: values.propertyType === "Land" ? null : values.bathrooms,
//         parking: values.propertyType === "Land" ? null : values.parking,
//         area: values.area,
//         price: Number(values.price),
//         phone: values.phone,
//         description: values.description,
//         post_title: values.post_title,
//         fullName: user.name || "",
//         profileImage: user.image || "",
//       })
//       .eq("id", id);

//     if (updateError) {
//       console.error("Update error:", updateError);
//       toast.error("Failed to update listing.");
//       setSaving(false);
//       return;
//     }

//     // Upload new images (only if there are any)
//     if (images.length > 0) {
//       const imageUploadSuccess = await uploadImages(id);
//       if (!imageUploadSuccess) {
//         setSaving(false);
//         return;
//       }
//     }

//     // Update videos
//     const videoUpdateSuccess = await updateVideos(id);
//     if (!videoUpdateSuccess) {
//       setSaving(false);
//       return;
//     }

//     toast.success("Listing updated successfully!");

//     setTimeout(() => {
//       handleReturnNavigation();
//     }, 1500);
//   } catch (error) {
//     console.error("Unexpected update error:", error);
//     toast.error("An unexpected error occurred.");
//   } finally {
//     setSaving(false);
//   }
// };

//   if (authLoading || loading) {
//     return (
//       <div className="flex items-center justify-center min-h-screen">
//         <Loader className="h-8 w-8 animate-spin text-primary" />
//       </div>
//     );
//   }

//   // Redirect if not authenticated
//   if (!user) {
//     router.push('/login');
//     return null;
//   }

//   if (!hasPermission || !listing) return null;

//   return (
//     <div className="px-2 md:px-36 my-14">
//       <div className="flex items-center gap-3 mb-6">
//         <button
//           onClick={handleReturnNavigation}
//           className="flex items-center text-gray-600 hover:text-primary transition-colors"
//         >
//           <ArrowLeft className="h-5 w-5 mr-1" />
//           {returnToAdmin ? 'Back to Admin Dashboard' : 'Back to Listings'}
//         </button>
//       </div>

//       <div className="flex items-center gap-3 mb-6">
//         <FileText className="h-8 w-8 text-primary" />
//         <h2 className="font-bold text-2xl text-gray-800">
//           Update Listing Details
//         </h2>
//       </div>

//       <Formik
//         initialValues={{
//           action: listing?.action || "Rent",
//           propertyType: listing?.propertyType || "House",
//           rooms: listing?.rooms || "",
//           bathrooms: listing?.bathrooms || "",
//           area: listing?.area || "",
//           parking: listing?.parking || "",
//           price: listing?.price || "",
//           profileImage: user?.image || "",
//           phone: listing?.phone || "",
//           description: listing?.description || "",
//           post_title: listing?.post_title || "",
//           fullName: user?.name || "",
//         }}
//         validationSchema={ListingSchema}
//         onSubmit={onSubmitHandler}
//         enableReinitialize={true}
//       >
//         {({ errors, touched, setFieldValue, values }) => {
//           useEffect(() => {
//             if (Object.keys(touched).length > 0) {
//               Object.entries(errors).forEach(([key, value]) => {
//                 if (touched[key]) {
//                   toast.error(value);
//                 }
//               });
//             }
//           }, [errors, touched]);

//           return (
//             <Form className="space-y-8">
//               <div className="p-8 px-1 md:px-8 border rounded-xl shadow-lg bg-white space-y-8">
//                 {/* Action and Property Type Selection */}
//                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
//                   <div className="space-y-3">
//                     <label className="text-gray-600 font-bold flex items-center text-lg gap-2">
//                       <DollarSign className="h-5 w-5 text-primary" />
//                       Select Action
//                     </label>
//                     <RadioGroup
//                       defaultValue={listing?.action || "Rent"}
//                       value={values.action}
//                       onValueChange={(v) => setFieldValue("action", v)}
//                       className="flex gap-4"
//                     >
//                       <div className="flex items-center space-x-2">
//                         <RadioGroupItem value="Sell" id="Sell" />
//                         <Label htmlFor="Sell" className="text-lg">
//                           Sell
//                         </Label>
//                       </div>
//                       <div className="flex items-center space-x-2">
//                         <RadioGroupItem value="Rent" id="Rent" />
//                         <Label htmlFor="Rent" className="text-lg">
//                           Rent
//                         </Label>
//                       </div>
//                     </RadioGroup>
//                     {errors.action && touched.action && (
//                       <p className="text-red-500 text-sm">{errors.action}</p>
//                     )}
//                   </div>

//                   <div className="space-y-3">
//                     <label className="text-gray-600 font-bold flex items-center gap-2">
//                       <Building2 className="h-5 w-5 text-primary" />
//                       Select Property Type-House or Land?
//                     </label>
//                     <Select
//                       value={values.propertyType}
//                       onValueChange={(v) => setFieldValue("propertyType", v)}
//                     >
//                       <SelectTrigger className="w-full">
//                         <SelectValue placeholder="Select Property Type" />
//                       </SelectTrigger>
//                       <SelectContent>
//                         <SelectItem value="House">
//                           <div className="flex items-center gap-2">
//                             <Home className="h-5 w-5" />
//                             <span>House</span>
//                           </div>
//                         </SelectItem>

//                         <SelectItem value="Land">
//                           <div className="flex items-center gap-2">
//                             <Landmark className="h-5 w-5" />
//                             <span>Land</span>
//                           </div>
//                         </SelectItem>
//                         <SelectItem value="Shop">
//                           <div className="flex items-center gap-2">
//                             <Store className="h-5 w-5" />
//                             <span>Shop</span>
//                           </div>
//                         </SelectItem>
//                       </SelectContent>
//                     </Select>
//                     {errors.propertyType && touched.propertyType && (
//                       <p className="text-red-500 text-sm">
//                         {errors.propertyType}
//                       </p>
//                     )}
//                   </div>
//                 </div>

//                 {/* Conditional Fields for non-Land properties */}
//                 {values.propertyType !== "Land" &&
//                   values.propertyType !== "Shop" && (
//                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
//                       <div className="space-y-3">
//                         <label className="text-gray-600 font-bold flex items-center gap-2">
//                           <BedDouble className="h-5 w-5 text-primary" />
//                           Total Rooms
//                         </label>
//                         <Input
//                           type="number"
//                           placeholder="Ex. 2"
//                           value={values.rooms}
//                           onChange={(e) =>
//                             setFieldValue("rooms", e.target.value)
//                           }
//                           className={`focus:ring-primary ${
//                             errors.rooms && touched.rooms
//                               ? "border-red-500"
//                               : ""
//                           }`}
//                         />
//                         {errors.rooms && touched.rooms && (
//                           <p className="text-red-500 text-sm">{errors.rooms}</p>
//                         )}
//                       </div>
//                       <div className="space-y-3">
//                         <label className="text-gray-600 font-bold flex items-center gap-2">
//                           <Bath className="h-5 w-5 text-primary" />
//                           Total Bathrooms
//                         </label>
//                         <Input
//                           type="text"
//                           placeholder="Enter bathroom number and type"
//                           value={values.bathrooms}
//                           onChange={(e) =>
//                             setFieldValue("bathrooms", e.target.value)
//                           }
//                           className={
//                             errors.bathrooms && touched.bathrooms
//                               ? "border-red-500"
//                               : ""
//                           }
//                         />
//                         {errors.bathrooms && touched.bathrooms && (
//                           <p className="text-red-500 text-sm">
//                             {errors.bathrooms}
//                           </p>
//                         )}
//                       </div>
//                       <div className="space-y-3">
//                         <label className="text-gray-600 font-bold flex items-center gap-2">
//                           <ParkingCircle className="h-5 w-5 text-primary" />
//                           Parking
//                         </label>
//                         <Input
//                           type="text"
//                           placeholder="Number of Car or Bike Specify"
//                           value={values.parking}
//                           onChange={(e) =>
//                             setFieldValue("parking", e.target.value)
//                           }
//                           className={
//                             errors.parking && touched.parking
//                               ? "border-red-500"
//                               : ""
//                           }
//                         />
//                         {errors.parking && touched.parking && (
//                           <p className="text-red-500 text-sm">
//                             {errors.parking}
//                           </p>
//                         )}
//                       </div>
//                     </div>
//                   )}

//                 {/* Common Fields */}
//                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
//                   <div className="space-y-3">
//                     <label className="text-gray-600 font-bold flex items-center gap-2">
//                       <Ruler className="h-5 w-5 text-primary" />
//                       Total Area
//                     </label>
//                     <Input
//                       type="text"
//                       placeholder="Aana or Bigha For Rooms-write sq Feet"
//                       value={values.area}
//                       onChange={(e) => setFieldValue("area", e.target.value)}
//                       className={
//                         errors.area && touched.area ? "border-red-500" : ""
//                       }
//                     />
//                     {errors.area && touched.area && (
//                       <p className="text-red-500 text-sm">{errors.area}</p>
//                     )}
//                   </div>
//                   <div className="space-y-3">
//                     <label className="text-gray-600 font-bold flex items-center gap-2">
//                       <DollarSign className="h-5 w-5 text-primary" />
//                       Total Price (Rs)
//                     </label>
//                     <CurrencyInput
//                       className={`text-lg p-2 w-full focus:outline-blue-600 rounded-lg ${
//                         errors.price && touched.price ? "border-red-500" : ""
//                       }`}
//                       placeholder="Enter your price..."
//                       value={values.price}
//                       intlConfig={{ locale: "en-In", currency: "NPR" }}
//                       prefix="Rs "
//                       onValueChange={(value) => setFieldValue("price", value)}
//                       required
//                     />
//                     <p className="pl-2 font-bold mt-6">
//                       {formatCurrency(values?.price)}
//                     </p>
//                     {errors.price && touched.price && (
//                       <p className="text-red-500 text-sm">{errors.price}</p>
//                     )}
//                   </div>
//                   <div className="space-y-3">
//                     <label className="text-gray-600 font-bold flex items-center gap-2">
//                       <Phone className="h-5 w-5 text-primary" />
//                       Mobile Number
//                     </label>
//                     <Input
//                       type="text"
//                       placeholder="97 or 98XXXXXXXX"
//                       value={values.phone}
//                       onChange={(e) => setFieldValue("phone", e.target.value)}
//                       className={
//                         errors.phone && touched.phone ? "border-red-500" : ""
//                       }
//                     />
//                     {errors.phone && touched.phone && (
//                       <p className="text-red-500 text-sm">{errors.phone}</p>
//                     )}
//                   </div>
//                 </div>

//                 {/* Post Title */}
//                 <div className="space-y-3">
//                   <label className="text-gray-600 font-bold flex items-center gap-2">
//                     <Save className="h-5 w-5 text-primary" />
//                     Post Title - Short & Sweet with address
//                   </label>
//                   <Input
//                     type="text"
//                     placeholder="Enter a short and sweet title with address"
//                     value={values.post_title}
//                     onChange={(e) =>
//                       setFieldValue("post_title", e.target.value)
//                     }
//                     className={
//                       errors.post_title && touched.post_title
//                         ? "border-red-500"
//                         : ""
//                     }
//                   />
//                   {errors.post_title && touched.post_title && (
//                     <p className="text-red-500 text-sm">{errors.post_title}</p>
//                   )}
//                 </div>

//                 {/* Description */}
//                 <div className="space-y-3">
//                   <label className="text-gray-600 font-bold flex items-center gap-2">
//                     <FileText className="h-5 w-5 text-primary" />
//                     Description
//                   </label>
//                   <Textarea
//                     placeholder="Enter detailed description of your property..."
//                     value={values.description}
//                     onChange={(e) =>
//                       setFieldValue("description", e.target.value)
//                     }
//                     maxLength={2000}
//                     className={`min-h-[100px] ${
//                       errors.description && touched.description
//                         ? "border-red-500"
//                         : ""
//                     }`}
//                   />
//                   {errors.description && touched.description && (
//                     <p className="text-red-500 text-sm">{errors.description}</p>
//                   )}
//                   <p className="text-sm text-gray-500">
//                     {values.description?.length || 0}/1000 characters
//                   </p>
//                 </div>

//                 {/* Video URLs */}
//                 <div className="space-y-3">
//                   <label className="text-gray-600 font-bold flex items-center gap-2">
//                     <Video className="h-5 w-5 text-primary" />
//                     YouTube Video URLs
//                   </label>
//                   <div className="space-y-3">
//                     {videos.map((video, index) => (
//                       <div key={index} className="flex gap-2">
//                         <Input
//                           type="url"
//                           placeholder="https://www.youtube.com/watch?v=..."
//                           value={video}
//                           onChange={(e) => {
//                             const newVideos = [...videos];
//                             newVideos[index] = e.target.value;
//                             setVideos(newVideos);
//                           }}
//                           className="flex-1"
//                         />
//                         <Button
//                           type="button"
//                           variant="outline"
//                           onClick={() => {
//                             const newVideos = videos.filter((_, i) => i !== index);
//                             setVideos(newVideos);
//                           }}
//                           className="px-3"
//                         >
//                           Remove
//                         </Button>
//                       </div>
//                     ))}
//                     <Button
//                       type="button"
//                       variant="outline"
//                       onClick={() => setVideos([...videos, ""])}
//                       className="w-full"
//                     >
//                       Add Video URL
//                     </Button>
//                   </div>
//                   <p className="text-sm text-gray-500">
//                     Add YouTube video URLs to showcase your property. Videos will be embedded on the listing page.
//                   </p>
//                 </div>

//                 {/* Image Upload */}
//                 <div className="space-y-3">
//                   <label className="text-gray-600 font-bold flex items-center gap-2">
//                     <Images className="h-5 w-5 text-primary" />
//                     Upload Upto 6 High Quality Images
//                   </label>
//                   <FileUpload
//                     setImages={setImages}
//                     imageList={listing?.listingImages}
//                     listingId={id}
//                   />
//                 </div>

//                 {/* Submit Button */}
//                 <div className="flex justify-end pt-4" id="save-post-button">
//                   <Button
//                     type="submit"
//                     disabled={saving}
//                     className="bg-primary hover:bg-primary/90 text-white px-8 py-2 rounded-lg flex items-center gap-2 transition-colors duration-200"
//                   >
//                     {saving ? (
//                       <Loader className="h-5 w-5 animate-spin" />
//                     ) : (
//                       <Save className="h-5 w-5" />
//                     )}
//                     Save and Publish
//                   </Button>
//                 </div>
//               </div>
//             </Form>
//           );
//         }}
//       </Formik>
//     </div>
//   );
// }

// export default EditListing;

"use client";

import React, { useEffect, useState } from "react";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import FileUpload from "../_components/FileUpload";
import CurrencyInput from "react-currency-input-field";
import { formatCurrency } from "@/components/helpers/formatCurrency";
import {
  Building2,
  Home,
  Store,
  Landmark,
  BedDouble,
  Bath,
  Ruler,
  ParkingCircle,
  DollarSign,
  Phone,
  FileText,
  Images,
  Save,
  Loader,
  ArrowLeft,
  Video,
} from "lucide-react";

const ListingSchema = Yup.object()
  .shape({
    action: Yup.string()
      .required("Please select either Rent or Sell")
      .oneOf(["Sell", "Rent"], "Invalid action"),
    propertyType: Yup.string().required("Please select a property type"),
    area: Yup.string().required("Please enter the area"),
    price: Yup.number()
      .typeError("Price must be a number")
      .positive("Price must be a positive number")
      .required("Please enter the price"),
    phone: Yup.string()
      .matches(/^(98|97)\d{8}$/, {
        message: "Phone number must start with 98 or 97 and be 10 digits",
        excludeEmptyString: true,
      })
      .required("Please enter your phone number"),
    description: Yup.string()
      .required("Please enter a description")
      .max(2000, "Description must be at most 2000 characters"),
    post_title: Yup.string()
      .required("Please enter an attractive Post Title")
      .max(300, "Post Title must be less than 300 characters"),

    // House + RoomFlat common fields
    rooms: Yup.number().when("propertyType", {
      is: (propertyType) => ["House", "RoomFlat"].includes(propertyType),
      then: () =>
        Yup.number()
          .typeError("Number of rooms must be a number")
          .positive("Number of rooms must be positive")
          .required("Please enter number of rooms"),
      otherwise: () => Yup.number().optional(),
    }),
    bathrooms: Yup.string().when("propertyType", {
      is: (propertyType) => ["House", "RoomFlat"].includes(propertyType),
      then: () => Yup.string().required("Please enter bathroom details"),
      otherwise: () => Yup.string().optional(),
    }),
    parking: Yup.string().when("propertyType", {
      is: (propertyType) => ["House", "RoomFlat"].includes(propertyType),
      then: () => Yup.string().required("Please enter parking details"),
      otherwise: () => Yup.string().optional(),
    }),

    // Room/Flat specific fields for RENT
    waterType: Yup.string().when(["propertyType", "action"], {
      is: (propertyType, action) =>
        propertyType === "RoomFlat" && action === "Rent",
      then: () => Yup.string().required("Please select water type"),
      otherwise: () => Yup.string().optional(),
    }),
    furnishing: Yup.string().when(["propertyType", "action"], {
      is: (propertyType, action) =>
        propertyType === "RoomFlat" && action === "Rent",
      then: () => Yup.string().required("Please select furnishing"),
      otherwise: () => Yup.string().optional(),
    }),
    floorLevel: Yup.string().when(["propertyType", "action"], {
      is: (propertyType, action) =>
        propertyType === "RoomFlat" && action === "Rent",
      then: () => Yup.string().required("Please enter floor level"),
      otherwise: () => Yup.string().optional(),
    }),
    kitchenType: Yup.string().when(["propertyType", "action"], {
      is: (propertyType, action) =>
        propertyType === "RoomFlat" && action === "Rent",
      then: () => Yup.string().required("Please select kitchen type"),
      otherwise: () => Yup.string().optional(),
    }),
    bathroomType: Yup.string().when(["propertyType", "action"], {
      is: (propertyType, action) =>
        propertyType === "RoomFlat" && action === "Rent",
      then: () => Yup.string().required("Please select bathroom type"),
      otherwise: () => Yup.string().optional(),
    }),
  })
  .test("at-least-one-filled", null, function (obj) {
    if (obj.propertyType === "Land" || obj.propertyType === "Shop") {
      return true;
    }
    return obj.rooms || obj.bathrooms || obj.parking;
  });

function EditListing({ params: paramsPromise }) {
  const params = React.use(paramsPromise);
  const id = params.id;
  const { user, loading: authLoading, profile } = useAuth();
  const router = useRouter();
  const [listing, setListing] = useState(null);
  const [images, setImages] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const [returnToAdmin, setReturnToAdmin] = useState(false);

  // Check user roles
  const isAdmin =
    profile?.user_role === "Admin" || user?.email === "ashokabrother@gmail.com";
  const isAgent = profile?.user_role === "Agent";
  const isBuyer = profile?.user_role === "Buyer";

  useEffect(() => {
    // Check if we should return to admin page
    const queryParams = new URLSearchParams(window.location.search);
    const adminReturn = queryParams.get("returnToAdmin");
    if (adminReturn === "true") {
      setReturnToAdmin(true);
    }

    if (user) {
      verifyUserPermissions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const verifyUserPermissions = async () => {
    try {
      // First check if user is a buyer - buyers cannot edit any listings
      if (isBuyer) {
        toast.error("Buyers cannot edit listings", {
          description:
            "Only administrators and agents can edit listings. Please contact the administrator for any changes.",
          duration: 4000,
        });
        router.push("/user");
        return;
      }

      const { data, error } = await supabase
        .from("listing")
        .select("*,listingImages(listing_id,url),listingVideos(listing_id,url)")
        .eq("id", id)
        .single();

      if (error) {
        toast.error("Error: " + error.message);
        throw error;
      }

      if (!data) {
        toast.error("No listing found");
        handleReturnNavigation();
        return;
      }

      // Check permissions based on user role
      let canEdit = false;

      if (isAdmin) {
        canEdit = true; // Admin can edit all listings
      } else if (isAgent) {
        canEdit = data.createdBy === user?.email; // Agent can only edit their own listings
      } else {
        canEdit = false; // Other users cannot edit
      }

      if (!canEdit) {
        if (isAgent && data.createdBy !== user?.email) {
          toast.error("You can only edit your own listings", {
            description:
              "Please contact the administrator for changes to other listings.",
            duration: 4000,
          });
        } else {
          toast.error("You do not have permission to edit listings", {
            description: "Only administrators and agents can edit listings.",
            duration: 4000,
          });
        }
        router.push("/user");
        return;
      }

      setHasPermission(true);
      setListing(data);
      // Set existing videos
      if (data.listingVideos) {
        setVideos(data.listingVideos.map((video) => video.url));
      }
    } catch (error) {
      console.error("Error fetching listing:", error);
      toast.error("Failed to load listing: " + error.message);
      handleReturnNavigation();
    } finally {
      setLoading(false);
    }
  };

  const uploadImages = async (listingId) => {
    try {
      for (const image of images) {
        const fileName = `${Date.now()}-${Math.random()
          .toString(36)
          .substring(7)}.${image.name.split(".").pop()}`;

        const { error: uploadError } = await supabase.storage
          .from("listingImages")
          .upload(fileName, image);

        if (uploadError) {
          console.error("Upload error:", uploadError);
          toast.error("Image upload failed");
          return false;
        }

        const { data: publicUrlData } = await supabase.storage
          .from("listingImages")
          .getPublicUrl(fileName);

        const imageUrl = publicUrlData.publicUrl;

        const { error: insertError } = await supabase
          .from("listingImages")
          .insert({
            url: imageUrl,
            listing_id: listingId,
          });

        if (insertError) {
          console.error("DB insert error:", insertError);
          toast.error("Failed to save image reference");
          return false;
        }
      }
      return true;
    } catch (error) {
      console.error("Upload process error:", error);
      toast.error("Image upload process failed");
      return false;
    }
  };

  const updateVideos = async (listingId) => {
    try {
      // First, delete existing videos for this listing
      const { error: deleteError } = await supabase
        .from("listingVideos")
        .delete()
        .eq("listing_id", listingId);

      if (deleteError) {
        console.error("Error deleting existing videos:", deleteError);
        toast.error("Failed to update videos");
        return false;
      }

      // Then insert new videos
      for (const videoUrl of videos) {
        if (videoUrl && videoUrl.trim()) {
          const { error: insertError } = await supabase
            .from("listingVideos")
            .insert({
              url: videoUrl.trim(),
              listing_id: listingId,
            });

          if (insertError) {
            console.error("Video insert error:", insertError);
            toast.error("Failed to save video");
            return false;
          }
        }
      }
      return true;
    } catch (error) {
      console.error("Video update process error:", error);
      toast.error("Video update process failed");
      return false;
    }
  };

  const handleReturnNavigation = () => {
    if (returnToAdmin) {
      router.push("/admin/listings");
    } else {
      // Get the appropriate redirect path based on listing type
      const getRedirectPath = (action, propertyType) => {
        if (!action || !propertyType) return "/";

        const type = propertyType.toLowerCase();
        const act = action.toLowerCase();

        // Treat RoomFlat same as House for routing
        if (type === "house" || type === "roomflat") {
          return act === "rent" ? "/rent/house" : "/buy/house";
        } else if (type === "land") {
          return act === "rent" ? "/rent/land" : "/buy/land";
        } else if (type === "shop") {
          return act === "rent" ? "/rent/shop" : "/buy/shop";
        }

        return "/";
      };

      if (listing) {
        router.push(getRedirectPath(listing.action, listing.propertyType));
      } else {
        router.push("/");
      }
    }
  };

  const onSubmitHandler = async (values, { setFieldError }) => {
    if (!user) {
      toast.error("You must be logged in to submit the form");
      return;
    }

    setSaving(true);

    try {
      // Check if there are existing images or new images being uploaded
      const existingImages = listing?.listingImages || [];
      const hasExistingImages = existingImages.length > 0;
      const hasNewImages = images.length > 0;

      if (!hasExistingImages && !hasNewImages) {
        toast.error("Please upload at least 1 image");
        setSaving(false);
        return;
      }

      // Update the listing
      const { error: updateError } = await supabase
        .from("listing")
        .update({
          action: values.action,
          propertyType: values.propertyType,
          rooms: values.propertyType === "Land" ? null : Number(values.rooms),
          bathrooms: values.propertyType === "Land" ? null : values.bathrooms,
          parking: values.propertyType === "Land" ? null : values.parking,
          area: values.area,
          price: Number(values.price),
          phone: values.phone,
          description: values.description,
          post_title: values.post_title,
          fullName: user.name || "",
          profileImage: user.image || "",

          // Room/Flat custom fields (make sure these columns exist in DB)
          waterType:
            values.propertyType === "RoomFlat" ? values.waterType : null,
          furnishing:
            values.propertyType === "RoomFlat" ? values.furnishing : null,
          floorLevel:
            values.propertyType === "RoomFlat" ? values.floorLevel : null,
          kitchenType:
            values.propertyType === "RoomFlat" ? values.kitchenType : null,
          bathroomType:
            values.propertyType === "RoomFlat" ? values.bathroomType : null,
        })
        .eq("id", id);

      if (updateError) {
        console.error("Update error:", updateError);
        toast.error("Failed to update listing.");
        setSaving(false);
        return;
      }

      // Upload new images (only if there are any)
      if (images.length > 0) {
        const imageUploadSuccess = await uploadImages(id);
        if (!imageUploadSuccess) {
          setSaving(false);
          return;
        }
      }

      // Update videos
      const videoUpdateSuccess = await updateVideos(id);
      if (!videoUpdateSuccess) {
        setSaving(false);
        return;
      }

      toast.success("Listing updated successfully!");

      setTimeout(() => {
        handleReturnNavigation();
      }, 1500);
    } catch (error) {
      console.error("Unexpected update error:", error);
      toast.error("An unexpected error occurred.");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Redirect if not authenticated
  if (!user) {
    router.push("/login");
    return null;
  }

  if (!hasPermission || !listing) return null;

  return (
    <div className="px-2 md:px-36 my-14">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={handleReturnNavigation}
          className="flex items-center text-gray-600 hover:text-primary transition-colors"
        >
          <ArrowLeft className="h-5 w-5 mr-1" />
          {returnToAdmin ? "Back to Admin Dashboard" : "Back to Listings"}
        </button>
      </div>

      <div className="flex items-center gap-3 mb-6">
        <FileText className="h-8 w-8 text-primary" />
        <h2 className="font-bold text-2xl text-gray-800">
          Update Listing Details
        </h2>
      </div>

      <Formik
        initialValues={{
          action: listing?.action || "Rent",
          propertyType: listing?.propertyType || "House",
          rooms: listing?.rooms || "",
          bathrooms: listing?.bathrooms || "",
          area: listing?.area || "",
          parking: listing?.parking || "",
          price: listing?.price || "",
          profileImage: user?.image || "",
          phone: listing?.phone || "",
          description: listing?.description || "",
          post_title: listing?.post_title || "",
          fullName: user?.name || "",

          // Room/Flat specific fields
          waterType: Array.isArray(listing?.waterType)
            ? listing.waterType[0]
            : "",
          furnishing: listing?.furnishing || "",
          floorLevel: listing?.floorLevel || "",
          kitchenType: listing?.kitchenType || "",
          bathroomType: listing?.bathroomType || "",
        }}
        validationSchema={ListingSchema}
        onSubmit={onSubmitHandler}
        enableReinitialize={true}
      >
        {({ errors, touched, setFieldValue, values }) => {
          const showRoomFlatExtras =
            values.propertyType === "RoomFlat" && values.action === "Rent";

          return (
            <Form className="space-y-8">
              <div className="p-8 px-1 md:px-8 border rounded-xl shadow-lg bg-white space-y-8">
                {/* Action and Property Type Selection */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  <div className="space-y-3">
                    <label className="text-gray-600 font-bold flex items-center text-lg gap-2">
                      <DollarSign className="h-5 w-5 text-primary" />
                      Select Action
                    </label>
                    <RadioGroup
                      defaultValue={listing?.action || "Rent"}
                      value={values.action}
                      onValueChange={(v) => setFieldValue("action", v)}
                      className="flex gap-4"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="Sell" id="Sell" />
                        <Label htmlFor="Sell" className="text-lg">
                          Sell
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="Rent" id="Rent" />
                        <Label htmlFor="Rent" className="text-lg">
                          Rent
                        </Label>
                      </div>
                    </RadioGroup>
                    {errors.action && touched.action && (
                      <p className="text-red-500 text-sm">{errors.action}</p>
                    )}
                  </div>

                  <div className="space-y-3">
                    <label className="text-gray-600 font-bold flex items-center gap-2">
                      <Building2 className="h-5 w-5 text-primary" />
                      Select Property Type
                    </label>
                    <Select
                      value={values.propertyType}
                      onValueChange={(v) => setFieldValue("propertyType", v)}
                      style={{
                        backgroundColor: "red",
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select Property Type" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-50">
                        {/* House: always */}
                        <SelectItem value="House">
                          <div className="flex items-center gap-2">
                            <Home className="h-5 w-5" />
                            <span>House</span>
                          </div>
                        </SelectItem>

                        {/* Room / Flat: only for Rent */}
                        {values.action === "Rent" && (
                          <SelectItem value="RoomFlat">
                            <div className="flex items-center gap-2">
                              <Home className="h-5 w-5" />
                              <span>Room / Flat</span>
                            </div>
                          </SelectItem>
                        )}

                        {/* Land */}
                        <SelectItem value="Land">
                          <div className="flex items-center gap-2">
                            <Landmark className="h-5 w-5" />
                            <span>Land</span>
                          </div>
                        </SelectItem>

                        {/* Shop */}
                        <SelectItem value="Shop">
                          <div className="flex items-center gap-2">
                            <Store className="h-5 w-5" />
                            <span>Shop</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.propertyType && touched.propertyType && (
                      <p className="text-red-500 text-sm">
                        {errors.propertyType}
                      </p>
                    )}
                  </div>
                </div>

                {/* Conditional Fields for non-Land and non-Shop properties */}
                {values.propertyType !== "Land" &&
                  values.propertyType !== "Shop" && (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        <div className="space-y-3">
                          <label className="text-gray-600 font-bold flex items-center gap-2">
                            <BedDouble className="h-5 w-5 text-primary" />
                            Total Rooms
                          </label>
                          <Input
                            type="number"
                            placeholder="Ex. 2"
                            value={values.rooms}
                            onChange={(e) =>
                              setFieldValue("rooms", e.target.value)
                            }
                            className={`focus:ring-primary ${
                              errors.rooms && touched.rooms
                                ? "border-red-500"
                                : ""
                            }`}
                          />
                          {errors.rooms && touched.rooms && (
                            <p className="text-red-500 text-sm">
                              {errors.rooms}
                            </p>
                          )}
                        </div>
                        <div className="space-y-3">
                          <label className="text-gray-600 font-bold flex items-center gap-2">
                            <Bath className="h-5 w-5 text-primary" />
                            Total Bathrooms
                          </label>
                          <Input
                            type="text"
                            placeholder="Enter bathroom number and type"
                            value={values.bathrooms}
                            onChange={(e) =>
                              setFieldValue("bathrooms", e.target.value)
                            }
                            className={
                              errors.bathrooms && touched.bathrooms
                                ? "border-red-500"
                                : ""
                            }
                          />
                          {errors.bathrooms && touched.bathrooms && (
                            <p className="text-red-500 text-sm">
                              {errors.bathrooms}
                            </p>
                          )}
                        </div>
                        <div className="space-y-3">
                          <label className="text-gray-600 font-bold flex items-center gap-2">
                            <ParkingCircle className="h-5 w-5 text-primary" />
                            Parking
                          </label>
                          <Input
                            type="text"
                            placeholder="Number of Car or Bike Specify"
                            value={values.parking}
                            onChange={(e) =>
                              setFieldValue("parking", e.target.value)
                            }
                            className={
                              errors.parking && touched.parking
                                ? "border-red-500"
                                : ""
                            }
                          />
                          {errors.parking && touched.parking && (
                            <p className="text-red-500 text-sm">
                              {errors.parking}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Room / Flat extra fields for Rent */}
                      {showRoomFlatExtras && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                          {/* Water Type */}
                          <div className="space-y-3">
                            <label className="text-gray-600 font-bold flex items-center gap-2">
                              Water Type
                            </label>
                            <Select
                              value={values.waterType}
                              onValueChange={(v) =>
                                setFieldValue("waterType", v)
                              }
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select water type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Tap">Tap</SelectItem>
                                <SelectItem value="Stored">Stored</SelectItem>
                                <SelectItem value="24HoursRunning">
                                  24 hours running water
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            {errors.waterType && touched.waterType && (
                              <p className="text-red-500 text-sm">
                                {errors.waterType}
                              </p>
                            )}
                          </div>

                          {/* Furnishing */}
                          <div className="space-y-3">
                            <label className="text-gray-600 font-bold flex items-center gap-2">
                              Furnishing
                            </label>
                            <Select
                              value={values.furnishing}
                              onValueChange={(v) =>
                                setFieldValue("furnishing", v)
                              }
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select furnishing" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Furnished">
                                  Furnished
                                </SelectItem>
                                <SelectItem value="SemiFurnished">
                                  Semi-furnished
                                </SelectItem>
                                <SelectItem value="Unfurnished">
                                  Unfurnished
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            {errors.furnishing && touched.furnishing && (
                              <p className="text-red-500 text-sm">
                                {errors.furnishing}
                              </p>
                            )}
                          </div>

                          {/* Floor Level */}
                          <div className="space-y-3">
                            <label className="text-gray-600 font-bold flex items-center gap-2">
                              Floor Level
                            </label>
                            <Input
                              type="text"
                              placeholder="e.g. Ground, 1st, 2nd"
                              value={values.floorLevel}
                              onChange={(e) =>
                                setFieldValue("floorLevel", e.target.value)
                              }
                              className={
                                errors.floorLevel && touched.floorLevel
                                  ? "border-red-500"
                                  : ""
                              }
                            />
                            {errors.floorLevel && touched.floorLevel && (
                              <p className="text-red-500 text-sm">
                                {errors.floorLevel}
                              </p>
                            )}
                          </div>

                          {/* Kitchen Type */}
                          <div className="space-y-3">
                            <label className="text-gray-600 font-bold flex items-center gap-2">
                              Kitchen
                            </label>
                            <Select
                              value={values.kitchenType}
                              onValueChange={(v) =>
                                setFieldValue("kitchenType", v)
                              }
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select kitchen type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Private">
                                  Private kitchen
                                </SelectItem>
                                <SelectItem value="Shared">
                                  Shared kitchen
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            {errors.kitchenType && touched.kitchenType && (
                              <p className="text-red-500 text-sm">
                                {errors.kitchenType}
                              </p>
                            )}
                          </div>

                          {/* Bathroom Type */}
                          <div className="space-y-3">
                            <label className="text-gray-600 font-bold flex items-center gap-2">
                              Bathroom
                            </label>
                            <Select
                              value={values.bathroomType}
                              onValueChange={(v) =>
                                setFieldValue("bathroomType", v)
                              }
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select bathroom type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Attached">
                                  Attached bathroom
                                </SelectItem>
                                <SelectItem value="Shared">
                                  Shared bathroom
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            {errors.bathroomType && touched.bathroomType && (
                              <p className="text-red-500 text-sm">
                                {errors.bathroomType}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  )}

                {/* Common Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  <div className="space-y-3">
                    <label className="text-gray-600 font-bold flex items-center gap-2">
                      <Ruler className="h-5 w-5 text-primary" />
                      Total Area
                    </label>
                    <Input
                      type="text"
                      placeholder="Aana or Bigha. For rooms - sq. feet"
                      value={values.area}
                      onChange={(e) => setFieldValue("area", e.target.value)}
                      className={
                        errors.area && touched.area ? "border-red-500" : ""
                      }
                    />
                    {errors.area && touched.area && (
                      <p className="text-red-500 text-sm">{errors.area}</p>
                    )}
                  </div>
                  <div className="space-y-3">
                    <label className="text-gray-600 font-bold flex items-center gap-2">
                      <DollarSign className="h-5 w-5 text-primary" />
                      Total Price (Rs)
                    </label>
                    <CurrencyInput
                      className={`text-lg p-2 w-full focus:outline-blue-600 rounded-lg ${
                        errors.price && touched.price ? "border-red-500" : ""
                      }`}
                      placeholder="Enter your price..."
                      value={values.price}
                      intlConfig={{ locale: "en-In", currency: "NPR" }}
                      prefix="Rs "
                      onValueChange={(value) => setFieldValue("price", value)}
                      required
                    />
                    <p className="pl-2 font-bold mt-6">
                      {formatCurrency(values?.price)}
                    </p>
                    {errors.price && touched.price && (
                      <p className="text-red-500 text-sm">{errors.price}</p>
                    )}
                  </div>
                  <div className="space-y-3">
                    <label className="text-gray-600 font-bold flex items-center gap-2">
                      <Phone className="h-5 w-5 text-primary" />
                      Mobile Number
                    </label>
                    <Input
                      type="text"
                      placeholder="97 or 98XXXXXXXX"
                      value={values.phone}
                      onChange={(e) => setFieldValue("phone", e.target.value)}
                      className={
                        errors.phone && touched.phone ? "border-red-500" : ""
                      }
                    />
                    {errors.phone && touched.phone && (
                      <p className="text-red-500 text-sm">{errors.phone}</p>
                    )}
                  </div>
                </div>

                {/* Post Title */}
                <div className="space-y-3">
                  <label className="text-gray-600 font-bold flex items-center gap-2">
                    <Save className="h-5 w-5 text-primary" />
                    Post Title - Short & Sweet with address
                  </label>
                  <Input
                    type="text"
                    placeholder="Enter a short and sweet title with address"
                    value={values.post_title}
                    onChange={(e) =>
                      setFieldValue("post_title", e.target.value)
                    }
                    className={
                      errors.post_title && touched.post_title
                        ? "border-red-500"
                        : ""
                    }
                  />
                  {errors.post_title && touched.post_title && (
                    <p className="text-red-500 text-sm">{errors.post_title}</p>
                  )}
                </div>

                {/* Description */}
                <div className="space-y-3">
                  <label className="text-gray-600 font-bold flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    Description
                  </label>
                  <Textarea
                    placeholder="Enter detailed description of your property..."
                    value={values.description}
                    onChange={(e) =>
                      setFieldValue("description", e.target.value)
                    }
                    maxLength={2000}
                    className={`min-h-[100px] ${
                      errors.description && touched.description
                        ? "border-red-500"
                        : ""
                    }`}
                  />
                  {errors.description && touched.description && (
                    <p className="text-red-500 text-sm">{errors.description}</p>
                  )}
                  <p className="text-sm text-gray-500">
                    {values.description?.length || 0}/2000 characters
                  </p>
                </div>

                {/* Video URLs */}
                <div className="space-y-3">
                  <label className="text-gray-600 font-bold flex items-center gap-2">
                    <Video className="h-5 w-5 text-primary" />
                    YouTube Video URLs
                  </label>
                  <div className="space-y-3">
                    {videos.map((video, index) => (
                      <div key={index} className="flex gap-2">
                        <Input
                          type="url"
                          placeholder="https://www.youtube.com/watch?v=..."
                          value={video}
                          onChange={(e) => {
                            const newVideos = [...videos];
                            newVideos[index] = e.target.value;
                            setVideos(newVideos);
                          }}
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            const newVideos = videos.filter(
                              (_, i) => i !== index
                            );
                            setVideos(newVideos);
                          }}
                          className="px-3"
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setVideos([...videos, ""])}
                      className="w-full"
                    >
                      Add Video URL
                    </Button>
                  </div>
                  <p className="text-sm text-gray-500">
                    Add YouTube video URLs to showcase your property. Videos
                    will be embedded on the listing page.
                  </p>
                </div>

                {/* Image Upload */}
                <div className="space-y-3">
                  <label className="text-gray-600 font-bold flex items-center gap-2">
                    <Images className="h-5 w-5 text-primary" />
                    Upload Upto 6 High Quality Images
                  </label>
                  <FileUpload
                    setImages={setImages}
                    imageList={listing?.listingImages}
                    listingId={id}
                  />
                </div>

                {/* Submit Button */}
                <div className="flex justify-end pt-4" id="save-post-button">
                  <Button
                    type="submit"
                    disabled={saving}
                    className="bg-green-600 hover:bg-primary/90 text-white px-8 py-2 rounded-lg flex items-center gap-2 transition-colors duration-200"
                  >
                    {saving ? (
                      <Loader className="h-5 w-5 animate-spin" />
                    ) : (
                      <Save className="h-5 w-5" />
                    )}
                    Save and Publish
                  </Button>
                </div>
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}

export default EditListing;
