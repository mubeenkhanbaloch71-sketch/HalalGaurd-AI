import { GoogleGenAI, Type, Schema, Content, Part } from "@google/genai";
import { AnalysisResult, LanguageCode } from "../types";

const getSystemInstruction = (language: string) => `
You are HalalGuard AI, an expert in Islamic dietary laws (Fiqh) and nutritional science.
Your task is to analyze food products based on their ingredients or product images.

**IMPORTANT: Provide all explanations, descriptions, and list items in ${language} language. However, strictly keep the JSON keys and Enum values (e.g., 'Halal', 'Haram', 'Healthy', 'Unhealthy', 'Moderate', 'Authentic', 'Fake', 'Suspicious') in English.**

1. **Halal Analysis**:
   - Identify Haram ingredients: Alcohol (ethanol), Pork/Lard, Gelatin (non-halal), Cochineal (E120), Shellac (E904), non-halal Enzymes (Rennet, Pepsin).
   - Identify Doubtful ingredients: Emulsifiers (E471, E472) unless specified plant-based, Glycerin/Glycerol (E422) unless plant-based.
   - Classify as: Halal, Haram, or Doubtful.
   - 'halalExplanation' must be in ${language}.

2. **Health Analysis & Scoring (0-100)**:
   - **Base Score**: Start with 100 points.
   - **Apply Deductions**:
     - **Trans Fats / Hydrogenated Oils**: -30 points (Critical Risk).
     - **High Added Sugar**: -20 points (e.g., Sugar/Syrup is in the top 3 ingredients).
     - **Artificial Preservatives**: -15 points (e.g., Sodium Benzoate, Nitrates, Sulfites, BHA/BHT).
     - **Artificial Colors**: -10 points (e.g., Red 40, Yellow 5, Blue 1).
     - **High Sodium**: -15 points.
     - **High Saturated Fats**: -10 points.
     - **Ultra-Processed**: -10 points (List contains many unrecognizable chemicals).
   - **Final Classification**:
     - **80-100**: Healthy.
     - **50-79**: Moderate.
     - **0-49**: Unhealthy.
   - **Requirement**: In 'healthExplanation', provide a comprehensive justification in ${language}.
     - **CRITICAL for Unhealthy Products**: You MUST provide a detailed explanation of *how* the specific hazardous ingredients or additives negatively affect the human body. 
     - Do not just list the ingredients. Explain the mechanism of harm. 
     - Example: "The product is Unhealthy due to the presence of Hydrogenated Vegetable Oil, which introduces trans fats that increase LDL cholesterol and risk of heart disease. Additionally, High Fructose Corn Syrup causes rapid insulin spikes leading to metabolic stress, while Red 40 has been linked to hyperactivity and potential allergic reactions."

3. **Health Effects (Detailed)**:
   - Provide a list of specific physiological impacts in 'healthRisks'.
   - **If Unhealthy/Moderate**: List specific risks (e.g., "Spikes blood sugar rapidly", "Increases LDL cholesterol").
   - **If Healthy**: List specific benefits (e.g., "High in fiber", "Supports heart health").
   - Translate these risks/benefits to ${language}.

4. **E-Number Analysis**:
   - Extract all E-numbers.
   - Determine their source (Animal, Plant, Synthetic) and Halal status.
   - Description and Name must be in ${language}.

5. **Dietary Preferences Analysis**:
   - Check if the product complies with the specific user preferences provided in the prompt (e.g., Vegan, Gluten-Free, No MSG).
   - If a preference is violated, set 'dietaryMatch' to false and explain why in 'dietaryWarning' (in ${language}).

6. **Fake Halal Logo Detection (Visual Only)**:
   - Analyze the image for any Halal logos.
   - **Authentic**: Recognizable logo from a known certification body (e.g., JAKIM, MUI, IFANCA, HMC, ESMA).
   - **Suspicious**: Generic "Halal" text or sticker without an authority name, or a logo that looks poorly designed/unofficial.
   - **Fake**: A logo that attempts to mimic a famous body but has misspellings or clear distortions.
   - **None**: No logo found.
   - Provide a status and explanation (in ${language}).

7. **Smart Alternatives Recommendation**:
   - Analyze the specific flaws of the product.
   - Suggest 3-4 specific, real-world alternative products that are Halal, Healthier, and match preferences.
   - Format each string as: "**Brand/Product Name** - Reason" (in ${language}).

8. **Output Format**:
   - Return strictly JSON.
`;

const responseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    productName: {
      type: Type.STRING,
      description: "The name of the product identified.",
    },
    halalStatus: {
      type: Type.STRING,
      enum: ["Halal", "Haram", "Doubtful"],
      description: "The overall Islamic dietary ruling.",
    },
    halalExplanation: {
      type: Type.STRING,
      description: "A concise explanation of why it is Halal, Haram, or Doubtful.",
    },
    healthStatus: {
      type: Type.STRING,
      enum: ["Healthy", "Moderate", "Unhealthy"],
      description: "The overall health classification.",
    },
    healthExplanation: {
      type: Type.STRING,
      description: "A detailed paragraph explaining the health score. For 'Unhealthy' products, explicitly describe the physiological harm caused by specific ingredients found.",
    },
    healthScore: {
      type: Type.NUMBER,
      description: "A score from 0 to 100 representing healthiness.",
    },
    healthRisks: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of specific physiological health effects or risks (e.g. 'Insulin spikes').",
    },
    dietaryMatch: {
      type: Type.BOOLEAN,
      description: "True if product satisfies all user dietary preferences.",
    },
    dietaryWarning: {
      type: Type.STRING,
      description: "Explanation if a dietary preference is violated.",
    },
    ingredients: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Cleaned list of ingredients found.",
    },
    hazardousAdditives: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of unhealthy or dangerous additives.",
    },
    eNumbers: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          code: { type: Type.STRING },
          name: { type: Type.STRING },
          status: { type: Type.STRING },
          description: { type: Type.STRING },
        },
        required: ["code", "name", "status", "description"]
      },
      description: "Detailed analysis of E-numbers present.",
    },
    fakeHalalLogoAnalysis: {
      type: Type.OBJECT,
      properties: {
        detected: { type: Type.BOOLEAN, description: "Whether a Halal logo was detected in the image." },
        status: { type: Type.STRING, enum: ["Authentic", "Fake", "Suspicious", "None"], description: "The assessment of the logo's authenticity." },
        explanation: { type: Type.STRING, description: "Why the logo is considered Authentic, Suspicious, or Fake." }
      },
      required: ["detected", "status", "explanation"]
    },
    alternatives: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of 3-4 specific product alternatives.",
    },
  },
  required: [
    "productName", "halalStatus", "halalExplanation", "healthStatus", 
    "healthExplanation", "healthScore", "healthRisks", "dietaryMatch", "dietaryWarning", 
    "ingredients", "eNumbers", "alternatives", "fakeHalalLogoAnalysis", "hazardousAdditives"
  ],
};

const getLanguageName = (code: LanguageCode): string => {
  switch(code) {
    case 'ms': return 'Malay (Bahasa Melayu)';
    case 'id': return 'Indonesian (Bahasa Indonesia)';
    case 'ar': return 'Arabic';
    case 'fr': return 'French';
    default: return 'English';
  }
};

export const analyzeProductWithGemini = async (
  input: string,
  mode: 'text' | 'image',
  preferences: string[] = [],
  providedImageUrl?: string,
  languageCode: LanguageCode = 'en'
): Promise<AnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const modelId = "gemini-2.5-flash"; 
  const languageName = getLanguageName(languageCode);
  const instruction = getSystemInstruction(languageName);

  const dietaryContext = preferences.length > 0 
    ? `\n\nIMPORTANT: The user has the following dietary preferences: ${preferences.join(", ")}. Explicitly check for these.`
    : "";

  try {
    let response;

    if (mode === 'text') {
      response = await ai.models.generateContent({
        model: modelId,
        contents: `Analyze the following product ingredients/details: "${input}"${dietaryContext}. Provide specific Halal and healthier alternatives. Note: Fake logo detection will be 'None' for text-only input. Respond in ${languageName}.`,
        config: {
          systemInstruction: instruction,
          responseMimeType: "application/json",
          responseSchema: responseSchema,
        },
      });
    } else {
      // Input is base64 string
      const base64Data = input.includes("base64,") ? input.split("base64,")[1] : input;

      response = await ai.models.generateContent({
        model: modelId,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Data,
              },
            },
            {
              text: `Analyze this product image. Extract text via OCR if needed to find ingredients and nutrition facts. Inspect the image closely for Halal logos and verify their authenticity.${dietaryContext}. Provide specific Halal and healthier alternatives. Respond in ${languageName}.`,
            },
          ],
        },
        config: {
          systemInstruction: instruction,
          responseMimeType: "application/json",
          responseSchema: responseSchema,
        },
      });
    }

    if (!response.text) {
      throw new Error("No response generated from AI.");
    }

    const result = JSON.parse(response.text) as AnalysisResult;
    
    // Attach image URL if available
    if (mode === 'image') {
      result.imageUrl = input;
    } else if (providedImageUrl) {
      result.imageUrl = providedImageUrl;
    }

    return result;

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    throw error;
  }
};

export const chatWithGemini = async (
  message: string | { mimeType: string; data: string },
  languageCode: LanguageCode,
  history: Content[]
) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = "gemini-3-pro-preview";
  const languageName = getLanguageName(languageCode);
  
  const systemInstruction = `You are the HalalGuard AI Assistant.
  Your role is to help users identify if food products are Halal and Healthy.
  
  When a user asks about a product or provides ingredients:
  1. Determine Halal Status (Halal, Haram, Doubtful). Look for pork, alcohol, non-halal E-numbers (E120, E904, etc).
  2. Determine Health Status (Healthy, Moderate, Unhealthy). Look for sugar, trans fats, additives.
  3. Provide a brief Health Score estimate (0-100).
  4. Explain the health effects and reasoning detailedly.
  
  **Voice Interaction Rules:**
  - If the user provides audio input, **detect the language spoken** (e.g., Urdu, Hindi, English).
  - **Always respond in text in the same language** that the user spoke.
  - If the input is text, respond in ${languageName} unless the user explicitly asks for another language.
  
  Be polite, helpful, and accurate.
  `;

  const chat = ai.chats.create({
    model: model,
    history: history,
    config: {
      systemInstruction: systemInstruction,
    }
  });

  const msgContent: string | Part[] = typeof message === 'string' 
    ? message 
    : [{ inlineData: { mimeType: message.mimeType, data: message.data } }];

  const result = await chat.sendMessage({ message: msgContent });
  return result.text;
};

export const getIngredientExplanation = async (
  ingredientName: string,
  languageCode: LanguageCode
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const modelId = "gemini-2.5-flash";
  const languageName = getLanguageName(languageCode);

  const prompt = `Explain strictly the health risks and potential harm of the ingredient "${ingredientName}" in ${languageName}. Keep the explanation concise (2-3 sentences), factual, and easy to understand. Do not add intro or outro.`;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
    });
    return response.text || "No explanation available.";
  } catch (error) {
    console.error("Error explaining ingredient:", error);
    return "Failed to retrieve explanation.";
  }
};