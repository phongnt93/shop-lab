import { Body, Controller, ForbiddenException, Get, Headers, Param, Post } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { CreateProductDto } from './dto';

@Controller('products')
export class ProductsController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  list() {
    return this.catalog.list();
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.catalog.get(id);
  }

  @Post()
  create(@Body() dto: CreateProductDto, @Headers('x-user-role') role?: string) {
    if (role !== 'admin') throw new ForbiddenException('admin role required');
    return this.catalog.create(dto);
  }
}
