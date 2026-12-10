import { Check } from "lucide-react";
import SectionBlock from "./SectionBlock.jsx";

// About: the description, a list of highlights, and an optional image.
// whitespace-pre-line keeps the line breaks the organizer typed.
function AboutSection({ section }) {
  const { content, highlights, imageUrl } = section.data;

  return (
    <SectionBlock title={section.title}>
      {imageUrl && <img src={imageUrl} alt="" className="mb-5 max-h-80 w-full rounded-xl object-cover" />}

      <p className="whitespace-pre-line text-base leading-relaxed text-gray-600 sm:text-lg dark:text-gray-300">
        {content}
      </p>

      {highlights.length > 0 && (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {highlights.map((highlight, index) => (
            <li
              key={index}
              className="flex items-start gap-3 rounded-xl bg-(--page-primary)/5 p-3 ring-1 ring-(--page-primary)/15"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-(--page-primary) text-white">
                <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
              </span>
              <span className="text-sm font-medium">{highlight}</span>
            </li>
          ))}
        </ul>
      )}
    </SectionBlock>
  );
}

export default AboutSection;
