import { clsx } from "clsx";
import { Source_Code_Pro, Source_Sans_3, Source_Serif_4 } from "next/font/google";

/**
 * The display type of the home page and the verification result: a heavy sans, one italic serif word, and labels in a
 * semibold monospace. Importing this file loads them on that page only; the app keeps its own three faces.
 */
const sans = Source_Sans_3({ subsets: ["latin"], weight: "700", display: "swap", variable: "--font-display-sans" });
const italic = Source_Serif_4({ subsets: ["latin"], weight: "400", style: "italic", display: "swap", variable: "--font-display-italic" });
const label = Source_Code_Pro({ subsets: ["latin"], weight: "600", display: "swap", preload: false, variable: "--font-display-label" });

export const displayFonts = clsx(sans.variable, italic.variable, label.variable);
