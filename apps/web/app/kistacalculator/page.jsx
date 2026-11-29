import LoanCalculator from "./LoanCalculator";

export const metadata = {
  title: "सजिलैसंग घर गाडीको किस्ता पत्ता लगाउनुहोस — onlinehome.com.np",
  description:
    "Calculate your monthly home loan EMI instantly. Find out how much you can afford for your dream home or car in Nepal.",
  twitter: {
    card: "summary_large_image",
    site: "@room_and_home",
    creator: "@room_and_home",
    title: "सजिलैसंग घर गाडीको किस्ता पत्ता लगाउनुहोस-By onlinehome.com.np",
    description:
      "Calculate your monthly home loan EMI instantly. Find out how much you can afford for your dream home or car.",
    images: ["https://www.onlinehome.com.np/masikKista.png"],
  },
};

export default function Page() {
  return <LoanCalculator />;
}
