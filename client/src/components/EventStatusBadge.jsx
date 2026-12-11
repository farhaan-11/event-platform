
import Badge from "./ui/Badge.jsx";

const statusTones = {
  draft: "amber",
  published: "green",
  cancelled: "red",
};

const statusLabels = {
  draft: "Draft",
  published: "Published",
  cancelled: "Cancelled",
};

function EventStatusBadge({ status }) {
  return <Badge tone={statusTones[status]}>{statusLabels[status]}</Badge>;
}

export default EventStatusBadge;
