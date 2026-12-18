import { BadRequestException } from '@nestjs/common';

export function getSharedGeminiApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new BadRequestException(
      'The shared Gemini API key is not configured. Set GEMINI_API_KEY in the server environment.',
    );
  }
  return apiKey;
}
