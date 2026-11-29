import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../../..");

function loadRootEnv() {
  const envPath = path.join(rootDir, ".env");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadRootEnv();

// Verified high-resolution Pexels real-estate images (whitelisted in apps/web/next.config.mjs)
const ROOM_IMAGES = [
  "https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/1571468/pexels-photo-1571468.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/271624/pexels-photo-271624.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/1457842/pexels-photo-1457842.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/276724/pexels-photo-276724.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/1648776/pexels-photo-1648776.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/439227/pexels-photo-439227.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/1918291/pexels-photo-1918291.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/275484/pexels-photo-275484.jpeg?auto=compress&cs=tinysrgb&w=1200",
];

const HOUSE_IMAGES = [
  "https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/323780/pexels-photo-323780.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/259588/pexels-photo-259588.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/164558/pexels-photo-164558.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/280222/pexels-photo-280222.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/206172/pexels-photo-206172.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/53610/large-home-residential-house-architecture-53610.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/2102587/pexels-photo-2102587.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/1115804/pexels-photo-1115804.jpeg?auto=compress&cs=tinysrgb&w=1200",
];

const LAND_IMAGES = [
  "https://images.pexels.com/photos/440731/pexels-photo-440731.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/2662116/pexels-photo-2662116.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/158827/field-corn-air-frisch-158827.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/235725/pexels-photo-235725.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/1105766/pexels-photo-1105766.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/326055/pexels-photo-326055.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/1595104/pexels-photo-1595104.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/1054218/pexels-photo-1054218.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/572897/pexels-photo-572897.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/974314/pexels-photo-974314.jpeg?auto=compress&cs=tinysrgb&w=1200",
];

// ============================================================================
// 10 DEMO ROOMS / FLATS (propertyType = "Room/Flat", action = "Rent")
// Matches Web "Room/Flat" AND Mobile "Room" + "Flat" ilike filters!
// ============================================================================
const DEMO_ROOMS_FLATS = [
  {
    code: "DEMO-ROOM-01",
    locationSlug: "kalanki-kathmandu",
    post_title: "Sunny 2BHK Modern Flat Near Kalanki Chowk",
    post_title_ne: "कलंकी चोक नजिक घाम लाग्ने आधुनिक २ कोठा फ्ल्याट",
    address: "Kalanki, Kathmandu",
    address_ne: "कलंकी, काठमाडौं",
    coordinates: { lat: 27.6936, lng: 85.2819 },
    price: 22000,
    rooms: 3,
    bathrooms: "1",
    parking: "Car & Bike",
    area: "850 sq.ft",
    roomType: "2BHK",
    petsAllowed: "No",
    waterType: ["24 hour water on tap", "Storage water"],
    isFeatured: true,
    description:
      "Bright south-facing 2BHK residential flat just 200m from Kalanki Ring Road. Features modular kitchen, 24-hour Melamchi & boring water, separate meter, and spacious bike/car parking.",
    description_ne:
      "कलंकी रिङरोडबाट २०० मिटर नजिक दक्षिण फर्किएको उज्यालो २BHK फ्ल्याट। मोड्युलर किचन, २४ घण्टा पानी, छुट्टै मिटर र कार/बाइक पार्किङ सुविधा उपलब्ध छ।",
    images: [ROOM_IMAGES[0], ROOM_IMAGES[1], ROOM_IMAGES[2]],
  },
  {
    code: "DEMO-ROOM-02",
    locationSlug: "baneshwor-kathmandu",
    post_title: "Executive 2BHK Apartment in New Baneshwor",
    post_title_ne: "नयाँ बानेश्वरमा आकर्षक २BHK अपार्टमेन्ट भाडामा",
    address: "New Baneshwor, Kathmandu",
    address_ne: "नयाँ बानेश्वर, काठमाडौं",
    coordinates: { lat: 27.6894, lng: 85.3362 },
    price: 32000,
    rooms: 3,
    bathrooms: "2",
    parking: "Car & Bike",
    area: "1050 sq.ft",
    roomType: "2BHK",
    petsAllowed: "No",
    waterType: ["24 hour water on tap"],
    isFeatured: true,
    description:
      "Spacious 2-bedroom flat with attached master bathroom, sunny balcony, parquet flooring, and peaceful residential neighborhood close to Parliament & Baneshwor Chowk.",
    description_ne:
      "मास्टर बेडरुममा अट्याच बाथरुम, घाम लाग्ने बाल्कोनी, पार्केटिङ र शान्त आवासीय क्षेत्रमा रहेको आकर्षक २ कोठा फ्ल्याट।",
    images: [ROOM_IMAGES[1], ROOM_IMAGES[3], ROOM_IMAGES[5]],
  },
  {
    code: "DEMO-ROOM-03",
    locationSlug: "patan-lalitpur",
    post_title: "Furnished Studio Flat in Jawalakhel, Lalitpur",
    post_title_ne: "जावलाखेल, ललितपुरमा फर्निस्ड स्टुडियो फ्ल्याट",
    address: "Jawalakhel, Lalitpur",
    address_ne: "जावलाखेल, ललितपुर",
    coordinates: { lat: 27.6735, lng: 85.3141 },
    price: 26000,
    rooms: 2,
    bathrooms: "1",
    parking: "Bike",
    area: "580 sq.ft",
    roomType: "Studio",
    petsAllowed: "Yes",
    waterType: ["24 hour water on tap"],
    isFeatured: true,
    description:
      "Tastefully furnished studio flat ideal for IT professionals and couples. Walking distance to Jawalakhel Zoo, cafes, and public transport. High-speed fiber ready.",
    description_ne:
      "जावलाखेल चोक र क्याफे नजिक पूर्ण रूपमा सजाइएको स्टुडियो फ्ल्याट। आईटी प्रोफेसनल तथा दम्पतीका लागि उत्कृष्ट।",
    images: [ROOM_IMAGES[2], ROOM_IMAGES[4], ROOM_IMAGES[6]],
  },
  {
    code: "DEMO-ROOM-04",
    locationSlug: "koteshwor-kathmandu",
    post_title: "Clean 1BHK Family Flat Near Koteshwor Mahadevsthan",
    post_title_ne: "कोटेश्वर महादेवस्थान नजिक सफा १BHK फ्ल्याट",
    address: "Koteshwor, Kathmandu",
    address_ne: "कोटेश्वर, काठमाडौं",
    coordinates: { lat: 27.6761, lng: 85.3464 },
    price: 15500,
    rooms: 2,
    bathrooms: "1",
    parking: "Bike",
    area: "620 sq.ft",
    roomType: "1BHK",
    petsAllowed: "No",
    waterType: ["24 hour water on tap", "Storage water"],
    isFeatured: false,
    description:
      "Well-ventilated 1 bedroom, hall, and kitchen on the 2nd floor with plenty of morning sunlight. Ideal for small family or working couple. 24-hour water supply.",
    description_ne:
      "दोस्रो तल्लामा बिहानको घाम लाग्ने १ बेडरुम, हल र किचन सहितको सफा फ्ल्याट। सानो परिवारका लागि उपयुक्त।",
    images: [ROOM_IMAGES[3], ROOM_IMAGES[7]],
  },
  {
    code: "DEMO-ROOM-05",
    locationSlug: "kirtipur-kathmandu",
    post_title: "Budget Single Sunny Room Near TU Gate, Kirtipur",
    post_title_ne: "कीर्तिपुर त्रिवि गेट नजिक घाम लाग्ने सिंगल कोठा",
    address: "Naya Bazar, Kirtipur, Kathmandu",
    address_ne: "नयाँ बजार, कीर्तिपुर, काठमाडौं",
    coordinates: { lat: 27.6792, lng: 85.2781 },
    price: 8500,
    rooms: 1,
    bathrooms: "1",
    parking: "Bike",
    area: "180 sq.ft",
    roomType: "Single Room",
    petsAllowed: "No",
    waterType: ["Storage water", "Inar water"],
    isFeatured: false,
    description:
      "Peaceful single room on 3rd floor ideal for university students or single job holders. Rooftop access, clean shared bathroom, and 5 minutes walk to TU Gate.",
    description_ne:
      "त्रिभुवन विश्वविद्यालय गेटबाट ५ मिनेट हिँडाइमा शान्त सिंगल कोठा। विद्यार्थी तथा जागिरेका लागि उपयुक्त।",
    images: [ROOM_IMAGES[4], ROOM_IMAGES[8]],
  },
  {
    code: "DEMO-ROOM-06",
    locationSlug: "chabahil-kathmandu",
    post_title: "Spacious 3BHK Full Floor Flat in Chabahil",
    post_title_ne: "चाबहिलमा फराकिलो ३BHK पूरा तल्ला फ्ल्याट भाडामा",
    address: "Chabahil, Kathmandu",
    address_ne: "चाबहिल, काठमाडौं",
    coordinates: { lat: 27.7176, lng: 85.3468 },
    price: 36000,
    rooms: 4,
    bathrooms: "2",
    parking: "Car & Bike",
    area: "1300 sq.ft",
    roomType: "3BHK",
    petsAllowed: "Yes",
    waterType: ["24 hour water on tap"],
    isFeatured: false,
    description:
      "Entire 2nd floor 3BHK flat with 3 large bedrooms, spacious living dining area, 2 bathrooms (1 attached), solar hot water, and private car parking inside compound.",
    description_ne:
      "३ वटा फराकिलो बेडरुम, ठूलो लिभिङ रुम, २ बाथरुम, सोलार तातो पानी र कम्पाउन्डभित्र कार पार्किङ भएको ३BHK फ्ल्याट।",
    images: [ROOM_IMAGES[5], ROOM_IMAGES[0], ROOM_IMAGES[9]],
  },
  {
    code: "DEMO-ROOM-07",
    locationSlug: "imadol-lalitpur",
    post_title: "Newly Built 2BHK Flat in Imadol, Lalitpur",
    post_title_ne: "इमाडोल, ललितपुरमा नवनिर्मित २BHK फ्ल्याट",
    address: "Imadol, Lalitpur",
    address_ne: "इमाडोल, ललितपुर",
    coordinates: { lat: 27.6639, lng: 85.3498 },
    price: 19500,
    rooms: 3,
    bathrooms: "1",
    parking: "Car & Bike",
    area: "880 sq.ft",
    roomType: "2BHK",
    petsAllowed: "No",
    waterType: ["24 hour water on tap", "Storage water"],
    isFeatured: false,
    description:
      "Brand new 1st-floor 2BHK flat in quiet colony with 16-feet pitched road access, modular kitchen slab, tiled washroom, and plenty of sunlight.",
    description_ne:
      "१६ फिटे पिच बाटोमा नयाँ बनेको घरको पहिलो तल्लामा घाम लाग्ने २BHK फ्ल्याट। शान्त कोलोनी र पार्किङ सुविधा।",
    images: [ROOM_IMAGES[6], ROOM_IMAGES[1]],
  },
  {
    code: "DEMO-ROOM-08",
    locationSlug: "maharajgunj-kathmandu",
    post_title: "Premium 2BHK Flat Near Teaching Hospital, Maharajgunj",
    post_title_ne: "महाराजगञ्ज टिचिङ हस्पिटल नजिक प्रिमियम २BHK फ्ल्याट",
    address: "Maharajgunj, Kathmandu",
    address_ne: "महाराजगञ्ज, काठमाडौं",
    coordinates: { lat: 27.7368, lng: 85.3309 },
    price: 38000,
    rooms: 3,
    bathrooms: "2",
    parking: "Car & Bike",
    area: "1120 sq.ft",
    roomType: "2BHK",
    petsAllowed: "No",
    waterType: ["24 hour water on tap"],
    isFeatured: false,
    description:
      "High-standard 2BHK residential apartment near Maharajgunj Chakrapath. Features geyser, modular kitchen, balconies on two sides, and gated compound security.",
    description_ne:
      "महाराजगञ्ज चक्रपथ नजिक सुरक्षित कम्पाउन्ड, गिजर, मोड्युलर किचन र दुवै तर्फ बाल्कोनी भएको प्रिमियम २BHK फ्ल्याट।",
    images: [ROOM_IMAGES[7], ROOM_IMAGES[2]],
  },
  {
    code: "DEMO-ROOM-09",
    locationSlug: "gongabu-kathmandu",
    post_title: "Affordable Double Room (2 Rooms) Near Gongabu Chowk",
    post_title_ne: "गोंगबु चोक नजिक सस्तो र सफा २ कोठा भाडामा",
    address: "Gongabu, Kathmandu",
    address_ne: "गोंगबु, काठमाडौं",
    coordinates: { lat: 27.7355, lng: 85.3149 },
    price: 12000,
    rooms: 2,
    bathrooms: "1",
    parking: "Bike",
    area: "420 sq.ft",
    roomType: "Double Room",
    petsAllowed: "No",
    waterType: ["Storage water"],
    isFeatured: false,
    description:
      "Bright 2-room set (1 bedroom + 1 kitchen/living) just 3 minutes from Gongabu Ring Road. Easy access to buses, supermarkets, and schools.",
    description_ne:
      "गोंगबु रिङरोडबाट ३ मिनेट नजिक १ बेडरुम र १ किचन भएको उज्यालो २ कोठा सेट भाडामा।",
    images: [ROOM_IMAGES[8], ROOM_IMAGES[3]],
  },
  {
    code: "DEMO-ROOM-10",
    locationSlug: "thimi-bhaktapur",
    post_title: "Peaceful 2BHK Ground Floor Flat in Madhyapur Thimi",
    post_title_ne: "मध्यपुर थिमीमा शान्त २BHK ग्राउन्ड फ्लोर फ्ल्याट",
    address: "Madhyapur Thimi, Bhaktapur",
    address_ne: "मध्यपुर थिमी, भक्तपुर",
    coordinates: { lat: 27.6811, lng: 85.3884 },
    price: 17000,
    rooms: 3,
    bathrooms: "1",
    parking: "Car & Bike",
    area: "840 sq.ft",
    roomType: "2BHK",
    petsAllowed: "Yes",
    waterType: ["24 hour water on tap", "Inar water"],
    isFeatured: false,
    description:
      "Ground floor 2BHK family flat with small front garden, easy highway access to Araniko Highway, and ample parking for car and scooter.",
    description_ne:
      "अरनिको राजमार्ग नजिक सानो बगैंचा र कार/स्कुटर पार्किङ सहितको ग्राउन्ड फ्लोर २BHK फ्ल्याट।",
    images: [ROOM_IMAGES[9], ROOM_IMAGES[0]],
  },
];

// ============================================================================
// 10 DEMO HOUSES (propertyType = "House", 6 Sell + 4 Rent)
// ============================================================================
const DEMO_HOUSES = [
  {
    code: "DEMO-HOUSE-01",
    locationSlug: "bhaisepati-lalitpur",
    action: "Sell",
    post_title: "Modern 2.5 Storey Bungalow for Sale in Bhaisepati",
    post_title_ne: "भैंसेपाटीमा आधुनिक २.५ तल्ले आकर्षक बंगला बिक्रीमा",
    address: "Bhaisepati, Lalitpur",
    address_ne: "भैंसेपाटी, ललितपुर",
    coordinates: { lat: 27.6518, lng: 85.3069 },
    price: 38500000,
    rooms: 6,
    bathrooms: "5",
    parking: "2 Cars & 3 Bikes",
    area: "5 Aana",
    petsAllowed: "Yes",
    waterType: ["24 hour water on tap", "Storage water"],
    isFeatured: true,
    description:
      "Newly built 2.5 storey modern bungalow on 5 Aana land in VIP residential area of Bhaisepati. 20ft blacktopped road, south-east facing, modular kitchen, rooftop terrace & landscaped lawn.",
    description_ne:
      "भैंसेपाटीको VIP आवासीय क्षेत्रमा ५ आना जग्गामा बनेको २.५ तल्ले आधुनिक बंगला। २० फिटे पिच बाटो, दक्षिण-पूर्व मोहडा र फराकिलो पार्किङ।",
    images: [HOUSE_IMAGES[0], HOUSE_IMAGES[1], ROOM_IMAGES[0]],
  },
  {
    code: "DEMO-HOUSE-02",
    locationSlug: "budhanilkantha-kathmandu",
    action: "Sell",
    post_title: "Luxury 6 Aana Villa with Mountain View in Budhanilkantha",
    post_title_ne: "बूढानीलकण्ठमा हिमाल देखिने ६ आना लक्जरी भिल्ला बिक्रीमा",
    address: "Budhanilkantha, Kathmandu",
    address_ne: "बूढानीलकण्ठ, काठमाडौं",
    coordinates: { lat: 27.7788, lng: 85.3627 },
    price: 48000000,
    rooms: 7,
    bathrooms: "6",
    parking: "3 Cars",
    area: "6 Aana",
    petsAllowed: "Yes",
    waterType: ["24 hour water on tap"],
    isFeatured: true,
    description:
      "Architectural luxury residence nestled near Shivapuri foothills. Features double-height living room, teakwood staircase, solar backup, servant quarter, and green garden.",
    description_ne:
      "शिवपुरी फेदी नजिक प्राकृतिक वातावरणमा ६ आना जग्गामा बनेको लक्जरी घर। ठूलो बगैंचा, सोलार र ३ वटा कार पार्किङ सुविधा।",
    images: [HOUSE_IMAGES[1], HOUSE_IMAGES[2], ROOM_IMAGES[1]],
  },
  {
    code: "DEMO-HOUSE-03",
    locationSlug: "kalanki-kathmandu",
    action: "Sell",
    post_title: "Semi-Commercial 3.5 Storey House Near Kalanki Ring Road",
    post_title_ne: "कलंकी रिङरोड नजिक ३.५ तल्ले आवासीय तथा व्यावसायिक घर बिक्रीमा",
    address: "Kalanki, Kathmandu",
    address_ne: "कलंकी, काठमाडौं",
    coordinates: { lat: 27.6941, lng: 85.2809 },
    price: 32500000,
    rooms: 9,
    bathrooms: "5",
    parking: "1 Car & 5 Bikes",
    area: "4 Aana 1 Paisa",
    petsAllowed: "Yes",
    waterType: ["24 hour water on tap", "Storage water"],
    isFeatured: true,
    description:
      "High rental-income 3.5 storey pillar-system house on 4 Aana 1 Paisa just off Kalanki Chowk. Generates NPR 75,000+ monthly rent from ground & first floors.",
    description_ne:
      "कलंकी चोक नजिक ४ आना १ पैसामा बनेको ३.५ तल्ले बलियो घर। मासिक रु. ७५,०००+ भाडा आम्दानी हुने उत्कृष्ट अवसर।",
    images: [HOUSE_IMAGES[2], HOUSE_IMAGES[3], ROOM_IMAGES[2]],
  },
  {
    code: "DEMO-HOUSE-04",
    locationSlug: "imadol-lalitpur",
    action: "Sell",
    post_title: "Brand New 3.5 Aana Pillar House in Imadol, Lalitpur",
    post_title_ne: "इमाडोल, ललितपुरमा ३.५ आनाको नयाँ आकर्षक घर बिक्रीमा",
    address: "Imadol, Lalitpur",
    address_ne: "इमाडोल, ललितपुर",
    coordinates: { lat: 27.6641, lng: 85.3502 },
    price: 26500000,
    rooms: 5,
    bathrooms: "4",
    parking: "1 Car & 3 Bikes",
    area: "3.5 Aana",
    petsAllowed: "Yes",
    waterType: ["24 hour water on tap", "Storage water"],
    isFeatured: false,
    description:
      "Earthquake-resistant 12x12 pillar house in planned housing area of Imadol. 13ft concrete road, south facing, modular kitchen, and ready to move in immediately.",
    description_ne:
      "इमाडोलको व्यवस्थित आवासीय क्षेत्रमा भूकम्प प्रतिरोधी ३.५ आनाको नयाँ घर। १३ फिटे ढलान बाटो र तुरुन्तै सर्न मिल्ने।",
    images: [HOUSE_IMAGES[3], HOUSE_IMAGES[4]],
  },
  {
    code: "DEMO-HOUSE-05",
    locationSlug: "suryabinayak-bhaktapur",
    action: "Sell",
    post_title: "Affordable 4 Aana Family Home in Suryabinayak, Bhaktapur",
    post_title_ne: "सूर्यविनायक, भक्तपुरमा ४ आनाको सुन्दर पारिवारिक घर बिक्रीमा",
    address: "Suryabinayak, Bhaktapur",
    address_ne: "सूर्यविनायक, भक्तपुर",
    coordinates: { lat: 27.6651, lng: 85.4247 },
    price: 23500000,
    rooms: 5,
    bathrooms: "3",
    parking: "1 Car & 2 Bikes",
    area: "4 Aana",
    petsAllowed: "Yes",
    waterType: ["24 hour water on tap", "Inar water"],
    isFeatured: false,
    description:
      "Clean 2.5 storey family home with sunlit terrace and valley views, 600m from Suryabinayak Highway. Peaceful neighborhood with schools and markets nearby.",
    description_ne:
      "सूर्यविनायक राजमार्गबाट ६०० मिटर भित्र ४ आना जग्गामा बनेको २.५ तल्ले पारिवारिक घर। विद्यालय र बजार नजिक।",
    images: [HOUSE_IMAGES[4], HOUSE_IMAGES[5]],
  },
  {
    code: "DEMO-HOUSE-06",
    locationSlug: "satdobato-lalitpur",
    action: "Sell",
    post_title: "Prime 5.5 Aana Residence Near Satdobato Ring Road",
    post_title_ne: "सातदोबाटो रिङरोड नजिक ५.५ आनाको प्रिमियम घर बिक्रीमा",
    address: "Satdobato, Lalitpur",
    address_ne: "सातदोबाटो, ललितपुर",
    coordinates: { lat: 27.6594, lng: 85.3253 },
    price: 44500000,
    rooms: 7,
    bathrooms: "5",
    parking: "2 Cars",
    area: "5.5 Aana",
    petsAllowed: "Yes",
    waterType: ["24 hour water on tap"],
    isFeatured: false,
    description:
      "Spacious residential home with granite flooring, false ceiling, underground 12,000L reserve tank, and 20ft pitched road access near Satdobato Swimming Complex.",
    description_ne:
      "सातदोबाटो रिङरोड नजिक २० फिटे पिच बाटोमा ५.५ आनाको फराकिलो घर। १२,००० लिटर रिजर्भ ट्याङ्की र २ कार पार्किङ।",
    images: [HOUSE_IMAGES[5], HOUSE_IMAGES[6]],
  },
  {
    code: "DEMO-HOUSE-07",
    locationSlug: "maharajgunj-kathmandu",
    action: "Rent",
    post_title: "Independent 4BHK Bungalow for Rent in Maharajgunj",
    post_title_ne: "महाराजगञ्जमा स्वतन्त्र ४BHK बंगला भाडामा",
    address: "Maharajgunj, Kathmandu",
    address_ne: "महाराजगञ्ज, काठमाडौं",
    coordinates: { lat: 27.7372, lng: 85.3312 },
    price: 115000,
    rooms: 6,
    bathrooms: "4",
    parking: "3 Cars",
    area: "7 Aana",
    petsAllowed: "Yes",
    waterType: ["24 hour water on tap"],
    isFeatured: false,
    description:
      "Full independent bungalow ideal for diplomatic staff, INGO office, or large family. Mature garden, guard house, solar hot water, and quiet embassy belt location.",
    description_ne:
      "आईएनजीओ अफिस वा परिवारका लागि उपयुक्त ७ आना कम्पाउन्ड भएको स्वतन्त्र ४BHK बंगला भाडामा।",
    images: [HOUSE_IMAGES[6], HOUSE_IMAGES[7]],
  },
  {
    code: "DEMO-HOUSE-08",
    locationSlug: "patan-lalitpur",
    action: "Rent",
    post_title: "3BHK Modern Townhouse for Rent in Sanepa / Patan",
    post_title_ne: "सानेपा / पाटनमा आधुनिक ३BHK टाउनहाउस भाडामा",
    address: "Sanepa, Patan, Lalitpur",
    address_ne: "सानेपा, पाटन, ललितपुर",
    coordinates: { lat: 27.6825, lng: 85.3052 },
    price: 85000,
    rooms: 5,
    bathrooms: "3",
    parking: "2 Cars",
    area: "4.5 Aana",
    petsAllowed: "Yes",
    waterType: ["24 hour water on tap"],
    isFeatured: false,
    description:
      "Semi-furnished 3BHK house with bright living room, modern kitchen, rooftop deck, and gated compound in sought-after Sanepa residential lane.",
    description_ne:
      "सानेपाको शान्त गल्लीमा आधुनिक किचन, छत डेक र २ कार पार्किङ भएको ३BHK घर भाडामा।",
    images: [HOUSE_IMAGES[7], HOUSE_IMAGES[8]],
  },
  {
    code: "DEMO-HOUSE-09",
    locationSlug: "balaju-kathmandu",
    action: "Rent",
    post_title: "Full 2.5 Storey House for Office or Family in Balaju",
    post_title_ne: "बालाजुमा अफिस वा परिवारका लागि २.५ तल्ले पूरा घर भाडामा",
    address: "Balaju, Kathmandu",
    address_ne: "बालाजु, काठमाडौं",
    coordinates: { lat: 27.7331, lng: 85.3021 },
    price: 65000,
    rooms: 7,
    bathrooms: "3",
    parking: "2 Cars & 4 Bikes",
    area: "4 Aana",
    petsAllowed: "Yes",
    waterType: ["24 hour water on tap", "Storage water"],
    isFeatured: false,
    description:
      "Well-maintained full house near Balaju Bypass suitable for IT startup, consultancy, or joint family. Easy public transport and wide road access.",
    description_ne:
      "बालाजु बाइपास नजिक आईटी अफिस, कन्सल्टेन्सी वा संयुक्त परिवारका लागि उपयुक्त २.५ तल्ले पूरा घर भाडामा।",
    images: [HOUSE_IMAGES[8], HOUSE_IMAGES[9]],
  },
  {
    code: "DEMO-HOUSE-10",
    locationSlug: "pokhara-kaski",
    action: "Rent",
    post_title: "Scenic Lake-Side 3BHK Garden House for Rent in Pokhara",
    post_title_ne: "पोखरा लेकसाइड नजिक बगैंचा सहितको ३BHK घर भाडामा",
    address: "Lakeside, Pokhara",
    address_ne: "लेकसाइड, पोखरा",
    coordinates: { lat: 28.2102, lng: 83.9585 },
    price: 55000,
    rooms: 4,
    bathrooms: "3",
    parking: "2 Cars",
    area: "6 Aana",
    petsAllowed: "Yes",
    waterType: ["24 hour water on tap"],
    isFeatured: false,
    description:
      "Charming 2-storey house with Annapurna range views from the terrace, lush lawn, and 5 minutes drive to Phewa Lake.",
    description_ne:
      "छतबाट अन्नपूर्ण हिमशृङ्खला देखिने, हरियो बगैंचा र फेवातालबाट ५ मिनेट दूरीमा रहेको सुन्दर ३BHK घर भाडामा।",
    images: [HOUSE_IMAGES[9], HOUSE_IMAGES[0]],
  },
];

// ============================================================================
// 10 DEMO LANDS (propertyType = "Land", action = "Sell")
// ============================================================================
const DEMO_LANDS = [
  {
    code: "DEMO-LAND-01",
    locationSlug: "bhaisepati-lalitpur",
    post_title: "Prime 5 Aana Residential Plot in Bhaisepati Housing Belt",
    post_title_ne: "भैंसेपाटी हाउजिङ क्षेत्रमा ५ आना प्रिमियम घडेरी बिक्रीमा",
    address: "Bhaisepati, Lalitpur",
    address_ne: "भैंसेपाटी, ललितपुर",
    coordinates: { lat: 27.6508, lng: 85.3075 },
    price: 24500000,
    area: "5 Aana",
    parking: "20 ft Pitched Road",
    isFeatured: true,
    description:
      "Flat rectangular 5 Aana plot with 42ft frontage on 20ft blacktopped road. Electricity, drainage, and drinking water lines already installed. Ready for immediate house construction.",
    description_ne:
      "२० फिटे पिच बाटोमा ४२ फिट मोहडा भएको सम्म परेको ५ आना घडेरी। बिजुली, ढल र खानेपानी जडान भइसकेको।",
    images: [LAND_IMAGES[0], LAND_IMAGES[1]],
  },
  {
    code: "DEMO-LAND-02",
    locationSlug: "budhanilkantha-kathmandu",
    post_title: "6 Aana 2 Paisa South-Facing Land in Budhanilkantha",
    post_title_ne: "बूढानीलकण्ठमा ६ आना २ पैसा दक्षिण फर्किएको जग्गा बिक्रीमा",
    address: "Budhanilkantha, Kathmandu",
    address_ne: "बूढानीलकण्ठ, काठमाडौं",
    coordinates: { lat: 27.7775, lng: 85.3612 },
    price: 27500000,
    area: "6 Aana 2 Paisa",
    parking: "16 ft Pitched Road",
    isFeatured: true,
    description:
      "Scenic elevated residential plot with panoramic Kathmandu Valley views, clean air, and peaceful neighborhood near Budhanilkantha Temple.",
    description_ne:
      "बूढानीलकण्ठ मन्दिर नजिक काठमाडौं उपत्यकाको मनोरम दृश्य देखिने दक्षिण फर्किएको ६ आना २ पैसा जग्गा।",
    images: [LAND_IMAGES[1], LAND_IMAGES[2]],
  },
  {
    code: "DEMO-LAND-03",
    locationSlug: "imadol-lalitpur",
    post_title: "4 Aana Planned Colony Plot in Imadol, Lalitpur",
    post_title_ne: "इमाडोल, ललितपुरमा ४ आना प्लटिङ घडेरी बिक्रीमा",
    address: "Imadol, Lalitpur",
    address_ne: "इमाडोल, ललितपुर",
    coordinates: { lat: 27.6629, lng: 85.3511 },
    price: 14800000,
    area: "4 Aana",
    parking: "14 ft Gravel Road",
    isFeatured: true,
    description:
      "Clean square-shaped 4 Aana plot just 2.2 km outside Gwarko Ring Road. Ideal for building a modern family residence with easy bank loan eligibility.",
    description_ne:
      "ग्वार्को रिङरोडबाट २.२ किमी दूरीमा चारकुना मिलेको ४ आना घडेरी। बैंक फाइनान्स सुविधा उपलब्ध।",
    images: [LAND_IMAGES[2], LAND_IMAGES[3]],
  },
  {
    code: "DEMO-LAND-04",
    locationSlug: "suryabinayak-bhaktapur",
    post_title: "4 Aana 1 Paisa Highway-Near Land in Suryabinayak",
    post_title_ne: "सूर्यविनायक राजमार्ग नजिक ४ आना १ पैसा घडेरी बिक्रीमा",
    address: "Suryabinayak, Bhaktapur",
    address_ne: "सूर्यविनायक, भक्तपुर",
    coordinates: { lat: 27.6638, lng: 85.4255 },
    price: 11800000,
    area: "4 Aana 1 Paisa",
    parking: "16 ft Road",
    isFeatured: false,
    description:
      "Budget-friendly residential plot 500m from Araniko Highway. Full-day sun, clean Lalpurja, and rapid appreciation zone in Bhaktapur.",
    description_ne:
      "अरनिको राजमार्गबाट ५०० मिटर नजिक दिनभरि घाम लाग्ने ४ आना १ पैसाको सफा लालपुर्जा भएको घडेरी।",
    images: [LAND_IMAGES[3], LAND_IMAGES[4]],
  },
  {
    code: "DEMO-LAND-05",
    locationSlug: "kirtipur-kathmandu",
    post_title: "3 Aana 2 Paisa Residential Ghaderi in Kirtipur",
    post_title_ne: "कीर्तिपुरमा ३ आना २ पैसा आवासीय घडेरी बिक्रीमा",
    address: "Tyanglaphat, Kirtipur, Kathmandu",
    address_ne: "ट्याङ्लाफाँट, कीर्तिपुर, काठमाडौं",
    coordinates: { lat: 27.6778, lng: 85.2791 },
    price: 10500000,
    area: "3 Aana 2 Paisa",
    parking: "13 ft Concrete Road",
    isFeatured: false,
    description:
      "East-facing plot in fast-growing Tyanglaphat residential belt. Close to Tribhuvan University, Kalanki, and Ring Road.",
    description_ne:
      "ट्याङ्लाफाँटको आवासीय क्षेत्रमा पूर्व फर्किएको ३ आना २ पैसा घडेरी। कलंकी र रिङरोड नजिक।",
    images: [LAND_IMAGES[4], LAND_IMAGES[5]],
  },
  {
    code: "DEMO-LAND-06",
    locationSlug: "kalanki-kathmandu",
    post_title: "Commercial 8 Aana Corner Plot Near Kalanki - Thankot Highway",
    post_title_ne: "कलंकी - थानकोट राजमार्ग नजिक ८ आना व्यावसायिक कर्नर जग्गा",
    address: "Syuchatar, Kalanki, Kathmandu",
    address_ne: "स्यूचाटार, कलंकी, काठमाडौं",
    coordinates: { lat: 27.6972, lng: 85.2745 },
    price: 36000000,
    area: "8 Aana",
    parking: "24 ft Highway Access",
    isFeatured: false,
    description:
      "Two-sided corner commercial plot suitable for showroom, mart, warehouse, or apartment complex. Direct wide road access near Kalanki.",
    description_ne:
      "शोरुम, मार्ट वा अपार्टमेन्टका लागि उपयुक्त दुईतिर बाटोले छोएको ८ आना व्यावसायिक कर्नर जग्गा।",
    images: [LAND_IMAGES[5], LAND_IMAGES[6]],
  },
  {
    code: "DEMO-LAND-07",
    locationSlug: "satdobato-lalitpur",
    post_title: "5 Aana Peaceful Residential Land Near Harisiddhi / Satdobato",
    post_title_ne: "हरिसिद्धि / सातदोबाटो नजिक ५ आना शान्त आवासीय जग्गा",
    address: "Harisiddhi, Satdobato, Lalitpur",
    address_ne: "हरिसिद्धि, सातदोबाटो, ललितपुर",
    coordinates: { lat: 27.6462, lng: 85.3418 },
    price: 17500000,
    area: "5 Aana",
    parking: "16 ft Pitched Road",
    isFeatured: false,
    description:
      "Level plot near Nepal Cancer Hospital & Satdobato-Godawari highway. Surrounded by new modern homes with drainage and fiber internet.",
    description_ne:
      "नेपाल क्यान्सर हस्पिटल र सातदोबाटो-गोदावरी सडक नजिक १६ फिटे पिच बाटोमा ५ आना समथर घडेरी।",
    images: [LAND_IMAGES[6], LAND_IMAGES[7]],
  },
  {
    code: "DEMO-LAND-08",
    locationSlug: "thimi-bhaktapur",
    post_title: "4 Aana Corner Plot in Madhyapur Thimi, Bhaktapur",
    post_title_ne: "मध्यपुर थिमीमा ४ आना कर्नर घडेरी बिक्रीमा",
    address: "Madhyapur Thimi, Bhaktapur",
    address_ne: "मध्यपुर थिमी, भक्तपुर",
    coordinates: { lat: 27.6819, lng: 85.3865 },
    price: 15200000,
    area: "4 Aana",
    parking: "16 ft & 13 ft Corner",
    isFeatured: false,
    description:
      "South-east corner plot inside a clean residential settlement with quick 10-minute drive to Koteshwor and airport.",
    description_ne:
      "कोटेश्वर र एयरपोर्टबाट १० मिनेट दूरीमा दक्षिण-पूर्व कर्नर परेको ४ आना आकर्षक घडेरी।",
    images: [LAND_IMAGES[7], LAND_IMAGES[8]],
  },
  {
    code: "DEMO-LAND-09",
    locationSlug: "pokhara-kaski",
    post_title: "1 Ropani Resort & Homestay Land with Himalayan View, Pokhara",
    post_title_ne: "पोखरामा हिमाल देखिने १ रोपनी रिसोर्ट / होमस्टे जग्गा बिक्रीमा",
    address: "Sarangkot Road, Pokhara",
    address_ne: "सराङकोट रोड, पोखरा",
    coordinates: { lat: 28.2345, lng: 83.9562 },
    price: 29000000,
    area: "1 Ropani",
    parking: "20 ft Road",
    isFeatured: false,
    description:
      "Unobstructed Machhapuchhre and Phewa Lake panoramic views. Perfect for boutique resort, cafe, or dream holiday villa.",
    description_ne:
      "माछापुच्छ्रे हिमाल र फेवातालको खुला दृश्य देखिने १ रोपनी जग्गा। बुटिक रिसोर्ट वा भिल्लाका लागि सर्वोत्तम।",
    images: [LAND_IMAGES[8], LAND_IMAGES[9]],
  },
  {
    code: "DEMO-LAND-10",
    locationSlug: "bharatpur-chitwan",
    post_title: "12 Dhur Prime Residential Ghaderi in Bharatpur, Chitwan",
    post_title_ne: "चितवन, भरतपुरमा १२ धुर प्रिमियम आवासीय घडेरी बिक्रीमा",
    address: "Bharatpur-10, Chitwan",
    address_ne: "भरतपुर-१०, चितवन",
    coordinates: { lat: 27.6842, lng: 84.4348 },
    price: 6800000,
    area: "12 Dhur",
    parking: "20 ft Pitched Road",
    isFeatured: false,
    description:
      "Flat high-ground plot near Bharatpur Hospital & Chaubiskothi. 20ft blacktopped road, municipal water supply, and clear ownership papers.",
    description_ne:
      "भरतपुर हस्पिटल र चौबिसकोठी नजिक २० फिटे पिच बाटोमा १२ धुर समथर घडेरी।",
    images: [LAND_IMAGES[9], LAND_IMAGES[0]],
  },
];

// ============================================================================
// 20 DEMO JOBS (public.jobs — bilingual EN + NE, diverse categories & work types)
// ============================================================================
const DEMO_JOBS = [
  {
    external_id: "demo-job-01",
    locationSlug: "baneshwor-kathmandu",
    title: "Senior Full-Stack Next.js Developer",
    title_ne: "सिनियर फुल-स्ट्याक Next.js डेभलपर",
    company_name: "HimalByte Technologies",
    company_logo: "/seed-assets/employers/himalbyte-technologies-logo.png",
    company_banner: "/seed-assets/employers/himalbyte-technologies-banner.png",
    tags: "IT & Software, Next.js, TypeScript, React, PostgreSQL",
    min_salary: 120000,
    max_salary: 185000,
    location: "New Baneshwor, Kathmandu",
    location_ne: "नयाँ बानेश्वर, काठमाडौं",
    job_type: "full-time",
    work_type: "hybrid",
    job_level: "senior level",
    experience: "3-5 years",
    min_education: "Bachelor's in CS / IT",
    is_featured: true,
    description:
      "Build scalable web & API platforms using Next.js, TypeScript, Prisma, and PostgreSQL. 5-day work week, health insurance, and festival bonus included.",
    description_ne:
      "Next.js, TypeScript र PostgreSQL मा आधुनिक वेब प्लाटफर्म विकास गर्ने सिनियर डेभलपरको आवश्यकता। हप्तामा ५ दिन काम र स्वास्थ्य बीमा सुविधा।",
  },
  {
    external_id: "demo-job-02",
    locationSlug: "patan-lalitpur",
    title: "React Native / Expo Mobile App Engineer",
    title_ne: "React Native / Expo मोबाइल एप इन्जिनियर",
    company_name: "Everest Cloudworks",
    company_logo: "/seed-assets/employers/everest-cloudworks-logo.png",
    company_banner: "/seed-assets/employers/everest-cloudworks-banner.png",
    tags: "IT & Software, React Native, Expo, Mobile App, TypeScript",
    min_salary: 95000,
    max_salary: 150000,
    location: "Patan / Jawalakhel, Lalitpur",
    location_ne: "पाटन / जावलाखेल, ललितपुर",
    job_type: "full-time",
    work_type: "hybrid",
    job_level: "mid level",
    experience: "2+ years",
    min_education: "Bachelor's Degree",
    is_featured: true,
    description:
      "Develop high-performance Android & iOS applications using Expo Router, React Query, and Supabase. Collaborative engineering culture in Lalitpur.",
    description_ne:
      "Expo Router र React Native प्रयोग गरी एन्ड्रोइड तथा iOS एप निर्माण गर्ने मोबाइल इन्जिनियरको आवश्यकता।",
  },
  {
    external_id: "demo-job-03",
    locationSlug: "thamel-kathmandu",
    title: "Specialty Coffee Barista & Cafe Supervisor",
    title_ne: "कफी बरिस्ता तथा क्याफे सुपरभाइजर",
    company_name: "Gandaki Hospitality",
    company_logo: "/seed-assets/employers/gandaki-hospitality-logo.png",
    company_banner: "/seed-assets/employers/gandaki-hospitality-banner.png",
    tags: "Hospitality, Barista, Coffee, Customer Service",
    min_salary: 28000,
    max_salary: 42000,
    location: "Thamel, Kathmandu",
    location_ne: "ठमेल, काठमाडौं",
    job_type: "full-time",
    work_type: "on-site",
    job_level: "mid level",
    experience: "1-2 years",
    min_education: "+2 / Hospitality Diploma",
    is_featured: true,
    description:
      "Prepare espresso drinks, latte art, manage counter inventory, and lead friendly guest service at our busy specialty coffee house in Thamel. Meals & tips included.",
    description_ne:
      "ठमेलको चर्चित क्याफेमा एस्प्रेसो, लाट्टे आर्ट र ग्राहक सेवा व्यवस्थापन गर्ने अनुभवी बरिस्ताको आवश्यकता। खाना र टिप्स सुविधा।",
  },
  {
    external_id: "demo-job-04",
    locationSlug: "putalisadak-kathmandu",
    title: "Senior Accountant (VAT, Tax & Tally Prime)",
    title_ne: "सिनियर लेखापाल (VAT, कर र Tally Prime)",
    company_name: "Sagarmatha FinTech",
    company_logo: "/seed-assets/employers/sagarmatha-fintech-logo.png",
    company_banner: "/seed-assets/employers/sagarmatha-fintech-banner.png",
    tags: "Accounting & Finance, Tally, VAT, Tax, Audit",
    min_salary: 45000,
    max_salary: 70000,
    location: "Putalisadak, Kathmandu",
    location_ne: "पुतलीसडक, काठमाडौं",
    job_type: "full-time",
    work_type: "on-site",
    job_level: "mid level",
    experience: "2-4 years",
    min_education: "BBS / BBA / Semi-Qualified CA",
    is_featured: true,
    description:
      "Manage monthly IRD VAT/TDS filings, payroll, financial statements, bank reconciliations, and audit coordination in Tally Prime.",
    description_ne:
      "मासिक VAT/TDS दाखिला, तलब व्यवस्थापन, बैंक मिलान र अडिट समन्वय गर्ने अनुभवी लेखापालको आवश्यकता।",
  },
  {
    external_id: "demo-job-05",
    locationSlug: "kalanki-kathmandu",
    title: "Real Estate Field Agent & Property Coordinator",
    title_ne: "रियल इस्टेट फिल्ड एजेन्ट तथा प्रोपर्टी संयोजक",
    company_name: "Peak Hire Consulting",
    company_logo: "/seed-assets/employers/peak-hire-consulting-logo.png",
    company_banner: "/seed-assets/employers/peak-hire-consulting-banner.png",
    tags: "Sales & Marketing, Real Estate, Field Sales, Kathmandu",
    min_salary: 30000,
    max_salary: 65000,
    location: "Kalanki, Kathmandu",
    location_ne: "कलंकी, काठमाडौं",
    job_type: "full-time",
    work_type: "on-site",
    job_level: "entry level",
    experience: "0-2 years",
    min_education: "+2 or Bachelor's (Bike Preferred)",
    is_featured: true,
    description:
      "Verify rental flats, houses, and land listings across Kathmandu Valley, coordinate site visits with buyers/tenants, and earn base salary + attractive commission.",
    description_ne:
      "काठमाडौं उपत्यकाभरि कोठा, घर र जग्गा प्रमाणित गर्ने र ग्राहकलाई साइट भिजिट गराउने फिल्ड एजेन्टको आवश्यकता। तलब + आकर्षक कमिसन।",
  },
  {
    external_id: "demo-job-06",
    locationSlug: "remote-nepal",
    title: "UI/UX & Brand Graphic Designer",
    title_ne: "UI/UX तथा ग्राफिक डिजाइनर",
    company_name: "Koshi Digital Studio",
    company_logo: "/seed-assets/employers/koshi-digital-studio-logo.png",
    company_banner: "/seed-assets/employers/koshi-digital-studio-banner.png",
    tags: "Design, Figma, UI/UX, Graphic Design, Remote",
    min_salary: 55000,
    max_salary: 90000,
    location: "Remote (Nepal)",
    location_ne: "रिमोट (नेपाल)",
    job_type: "full-time",
    work_type: "remote",
    job_level: "mid level",
    experience: "2+ years",
    min_education: "Bachelor's or Strong Portfolio",
    is_featured: true,
    description:
      "Design clean mobile apps, high-converting web landing pages, and social media visuals in Figma & Adobe Creative Suite. 100% remote across Nepal.",
    description_ne:
      "Figma र Adobe मा आकर्षक मोबाइल एप, वेबसाइट र सामाजिक सञ्जाल डिजाइन गर्ने सिर्जनशील डिजाइनरको आवश्यकता।",
  },
  {
    external_id: "demo-job-07",
    locationSlug: "baneshwor-kathmandu",
    title: "Digital Marketing & Meta/Google Ads Specialist",
    title_ne: "डिजिटल मार्केटिङ तथा Meta/Google Ads विशेषज्ञ",
    company_name: "Mero Bazar",
    company_logo: "/seed-assets/employers/mero-bazar-logo.png",
    company_banner: "/seed-assets/employers/mero-bazar-banner.png",
    tags: "Sales & Marketing, Digital Marketing, SEO, Meta Ads",
    min_salary: 45000,
    max_salary: 75000,
    location: "New Baneshwor, Kathmandu",
    location_ne: "नयाँ बानेश्वर, काठमाडौं",
    job_type: "full-time",
    work_type: "hybrid",
    job_level: "mid level",
    experience: "1-3 years",
    min_education: "Bachelor's in Management / IT",
    is_featured: false,
    description:
      "Plan and optimize Facebook, Instagram, TikTok, and Google Search campaigns for Nepal e-commerce growth. Track ROAS and lead conversions daily.",
    description_ne:
      "फेसबुक, इन्स्टाग्राम, टिकटक र गुगल विज्ञापन अभियान सञ्चालन तथा SEO व्यवस्थापन गर्ने डिजिटल मार्केटर।",
  },
  {
    external_id: "demo-job-08",
    locationSlug: "maharajgunj-kathmandu",
    title: "Staff Nurse / Clinical Lab Assistant",
    title_ne: "स्टाफ नर्स / क्लिनिकल ल्याब सहायक",
    company_name: "Annapurna Health Labs",
    company_logo: "/seed-assets/employers/annapurna-health-labs-logo.png",
    company_banner: "/seed-assets/employers/annapurna-health-labs-banner.png",
    tags: "Healthcare, Nursing, Lab Technician, Medical",
    min_salary: 35000,
    max_salary: 52000,
    location: "Maharajgunj, Kathmandu",
    location_ne: "महाराजगञ्ज, काठमाडौं",
    job_type: "full-time",
    work_type: "on-site",
    job_level: "entry level",
    experience: "1+ year",
    min_education: "PCL Nursing / CMLT (Registered)",
    is_featured: false,
    description:
      "Assist with patient care, sample collection, diagnostic lab workflow, and accurate medical reporting at our modern Kathmandu diagnostic center.",
    description_ne:
      "बिरामीको हेरचाह, नमूना सङ्कलन र आधुनिक ल्याब रिपोर्टिङमा सहयोग गर्ने दर्तावाल स्टाफ नर्स वा ल्याब सहायक।",
  },
  {
    external_id: "demo-job-09",
    locationSlug: "koteshwor-kathmandu",
    title: "Logistics & Fleet Operations Coordinator",
    title_ne: "लजिस्टिक्स तथा डेलिभरी अपरेसन संयोजक",
    company_name: "Bagmati Logistics",
    company_logo: "/seed-assets/employers/bagmati-logistics-logo.png",
    company_banner: "/seed-assets/employers/bagmati-logistics-banner.png",
    tags: "Delivery & Logistics, Supply Chain, Operations",
    min_salary: 38000,
    max_salary: 55000,
    location: "Koteshwor, Kathmandu",
    location_ne: "कोटेश्वर, काठमाडौं",
    job_type: "full-time",
    work_type: "on-site",
    job_level: "mid level",
    experience: "2 years",
    min_education: "Bachelor's Degree",
    is_featured: false,
    description:
      "Dispatch Kathmandu Valley delivery riders, monitor parcel SLA, manage warehouse handovers, and coordinate with e-commerce merchants.",
    description_ne:
      "काठमाडौं उपत्यकाभरि डेलिभरी राइडर खटाउने, पार्सल ट्र्याक गर्ने र गोदाम समन्वय गर्ने अपरेसन संयोजक।",
  },
  {
    external_id: "demo-job-10",
    locationSlug: "patan-lalitpur",
    title: "Customer Support Executive (Nepali & English)",
    title_ne: "ग्राहक सेवा प्रतिनिधि (नेपाली र अंग्रेजी)",
    company_name: "Yeti Payments",
    company_logo: "/seed-assets/employers/yeti-payments-logo.png",
    company_banner: "/seed-assets/employers/yeti-payments-banner.png",
    tags: "Customer Service, Call Center, FinTech, Support",
    min_salary: 26000,
    max_salary: 38000,
    location: "Patan / Jawalakhel, Lalitpur",
    location_ne: "पाटन / जावलाखेल, ललितपुर",
    job_type: "full-time",
    work_type: "on-site",
    job_level: "entry level",
    experience: "0-1 year",
    min_education: "+2 or Bachelor's Running",
    is_featured: false,
    description:
      "Assist digital wallet users via phone, WhatsApp, and live chat to resolve transactions quickly and courteously. Freshers with strong communication welcome.",
    description_ne:
      "डिजिटल वालेट प्रयोगकर्ताका समस्या फोन, ह्वाट्सएप र च्याट मार्फत छिटो समाधान गर्ने ग्राहक सेवा प्रतिनिधि।",
  },
  {
    external_id: "demo-job-11",
    locationSlug: "satdobato-lalitpur",
    title: "Civil Site Engineer (Residential Housing Projects)",
    title_ne: "सिभिल साइट इन्जिनियर (आवासीय भवन परियोजना)",
    company_name: "Leapfrog Builders & Tech",
    company_logo: "/seed-assets/employers/leapfrog-logo.png",
    company_banner: "/seed-assets/employers/leapfrog-banner.jpg",
    tags: "Engineering, Civil Engineer, AutoCAD, Construction",
    min_salary: 55000,
    max_salary: 85000,
    location: "Satdobato, Lalitpur",
    location_ne: "सातदोबाटो, ललितपुर",
    job_type: "full-time",
    work_type: "on-site",
    job_level: "mid level",
    experience: "2-4 years",
    min_education: "BE in Civil Engineering (NEC Registered)",
    is_featured: false,
    description:
      "Supervise residential bungalow construction in Lalitpur, prepare BOQ & AutoCAD drawings, inspect structural quality, and coordinate contractors.",
    description_ne:
      "ललितपुरका आवासीय घर निर्माण साइट सुपरिवेक्षण, BOQ र AutoCAD नक्सा हेर्ने सिभिल इन्जिनियर।",
  },
  {
    external_id: "demo-job-12",
    locationSlug: "remote-nepal",
    title: "Part-Time Online Math & Coding Tutor",
    title_ne: "पार्ट-टाइम अनलाइन गणित र कोडिङ शिक्षक",
    company_name: "Lumbini EdTech",
    company_logo: "/seed-assets/employers/lumbini-edtech-logo.png",
    company_banner: "/seed-assets/employers/lumbini-edtech-banner.png",
    tags: "Education, Teaching, Part-Time, Remote, Python",
    min_salary: 22000,
    max_salary: 40000,
    location: "Remote (Nepal)",
    location_ne: "रिमोट (नेपाल)",
    job_type: "part-time",
    work_type: "remote",
    job_level: "entry level",
    experience: "1+ year",
    min_education: "Bachelor's in Science / IT",
    is_featured: false,
    description:
      "Teach evening interactive Zoom classes (3 hours/day) in Mathematics and beginner Python for Grade 8-12 students across Nepal.",
    description_ne:
      "कक्षा ८-१२ का विद्यार्थीहरूलाई दैनिक ३ घण्टा अनलाइन गणित र पाइथन पढाउने पार्ट-टाइम शिक्षक।",
  },
  {
    external_id: "demo-job-13",
    locationSlug: "kalanki-kathmandu",
    title: "AC, Plumbing & Electrical Home Technician",
    title_ne: "एसी, प्लम्बिङ तथा इलेक्ट्रिसियन प्राविधिक",
    company_name: "OnlineHome Kalanki Services",
    company_logo: "/seed-assets/employers/f1soft-logo.png",
    company_banner: "/seed-assets/employers/f1soft-banner.jpg",
    tags: "Technician, Electrician, Plumber, AC Repair, Maintenance",
    min_salary: 32000,
    max_salary: 55000,
    location: "Kalanki, Kathmandu",
    location_ne: "कलंकी, काठमाडौं",
    job_type: "full-time",
    work_type: "on-site",
    job_level: "mid level",
    experience: "2+ years",
    min_education: "CTEVT Technical Certificate",
    is_featured: false,
    description:
      "Attend residential home maintenance bookings across Kathmandu Valley (plumbing leaks, electrical wiring, AC servicing, inverter setup). Fuel allowance provided.",
    description_ne:
      "काठमाडौं उपत्यकाका घरहरूमा प्लम्बिङ, बिजुली र एसी मर्मत गर्ने दक्ष CTEVT प्राविधिक। इन्धन भत्ता सुविधा।",
  },
  {
    external_id: "demo-job-14",
    locationSlug: "pokhara-kaski",
    title: "Hotel Front Desk Officer & Receptionist",
    title_ne: "होटल फ्रन्ट डेस्क अधिकृत तथा रिसेप्सनिस्ट",
    company_name: "Gandaki Hospitality",
    company_logo: "/seed-assets/employers/gandaki-hospitality-logo.png",
    company_banner: "/seed-assets/employers/gandaki-hospitality-banner.png",
    tags: "Hospitality, Receptionist, Front Desk, Tourism, Pokhara",
    min_salary: 25000,
    max_salary: 38000,
    location: "Pokhara",
    location_ne: "पोखरा",
    job_type: "full-time",
    work_type: "on-site",
    job_level: "entry level",
    experience: "1 year",
    min_education: "+2 / BHM",
    is_featured: false,
    description:
      "Manage guest check-in/check-out, Booking.com reservations, and tourist travel assistance at our boutique Lakeside hotel in Pokhara.",
    description_ne:
      "पोखरा लेकसाइडको बुटिक होटलमा पाहुना स्वागत, बुकिङ र रिसेप्सन व्यवस्थापन गर्ने कर्मचारी।",
  },
  {
    external_id: "demo-job-15",
    locationSlug: "bharatpur-chitwan",
    title: "Agri-Supply Chain & Field Sales Officer",
    title_ne: "कृषि आपूर्ति तथा फिल्ड सेल्स अधिकृत",
    company_name: "Chitwan AgroTech",
    company_logo: "/seed-assets/employers/chitwan-agrotech-logo.png",
    company_banner: "/seed-assets/employers/chitwan-agrotech-banner.png",
    tags: "Sales & Marketing, Agriculture, Field Sales, Chitwan",
    min_salary: 35000,
    max_salary: 52000,
    location: "Chitwan / Bharatpur",
    location_ne: "चितवन / भरतपुर",
    job_type: "full-time",
    work_type: "on-site",
    job_level: "mid level",
    experience: "1-3 years",
    min_education: "BSc Ag / BBA",
    is_featured: false,
    description:
      "Partner with farmers and agro-dealers across Chitwan & Nawalpur to distribute modern farm inputs and agritech monitoring tools.",
    description_ne:
      "चितवन र नवलपुरका कृषक तथा एग्रो-भेटहरूसँग समन्वय गरी कृषि सामग्री बिक्री प्रवर्द्धन गर्ने सेल्स अधिकृत।",
  },
  {
    external_id: "demo-job-16",
    locationSlug: "chabahil-kathmandu",
    title: "Video Editor & Short-Form Reels Creator",
    title_ne: "भिडियो एडिटर तथा रिल्स कन्टेन्ट क्रिएटर",
    company_name: "Janakpur Media Network",
    company_logo: "/seed-assets/employers/janakpur-media-network-logo.png",
    company_banner: "/seed-assets/employers/janakpur-media-network-banner.png",
    tags: "Media, Video Editing, Reels, TikTok, Freelance",
    min_salary: 35000,
    max_salary: 60000,
    location: "Chabahil, Kathmandu",
    location_ne: "चाबहिल, काठमाडौं",
    job_type: "freelance",
    work_type: "hybrid",
    job_level: "mid level",
    experience: "1+ year",
    min_education: "Portfolio Required",
    is_featured: false,
    description:
      "Shoot and edit crisp TikTok, Instagram Reels, and YouTube property/brand walkthrough videos using Premiere Pro, CapCut, or DaVinci Resolve.",
    description_ne:
      "TikTok, Reels र YouTube का लागि आकर्षक भिडियो सुटिङ तथा एडिटिङ गर्ने सिर्जनशील भिडियो एडिटर।",
  },
  {
    external_id: "demo-job-17",
    locationSlug: "baneshwor-kathmandu",
    title: "QA Automation & Software Testing Engineer",
    title_ne: "QA अटोमेसन तथा सफ्टवेयर टेस्टिङ इन्जिनियर",
    company_name: "Cotiviti Nepal Partner",
    company_logo: "/seed-assets/employers/cotiviti-logo.png",
    company_banner: "/seed-assets/employers/cotiviti-banner.jpg",
    tags: "IT & Software, QA, Playwright, Cypress, Testing",
    min_salary: 70000,
    max_salary: 115000,
    location: "New Baneshwor, Kathmandu",
    location_ne: "नयाँ बानेश्वर, काठमाडौं",
    job_type: "full-time",
    work_type: "hybrid",
    job_level: "mid level",
    experience: "2+ years",
    min_education: "Bachelor's in CS / IT",
    is_featured: false,
    description:
      "Design automated end-to-end tests in Playwright, validate REST APIs, and maintain zero-regression releases for enterprise web & mobile apps.",
    description_ne:
      "Playwright अटोमेसन टेस्टिङ, API परीक्षण र उच्च गुणस्तर सफ्टवेयर रिलिज सुनिश्चित गर्ने QA इन्जिनियर।",
  },
  {
    external_id: "demo-job-18",
    locationSlug: "biratnagar-morang",
    title: "Retail Store & Showroom Manager",
    title_ne: "रिटेल स्टोर तथा शोरुम म्यानेजर",
    company_name: "Terai Textiles",
    company_logo: "/seed-assets/employers/terai-textiles-logo.png",
    company_banner: "/seed-assets/employers/terai-textiles-banner.png",
    tags: "Retail, Store Manager, Sales, Biratnagar",
    min_salary: 40000,
    max_salary: 62000,
    location: "Biratnagar",
    location_ne: "विराटनगर",
    job_type: "full-time",
    work_type: "on-site",
    job_level: "senior level",
    experience: "3+ years",
    min_education: "Bachelor's in Management",
    is_featured: false,
    description:
      "Lead daily showroom operations, train 10+ floor staff, oversee billing & inventory targets, and maximize customer satisfaction in Biratnagar.",
    description_ne:
      "विराटनगर शोरुमको दैनिक सञ्चालन, कर्मचारी व्यवस्थापन र बिक्री लक्ष्य पूरा गर्ने अनुभवी स्टोर म्यानेजर।",
  },
  {
    external_id: "demo-job-19",
    locationSlug: "remote-nepal",
    title: "AI Data Annotator & Quality Reviewer (Contract)",
    title_ne: "AI डेटा एनोटेटर तथा गुणस्तर समीक्षक (करार)",
    company_name: "CloudFactory Nepal",
    company_logo: "/seed-assets/employers/cloudfactory-logo.png",
    company_banner: "/seed-assets/employers/cloudfactory-banner.jpg",
    tags: "IT & Software, Data, AI, Contract, Remote",
    min_salary: 30000,
    max_salary: 48000,
    location: "Remote (Nepal)",
    location_ne: "रिमोट (नेपाल)",
    job_type: "contract",
    work_type: "remote",
    job_level: "entry level",
    experience: "0-1 year",
    min_education: "+2 or Bachelor's",
    is_featured: false,
    description:
      "Flexible remote work labeling computer-vision and Nepali/English language datasets for global AI teams. Reliable internet and laptop required.",
    description_ne:
      "घरमै बसेर नेपाली र अंग्रेजी AI डेटा लेबलिङ तथा समीक्षा गर्ने करार काम। ल्यापटप र इन्टरनेट अनिवार्य।",
  },
  {
    external_id: "demo-job-20",
    locationSlug: "butwal-rupandehi",
    title: "Branch Sales & Merchant Onboarding Officer",
    title_ne: "शाखा सेल्स तथा मर्चेन्ट अनबोर्डिङ अधिकृत",
    company_name: "Khalti Regional Partner",
    company_logo: "/seed-assets/employers/khalti-logo.png",
    company_banner: "/seed-assets/employers/khalti-banner.jpg",
    tags: "Sales & Marketing, FinTech, QR Payments, Butwal",
    min_salary: 32000,
    max_salary: 48000,
    location: "Butwal",
    location_ne: "बुटवल",
    job_type: "full-time",
    work_type: "on-site",
    job_level: "entry level",
    experience: "1+ year",
    min_education: "Bachelor's Running / Completed",
    is_featured: false,
    description:
      "Onboard shops, cafes, and SMEs onto QR digital payments across Butwal & Bhairahawa, conduct merchant demos, and grow monthly active transactions.",
    description_ne:
      "बुटवल र भैरहवाका पसल तथा व्यवसायहरूलाई डिजिटल QR भुक्तानीमा आबद्ध गर्ने सेल्स अधिकृत।",
  },
];

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Missing DIRECT_URL or DATABASE_URL in root .env");
  process.exit(1);
}

const client = new pg.Client({
  connectionString,
  ssl: connectionString.includes("supabase") ? { rejectUnauthorized: false } : undefined,
});

async function seedPropertyBatch(items, defaults, locMap) {
  let inserted = 0;
  let updated = 0;

  for (const item of items) {
    const action = item.action ?? defaults.action;
    const propertyType = defaults.propertyType;
    const locationId = locMap.get(item.locationSlug) ?? null;
    const coordsJson = JSON.stringify(item.coordinates);
    const waterArr = item.waterType ?? ["24 hour water on tap"];
    const khaliDate = new Date(Date.now() + 7 * 86400 * 1000).toISOString().slice(0, 10);

    const { rows: existing } = await client.query(
      `SELECT id FROM public.listing WHERE property_id = $1 LIMIT 1`,
      [item.code],
    );

    let listingId;
    if (existing.length > 0) {
      listingId = existing[0].id;
      await client.query(
        `UPDATE public.listing SET
          post_title = $2,
          post_title_ne = $3,
          description = $4,
          description_ne = $5,
          address = $6,
          full_address = $6,
          address_ne = $7,
          coordinates = $8,
          "propertyType" = $9,
          action = $10,
          price = $11,
          rooms = $12,
          bathrooms = $13,
          parking = $14,
          area = $15,
          "roomType" = $16,
          "petsAllowed" = $17,
          "waterType" = $18::water_type_enum[],
          "isFeatured" = $19,
          active = true,
          sold = false,
          admin_status = 'Approved',
          location_id = $20
         WHERE id = $1`,
        [
          listingId,
          item.post_title,
          item.post_title_ne,
          item.description,
          item.description_ne,
          item.address,
          item.address_ne,
          coordsJson,
          propertyType,
          action,
          item.price,
          item.rooms ?? null,
          item.bathrooms ?? null,
          item.parking ?? null,
          item.area ?? null,
          item.roomType ?? null,
          item.petsAllowed ?? null,
          waterArr,
          Boolean(item.isFeatured),
          locationId,
        ],
      );
      updated++;
    } else {
      const { rows: ins } = await client.query(
        `INSERT INTO public.listing (
          property_id, "createdBy", "fullName", phone, gharbeti_name, gharbeti_number, real_address_,
          post_title, post_title_ne, description, description_ne,
          address, full_address, address_ne, coordinates,
          "propertyType", action, price, rooms, bathrooms, parking, area,
          "roomType", "petsAllowed", "waterType",
          "isFeatured", active, sold, admin_status, views, khali_hune_date, location_id
        ) VALUES (
          $1, 'demo-seed@onlinehome.com.np', 'OnlineHome Verified Demo', '9851331644',
          'OnlineHome Verified Owner', '9851331644', $7,
          $2, $3, $4, $5,
          $6, $6, $8, $9,
          $10, $11, $12, $13, $14, $15, $16,
          $17, $18, $19::water_type_enum[],
          $20, true, false, 'Approved', $21, $22, $23
        ) RETURNING id`,
        [
          item.code,
          item.post_title,
          item.post_title_ne,
          item.description,
          item.description_ne,
          item.address,
          `${item.address} (Verified Office Listing)`,
          item.address_ne,
          coordsJson,
          propertyType,
          action,
          item.price,
          item.rooms ?? null,
          item.bathrooms ?? null,
          item.parking ?? null,
          item.area ?? null,
          item.roomType ?? null,
          item.petsAllowed ?? null,
          waterArr,
          Boolean(item.isFeatured),
          Math.floor(45 + Math.random() * 190),
          khaliDate,
          locationId,
        ],
      );
      listingId = ins[0].id;
      inserted++;
    }

    // Ensure demo images exist cleanly for this listing without duplicating
    const { rows: existingImgs } = await client.query(
      `SELECT url FROM public."listingImages" WHERE listing_id = $1`,
      [listingId],
    );
    const existingSet = new Set(existingImgs.map((r) => r.url));
    for (const imgUrl of item.images) {
      if (!existingSet.has(imgUrl)) {
        await client.query(
          `INSERT INTO public."listingImages" (listing_id, url) VALUES ($1, $2)`,
          [listingId, imgUrl],
        );
      }
    }
  }

  return { inserted, updated };
}

try {
  await client.connect();
  console.log("[db:seed:demo] Connected to Supabase PostgreSQL.");

  const { rows: locRows } = await client.query(`SELECT id, slug FROM public.locations`);
  const locMap = new Map(locRows.map((r) => [r.slug, r.id]));

  const roomsRes = await seedPropertyBatch(
    DEMO_ROOMS_FLATS,
    { propertyType: "Room/Flat", action: "Rent" },
    locMap,
  );
  console.log(
    `[db:seed:demo] Rooms/Flats: ${roomsRes.inserted} inserted, ${roomsRes.updated} updated (target: 10).`,
  );

  const housesRes = await seedPropertyBatch(
    DEMO_HOUSES,
    { propertyType: "House", action: "Sell" },
    locMap,
  );
  console.log(
    `[db:seed:demo] Houses: ${housesRes.inserted} inserted, ${housesRes.updated} updated (target: 10).`,
  );

  const landsRes = await seedPropertyBatch(
    DEMO_LANDS,
    { propertyType: "Land", action: "Sell" },
    locMap,
  );
  console.log(
    `[db:seed:demo] Lands: ${landsRes.inserted} inserted, ${landsRes.updated} updated (target: 10).`,
  );

  // Seed 20 bilingual demo jobs idempotently using external_id
  let jobsInserted = 0;
  let jobsUpdated = 0;
  const expiresAt = new Date(Date.now() + 45 * 86400 * 1000).toISOString();

  for (const job of DEMO_JOBS) {
    const locationId = locMap.get(job.locationSlug) ?? null;
    const { rows: existing } = await client.query(
      `SELECT id FROM public.jobs WHERE external_id = $1 LIMIT 1`,
      [job.external_id],
    );

    if (existing.length > 0) {
      await client.query(
        `UPDATE public.jobs SET
          title = $2,
          title_ne = $3,
          description = $4,
          description_ne = $5,
          company_name = $6,
          company_logo = $7,
          company_banner = $8,
          tags = $9,
          min_salary = $10,
          max_salary = $11,
          location = $12,
          location_ne = $13,
          location_id = $14,
          job_type = $15,
          work_type = $16,
          job_level = $17,
          experience = $18,
          min_education = $19,
          is_featured = $20,
          is_closed = false,
          expires_at = $21,
          updated_at = now()
         WHERE id = $1`,
        [
          existing[0].id,
          job.title,
          job.title_ne,
          job.description,
          job.description_ne,
          job.company_name,
          job.company_logo,
          job.company_banner,
          job.tags,
          job.min_salary,
          job.max_salary,
          job.location,
          job.location_ne,
          locationId,
          job.job_type,
          job.work_type,
          job.job_level,
          job.experience,
          job.min_education,
          job.is_featured,
          expiresAt,
        ],
      );
      jobsUpdated++;
    } else {
      await client.query(
        `INSERT INTO public.jobs (
          external_id, source, title, title_ne, description, description_ne,
          company_name, company_logo, company_banner, tags,
          min_salary, max_salary, salary_currency, salary_period,
          location, location_ne, location_id,
          job_type, work_type, job_level, experience, min_education,
          is_featured, is_closed, expires_at
        ) VALUES (
          $1, 'seed', $2, $3, $4, $5,
          $6, $7, $8, $9,
          $10, $11, 'NPR', 'monthly',
          $12, $13, $14,
          $15, $16, $17, $18, $19,
          $20, false, $21
        )`,
        [
          job.external_id,
          job.title,
          job.title_ne,
          job.description,
          job.description_ne,
          job.company_name,
          job.company_logo,
          job.company_banner,
          job.tags,
          job.min_salary,
          job.max_salary,
          job.location,
          job.location_ne,
          locationId,
          job.job_type,
          job.work_type,
          job.job_level,
          job.experience,
          job.min_education,
          job.is_featured,
          expiresAt,
        ],
      );
      jobsInserted++;
    }
  }
  console.log(
    `[db:seed:demo] Jobs: ${jobsInserted} inserted, ${jobsUpdated} updated (target: 20).`,
  );

  // Final verification counts
  const { rows: summary } = await client.query(`
    SELECT
      (SELECT count(*)::int FROM public.listing WHERE active = true AND (sold = false OR sold IS NULL)) AS active_listings,
      (SELECT count(*)::int FROM public.listing WHERE "propertyType" = 'Room/Flat' AND active = true) AS active_rooms_flats,
      (SELECT count(*)::int FROM public.listing WHERE "propertyType" = 'House' AND active = true) AS active_houses,
      (SELECT count(*)::int FROM public.listing WHERE "propertyType" = 'Land' AND active = true) AS active_lands,
      (SELECT count(*)::int FROM public.jobs WHERE is_closed = false) AS open_jobs
  `);
  console.log("[db:seed:demo] Live Supabase totals:", JSON.stringify(summary[0]));
} catch (err) {
  console.error("[db:seed:demo] Demo seed failed:", err);
  process.exit(1);
} finally {
  await client.end();
}
