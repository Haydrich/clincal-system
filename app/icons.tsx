const paths = {
  team: "M14 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM16 3a4 4 0 0 1 0 8m1 3a5 5 0 0 1 5 5v2",
  bell: "M18 9a6 6 0 1 0-12 0c0 5-2 6-2 8h16c0-2-2-3-2-8ZM10 20a2.5 2.5 0 0 0 4 0",
  muted: "M3 3l18 18M9 4a6 6 0 0 1 9 5l.5 4M6 8v1c0 5-2 6-2 8h13M10 20a2.5 2.5 0 0 0 4 0",
  search: "M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  bag: "M4 7h16l1 14H3L4 7ZM8 9V6a4 4 0 0 1 8 0v3",
  home: "M3 10l9-8 9 8v10H3ZM9 20v-7h6v7",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  moon: "M21 14a9.5 9.5 0 0 1-11-11A9.5 9.5 0 1 0 21 14Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6m12.8 12.8L20 20M4 20l1.6-1.6M18.4 5.6 20 4",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2C6 6 6 18 12 22c6-4 6-16 0-20Z",
  drop: "M12 2C10 6 5 10 5 15a7 7 0 1 0 14 0c0-5-5-9-7-13ZM8.5 15a3.5 3.5 0 0 0 3.5 3.5",
  sugar: "M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5",
  thyroid: "M10 10C6 4 1 3 2 10s1 12 6 10l4-5 4 5c5 2 5-4 6-10S18 4 14 10M12 3v8",
  pulse: "M2 12h5l3-9 4 18 3-9h5",
  tube: "M14 2l8 8M16 4 3 17a3 3 0 0 0 4 4L20 8M8 12h8",
  box: "M3 8h18v13H3ZM2 4h20v4H2ZM12 4v17M8 14h8",
  cup: "M3 5h14v7a7 7 0 0 1-14 0ZM17 6h2a3 3 0 0 1 0 6h-2M2 21h17",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6 6 18",
  check: "M4 12l5 5L20 6",
  lab: "M3 21h18M5 21V4h14v17M9 9h6M12 6v6M10 21v-5h4v5",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  menu: "M3 6h18M3 12h18M3 18h18",
  facebook: "M10 22v-9H7V9h3V6a5 5 0 0 1 5-5h3v4h-2.5Q14 5 14 6.5V9h4l-.7 4H14v9Z",
  phone: "M8 3H5a2 2 0 0 0-2 2c0 8 8 16 16 16a2 2 0 0 0 2-2v-3l-5-2-2 2a14 14 0 0 1-6-6l2-2Z",
  chat: "M20 17a10 10 0 1 0-16 0l-1 5 5-1a10 10 0 0 0 12-4ZM8 8c0 4 4 8 8 8l1-2-3-1-1 1-3-3 1-1-1-3Z",
};
export function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} fill={name === "facebook" ? "currentColor" : "none"} />
    </svg>
  );
}
export function Logo() {
  return (
    <svg width="40" height="42" viewBox="0 0 40 42" aria-hidden="true">
      <path
        d="M14 4h12M16 4v12L5 32q-3 6 4 6h22q7 0 4-6L24 16V4"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M8 31q6-9 12-5t11 2l4 7-3 3H8l-3-3Z" fill="currentColor" />
      <circle cx="16" cy="31" r="2" fill="var(--surface)" />
      <circle cx="22" cy="34" r="1.2" fill="var(--surface)" />
      <path d="M33 9v8m-4-4h8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
