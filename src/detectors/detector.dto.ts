import { IsString, IsNotEmpty, MaxLength, IsIn } from 'class-validator';

// Shared request/response shapes across all three detectors. Each detector's
// own DTO extends/reuses this rather than redefining the same fields three
// times with slightly different names.

export class AssessRequestDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(20000) // generous — code snippets can be long; still bounded to avoid abuse
  content!: string;

  @IsIn(['gemini', 'openrouter'])
  provider!: 'gemini' | 'openrouter';

  @IsString()
  @IsNotEmpty()
  modelId!: string;
}
