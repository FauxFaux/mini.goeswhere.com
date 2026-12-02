import { isRecord, UnsupportedStateVersion, type UrlCodec } from "../../boot/url-state.ts";

export interface A4LabelsState {
  v: 1;
  text: string;
  fontSize: number;
  alignment: "center" | "left";
}

export const MAX_LABEL_LENGTH = 500;
export const MIN_FONT_SIZE = 6;
export const MAX_FONT_SIZE = 36;

export const a4LabelsCodec: UrlCodec<A4LabelsState> = {
  defaultState: { v: 1, text: "", fontSize: 14, alignment: "center" },
  decode(value) {
    if (!isRecord(value)) throw new Error("Label state must be an object.");
    if (value.v !== 1) throw new UnsupportedStateVersion();
    const { text, fontSize, alignment = "center" } = value;
    if (typeof text !== "string" || text.length > MAX_LABEL_LENGTH) {
      throw new Error("Label text must be a string of at most 500 characters.");
    }
    if (
      typeof fontSize !== "number" ||
      !Number.isInteger(fontSize) ||
      fontSize < MIN_FONT_SIZE ||
      fontSize > MAX_FONT_SIZE
    ) {
      throw new Error("Label font size must be a whole number between 6 and 36 pt.");
    }
    if (alignment !== "center" && alignment !== "left") {
      throw new Error("Label alignment must be centre or left.");
    }
    return { v: 1, text: text.replace(/\r\n?/g, "\n"), fontSize, alignment };
  },
};
