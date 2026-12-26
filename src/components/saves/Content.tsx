import ProgressionSection from "@/components/saves/ProgressionSection";

export default function Content({ section }: { section: string }) {
  return (
    <main className="min-w-0 flex-1 p-6">
      <div className="mx-auto max-w-3xl">
        {section === "progression" && <ProgressionSection />}
      </div>
    </main>
  );
}
