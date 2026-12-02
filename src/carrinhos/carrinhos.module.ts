import { Module } from '@nestjs/common';
import { CarrinhosService } from './carrinhos.service';
import { CarrinhosController } from './carrinhos.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Produto, ProdutoSchema } from '../produtos/schema/produto.schema';
import { Carrinho, CarrinhoSchema } from './schemas/carrinho.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Produto.name, schema: ProdutoSchema },
      { name: Carrinho.name, schema: CarrinhoSchema }
    ])
  ],
  controllers: [CarrinhosController],
  providers: [CarrinhosService]
})
export class CarrinhosModule {}
