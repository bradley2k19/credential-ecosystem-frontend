import { Source_Serif_4 } from "next/font/google";

/**
 * The serif again, this time preloaded: importing this file preloads it on that page only. The public pages open with
 * a large serif title, so it should be there at first paint. The file is the same one the root layout uses.
 */
export const publicSerif = Source_Serif_4({ subsets: ["latin"], weight: "600", display: "swap", variable: "--font-source-serif" });
