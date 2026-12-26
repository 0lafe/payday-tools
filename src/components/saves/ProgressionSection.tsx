import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { SaveFile } from "@/lib/save";

export default function ProgressionSection({ save }: { save: SaveFile }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Progression</h1>
        </CardTitle>
        <CardDescription>Money, level and unlocks</CardDescription>
      </CardHeader>
      <CardContent className="text-muted-foreground">
        Nothing to edit here yet.
      </CardContent>
    </Card>
  );
}
