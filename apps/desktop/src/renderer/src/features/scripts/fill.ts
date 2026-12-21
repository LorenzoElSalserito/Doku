/** Fills the `{{name}}` slots of a dictionary string; an unknown slot stays as written. */
export const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);
