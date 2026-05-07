/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: (import.meta as any).env?.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY });

export interface VehicleScoreResult {
  score: number;
  marketValue: number;
  reasoning: string;
  pros: string[];
  cons: string[];
}

export const analyzeVehicle = async (
  carDetails: string,
  base64Image?: string
): Promise<VehicleScoreResult> => {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    Analyze the following vehicle details and provide a comprehensive scoring and evaluation for a luxury car portal "DriveSure".
    
    Details: ${carDetails}
    
    Return a JSON object with:
    - score: A number from 0 to 100 representing the car's condition and desirability.
    - marketValue: An estimated market value in USD.
    - reasoning: A brief explanation of the score.
    - pros: A list of 3-4 strengths.
    - cons: A list of 1-2 potential issues.
  `;

  const parts = [{ text: prompt }];
  if (base64Image) {
    parts.push({
      inlineData: {
        mimeType: "image/jpeg",
        data: base64Image,
      },
    } as any);
  }

  const response = await ai.models.generateContent({
    model,
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          marketValue: { type: Type.NUMBER },
          reasoning: { type: Type.STRING },
          pros: { type: Type.ARRAY, items: { type: Type.STRING } },
          cons: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["score", "marketValue", "reasoning", "pros", "cons"],
      },
    },
  });

  try {
    return JSON.parse(response.text);
  } catch (e) {
    console.error("Failed to parse Gemini response:", response.text);
    throw new Error("Invalid AI response");
  }
};
