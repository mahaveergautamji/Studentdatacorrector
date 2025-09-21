'use server';

/**
 * @fileOverview A name correction suggestion AI agent.
 *
 * - getNameCorrectionSuggestions - A function that suggests name corrections based on spelling variations and cultural naming conventions.
 * - NameCorrectionSuggestionsInput - The input type for the getNameCorrectionSuggestions function.
 * - NameCorrectionSuggestionsOutput - The return type for the getNameCorrectionSuggestions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const NameCorrectionSuggestionsInputSchema = z.object({
  name: z.string().describe('The name to be corrected.'),
  context: z.string().optional().describe('Additional context about the name, such as the student\'s country of origin or cultural background.'),
});
export type NameCorrectionSuggestionsInput = z.infer<typeof NameCorrectionSuggestionsInputSchema>;

const NameCorrectionSuggestionsOutputSchema = z.object({
  correctedName: z.string().describe('The suggested corrected name.'),
  reason: z.string().describe('The reason for the suggested correction.'),
  confidence: z.number().describe('A confidence score (0-1) indicating the likelihood that the suggested correction is accurate.'),
});
export type NameCorrectionSuggestionsOutput = z.infer<typeof NameCorrectionSuggestionsOutputSchema>;

export async function getNameCorrectionSuggestions(input: NameCorrectionSuggestionsInput): Promise<NameCorrectionSuggestionsOutput> {
  return nameCorrectionSuggestionsFlow(input);
}

const nameCorrectionSuggestionsPrompt = ai.definePrompt({
  name: 'nameCorrectionSuggestionsPrompt',
  input: {schema: NameCorrectionSuggestionsInputSchema},
  output: {schema: NameCorrectionSuggestionsOutputSchema},
  prompt: `You are an AI assistant specializing in identifying and suggesting corrections for names that may contain spelling errors, transliteration issues, or cultural naming convention discrepancies.

  Given the name "{{name}}" and the optional context "{{context}}", analyze the name and suggest a corrected version, along with a reason for the correction and a confidence score.

  Consider common spelling variations, cultural naming conventions, and potential errors during data entry.

  Output the corrected name, the reason for the correction, and a confidence score between 0 and 1.
  `,
});

const nameCorrectionSuggestionsFlow = ai.defineFlow(
  {
    name: 'nameCorrectionSuggestionsFlow',
    inputSchema: NameCorrectionSuggestionsInputSchema,
    outputSchema: NameCorrectionSuggestionsOutputSchema,
  },
  async input => {
    const {output} = await nameCorrectionSuggestionsPrompt(input);
    return output!;
  }
);
