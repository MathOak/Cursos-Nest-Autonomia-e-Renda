import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards
} from '@nestjs/common';
import { CarrinhosService } from './carrinhos.service';
import { CreateCarrinhoDto } from './dto/create-carrinho.dto';
import { UpdateCarrinhoDto } from './dto/update-carrinho.dto';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';

@Controller('carrinhos')
export class CarrinhosController {
  constructor(private readonly carrinhosService: CarrinhosService) {}

  @Post()
  create(@Body() createCarrinhoDto: CreateCarrinhoDto) {
    return this.carrinhosService.create(createCarrinhoDto);
  }

  @Post('adicionar/:usuarioId/:produtoId/:quantidade')
  adicionarAoCarrinho(
    @Param('usuarioId') usuarioId: string,
    @Param('produtoId') produtoId: string,
    @Param('quantidade') quantidade: number
  ) {
    return this.carrinhosService.adicionarAoCarrinho(
      usuarioId,
      produtoId,
      quantidade
    );
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  findAll() {
    return this.carrinhosService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.carrinhosService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCarrinhoDto: UpdateCarrinhoDto
  ) {
    return this.carrinhosService.update(+id, updateCarrinhoDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.carrinhosService.remove(+id);
  }
}
