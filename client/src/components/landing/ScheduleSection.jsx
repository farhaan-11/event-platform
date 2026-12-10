import SectionBlock from "./SectionBlock.jsx";

// Schedule: a timeline. A line runs down the left, each item has a dot, its time and its title.
function ScheduleSection({ section }) {
  const { items } = section.data;

  return (
    <SectionBlock title={section.title}>
      <ol className="relative ml-2 space-y-6 border-l-2 border-(--page-primary)/20 pl-6">
        {items.map((item, index) => (
          <li key={index} className="relative">
            <span
              className="absolute -left-[33px] top-1 h-4 w-4 rounded-full border-4 border-white bg-(--page-primary) dark:border-gray-800"
              aria-hidden="true"
            />
            <p className="text-sm font-bold text-(--page-primary)">{item.time}</p>
            <p className="font-semibold">{item.title}</p>
            {item.description && (
              <p className="mt-0.5 whitespace-pre-line text-sm text-gray-500 dark:text-gray-400">
                {item.description}
              </p>
            )}
          </li>
        ))}
      </ol>
    </SectionBlock>
  );
}

export default ScheduleSection;
