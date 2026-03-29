import { HeroSection } from "@/app/components/hero-section";
import { ProjectsSection } from "@/app/components/projects-section";
import { FeaturesSection } from "@/app/components/features-section";
import { CTASection } from "@/app/components/cta-section";

export default function Home() {
  return (
    <>
      <HeroSection />
      <ProjectsSection />
      <FeaturesSection />
      <CTASection />
    </>
  );
}
