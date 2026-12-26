import ActivityCard from "./ActivityCard.jsx";
import RatingCard from "./RatingCard.jsx";
import DistributionCard from "./DistributionCard.jsx";

// Each number shows once. The columns follow the space this grid has, not the
// window, because the workspace menu beside it can be open or closed.
export default function ProfileStats({ view }) {
  return (
    <div className="@container">
      <div className="grid gap-6 @2xl:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]">
        <DistributionCard distribution={view.distribution} total={view.questions} />
        <RatingCard rankings={view.rankings} />
        <ActivityCard heatmap={view.heatmap} activeDays={view.activeDays} className="@2xl:col-span-2" />
      </div>
    </div>
  );
}
