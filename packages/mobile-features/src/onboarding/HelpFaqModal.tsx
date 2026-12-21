import React, { useState } from "react";
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Dictionary, Locale } from "@onlinehome/i18n";
import { buildPlatformWhatsAppUrl, PLATFORM_SUPPORT_CONFIG } from "@onlinehome/schemas";
import { Button, useTheme } from "@onlinehome/mobile-ui";

interface FaqItem {
  qEn: string;
  qNe: string;
  aEn: string;
  aNe: string;
}

const JOBSEWA_FAQS: FaqItem[] = [
  {
    qEn: "Is applying for jobs on Job Sewa free?",
    qNe: "Job Sewa मा जागिरको लागि आवेदन दिन निःशुल्क छ?",
    aEn: "Yes! Browsing vacancies, saving jobs, submitting a free job enquiry, and applying for jobs are 100% free.",
    aNe: "हो! जागिर खोज्न, सेभ गर्न, निःशुल्क सोधपुछ पठाउन र आवेदन दिन १००% निःशुल्क छ।",
  },
  {
    qEn: "Do I need a PDF CV to apply?",
    qNe: "आवेदन दिन PDF CV अनिवार्य छ?",
    aEn: "No. You can apply with your basic profile details or send a quick enquiry with your phone number and job need — our Kalanki team helps match you directly.",
    aNe: "छैन। साधारण विवरण वा आफ्नो फोन नम्बर र चाहेको काम लेखेर सिधै आवेदन दिन सक्नुहुन्छ।",
  },
  {
    qEn: "How can employers post a job vacancy?",
    qNe: "रोजगारदाताले कसरी जागिर पोस्ट गर्न सक्छन्?",
    aEn: "Tap the 'Post Job' tab at the bottom, sign in with Google or Email, and publish unlimited job vacancies completely free.",
    aNe: "तल रहेको 'Post Job' ट्याबमा ट्याप गरी Google वा Email बाट लगइन गरेर निःशुल्क विज्ञापन पोस्ट गर्न सकिन्छ।",
  },
  {
    qEn: "How do I change language, text size, or exit confirmation?",
    qNe: "भाषा, अक्षरको आकार वा एप बन्द गर्ने सेटिङ कसरी बदल्ने?",
    aEn: "Use the top header buttons for instant EN / नेपाली switching and text sizing (A- / A / A+), or open the Account tab to toggle Back-button exit confirmation.",
    aNe: "माथिको हेडरबाट भाषा र अक्षरको आकार तुरुन्त बदल्न सकिन्छ, र Account ट्याबबाट Back बटन सेटिङ मिलाउन सकिन्छ।",
  },
  {
    qEn: "How is my phone number and privacy protected?",
    qNe: "मेरो फोन नम्बर र गोपनीयता कसरी सुरक्षित रहन्छ?",
    aEn: "Your personal contact details are never exposed publicly on job listings. All data is encrypted over HTTPS and you can request deletion anytime in Account.",
    aNe: "तपाईंको फोन र इमेल सार्वजनिक रूपमा देखाइँदैन। सबै डाटा सुरक्षित छ र जुनसुकै बेला हटाउन अनुरोध गर्न सकिन्छ।",
  },
];

const ONLINEHOME_FAQS: FaqItem[] = [
  {
    qEn: "Can property owners list rooms, flats, or houses for free?",
    qNe: "घरधनीले कोठा, फ्ल्याट वा घर निःशुल्क पोस्ट गर्न सक्छन्?",
    aEn: "Yes! Tap '+ Post Free' to publish your room, flat, house, shutter, or land listing directly.",
    aNe: "हो! '+ Post Free' बाट आफ्नो कोठा, फ्ल्याट, घर, सटर वा जग्गा निःशुल्क पोस्ट गर्न सकिन्छ।",
  },
  {
    qEn: "How does Mistri Sewa home maintenance work?",
    qNe: "मिस्त्री सेवा (Mistri Sewa) कसरी काम गर्छ?",
    aEn: "Open the Mistri Sewa tab, choose Plumbing, Electrical, AC, Painting, or Carpentry, confirm your address, and submit free. Our Kalanki team calls and dispatches a verified technician.",
    aNe: "मिस्त्री सेवा ट्याबमा सेवा छानेर ठेगाना सहित निःशुल्क अनुरोध पठाउनुहोस्। हाम्रो कलंकी टिमले फोन गरेर दक्ष प्राविधिक पठाउँछ।",
  },
  {
    qEn: "Why does the app ask for my location?",
    qNe: "एपले लोकेसन किन माग्छ?",
    aEn: "Optional foreground location shows accurate distances to nearby properties and auto-fills your Mistri Sewa service address. You can also pick any Nepal city manually or skip anytime.",
    aNe: "ऐच्छिक लोकेसनले नजिकका प्रोपर्टीको दूरी देखाउँछ र मिस्त्री सेवाको ठेगाना स्वतः भर्छ। तपाईं क्षेत्र आफैँ छान्न वा छोड्न सक्नुहुन्छ।",
  },
  {
    qEn: "How do I contact the Kalanki support office directly?",
    qNe: "कलंकी सपोर्ट अफिसमा कसरी सम्पर्क गर्ने?",
    aEn: "Tap the floating WhatsApp button on any screen or call +977 9851331644 (In front of Napi Karyalaya, Kalanki, Kathmandu).",
    aNe: "जुनसुकै स्क्रिनको WhatsApp बटन थिच्नुहोस् वा +977 9851331644 मा सिधै फोन गर्नुहोस्।",
  },
];

const MISTRISEWA_FAQS: FaqItem[] = [
  {
    qEn: "How do I call a nearby Mistri when something breaks at home?",
    qNe: "घरमा केही बिग्रिँदा नजिकको मिस्त्री कसरी बोलाउने?",
    aEn: "Tap the repair category (Plumber, Electrician, Fridge/AC, Painter, or Emergency SOS), describe the issue, pin your house on the free map, and tap Request Mistri. Nearby online Mistris send their ETA & estimate, and you confirm the one you like!",
    aNe: "प्लम्बर, इलेक्ट्रिसियन, फ्रिज/एसी, पेन्टर वा आकस्मिक मर्मत छान्नुहोस्, समस्या लेख्नुहोस्, नक्सामा घर पिन गर्नुहोस् र अनुरोध पठाउनुहोस्। नजिकका मिस्त्रीले समय र अनुमान पठाएपछि मन परेको मिस्त्री पुष्टि गर्नुहोस्!",
  },
  {
    qEn: "How do I join as a Mistri and receive nearby repair jobs?",
    qNe: "मिस्त्रीको रूपमा दर्ता भई काम कसरी लिने?",
    aEn: "Tap 'Mistri Mode' at the bottom tab, enter your name, phone number, and tap the trades you know (takes 2 minutes — no ID upload needed now). Once Kalanki Office approves your profile, flip 'Go Online' to receive live nearby repair jobs!",
    aNe: "तलको 'मिस्त्री मोड' ट्याप गर्नुहोस्, आफ्नो नाम, मोबाइल नम्बर र आफूले जान्ने काम छान्नुहोस् (२ मिनेटमै सकिन्छ)। कलंकी अफिसले स्वीकृत गर्नेबित्तिकै 'अनलाइन जानुहोस्' ट्याप गरी नजिकका काम लिन सुरु गर्नुहोस्!",
  },
  {
    qEn: "Is my exact home address kept private?",
    qNe: "मेरो घरको सही ठेगाना गोप्य रहन्छ?",
    aEn: "Yes! While broadcasting to nearby Mistris, only your approximate neighborhood (~150m offset) is visible. Your exact GPS pin and phone number unlock ONLY for the single Mistri you confirm.",
    aNe: "हो! सुरुमा नजिकका मिस्त्रीहरूलाई करिब १५० मिटर अनुमानित क्षेत्र मात्र देखिन्छ। तपाईंले पुष्टि गर्नुभएको मिस्त्रीलाई मात्र सही लोकेसन र फोन नम्बर खुल्छ।",
  },
  {
    qEn: "What if no Mistri responds right away?",
    qNe: "कुनै मिस्त्रीले तुरुन्त जवाफ नदिए के हुन्छ?",
    aEn: "If no nearby Mistri replies within 3 minutes, our Kalanki Dispatch Desk (+977 9851331644) is automatically alerted and assigns a trusted Mistri for you.",
    aNe: "३ मिनेटभित्र जवाफ नआए हाम्रो कलंकी अफिस (+977 9851331644) लाई स्वतः सूचना जान्छ र अफिसबाटै विश्वसनीय मिस्त्री पठाइन्छ।",
  },
];

export function HelpFaqModal({
  visible,
  appId,
  locale,
  dict,
  onClose,
  onReplayWalkthrough,
}: {
  visible: boolean;
  appId: "onlinehome_mobile" | "jobsewa_mobile" | "mistrisewa_mobile";
  locale: Locale;
  dict: Dictionary;
  onClose: () => void;
  onReplayWalkthrough: () => void;
}) {
  const { colors, fs, lh, ico } = useTheme();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const items =
    appId === "mistrisewa_mobile"
      ? MISTRISEWA_FAQS
      : appId === "jobsewa_mobile"
        ? JOBSEWA_FAQS
        : ONLINEHOME_FAQS;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.header}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
              <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="help-buoy-outline" size={ico(22)} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: fs(18), fontWeight: "900" }}>
                  {dict.onboarding.helpFaqTitle}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: fs(12.5) }}>
                  {dict.onboarding.helpFaqSubtitle}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <Ionicons name="close" size={ico(22)} color={colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 14 }}>
            <Button
              title={dict.onboarding.replayWalkthrough}
              icon="play-circle-outline"
              variant="secondary"
              onPress={() => {
                onClose();
                setTimeout(onReplayWalkthrough, 220);
              }}
            />

            {items.map((item, idx) => {
              const expanded = openIdx === idx;
              return (
                <Pressable
                  key={idx}
                  onPress={() => setOpenIdx(expanded ? null : idx)}
                  style={[
                    styles.faqCard,
                    {
                      backgroundColor: colors.background,
                      borderColor: expanded ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <View style={styles.faqHeader}>
                    <Text
                      style={{
                        flex: 1,
                        color: colors.text,
                        fontSize: fs(14.5),
                        lineHeight: lh(14.5, 1.32),
                        fontWeight: "800",
                      }}
                    >
                      {locale === "ne" ? item.qNe : item.qEn}
                    </Text>
                    <Ionicons
                      name={expanded ? "chevron-up" : "chevron-down"}
                      size={ico(18)}
                      color={colors.primary}
                    />
                  </View>
                  {expanded ? (
                    <Text
                      style={{
                        color: colors.textMuted,
                        fontSize: fs(13.5),
                        lineHeight: lh(13.5, 1.45),
                        marginTop: 8,
                      }}
                    >
                      {locale === "ne" ? item.aNe : item.aEn}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}

            <View
              style={[
                styles.contactCard,
                { backgroundColor: colors.primarySoft, borderColor: colors.border },
              ]}
            >
              <Text style={{ color: colors.text, fontSize: fs(14.5), fontWeight: "900" }}>
                {locale === "ne" ? "थप सहायता चाहियो?" : "Still need help?"}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: fs(13), marginTop: 2 }}>
                {locale === "ne"
                  ? PLATFORM_SUPPORT_CONFIG.addressNe
                  : PLATFORM_SUPPORT_CONFIG.addressEn}
              </Text>
              <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
                <Button
                  title={dict.support.callNow}
                  icon="call-outline"
                  size="sm"
                  onPress={() => void Linking.openURL(`tel:${PLATFORM_SUPPORT_CONFIG.primaryPhone}`)}
                  style={{ flex: 1 }}
                />
                <Button
                  title="WhatsApp"
                  icon="logo-whatsapp"
                  variant="secondary"
                  size="sm"
                  onPress={() =>
                    void Linking.openURL(
                      buildPlatformWhatsAppUrl(
                        appId === "jobsewa_mobile"
                          ? "Namaste Job Sewa Team, I need help with the app."
                          : "Namaste Online Home Team, I need help with the app.",
                      ),
                    )
                  }
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.58)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 24,
    maxHeight: "86%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtn: {
    padding: 6,
  },
  faqCard: {
    borderWidth: 1,
    borderRadius: 15,
    padding: 13,
  },
  faqHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  contactCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginTop: 4,
  },
});
