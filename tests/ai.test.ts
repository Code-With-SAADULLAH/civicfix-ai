import { describe, expect, it } from "vitest";
import { detectLanguage } from "@/lib/ai/language";
import { analyzeWithRules } from "@/lib/ai/rules";
import { CATEGORIES } from "@/lib/catalog";

const run = (text: string) => analyzeWithRules(text, CATEGORIES);

describe("language detection", () => {
  it.each([
    ["The street light is broken near my house", "en"],
    ["گلی میں کچرے کا ڈھیر لگا ہوا ہے", "ur"],
    ["Hamari gali mein kachra para hai aur koi nahi uthata", "roman_ur"],
    ["WASA پائپ لائن leak ہو رہی ہے براہ کرم ٹھیک کریں", "ur"],
  ])("%s", (text, expected) => expect(detectLanguage(text)).toBe(expected));
});

describe("built-in classification", () => {
  it.each([
    ["There is a huge pothole on the main road and bikes are slipping", "roads"],
    ["مین روڈ پر بہت بڑا گڑھا ہے", "roads"],
    ["Sarak par bohat bara gadha hai", "roads"],
    ["Garbage has not been collected for a week", "waste"],
    ["ایک ہفتے سے کچرا نہیں اٹھایا گیا", "waste"],
    ["Teen din se pani nahi aa raha", "water"],
    ["پینے کا پانی گندا آ رہا ہے", "water"],
    ["Sewage is overflowing into the street", "drainage"],
    ["گٹر ابل رہا ہے اور گندا پانی گلی میں ہے", "drainage"],
    ["Street lights are off and the road is dark", "lighting"],
    ["گلی کی اسٹریٹ لائٹس دو ہفتوں سے بند ہیں", "lighting"],
    ["A tree branch in the park is about to fall", "parks"],
    ["Shopkeepers have encroached on the footpath", "encroachment"],
    ["My neighbour plays loud music", "other"],
  ])("%s", (text, expected) => expect(run(text).categoryId).toBe(expected));

  it("raises priority for danger and stays honest about photos", () => {
    expect(run("Open manhole next to the school").priority).toBe("critical");
    expect(run("بازار میں کھلا مین ہول ہے").priority).toBe("critical");
    expect(run("Live wire hanging from the light pole").priority).toBe("critical");
    expect(run("Deep pothole causing accidents").priority).toBe("high");
    expect(run("A small crack in the road").priority).toBe("low");
    expect(run("Open manhole").imageAnalyzed).toBe(false);
  });

  it("never picks a category that is switched off", () => {
    const active = CATEGORIES.filter((c) => c.id !== "roads");
    expect(analyzeWithRules("Pothole", active).categoryId).toBe("other");
  });
});
