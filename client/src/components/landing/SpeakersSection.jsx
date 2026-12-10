import SectionBlock from "./SectionBlock.jsx";

// The first letter of the name, shown in a circle when a speaker has no photo.
function getInitial(name) {
  return name.trim().charAt(0).toUpperCase();
}

// Speakers / Guests: one card per person with photo, name, designation and bio.
function SpeakersSection({ section }) {
  const { items } = section.data;

  return (
    <SectionBlock title={section.title}>
      <ul className="grid gap-6 sm:grid-cols-2">
        {items.map((speaker, index) => (
          <li key={index} className="flex gap-4">
            {speaker.photoUrl ? (
              <img
                src={speaker.photoUrl}
                alt={speaker.name}
                className="h-16 w-16 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-(--page-primary) text-2xl font-bold text-white">
                {getInitial(speaker.name)}
              </div>
            )}

            <div>
              <p className="font-semibold">{speaker.name}</p>
              {speaker.designation && (
                <p className="text-sm text-(--page-primary)">{speaker.designation}</p>
              )}
              {speaker.bio && (
                <p className="mt-1 whitespace-pre-line text-sm text-gray-500 dark:text-gray-400">
                  {speaker.bio}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </SectionBlock>
  );
}

export default SpeakersSection;
