import { GoogleGenAI } from "@google/genai";
import { StreetViewCandidate } from "./streetview";

const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

export function isGeminiConfigured(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") return false;
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    return { mimeType: "image/jpeg", data: dataUrl };
  }
  return { mimeType: match[1], data: match[2] };
}

function extractJson<T>(rawText: string): T | null {
  try {
    return JSON.parse(rawText) as T;
  } catch {
    const fenced = rawText.match(/\{[\s\S]*\}/);
    if (!fenced) return null;
    try {
      return JSON.parse(fenced[0]) as T;
    } catch {
      return null;
    }
  }
}

/** Use Gemini Vision to pick the most visually interesting, walkable candidate out of 3-5 Street View images */
export async function curateBestSpot(candidates: StreetViewCandidate[]): Promise<{
  bestIndex: number;
  curationNote: string;
}> {
  if (candidates.length === 0) {
    throw new Error("No Street View candidates to curate");
  }

  if (!isGeminiConfigured() || candidates.length === 1) {
    return {
      bestIndex: 0,
      curationNote:
        "A nearby outdoor spot worth stepping out to see in person.",
    };
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [
    {
      text: `You are curating a daily local walking scavenger hunt ("TouchGrass").
Below are ${candidates.length} Google Street View candidate images (indexed 0 to ${candidates.length - 1}).
Pick the SINGLE best spot for a pedestrian to walk to and recreate the photo angle.
Prefer: parks, charming storefronts, interesting architecture, murals, tree-lined corners, bridges, or distinct landmarks.
Avoid: highways, freeways, blank concrete walls, blurry images, construction fences, or unsafe roads without sidewalks.

Respond ONLY with valid JSON:
{
  "bestIndex": <integer 0..${candidates.length - 1}>,
  "curationNote": "<a warm, playful 1-sentence teaser about what makes this spot cool to walk to, WITHOUT naming any street signs or exact addresses>"
}`,
    },
  ];

  candidates.forEach((c, idx) => {
    const { mimeType, data } = parseDataUrl(c.thumbnailDataUrl);
    parts.push({ text: `Candidate ${idx}:` });
    parts.push({ inlineData: { mimeType, data } });
  });

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: "user", parts }],
      config: {
        responseMimeType: "application/json",
        temperature: 0.3,
      },
    });

    const parsed = extractJson<{ bestIndex?: number; curationNote?: string }>(
      response.text ?? ""
    );

    const bestIndex =
      typeof parsed?.bestIndex === "number" &&
      parsed.bestIndex >= 0 &&
      parsed.bestIndex < candidates.length
        ? parsed.bestIndex
        : 0;

    return {
      bestIndex,
      curationNote:
        parsed?.curationNote?.trim() ||
        "An interesting nearby spot waiting for your real-life recreation.",
    };
  } catch (err) {
    console.error("Gemini curation failed, defaulting to candidate 0:", err);
    return {
      bestIndex: 0,
      curationNote: "A nearby outdoor corner waiting to be discovered on foot.",
    };
  }
}

/** Use Gemini Vision to score how well the user's real photo recreates the Street View image */
export async function verifyPhotoWithGemini(
  streetViewDataUrl: string,
  userPhotoDataUrl: string
): Promise<{
  match: boolean;
  score: number;
  feedback: string;
}> {
  if (!isGeminiConfigured()) {
    // Demo mode friendly score
    const score = 82 + Math.floor(Math.random() * 14);
    return {
      match: true,
      score,
      feedback:
        "Demo Mode match! Great framing and lighting — you nailed the spirit of the spot.",
    };
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  const refImg = parseDataUrl(streetViewDataUrl);
  const userImg = parseDataUrl(userPhotoDataUrl);

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `You are judging a daily outdoor walking game ("TouchGrass").
Image 1 is the target Google Street View image.
Image 2 is the real-world photo a user just took after walking to the location to recreate the angle.

Account for real-world differences: seasons, weather, time of day, parked cars, foliage growth, or minor storefront changes.
Judge whether Image 2 was taken at the same real-world place and roughly recreates the camera angle/framing.

Respond ONLY with valid JSON:
{
  "match": <boolean, true if same place and reasonable angle>,
  "score": <integer 0-100, where 60+ is a passing match and 90+ is spot-on>,
  "feedback": "<encouraging, playful 1-2 sentence response noting what matched or how to adjust the angle if it didn't>"
}`,
            },
            { text: "Image 1 (Target Street View):" },
            { inlineData: refImg },
            { text: "Image 2 (User's Real Photo):" },
            { inlineData: userImg },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const parsed = extractJson<{
      match?: boolean;
      score?: number;
      feedback?: string;
    }>(response.text ?? "");

    const score = Math.max(
      0,
      Math.min(100, Math.round(parsed?.score ?? 0))
    );
    const match = Boolean(parsed?.match) && score >= 60;

    return {
      match,
      score,
      feedback:
        parsed?.feedback?.trim() ||
        (match
          ? "Nice work — you found the spot and matched the angle!"
          : "Doesn't quite look like the same angle yet. Try stepping a few paces and lining up the main landmarks."),
    };
  } catch (err) {
    console.error("Gemini verification error:", err);
    return {
      match: false,
      score: 0,
      feedback:
        "We couldn't reach the vision judge right now — please try submitting again in a moment.",
    };
  }
}
