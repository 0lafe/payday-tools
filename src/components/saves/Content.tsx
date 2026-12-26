import ProgressionSection from "@/components/saves/ProgressionSection";
import type { SaveFile } from "@/lib/save";

type ContentProps = {
  section: string;
  save: SaveFile;
};

export default function Content({ section, save }: ContentProps) {
  return (
    <main className="min-w-0 flex-1 p-6">
      <div className="mx-auto max-w-3xl">
        {section === "progression" && <ProgressionSection save={save} />}
      </div>
    </main>
  );
}
