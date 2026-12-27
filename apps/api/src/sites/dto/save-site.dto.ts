import { IsObject } from 'class-validator';

export class SaveSiteDto {
  /** The editor's whole saved site; shape-checked in SitesService. */
  @IsObject()
  data!: Record<string, unknown>;
}
