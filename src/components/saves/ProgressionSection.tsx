import NumberField from "@/components/saves/NumberField";
import FormGroupCard from "./FormGroupCard";

export default function ProgressionSection() {
  return (
    <div className="space-y-8">
      <FormGroupCard title="Money">
        <NumberField
          label="Spending Cash"
          path={["MoneyManager", "total"]}
          max={Number.MAX_VALUE}
        />
        <NumberField
          label="Offshore Cash"
          path={["MoneyManager", "offshore"]}
          max={Number.MAX_VALUE}
        />
        <NumberField
          label="Continental Coins"
          path={["CustomSafehouseManager", "total"]}
          max={Number.MAX_VALUE}
        />
      </FormGroupCard>

      <FormGroupCard title="XP">
        <NumberField
          label="Level"
          path={["ExperienceManager", "level"]}
          max={100}
        />
        <NumberField
          label="Infamy"
          path={["ExperienceManager", "rank"]}
          max={500}
        />
        <NumberField
          label="Infafmy Pool"
          path={["ExperienceManager", "prestige_xp_gained"]}
          max={30_000_000}
        />
      </FormGroupCard>
    </div>
  );
}
