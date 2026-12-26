import { CLASSIC_STYLE, type QrStyle } from "@/lib/qr"

export const TEMPLATES: { name: string; style: QrStyle }[] = [
  { name: "Classic", style: CLASSIC_STYLE },
  {
    name: "Violet",
    style: {
      ...CLASSIC_STYLE,
      dark: "#4f2be0",
      gradient: "#c026d3",
      matrix: "rounded",
    },
  },
  {
    name: "Sunset",
    style: {
      ...CLASSIC_STYLE,
      dark: "#7c3aed",
      gradient: "#d9480f",
      matrix: "dots",
      corners: "circle",
    },
  },
  {
    name: "Ember",
    style: { ...CLASSIC_STYLE, dark: "#1c1917", gradient: "#dc2626" },
  },
  {
    name: "Ocean",
    style: {
      ...CLASSIC_STYLE,
      dark: "#0369a1",
      cornerColor: "#0f172a",
      matrix: "dots",
    },
  },
  {
    name: "Forest",
    style: {
      ...CLASSIC_STYLE,
      dark: "#065f46",
      gradient: "#15803d",
      corners: "circle",
    },
  },
  {
    name: "Pixel",
    style: { ...CLASSIC_STYLE, matrix: "square", corners: "square" },
  },
]
