export const immersiveLyricsStyles = [
  { label: "Classic", value: "classic" },
  { label: "Star Wars", value: "starfall" },
  { label: "Pop Art", value: "kinetic" },
  { label: "Synthwave", value: "drive" },
  { label: "Vinyl", value: "vinyl" },
] as const;

export type ImmersiveLyricsStyle = (typeof immersiveLyricsStyles)[number]["value"];
