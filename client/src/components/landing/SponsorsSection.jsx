import SectionBlock from "./SectionBlock.jsx";

function SponsorCard({ sponsor }) {
  return (
    <div className="flex h-24 items-center justify-center rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700">
      {sponsor.logoUrl ? (
        <img src={sponsor.logoUrl} alt={sponsor.name} className="max-h-full max-w-full object-contain" />
      ) : (
        <span className="text-center font-semibold text-gray-800">{sponsor.name}</span>
      )}
    </div>
  );
}

function SponsorsSection({ section }) {
  const { items } = section.data;

  return (
    <SectionBlock title={section.title}>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {items.map((sponsor, index) => (
          <li key={index}>
            {sponsor.website ? (
              <a href={sponsor.website} target="_blank" rel="noopener noreferrer" title={sponsor.name}>
                <SponsorCard sponsor={sponsor} />
              </a>
            ) : (
              <SponsorCard sponsor={sponsor} />
            )}
          </li>
        ))}
      </ul>
    </SectionBlock>
  );
}

export default SponsorsSection;
