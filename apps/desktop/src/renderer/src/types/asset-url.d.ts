/** Vite `?url` imports: the URL of a file emitted with the bundle. */
declare module '*?url' {
  const url: string;
  export default url;
}

/** Vite `?raw` imports: the text of a file, bundled as a string. */
declare module '*?raw' {
  const text: string;
  export default text;
}
