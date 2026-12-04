import { IsString, IsNotEmpty, MinLength, IsOptional, MaxLength } from 'class-validator';

export class SetupVaultDto {
  @IsString()
  @MinLength(12)
  masterPassword!: string;
}

export class UnlockVaultDto {
  @IsString()
  @IsNotEmpty()
  masterPassword!: string;
}

export class AddVaultEntryDto {
  @IsString()
  @IsNotEmpty()
  masterPassword!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  label!: string;

  @IsString()
  username!: string;

  @IsString()
  password!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
