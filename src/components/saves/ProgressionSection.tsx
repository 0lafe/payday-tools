import NumberField from "@/components/saves/NumberField";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ProgressionSection() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Progression</h1>
        </CardTitle>
        <CardDescription>Money, level and unlocks</CardDescription>
      </CardHeader>
      <CardContent>
        <NumberField
          label="Spending cash"
          path={["MoneyManager", "total"]}
          max={Number.MAX_VALUE}
        />
      </CardContent>
    </Card>
  );
}
