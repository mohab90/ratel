import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { QuranService } from './quran.service';

@ApiTags('Quran')
@Controller('quran')
export class QuranController {
  constructor(private readonly quran: QuranService) {}

  @Get('surahs')
  surahs(): Promise<unknown> {
    return this.quran.surahs();
  }

  @Get('surahs/:id/ayahs')
  ayahs(@Param('id') id: string): Promise<unknown> {
    return this.quran.ayahs(id);
  }

  @Get('pages/:page')
  page(@Param('page') page: string): Promise<unknown> {
    return this.quran.page(page);
  }
}

