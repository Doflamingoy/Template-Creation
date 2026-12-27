import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { FigmaLinkDto } from './dto/figma-link.dto.js';
import { FigmaService } from './figma.service.js';

/**
 * Import Preset from a Figma link: the file's color tokens by mode, and its asset library
 * images.
 *
 * Mounted under /auth only because the hosting proxy forwards just /auth/* to the API
 * today (see SitesController); nothing here needs a login.
 */
@Controller('auth/figma')
export class FigmaController {
  constructor(private readonly figma: FigmaService) {}

  @Post('colors')
  @HttpCode(200)
  colors(@Body() dto: FigmaLinkDto) {
    return this.figma.colors(dto.url);
  }
}
