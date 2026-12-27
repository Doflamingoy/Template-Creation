import { Body, Controller, Get, Headers, Param, Post, Put } from '@nestjs/common';
import { SaveSiteDto } from './dto/save-site.dto.js';
import { SitesService } from './sites.service.js';

/**
 * Sites saved from the editor, shared by short code.
 *
 * Mounted under /auth only because the hosting proxy forwards just /auth/* to the API
 * today; nothing here needs a login. Move it to /sites once the proxy forwards that too.
 */
@Controller('auth/sites')
export class SitesController {
  constructor(private readonly sites: SitesService) {}

  @Post()
  create(@Body() dto: SaveSiteDto) {
    return this.sites.create(dto.data);
  }

  @Get(':ref')
  get(@Param('ref') ref: string) {
    return this.sites.get(ref);
  }

  @Put(':ref')
  update(
    @Param('ref') ref: string,
    @Headers('x-edit-key') editKey: string | undefined,
    @Body() dto: SaveSiteDto,
  ) {
    return this.sites.update(ref, editKey, dto.data);
  }
}
