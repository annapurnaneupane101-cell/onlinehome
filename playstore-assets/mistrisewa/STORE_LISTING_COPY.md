# Mistri Sewa — Google Play Store Listing & Closed Testing Submission Kit

> **Package Name:** `np.com.mistrisewa.app`
> **Version:** `1.0.0` (`versionCode: 1`)
> **Category:** House & Home (or Lifestyle / Tools)
> **Default App Language:** Nepali (`नेपाली`) with 1-tap `NE / EN` switcher + `Aa` text size control
> **Privacy Policy URL:** `https://onlinehome.com.np/privacy-policy`
> **Account & Data Deletion URL:** `https://onlinehome.com.np/data-deletion-policy`
> **Support Website:** `https://onlinehome.com.np/mistri-sewa`
> **Support Email:** `onlinehomektm@gmail.com`
> **Support Phone / WhatsApp:** `+977 9851331644` (Kalanki Office, Kathmandu, Nepal)

---

## 1. Play Store Text Metadata (Ready to Paste)

### App Name (30 / 30 chars)
```text
Mistri Sewa: Nepal Home Repair
```

### Short Description (73 / 80 chars)
```text
Plumber, electrician, painter, AC & emergency home repairs across Nepal.
```

### Full Description (~2,250 / 4,000 chars — ASO Optimized EN + NE)
```text
Mistri Sewa (मिस्त्री सेवा) connects homeowners and tenants across Kathmandu, Lalitpur, Bhaktapur, Pokhara, Biratnagar, Chitwan, Butwal, and all of Nepal with nearby verified home-repair technicians (Mistris) in minutes.

Burst water pipe? Short circuit or inverter fault? Broken AC, fridge, or washing machine? Need house painting, carpentry, waterproofing, or emergency repair? Open Mistri Sewa, tap what is broken, pin your house on our free map, and receive live arrival ETAs from nearby available Mistris.

🏠 FOR HOMEOWNERS & TENANTS (घरधनी र भाडावालका लागि)
• 10 Essential Nepal Home Repair Trades:
  - 🚨 Emergency SOS (Burst Pipe / Electrical Spark / Water Leak)
  - 🚰 Plumbing & Water Tank / Motor Repair
  - ⚡ Electrical, Wiring, Inverter & MCB Repair
  - ❄️ AC, Fridge, Washing Machine & White-Goods Repair
  - 🎨 House Painting, Wall Putty & Interior Coating
  - 🪚 Carpentry, Doors, Locks & Furniture Repair
  - 🧱 Masonry, Tile Work & Terrace Waterproofing
  - 🧹 Deep Home, Kitchen & Water Tank Cleaning
  - ☀️ Solar Water Heater, Geyser & Borewell Service
  - 🔧 General Handyman, Drilling & Welding
• Free to Browse & Request: Browse available trades and nearby online Mistris before signing in.
• Live Nearby Offers & ETA Comparison: Nearby approved Mistris send arrival ETAs and optional estimates or inspect-on-site confirmation. You pick the Mistri you want!
• Privacy-First Location: Your exact house pin and phone number stay hidden (~150m area preview only) until you confirm a Mistri.
• Automatic 3-Minute Kalanki Office Safety Net: If no Mistri responds within 3 minutes, our Kalanki Support Desk is alerted automatically to coordinate a trusted technician for you.
• Live Arrival Tracking & Rating: Track your confirmed Mistri on the way, call or WhatsApp in 1 tap, and rate completed repairs.

🔧 FOR MISTRIS & TECHNICIANS (मिस्त्री तथा प्राविधिकका लागि)
• One App, 1-Tap Switch: Switch between Homeowner mode and Mistri Partner mode anytime from the top bar.
• 2-Minute Free Signup: Choose your trades, city, and mobile number to join — fast approval from our Kalanki team.
• Go Online Anytime: Flip "Go Online" when you are free to receive live nearby repair alerts in your area.
• Free Turn-by-Turn Navigation: Once confirmed by a homeowner, get the exact house pin and open turn-by-turn directions in 1 tap.

🇳🇵 MADE FOR NEPAL
• Clear Nepali (नेपाली) and English interface with 1-tap NE/EN switcher and A-/A/A+ text sizing for easy reading.
• Built by the OnlineHome Nepal team (Kalanki, Kathmandu) — trusted across Nepal for properties, jobs, and home services.

Need help? Message or call our Kalanki Support Desk at +977 9851331644.
```

---

## 2. Google Play App Content Declarations (Exact Policy Answers)

- **Privacy Policy:** `https://onlinehome.com.np/privacy-policy`
- **Ads:** **No**, my app does not contain ads. (`com.google.android.gms.permission.AD_ID` is explicitly removed from the manifest.)
- **App Access (Sign-In Instructions):**
  - Select **"All or some functionality is restricted"**
  - Instruction name: `Demo Homeowner & Mistri Account`
  - Username / Email: `playreview@onlinehome.com.np`
  - Password: `OnlineHomeReview#2026`
  - Notes: `Guest users can browse all 10 home repair trades and nearby online Mistri radar without logging in. Sign in with the demo email/password above (or Google Sign-In) to submit a test repair request, inspect bookings, or switch to Mistri mode from the top header toggle.`
- **Content Rating (IARC):** Everyone / 3+ (no violence, no gambling, no adult content; user-to-user phone/WhatsApp coordination after mutual booking confirmation).
- **Target Audience:** 18+ (Homeowners, tenants, and adult home-repair technicians).
- **News / COVID-19 / Government / Financial / Health:** No to all.
- **Data Safety Form:**
  - Collects data: **Yes** (Account Name, Email, Phone Number, Approximate/Precise Foreground Location for matching nearby repair requests, User-selected Repair Photos via Android System Photo Picker).
  - Encrypted in transit: **Yes** (HTTPS/TLS).
  - Account & Data deletion URL: `https://onlinehome.com.np/data-deletion-policy`.
  - Background location: **No** (`ACCESS_BACKGROUND_LOCATION` blocked).
  - Photo & Video library permissions: **Not used** (`READ_MEDIA_IMAGES` and `READ_MEDIA_VIDEO` blocked; uses Android System Photo Picker).
  - Advertising ID: **No** (`AD_ID` blocked).

---

## 3. Testers Community Submission Notes (14-Day Closed Testing)
- **App Name:** `Mistri Sewa`
- **Package ID:** `np.com.mistrisewa.app`
- **Testing Focus:**
  1. Test Nepali (`नेपाली`) & English (`EN`) 1-tap switcher and `Aa` font scaling.
  2. Browse the 10 repair trades + Emergency SOS as guest, then sign in with Google or Email.
  3. Drop a house pin on the free OpenStreetMap view and submit a sample repair request.
  4. Switch to **Mistri Mode** via the top-bar toggle and test the 2-minute Mistri signup flow.
  5. Test Android Back button exit confirmation dialog and Account -> Help/FAQ / Replay Walkthrough.
