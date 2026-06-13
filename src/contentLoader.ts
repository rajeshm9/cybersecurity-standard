import type { Standard } from "./types";

const standardModules = import.meta.glob("./content/standards/*.json", {
  eager: true
});

const guideModules = import.meta.glob("./content/guides/*.md", {
  eager: true,
  query: "?raw",
  import: "default"
});

export function loadStandards(): Standard[] {
  const guidesById = Object.entries(guideModules).reduce<Record<string, string>>(
    (guides, [path, moduleValue]) => {
      const id = path.split("/").pop()?.replace(".md", "");
      if (id) guides[id] = String(moduleValue);
      return guides;
    },
    {}
  );

  return Object.values(standardModules)
    .map((moduleValue) => {
      const candidate = moduleValue as { default?: Standard };
      const standard = candidate.default ?? (moduleValue as Standard);
      return {
        ...standard,
        markdownGuide: guidesById[standard.id]
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));
}
