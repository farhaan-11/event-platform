import SectionBlock from "./SectionBlock.jsx";

// About: the description, a list of highlights, and an optional image.
// whitespace-pre-line keeps the line breaks the organizer typed.
function AboutSection({ section }) {
  const { content, highlights, imageUrl } = section.data;

  return (
    <SectionBlock title={section.title}>
      {imageUrl && (
        <img src={imageUrl} alt="" className="mb-4 max-h-80 w-full rounded-lg object-cover" />
      )}

      <p className="whitespace-pre-line leading-relaxed">{content}</p>

      {highlights.length > 0 && (
        <ul className="mt-6 space-y-2">
          {highlights.map((highlight, index) => (
            <li key={index} className="flex gap-2">
              <span className="font-bold text-(--page-primary)">✓</span>
              <span>{highlight}</span>
            </li>
          ))}
        </ul>
      )}
    </SectionBlock>
  );
}

export default AboutSection;
