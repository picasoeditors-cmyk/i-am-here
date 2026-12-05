import { Absence, Ask, Gathering, LivingHeader, Limbic, Prologue, Return } from "@/components/landing/living";

export default function LandingPage() {
  return (
    <>
      <LivingHeader />
      <main className="overflow-x-clip">
        <Prologue />
        <Absence />
        <Gathering />
        <Limbic />
        <Ask />
        <Return />
      </main>
    </>
  );
}
