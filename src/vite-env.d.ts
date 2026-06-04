/// <reference types="vite/client" />

declare module 'virtual:student-photos' {
  /** id élève → URL `/photos/stag-001.jpg` … */
  export const STUDENT_PHOTO_URLS: Record<string, string>;
}

declare module '*.png' {
  const src: string;
  export default src;
}
