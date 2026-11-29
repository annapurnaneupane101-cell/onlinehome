import type { HeroSearchSuggestion } from "@/actions/jobs";
import { HeroInteractive } from "@/components/jobsewa/home/hero-interactive";

interface HeroSectionProps {
  searchSuggestions: HeroSearchSuggestion[];
}

export function HeroSection({ searchSuggestions }: HeroSectionProps) {
  return <HeroInteractive searchSuggestions={searchSuggestions} />;
}
