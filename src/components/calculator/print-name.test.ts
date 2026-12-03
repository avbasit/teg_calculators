import { describe, expect, it } from "vitest";
import { quoteFileName } from "./print-name";

describe("PDF file name", () => {
  it("is country - programme - client - reference", () => {
    expect(quoteFileName("PT", "GV", "Mr. Ahmed Khan", "TEG-PTGV-20261203-1530")).toBe("PT - GV - Mr. Ahmed Khan - TEG-PTGV-20261203-1530");
  });

  it("leaves the client out when no name was entered", () => {
    expect(quoteFileName("SKN", "CBI", "", "TEG-SKN-20261203-1530")).toBe("SKN - CBI - TEG-SKN-20261203-1530");
    expect(quoteFileName("SKN", "CBI", "   ", "TEG-SKN-20261203-1530")).toBe("SKN - CBI - TEG-SKN-20261203-1530");
  });

  it("removes characters that aren't allowed in file names", () => {
    expect(quoteFileName("CA", "EE", 'Ali / Sara: "Khan"?', "TEG-CA-1")).toBe("CA - EE - Ali Sara Khan - TEG-CA-1");
  });
});
