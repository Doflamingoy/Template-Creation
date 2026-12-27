import { IsString, MaxLength } from 'class-validator';

export class FigmaLinkDto {
  /** A figma.com file link; checked in FigmaService. */
  @IsString()
  @MaxLength(2048)
  url!: string;
}
