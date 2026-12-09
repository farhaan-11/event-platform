import SectionBlock from "./SectionBlock.jsx";

// Schedule: one row per item, the time on the left and the title on the right.
function ScheduleSection({ section }) {
  const { items } = section.data;

  return (
    <SectionBlock title={section.title}>
      <ol className="space-y-4">
        {items.map((item, index) => (
          <li key={index} className="flex gap-4">
            <span className="w-20 shrink-0 font-bold text-(--page-primary)">{item.time}</span>
            <div>
              <p className="font-semibold">{item.title}</p>
              {item.description && (
                <p className="whitespace-pre-line text-sm text-gray-500 dark:text-gray-400">
                  {item.description}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </SectionBlock>
  );
}

export default ScheduleSection;
