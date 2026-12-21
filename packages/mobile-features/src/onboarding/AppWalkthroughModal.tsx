import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Dictionary, Locale } from "@onlinehome/i18n";
import { Button, useTheme } from "@onlinehome/mobile-ui";

interface WalkthroughStep {
  icon: keyof typeof Ionicons.glyphMap;
  accentBg: string;
  accentColor: string;
  badgeEn: string;
  badgeNe: string;
  titleEn: string;
  titleNe: string;
  descEn: string;
  descNe: string;
  tipEn: string;
  tipNe: string;
}

const JOBSEWA_STEPS: WalkthroughStep[] = [
  {
    icon: "search",
    accentBg: "#dbeafe",
    accentColor: "#1d4ed8",
    badgeEn: "DISCOVER JOBS",
    badgeNe: "जागिर खोज्नुहोस्",
    titleEn: "Find Verified Jobs Across Nepal",
    titleNe: "नेपालभरका भरपर्दा जागिर खोज्नुहोस्",
    descEn:
      "Browse full-time, part-time, contract, and remote vacancies across Kathmandu, Lalitpur, Pokhara, Chitwan & all Nepal with transparent NPR salaries.",
    descNe:
      "काठमाडौं, ललितपुर, पोखरा, चितवन र नेपालभरका फुल-टाइम, पार्ट-टाइम र रिमोट जागिरहरू स्पष्ट तलब सहित हेर्नुहोस्।",
    tipEn: "Tip: Use the top search box and work-type filters to narrow jobs in seconds.",
    tipNe: "सुझाव: माथिको खोज बक्स र फिल्टर प्रयोग गरी सेकेन्डमै सही जागिर भेट्नुहोस्।",
  },
  {
    icon: "flash",
    accentBg: "#dcfce7",
    accentColor: "#15803d",
    badgeEn: "FREE 1-TAP APPLY",
    badgeNe: "निःशुल्क आवेदन",
    titleEn: "Apply Free or Submit Quick Enquiry",
    titleNe: "निःशुल्क आवेदन वा छिटो सोधपुछ पठाउनुहोस्",
    descEn:
      "Tap any job to apply directly with your saved profile, or submit your phone number and job need for free personalized matching from our Kalanki office.",
    descNe:
      "कुनै पनि जागिरमा सिधै निःशुल्क आवेदन दिनुहोस्, वा आफ्नो फोन नम्बर र चाहेको काम लेखेर कलंकी अफिसबाट व्यक्तिगत सहायता पाउनुहोस्।",
    tipEn: "Tip: Track all your Saved & Applied jobs anytime in the My Applications tab.",
    tipNe: "सुझाव: सेभ र आवेदन गरिएका सबै जागिरहरू 'मेरा आवेदन' ट्याबमा हेर्नुहोस्।",
  },
  {
    icon: "briefcase",
    accentBg: "#fef3c7",
    accentColor: "#b45309",
    badgeEn: "FOR EMPLOYERS",
    badgeNe: "रोजगारदाताको लागि",
    titleEn: "Post Unlimited Job Vacancies Free",
    titleNe: "निःशुल्क असीमित जागिर पोस्ट गर्नुहोस्",
    descEn:
      "Hiring staff for your shop, office, hotel, or company? Open the Post Job tab to publish vacancies in under 60 seconds and review applicants.",
    descNe:
      "पसल, अफिस, होटेल वा कम्पनीको लागि कर्मचारी चाहियो? 'Post Job' ट्याबबाट ६० सेकेन्डमै निःशुल्क विज्ञापन पोस्ट गर्नुहोस्।",
    tipEn: "Tip: Switch easily between English and नेपाली or resize text (A- / A / A+) anytime.",
    tipNe: "सुझाव: जुनसुकै बेला English / नेपाली भाषा वा अक्षरको आकार बदल्न सक्नुहुन्छ।",
  },
  {
    icon: "chatbubbles",
    accentBg: "#e0f2fe",
    accentColor: "#0369a1",
    badgeEn: "DIRECT HELP",
    badgeNe: "प्रत्यक्ष सहायता",
    titleEn: "Kalanki Support & Always-On Guide",
    titleNe: "कलंकी सपोर्ट र सधैँ उपलब्ध गाइड",
    descEn:
      "Need interview help or urgent hiring support? Tap the green WhatsApp button or visit the Account tab anytime for FAQs, feedback, and direct calls.",
    descNe:
      "अन्तर्वार्ता वा छिटो कर्मचारी चाहिएको छ? हरियो WhatsApp बटन वा Account ट्याबबाट सिधै कलंकी अफिस (9851331644) मा सम्पर्क गर्नुहोस्।",
    tipEn: "You can replay this guide anytime from Account -> Help & Quick Guide.",
    tipNe: "यो गाइड जुनसुकै बेला Account -> सहायता र प्रश्नोत्तर बाट फेरि हेर्न सक्नुहुन्छ।",
  },
];

const ONLINEHOME_STEPS: WalkthroughStep[] = [
  {
    icon: "home",
    accentBg: "#d1fae5",
    accentColor: "#047857",
    badgeEn: "ROOMS & HOMES",
    badgeNe: "कोठा र घरजग्गा",
    titleEn: "Verified Rooms, Flats, Houses & Land",
    titleNe: "भरपर्दा कोठा, फ्ल्याट, घर र जग्गा",
    descEn:
      "Search rental rooms, family flats, houses, shutters, and land across Kathmandu Valley & Nepal with clear NPR pricing and nearby distances.",
    descNe:
      "काठमाडौं उपत्यका र नेपालभरका भाडाका कोठा, फ्ल्याट, घर, सटर र जग्गा स्पष्ट मूल्य र दूरी सहित खोज्नुहोस्।",
    tipEn: "Tip: Owners can post listings completely free with + Post Free.",
    tipNe: "सुझाव: घरधनीहरूले '+ Post Free' बाट निःशुल्क विज्ञापन राख्न सक्नुहुन्छ।",
  },
  {
    icon: "construct",
    accentBg: "#cffafe",
    accentColor: "#0e7490",
    badgeEn: "MISTRI SEWA",
    badgeNe: "मिस्त्री सेवा",
    titleEn: "Book Verified Home Repair Technicians",
    titleNe: "दक्ष मिस्त्री र घर मर्मत प्राविधिक बुक गर्नुहोस्",
    descEn:
      "Need a plumber, electrician, AC repair, painter, or carpenter? Submit a free Mistri Sewa booking and our Kalanki team dispatches verified technicians.",
    descNe:
      "प्लम्बर, इलेक्ट्रिसियन, AC मर्मत, पेन्टर वा सिकर्मी चाहियो? मिस्त्री सेवामा निःशुल्क अनुरोध पठाउनुहोस्।",
    tipEn: "Tip: Use 1-tap GPS to auto-fill your exact street/tole address.",
    tipNe: "सुझाव: १-ट्याप GPS बाट आफ्नो सही ठेगाना स्वतः भर्नुहोस्।",
  },
  {
    icon: "location",
    accentBg: "#fef3c7",
    accentColor: "#b45309",
    badgeEn: "EXACT AREA",
    badgeNe: "तपाईंको क्षेत्र",
    titleEn: "Nearby Distances & Area Picker",
    titleNe: "नजिकका प्रोपर्टी र क्षेत्र छनोट",
    descEn:
      "Set your area via optional foreground GPS or choose from popular Nepal locations to see nearby rooms and auto-fill technician visits.",
    descNe:
      "ऐच्छिक GPS वा नेपालका प्रमुख क्षेत्र छानेर नजिकका कोठा र मिस्त्री सेवा सजिलै पाउनुहोस्।",
    tipEn: "Privacy first: location is never tracked in the background.",
    tipNe: "गोपनीयता सुरक्षित: ब्याकग्राउन्डमा कहिल्यै लोकेसन ट्र्याक गरिँदैन।",
  },
  {
    icon: "headset",
    accentBg: "#ede9fe",
    accentColor: "#6d28d9",
    badgeEn: "ZERO ADS · DIRECT HELP",
    badgeNe: "प्रत्यक्ष सहयोग",
    titleEn: "Browse Free & Reach Kalanki Office Anytime",
    titleNe: "निःशुल्क ब्राउज र कलंकी अफिस सहयोग",
    descEn:
      "Browse freely as a guest with zero ads, sign in in 1 tap with Google or Email, and call or WhatsApp 9851331644 whenever you need help.",
    descNe:
      "विज्ञापनरहित निःशुल्क ब्राउज गर्नुहोस्, १-ट्यापमा लगइन गर्नुहोस् र आवश्यक पर्दा ९८५१३३१६४४ मा सम्पर्क गर्नुहोस्।",
    tipEn: "Replay this guide anytime from Account -> Interactive App Guide.",
    tipNe: "यो गाइड जुनसुकै बेला Account बाट फेरि हेर्न सक्नुहुन्छ।",
  },
];

const MISTRISEWA_STEPS: WalkthroughStep[] = [
  {
    icon: "construct",
    accentBg: "#ffedd5",
    accentColor: "#c2410c",
    badgeEn: "Welcome to Mistri Sewa",
    badgeNe: "मिस्त्री सेवामा स्वागत छ",
    titleEn: "Home Repairs Across Nepal in Minutes",
    titleNe: "नेपालभरि घर मर्मतका लागि तुरुन्त मिस्त्री बोलाउनुहोस्",
    descEn:
      "Broken pipe, short circuit, fridge/AC issue, painting, or emergency repair? Tap what broke and alert nearby online Mistris.",
    descNe:
      "पाइप फुट्यो, बिजुली गयो, फ्रिज/एसी बिग्रियो वा पेन्टिङ चाहियो? एक ट्यापमै नजिकका अनलाइन मिस्त्री बोलाउनुहोस्।",
    tipEn: "Switch Nepali / English anytime from the top header.",
    tipNe: "माथि हेडरबाट जुनसुकै बेला नेपाली / English भाषा बदल्न मिल्छ।",
  },
  {
    icon: "map",
    accentBg: "#dbeafe",
    accentColor: "#1d4ed8",
    badgeEn: "Live Free Map & Privacy",
    badgeNe: "निःशुल्क नक्सा र गोपनीयता",
    titleEn: "Compare Mistri ETAs & Confirm 1 Mistri",
    titleNe: "मिस्त्रीको समय र अफर हेरेर १ मिस्त्री छान्नुहोस्",
    descEn:
      "Nearby online Mistris send their arrival time and estimate. Your exact house pin & phone unlock ONLY for the Mistri you confirm.",
    descNe:
      "नजिकका मिस्त्रीहरूले कति मिनेटमा पुग्ने र अनुमान पठाउँछन्। तपाईंले पक्का गरेको मिस्त्रीलाई मात्र सही लोकेसन र फोन खुल्छ।",
    tipEn: "If nobody replies in 3 minutes, Kalanki Office steps in automatically.",
    tipNe: "३ मिनेटसम्म जवाफ नआए कलंकी अफिसले तुरुन्त मिस्त्री पठाउँछ।",
  },
  {
    icon: "hammer",
    accentBg: "#fef3c7",
    accentColor: "#b45309",
    badgeEn: "For Technicians (Mistri Mode)",
    badgeNe: "मिस्त्री दाजुभाइका लागि (मिस्त्री मोड)",
    titleEn: "Switch to Mistri Mode & Go Online",
    titleNe: "मिस्त्री मोडमा जानुहोस् र नजिकको काम लिनुहोस्",
    descEn:
      "Plumber, electrician, painter, carpenter, or appliance technician? Register in 2 minutes, get approved by Kalanki Office, flip Online, and accept nearby jobs!",
    descNe:
      "प्लम्बर, इलेक्ट्रिसियन, पेन्टर, सिकर्मी वा फ्रिज/एसी मिस्त्री हुनुहुन्छ? २ मिनेटमा दर्ता भई अनलाइन गएर नजिकका काम लिनुहोस्।",
    tipEn: "1-tap Google Maps navigation takes you straight to the customer's door.",
    tipNe: "१ ट्यापमै Google Maps ले ग्राहकको घरसम्म बाटो देखाउँछ।",
  },
  {
    icon: "shield-checkmark",
    accentBg: "#dcfce7",
    accentColor: "#15803d",
    badgeEn: "Trusted Nepal Support",
    badgeNe: "विश्वसनीय कलंकी अफिस सहयोग",
    titleEn: "Rate Every Repair & Call 9851331644 Anytime",
    titleNe: "काम सकिएपछि स्टार दिनुहोस् र चाहिएमा ९८५१३३१६४४ मा कल गर्नुहोस्",
    descEn:
      "Track live arrival status, rate your Mistri after completion, and contact our Kalanki support desk anytime.",
    descNe:
      "मिस्त्री आउँदै गरेको लाइभ अवस्था हेर्नुहोस्, काम सकिएपछि रेटिङ दिनुहोस् र जुनसुकै बेला कलंकी अफिसमा सम्पर्क गर्नुहोस्।",
    tipEn: "Replay this guide anytime from Account -> App Guide.",
    tipNe: "यो गाइड जुनसुकै बेला खाता (Account) बाट फेरि हेर्न सक्नुहुन्छ।",
  },
];

export function AppWalkthroughModal({
  visible,
  appId,
  locale,
  dict,
  onClose,
}: {
  visible: boolean;
  appId: "onlinehome_mobile" | "jobsewa_mobile" | "mistrisewa_mobile";
  locale: Locale;
  dict: Dictionary;
  onClose: () => void;
}) {
  const { colors, fs, lh, ico } = useTheme();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (visible) setIndex(0);
  }, [visible]);

  const steps =
    appId === "mistrisewa_mobile"
      ? MISTRISEWA_STEPS
      : appId === "jobsewa_mobile"
        ? JOBSEWA_STEPS
        : ONLINEHOME_STEPS;
  const current = steps[index] ?? steps[0];
  const isLast = index === steps.length - 1;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {/* Top Bar */}
          <View style={styles.topRow}>
            <Text style={{ color: colors.textMuted, fontSize: fs(12.5), fontWeight: "800" }}>
              {dict.onboarding.stepOf} {index + 1} / {steps.length}
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => [styles.skipBtn, pressed && { opacity: 0.7 }]}
            >
              <Text style={{ color: colors.textMuted, fontSize: fs(13.5), fontWeight: "800" }}>
                {dict.onboarding.skip}
              </Text>
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            <View style={[styles.iconHalo, { backgroundColor: current.accentBg }]}>
              <Ionicons name={current.icon} size={ico(42)} color={current.accentColor} />
            </View>

            <View style={[styles.badge, { backgroundColor: current.accentBg }]}>
              <Text style={{ color: current.accentColor, fontSize: fs(11.5), fontWeight: "900", letterSpacing: 0.8 }}>
                {locale === "ne" ? current.badgeNe : current.badgeEn}
              </Text>
            </View>

            <Text
              style={[
                styles.title,
                { color: colors.text, fontSize: fs(21), lineHeight: lh(21, 1.25) },
              ]}
            >
              {locale === "ne" ? current.titleNe : current.titleEn}
            </Text>

            <Text
              style={[
                styles.desc,
                { color: colors.textMuted, fontSize: fs(14.5), lineHeight: lh(14.5, 1.48) },
              ]}
            >
              {locale === "ne" ? current.descNe : current.descEn}
            </Text>

            <View
              style={[
                styles.tipBox,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <Ionicons name="bulb-outline" size={ico(18)} color={colors.primary} />
              <Text
                style={{
                  flex: 1,
                  color: colors.text,
                  fontSize: fs(13),
                  lineHeight: lh(13, 1.4),
                  fontWeight: "600",
                }}
              >
                {locale === "ne" ? current.tipNe : current.tipEn}
              </Text>
            </View>
          </ScrollView>

          {/* Progress Dots */}
          <View style={styles.dotsRow}>
            {steps.map((_, i) => (
              <Pressable
                key={i}
                onPress={() => setIndex(i)}
                hitSlop={8}
                style={[
                  styles.dot,
                  {
                    width: i === index ? 26 : 8,
                    backgroundColor: i === index ? colors.primary : colors.border,
                  },
                ]}
              />
            ))}
          </View>

          {/* Navigation Buttons */}
          <View style={styles.footerRow}>
            {index > 0 ? (
              <Button
                title={dict.onboarding.back}
                variant="outline"
                size="md"
                onPress={() => setIndex((prev) => Math.max(0, prev - 1))}
                style={{ flex: 1 }}
              />
            ) : null}
            <Button
              title={isLast ? dict.onboarding.getStarted : dict.onboarding.next}
              icon={isLast ? "checkmark-circle-outline" : "arrow-forward"}
              size="md"
              onPress={() => {
                if (isLast) {
                  onClose();
                } else {
                  setIndex((prev) => Math.min(steps.length - 1, prev + 1));
                }
              }}
              style={{ flex: index > 0 ? 1.4 : 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.68)",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  sheet: {
    borderRadius: 26,
    borderWidth: 1,
    padding: 20,
    maxHeight: "86%",
    shadowColor: "#000",
    shadowOpacity: 0.24,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 16,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  skipBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  body: {
    alignItems: "center",
    paddingVertical: 8,
  },
  iconHalo: {
    width: 84,
    height: 84,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 10,
  },
  title: {
    fontWeight: "900",
    textAlign: "center",
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  desc: {
    textAlign: "center",
    marginBottom: 16,
  },
  tipBox: {
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 14,
    marginBottom: 16,
  },
  dot: {
    height: 8,
    borderRadius: 999,
  },
  footerRow: {
    flexDirection: "row",
    gap: 10,
  },
});
