import { expect, it } from "vitest";
import MayaChat from "../MayaChat";
import FloatingChat from "../FloatingChat";

it("retired BI chat entry points render nothing, even if mounted directly", () => {
  expect(MayaChat()).toBeNull();
  expect(FloatingChat()).toBeNull();
});
