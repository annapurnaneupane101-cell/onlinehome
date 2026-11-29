# JobSewa (`org.jobsewa.app`) — Complete Google Play Store Submission & 12-Tester Launch Guide

### Email & Account Separation (Strictly Enforced)
| Purpose | Account / Email |
|---|---|
| **JobSewa App, Website & Store Listing Support** | `jobsewa1@gmail.com` |
| **OnlineHome Real Estate App & Website** | `onlinehome.com.np@gmail.com` |
| **Private Google Play Console Login (Personal Account)** | `ashokabrother@gmail.com` *(Developer ID `6338231871951204787` — kept private, NOT shown as public app support)* |

- **Play Console App Dashboard**: https://play.google.com/console/u/0/developers/6338231871951204787/app/4972623828435976833/app-dashboard
- **Firebase Project**: `jobsewamobileapp` (`585412391848`, Android App `org.jobsewa.app`)
- **Expo Project**: `@ashokabrother/jobsewa` (`705e1045-9b8a-4836-8dd5-d65e99b02472`)
- **Meta (Facebook) Developer App**: `908013677903403` (`business_id=1546154069627231`)

---

## 1. Ready Files in `playstore-assets/jobsewa/` (Zero Redundant Files)

### Android Release Binaries (`v1.0.0`, `versionCode: 2`)
- **Google Play Upload Bundle (`.aab`)**: `jobsewa-org.jobsewa.app-v1.0.0-vc2.aab`
- **Direct Phone-Install Preview (`.apk`)**: `jobsewa-org.jobsewa.app-v1.0.0-vc2-preview.apk`

### Studio Graphics (Shown Above "About this app" on Google Play)
- **App Icon (`512×512` PNG)**: `icon-512x512.png`
- **Feature Graphic (`1024×500` PNG)**: `feature-graphic-1024x500.png`
- **Phone Screenshots (`1080×1920` PNG — upload all 5 in order)**:
  1. `phone-1-browse-jobs.png` — Browse Verified Jobs Across Nepal
  2. `phone-2-job-detail-apply.png` — 1-Tap Apply with Saved CV
  3. `phone-3-employer-studio.png` — Post Unlimited Jobs Free (Employer Studio)
  4. `phone-4-social-login-bilingual.png` — Google, Facebook & English/Nepali UI
  5. `phone-5-direct-support.png` — Live Application Tracking & WhatsApp Support
- **7-inch Tablet Screenshots (`1200×1920` PNG)**:
  1. `tablet-7in-1-browse-jobs.png`
  2. `tablet-7in-2-employer-studio.png`
- **10-inch Tablet Screenshots (`1600×2560` PNG)**:
  1. `tablet-10in-1-browse-jobs.png`
  2. `tablet-10in-2-employer-studio.png`

---

## 2. Store Settings (`Grow users → Store presence → Store settings`)
- **App Category**: `Business`
- **Tags** *(optional)*: `Jobs`, `Job search`, `Career`, `Recruitment`, `Business`
- **Store Listing Contact Details**:
  - **Email address**: `jobsewa1@gmail.com`
  - **Phone number**: `+9779851331644`
  - **Website**: `https://www.jobsewa.org`

---

## 3. Main Store Listing Copy (`Grow users → Store presence → Main store listing`)

### App Name (max 30 chars)
`JobSewa`

### Short Description (max 80 chars — 77 chars)
`Find verified full-time & part-time jobs across Nepal. Apply & post jobs free`

### Full Description (English)
```text
JobSewa (jobsewa.org) is Nepal's trusted job search and hiring platform connecting job seekers and employers across Kathmandu, Lalitpur, Bhaktapur, Pokhara, Chitwan, Butwal, Biratnagar, and all of Nepal.

FOR JOB SEEKERS:
• Browse verified full-time, part-time, hybrid, and remote vacancies across Nepal
• Filter jobs by city, category, experience level, job type, and NPR salary range
• Save your seeker profile and upload your PDF or photo CV once for fast 1-tap applications
• Bookmark jobs, track application stages (Applied, Shortlisted, Interview, Hired) in real time, and withdraw anytime
• Sign in effortlessly with Google, Facebook, or Email & Password
• Switch seamlessly between English and Nepali (नेपाली) with adjustable display text size (A- / A / A+)
• Direct WhatsApp & phone support from our Kalanki, Kathmandu office plus optional practical training & interview preparation
• Privacy-first: your phone number and email are never exposed publicly on job listings

FOR EMPLOYERS & BUSINESSES:
• Post unlimited job vacancies completely free in under 60 seconds from Employer Studio
• Manage open/closed vacancies and update candidate stages in real time
• Choose free Kalanki agency screening support or optional direct candidate contact unlock via eSewa, Khalti, or QR

SAFE, CLEAN & TRANSPARENT:
• Zero third-party ads or ad trackers
• Encrypted HTTPS/TLS data transit everywhere
• Full in-app Privacy Policy and Account & Data Deletion support

Contact & Office:
JobSewa — In front of Napi Karyalaya, Kalanki, Kathmandu, Nepal
Website: https://www.jobsewa.org
Email: jobsewa1@gmail.com
Phone / WhatsApp: +977 9851331644
```

### Release Notes (`en-US`, v1.0.0 / `versionCode: 2`)
```text
Initial Google Play release of JobSewa (v1.0.0):
• Browse & filter verified full-time, part-time, and remote jobs across Nepal
• Sign in easily with Google, Facebook, or Email & Password
• Save your seeker profile & CV once for fast 1-tap job applications
• Post & manage employer job vacancies for free in Employer Studio
• Full English & Nepali (EN/NE) language toggle + adjustable text size (A- / A / A+)
• Real-time push notifications and direct Kalanki office support
```

---

## 4. App Content Declarations (`Monitor and improve → Policy and programs → App content`)
- **Privacy Policy URL**: `https://www.jobsewa.org/privacy-policy`
- **App Access**: **`All functionality is available without special access`** *(simplest — zero extra emails or passwords needed!)*
- **Ads**: **`No, my app does not contain ads`**
- **Content Rating (IARC)**:
  - Email address: `jobsewa1@gmail.com`
  - Category: `All Other App Types` (`Utility, Productivity, Communication, or Other`)
  - Violence / Sexuality / Language / Controlled Substances / Gambling: `No`
  - Users interact / User-generated content: `Yes`
  - Shares user personal info with third parties: `No`
- **Target Audience and Content**: **`13–15`, `16–17`, and `18 and over`** (13+ — lets teenagers & adults worldwide browse jobs and share with parents/siblings without triggering Google's Under-13 Families/Kids Policy; *"Could store listing unintentionally appeal to children?"* → **`No`**)
- **Countries / Regions**: **All 177+ countries/regions worldwide** (zero country restrictions!)
- **News Apps**: `No`
- **COVID-19 Contact Tracing / Status**: `No`
- **Government Apps**: `No`
- **Financial Features**: `My app doesn't provide any financial features`
- **Health Apps**: `My app does not have any health features`
- **Advertising ID**: `No`

---

## 5. Data Safety Form (`App content → Data safety`)
- **Does your app collect or share required user data types?** → **Yes**
- **Is all collected user data encrypted in transit?** → **Yes**
- **Do you provide a way for users to request account & data deletion?** → **Yes**
  - **Delete account URL**: `https://www.jobsewa.org/data-deletion-policy`
- **Collected Data Types** *(Shared = NO, Ephemeral = NO, Purpose = App functionality & Account management)*:
  - **Personal info**: `Name` (Required), `Email address` (Required), `User IDs` (Required), `Phone number` (Optional)
  - **Files and docs**: `Files and docs` — optional uploaded CV/resume PDFs (Optional)
  - **Financial info**: `Purchase history` — optional employer service fee records (Optional)
  - **Device or other IDs**: `Device or other IDs` — optional push notification token (Optional)

---

## 6. How to Make Your 12 Closed Testers Succeed Starting Today (14-Day Clock)

Because `6338231871951204787` is a Personal Play Console account, Google requires **at least 12 real testers** opted into **Closed testing** for **14 continuous days** before unlocking Public **Production**.

### Step-by-Step Setup Today (Free Google Group + Your First 5 Gmails)

#### A. Your Live Free Google Group (DONE! ✅)
- **Group name**: `JobSewa Android Testers`
- **Group email**: `ashokabrother@googlegroups.com`
- **Join URL**: `https://groups.google.com/g/ashokabrother`
- **Members already added (all 5 test Gmails)**: `ashokabrother@gmail.com` (owner), `anjupaudelneupane@gmail.com`, `facebookdevelopera@gmail.com`, `jobsewa1@gmail.com`, `livefishnepal@gmail.com`

#### B. Test on Your Own Phone in 5 Minutes Today (`Internal testing` — NO Google Review Wait!)
1. Open **Internal testing**: https://play.google.com/console/u/0/developers/6338231871951204787/app/4972623828435976833/tracks/internal-testing
2. Click **Testers** tab → **Create email list** (`My First 5 Testers`) → paste:
   `anjupaudelneupane@gmail.com, ashokabrother@gmail.com, facebookdevelopera@gmail.com, jobsewa1@gmail.com, livefishnepal@gmail.com`
   → check the list box → **Save changes**.
3. Click **Releases** tab → **Create new release** → upload **`jobsewa-org.jobsewa.app-v1.0.0-vc2.aab`** → paste Release Notes → **Next → Save and publish**.
4. Return to **Internal testing → Testers → How testers join your test → Copy link** — open that link on your phone using any of those 5 Gmails to install **JobSewa** from Google Play in ~5 minutes!

#### C. Start Your 12-Tester / 14-Day Clock Today (`Closed testing` with Google Group!)
1. Open **Closed testing**: https://play.google.com/console/u/0/developers/6338231871951204787/app/4972623828435976833/tracks/closed-testing → click **Manage track**.
2. **Countries/regions** → select **All countries/regions (177+)** → **Save**.
3. **Testers** tab → select **`Google Groups`** → enter **`ashokabrother@googlegroups.com`** → **Save changes**.
4. **Releases** tab → **Create new release** → **Add from library** → pick `1.0.0 (2)` (`jobsewa-org.jobsewa.app-v1.0.0-vc2.aab`) → **Next → Save → Go to Publishing overview → Send changes for review**.
5. Once Google approves Closed Testing (1–3 days), **anyone** who visits `https://www.jobsewa.org` and clicks **"Download Android Mobile App"** gets the clean 2-step modal:
   - **Step 1**: Join `https://groups.google.com/g/ashokabrother`
   - **Step 2**: Install via `https://play.google.com/apps/testing/org.jobsewa.app`
6. On Day 14 after Production is approved, add `NEXT_PUBLIC_JOBSEWA_PLAY_LAUNCH_MODE=production` in Vercel so `jobsewa.org` opens `https://play.google.com/store/apps/details?id=org.jobsewa.app` directly in 1 tap!

### Ready-to-Forward WhatsApp Invite Message (English + Nepali)
```text
Namaste! 🙏 I just launched my new Nepal job portal mobile app **JobSewa** on Google Play!

Can you please help me test it for 14 days so Google Play unlocks public launch? It takes only 30 seconds:

1️⃣ Join our free testers group (1 click): https://groups.google.com/g/ashokabrother
2️⃣ Then open Google Play & tap "Become a tester" → "Download": https://play.google.com/apps/testing/org.jobsewa.app
3️⃣ Open **JobSewa** once to browse a few jobs, and please **keep it installed for 14 days**!

नेपालीमा:
नमस्ते! 🙏 मेरो नयाँ जागिर खोज्ने मोबाइल एप **JobSewa** गुगल प्लेमा आउन लागेको छ। कृपया पहिले माथिको १ नम्बरको गुगल ग्रुप जोइन गर्नुहोला, अनि २ नम्बरको लिङ्क खोलेर "Become a tester" थिची एप इन्स्टल गरेर १४ दिनसम्म राखिदिनुहोला। हजुरको सहयोगको लागि धेरै-धेरै धन्यवाद! 🙏
```

### 4 Golden Rules So Google Approves Production on Day 14 (Zero Rejection)
1. **Recruit 15–20 real people** (not 12 bare minimum) — if even 1 tester uninstalls on Day 10 and drops you to 11, Google resets the clock.
2. **Every tester should open the app 2–3 times over the 14 days** (browse jobs, try search/EN-NE toggle, or test login).
3. **Collect 2–3 short feedback notes from testers** (e.g., via WhatsApp or `jobsewa1@gmail.com`) and ship 1 small update (`versionCode: 3`) around Day 7–10 if anything needs polish — Google explicitly asks *"What feedback did you receive from testers and what changes did you make?"* on the Day 14 Production application!
4. **Never use paid "fake tester" bots** — Google detects emulator/bot farms and rejects Production access. Real friends, family, students, and Kalanki job seekers pass 100%!
