
import { GoogleGenAI, Type, type Part } from "@google/genai";
import { type RecordInfo } from '../types';

const model = 'gemini-3-flash-preview';

// Helper to get the AI client lazily
// This prevents the app from crashing on startup if the API key is missing in the environment
const getAiClient = () => {
  const API_KEY = process.env.API_KEY;
  if (!API_KEY) {
    throw new Error("API Key is missing. Please check your deployment settings (Environment Variables).");
  }
  return new GoogleGenAI({ apiKey: API_KEY });
};

// Base properties shared across schemas
const baseProperties = {
    artist: {
      type: Type.STRING,
      description: "The name of the primary artist or band.",
    },
    title: {
      type: Type.STRING,
      description: "The title of the album.",
    },
    catalogNumber: {
      type: Type.STRING,
      description: "The official catalog number. IMPORTANT: For Blue Note records, ALWAYS favor the primary 1500 or 4000 series number (e.g., 'BLP 1577' or 'BLP 4003') over stereo re-issue numbers (e.g., 81577) if they refer to the same album. This format is critical for matching cover art.",
    },
    label: {
        type: Type.STRING,
        description: "The name of the record label (e.g., 'Blue Note', 'His Master\\'s Voice')."
    },
    year: {
        type: Type.STRING,
        description: "The year of this specific pressing. For Blue Note, use the label address to determine the era (e.g., '1951-1957' for Lexington, '1957-1959' for 47 W 63rd NYC, '1959-1961' for 47 W 63rd New York 23, '1962-1966' for New York USA, '1966-1970' for Liberty). If the exact year is unknown, provide the most accurate era or year possible.",
    },
    format: {
        type: Type.STRING,
        description: "The format of the record (e.g., 'Vinyl LP, Album, Mono, Repress')."
    },
    value: {
      type: Type.STRING,
      description: "The estimated market value range in USD for a VG+ (Very Good Plus) copy (e.g., '$150 - $200'). Return ONLY the price range string. Do not include text like 'Estimated value', 'approx', 'USD', or the source. Just the numbers and currency symbol.",
    },
    notes: {
      type: Type.STRING,
      description: "Detailed identification notes explaining EXACTLY why this is a specific pressing. You MUST describe visible cover and label features (e.g., 'Label address is 47 W 63rd NYC', 'Deep Groove present', 'No ® symbol', 'Laminated cover', 'Flat edge'). Explain how these specific features determine the value.",
    },
    history: {
      type: Type.STRING,
      description: "A concise and engaging story about the album's creation, historical context, or musical significance."
    },
    coverImageUrl: {
        type: Type.STRING,
        description: "A direct, high-quality URL for the album's front cover art found via Google Search. Prefer links from Wikimedia, Discogs, or Amazon.",
    },
    labelImageUrl: {
        type: Type.STRING,
        description: "A direct, high-quality URL for the album's record label image found via Google Search. Prefer links from LondonJazzCollector or Discogs.",
    }
};

// Schema for standard text/label search
const standardResponseSchema = {
  type: Type.OBJECT,
  properties: baseProperties,
  required: ["artist", "title", "catalogNumber", "label", "year", "format", "value", "notes", "history"],
};

// Schema for BATCH responses (Array of records)
const batchResponseSchema = {
    type: Type.OBJECT,
    properties: {
        records: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: baseProperties,
                required: ["artist", "title", "catalogNumber", "label", "year", "format", "value", "notes", "history"]
            }
        }
    },
    required: ["records"]
};

// Unified Schema for Auto-Detection
const unifiedResponseSchema = {
    type: Type.OBJECT,
    properties: {
        ...baseProperties,
        hasCover: {
            type: Type.BOOLEAN,
            description: "Set to true ONLY IF a square record cover sleeve is clearly visible in the image."
        },
        coverCorners: {
            type: Type.OBJECT,
            description: "The exact 4 corners of the record cover in the image, used for perspective correction. Coordinates must be normalized (0.0 to 1.0).",
            properties: {
                topLeft: { type: Type.OBJECT, properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } }, required: ["x", "y"] },
                topRight: { type: Type.OBJECT, properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } }, required: ["x", "y"] },
                bottomRight: { type: Type.OBJECT, properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } }, required: ["x", "y"] },
                bottomLeft: { type: Type.OBJECT, properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } }, required: ["x", "y"] },
            },
            required: ["topLeft", "topRight", "bottomRight", "bottomLeft"]
        },
        hasLabel: {
            type: Type.BOOLEAN,
            description: "Set to true ONLY IF a circular record label (the paper center of the vinyl) is clearly visible in the image."
        },
        labelPerspectiveCorners: {
            type: Type.OBJECT,
            description: "The exact 4 corners of a quadrilateral wrapping the circular paper label, used for perspective correction. Coordinates must be normalized (0.0 to 1.0).",
            properties: {
                topLeft: { type: Type.OBJECT, properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } }, required: ["x", "y"] },
                topRight: { type: Type.OBJECT, properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } }, required: ["x", "y"] },
                bottomRight: { type: Type.OBJECT, properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } }, required: ["x", "y"] },
                bottomLeft: { type: Type.OBJECT, properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } }, required: ["x", "y"] },
            },
            required: ["topLeft", "topRight", "bottomRight", "bottomLeft"]
        }
    },
    required: ["hasCover", "hasLabel", "artist", "title", "catalogNumber", "label", "year", "format", "value", "notes", "history"]
};

export interface UnifiedAnalysisResult extends Omit<RecordInfo, 'coverImageUrl' | 'labelImages'> {
    hasCover: boolean;
    coverCorners?: {
        topLeft: { x: number, y: number };
        topRight: { x: number, y: number };
        bottomRight: { x: number, y: number };
        bottomLeft: { x: number, y: number };
    };
    hasLabel: boolean;
    labelPerspectiveCorners?: {
        topLeft: { x: number, y: number };
        topRight: { x: number, y: number };
        bottomRight: { x: number, y: number };
        bottomLeft: { x: number, y: number };
    };
}

// Helper to handle different schemas
const generateContent = async (prompt: string, schema: any, imagePart?: Part, language: 'en' | 'zh-TW' = 'en', useSearch: boolean = false) => {
  
  const langInstruction = language === 'zh-TW'
    ? `\n IMPORTANT: The 'notes' and 'history' fields in your JSON response MUST be in Traditional Chinese. When you mention a person's name (e.g., artist, musician, producer), you MUST include their original English name in parentheses after the Chinese translation. For example: '約翰·柯川 (John Coltrane)'. All other fields in the JSON (artist, title, catalogNumber, label, year, format, value) must remain in English.`
    : `\n IMPORTANT: The 'notes' and 'history' fields in your JSON response MUST be in English. All other fields must be in English.`;

  // Convert schema to a string representation to guide the model
  const schemaDescription = JSON.stringify(schema, null, 2);

  const jsonInstruction = `
  \n**OUTPUT FORMAT:**
  You MUST return the result as a valid JSON object matching the following schema. Wrap the JSON in a markdown code block like \`\`\`json ... \`\`\`.
  
  Schema:
  ${schemaDescription}
  `;

  const fullPrompt = prompt + langInstruction + jsonInstruction;

  try {
    const ai = getAiClient(); // Initialize here
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: imagePart ? [{ text: fullPrompt }, imagePart] : [{ text: fullPrompt }],
      },
      config: {
        tools: useSearch ? [{ googleSearch: {} }] : undefined,
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response text received from AI.");

    // Extract JSON from markdown code block
    let jsonString = text;
    const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch && jsonMatch[1]) {
        jsonString = jsonMatch[1];
    } else {
        // Attempt to parse raw text if no code blocks or just ```
        const simpleBlock = text.match(/```\s*([\s\S]*?)\s*```/);
        if (simpleBlock && simpleBlock[1]) {
             jsonString = simpleBlock[1];
        }
    }

    // Clean up any potential debris (sometimes models add text outside json)
    const firstBrace = jsonString.indexOf('{');
    const lastBrace = jsonString.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1) {
        jsonString = jsonString.substring(firstBrace, lastBrace + 1);
    }

    const parsedJson = JSON.parse(jsonString);
    return parsedJson;

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    // Improve error message for common deployment issues
    if (error instanceof Error && (error.message.includes('400') || error.message.includes('403'))) {
        throw new Error("API Access Denied. Please check that your API KEY is correctly set in the deployment environment variables.");
    }
    throw error; 
  }
};


export const analyzeRecordImage = async (imagePart: Part, language: 'en' | 'zh-TW'): Promise<UnifiedAnalysisResult> => {
    const prompt = `
      You are a world-class vinyl record appraiser.
      Analyze the provided image. The image may contain a record's front cover, a circular record label, or BOTH.
  
      **Your Task:**
      1.  **IDENTIFY:** Determine the Artist, Title, Catalog Number (e.g., BLP 1577), and Pressing details based on all visible text and visual cues.
      2.  **SEARCH & FIND WEB ASSETS (MANDATORY):** Use Google Search to find high-quality, DIRECT image URLs for BOTH the album's front cover art AND a representative record label image. You MUST provide real, working, direct image URLs (ending in .jpg, .png, etc.) in the 'coverImageUrl' and 'labelImageUrl' fields. This is critical for the user experience.
      3.  **COVER DETECTION:** If a square record cover sleeve is clearly visible, set 'hasCover' to true and provide its exact 4 corners in 'coverCorners'.
      4.  **LABEL DETECTION:** If a circular record label (the paper center) is clearly visible, set 'hasLabel' to true and provide the 4 corners of a quadrilateral wrapping it in 'labelPerspectiveCorners'.
  
      **Valuation:**
      Estimate the market value (VG+ condition) based on the identified pressing (Original vs Reissue). Use **Popsike.com** and **Discogs** as your primary sources for recent auction results and sales history.
  
      **Notes:**
      Describe the visual features you used to identify the pressing (Address, Deep Groove, Lamination, etc.).
      
      Return ONLY the specified JSON format.
      `;
  
    return generateContent(prompt, unifiedResponseSchema, imagePart, language, true);
  };


export const getRecordValueFromText = async (query: string, language: 'en' | 'zh-TW', prefilledData?: any): Promise<RecordInfo> => {
  const langInstruction = language === 'zh-TW'
    ? `\n IMPORTANT: The 'notes' and 'history' fields in your JSON response MUST be in Traditional Chinese. When you mention a person's name (e.g., artist, musician, producer), you MUST include their original English name in parentheses after the Chinese translation. All other fields (artist, title, etc.) must remain in English.`
    : `\n IMPORTANT: The 'notes' and 'history' fields in your JSON response MUST be in English. All other fields must be in English.`;

  let prefillContext = '';
  if (prefilledData) {
      prefillContext = `
      **KNOWN DATA:**
      I already have the following information from a reliable database. Please use this as the foundation for your response and fill in the missing details (value, notes, history, coverImageUrl, labelImageUrl):
      ${JSON.stringify(prefilledData, null, 2)}
      `;
  }

  const prompt = `
    You are a world-class vinyl record appraiser with deep expertise in classic jazz records, especially the Blue Note catalog. Your primary source for valuation is Popsike.com. The user's query is: "${query}".
    ${prefillContext}

    **Your Task:**
    Accurately identify the record matching the query and provide a detailed valuation for its **Original First Pressing**.

    **Capabilities:**
    You have access to **Google Search**. You MUST use it to find high-quality images.

    **OUTPUT INSTRUCTIONS FOR 'NOTES':**
    Since you do not have an image, you must educate the user on how to identify the First Pressing.
    *   **Describe the visual checks:** Explicitly list the required Label Address (e.g. "Lexington" vs "W 63rd"), Cover type (e.g. "Frame cover", "Laminated"), and Matrix identifiers (e.g. "Deep Groove", "Ear/P", "RVG").
    *   Example: "Notes: To confirm this is a 1st pressing, check for: 1) '767 Lexington Ave' address on label. 2) Flat edge vinyl (no raised rim). 3) Deep Groove on both sides. 4) 'P' (Ear) in deadwax."

    **Actions:**
    1.  **Identify:** Artist, Title, Label, original release Year, Format, Catalog Number.
    2.  **FIND WEB ASSETS:** Use Google Search to find direct, publicly accessible URLs for BOTH the album's front cover art AND a representative record label image. Prefer links from **Wikimedia Commons**, **Wikipedia**, **Amazon**, or **Discogs**.
    3.  **Valuate:** Search **Popsike.com** and **Discogs** for recent auction results and sales history for the **original first pressing** in VG+ condition.
    4.  **Notes:** Provide a checklist of visual features for identifying the first pressing.

    **OUTPUT FORMAT:**
    You MUST return the result as a valid JSON object wrapped in a markdown code block like this:
    \`\`\`json
    {
      "artist": "...",
      "title": "...",
      "catalogNumber": "...",
      "label": "...",
      "year": "...",
      "format": "...",
      "value": "...",
      "notes": "...",
      "history": "...",
      "coverImageUrl": "https://...",
      "labelImageUrl": ""
    }
    \`\`\`
    ${langInstruction}
    `;

    // NOTE: No tools used here to prevent auto-search for images.
    try {
        const ai = getAiClient(); // Initialize here
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                tools: [{ googleSearch: {} }], // Enable search to find the image URL
            }
        });

        const text = response.text;
        if (!text) throw new Error("No response received from AI.");
        
        // Extract JSON from markdown code block
        let jsonString = text;
        const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
        if (jsonMatch && jsonMatch[1]) {
            jsonString = jsonMatch[1];
        } else {
            // Attempt to parse raw text if no code blocks or just ```
             const simpleBlock = text.match(/```\s*([\s\S]*?)\s*```/);
             if (simpleBlock && simpleBlock[1]) {
                  jsonString = simpleBlock[1];
             }
        }

        const firstBrace = jsonString.indexOf('{');
        const lastBrace = jsonString.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace !== -1) {
            jsonString = jsonString.substring(firstBrace, lastBrace + 1);
        }

        return JSON.parse(jsonString);

    } catch (error) {
        console.error("Error calling Gemini API (Text):", error);
        throw error;
    }
};

export const getBatchRecordsFromRange = async (start: number, end: number, language: 'en' | 'zh-TW', prefilledBatchData?: any[]): Promise<(Omit<RecordInfo, 'coverImageUrl' | 'labelImages'>)[]> => {
  const langInstruction = language === 'zh-TW'
    ? `\n IMPORTANT: The 'notes' and 'history' fields in your JSON response MUST be in Traditional Chinese. When you mention a person's name (e.g., artist, musician, producer), you MUST include their original English name in parentheses after the Chinese translation. All other fields must remain in English.`
    : `\n IMPORTANT: The 'notes' and 'history' fields in your JSON response MUST be in English. All other fields must be in English.`;

  let prefillContext = '';
  if (prefilledBatchData && prefilledBatchData.length > 0) {
      prefillContext = `
      **KNOWN DATA:**
      I already have the following information from a reliable database for some of these records. Please use this as the foundation for your response and fill in the missing details (value, notes, history):
      ${JSON.stringify(prefilledBatchData, null, 2)}
      `;
  }

  const prompt = `
    You are a world-class vinyl record appraiser.
    **Your Task:**
    Identify ALL Blue Note records in the catalog number range from **BLP ${start}** to **BLP ${end}**.
    ${prefillContext}
    
    For EACH number in this range, create a record entry.
    
    **VALUATION STRATEGY:**
    Since you do NOT have images, you CANNOT verify the pressing.
    1.  **Value:** Provide a **CONSERVATIVE BASELINE ESTIMATE** for a generic copy (not a mint 1st press).
    2.  **Notes:** Start with "⚠️ UNVERIFIED: Added via Batch Search." Then list the key indicators for the 1st pressing (Address, Deep Groove, etc.) so the user can check later.

    **Actions:**
    1.  **Identify:** Artist, Title, Label, Year, Format, Catalog Number.
    2.  **Valuate:** Conservative baseline price.
    3.  **Notes:** Warning + Identification checklist.

    Return the result as a valid JSON object with a "records" array containing the items.
    ${langInstruction}
    `;

    try {
        const ai = getAiClient(); // Initialize here
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
        });

        const text = response.text;
        if (!text) throw new Error("No response received from AI.");
        
        let jsonString = text;
        const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
        if (jsonMatch && jsonMatch[1]) {
            jsonString = jsonMatch[1];
        } else {
             const simpleBlock = text.match(/```\s*([\s\S]*?)\s*```/);
             if (simpleBlock && simpleBlock[1]) {
                  jsonString = simpleBlock[1];
             }
        }

        const firstBrace = jsonString.indexOf('{');
        const lastBrace = jsonString.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace !== -1) {
            jsonString = jsonString.substring(firstBrace, lastBrace + 1);
        }

        const parsed = JSON.parse(jsonString);
        return parsed.records || [];

    } catch (error) {
        console.error("Error calling Gemini API (Batch):", error);
        throw error;
    }
};

export const generateRecordImages = async (artist: string, title: string, catalogNumber: string): Promise<{ coverUrl?: string, labelUrl?: string }> => {
    try {
        const ai = getAiClient();
        
        // Generate Cover
        const coverResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    {
                        text: `A high-quality, realistic photograph of the front cover of the classic jazz vinyl record album "${title}" by ${artist} (Catalog Number: ${catalogNumber}). The style should look like a vintage 1950s/1960s Blue Note Records album cover, featuring bold typography, moody photography, and a two-tone color scheme. Do not include any text other than the artist name and title.`,
                    }
                ]
            }
        });
        
        let coverUrl;
        for (const part of coverResponse.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                coverUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
                break;
            }
        }

        // Generate Label
        const labelResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    {
                        text: `A high-quality, realistic close-up photograph of the center paper label of the classic jazz vinyl record album "${title}" by ${artist} (Catalog Number: ${catalogNumber}). The label should look like a vintage Blue Note Records label, with a blue and white color scheme, the words "BLUE NOTE RECORDS", the artist name, tracklist, and the catalog number printed clearly.`,
                    }
                ]
            }
        });

        let labelUrl;
        for (const part of labelResponse.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                labelUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
                break;
            }
        }

        return { coverUrl, labelUrl };
    } catch (e) {
        console.error("Failed to generate images:", e);
        return {};
    }
};

export const gradeVinylSurface = async (imagePart: Part, baseValue: string, language: 'en' | 'zh-TW') => {
  const langInstruction = language === 'zh-TW'
    ? `\n IMPORTANT: The 'gradingNotes' field MUST be in Traditional Chinese. The 'condition' should be the standard Goldmine grade (e.g., NM, VG+, VG, G+).`
    : `\n IMPORTANT: All fields MUST be in English.`;

  const prompt = `
    You are an expert vinyl record grader. Analyze this image of a vinyl record's surface/grooves.
    Estimate its Goldmine grading (M, NM, VG+, VG, G+, G, F, P) based on visible scratches, scuffs, dust, and groove wear.
    
    The estimated value for a VG+ copy of this record is: ${baseValue}.
    
    Based on your visual grading, calculate the adjusted market value. 
    (e.g., NM is usually 1.5x - 2x VG+ value, VG is 0.5x VG+ value, G+ is 0.25x VG+ value).
    
    ${langInstruction}
  `;

  const gradingSchema = {
    type: Type.OBJECT,
    properties: {
      condition: { type: Type.STRING, description: "Goldmine standard grade (e.g., NM, VG+, VG, G+)" },
      adjustedValue: { type: Type.STRING, description: "Adjusted price range based on the condition and the base VG+ value. Return ONLY the price range string." },
      gradingNotes: { type: Type.STRING, description: "Explanation of the grade based on visible wear, scratches, etc." }
    },
    required: ["condition", "adjustedValue", "gradingNotes"]
  };

  return generateContent(prompt, gradingSchema, imagePart, language, false);
};
