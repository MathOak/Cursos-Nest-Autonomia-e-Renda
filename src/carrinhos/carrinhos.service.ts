import {
  BadRequestException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { CreateCarrinhoDto } from './dto/create-carrinho.dto';
import { UpdateCarrinhoDto } from './dto/update-carrinho.dto';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model, Types } from 'mongoose';
import { Produto } from '../produtos/schema/produto.schema';
import { Carrinho } from './schemas/carrinho.schema';

@Injectable()
export class CarrinhosService {
  constructor(
    @InjectModel('produto') readonly produtoModel: Model<Produto>,
    @InjectModel('carrinho') readonly carrinhoModel: Model<Carrinho>
  ) {}
  create(createCarrinhoDto: CreateCarrinhoDto) {
    return 'This action adds a new carrinho' + createCarrinhoDto.produtoId;
  }

  findAll() {
    return `This action returns all carrinhos`;
  }

  findOne(id: number) {
    return `This action returns a #${id} carrinho`;
  }

  update(id: number, updateCarrinhoDto: UpdateCarrinhoDto) {
    return `This action updates a #${id} ${updateCarrinhoDto.produtoId} carrinho`;
  }

  remove(id: number) {
    return `This action removes a #${id} carrinho`;
  }

  async adicionarAoCarrinho(
    usuarioId: string,
    produtoId: string,
    quantidade: number
  ) {
    const produto = await this.produtoModel.findById(produtoId).exec();
    if (!produto) throw new NotFoundException('Produto não encontrado.');
    if (!produto.ativo)
      throw new BadRequestException('Produto inativo no catálogo.');
    if (produto.estoque < quantidade)
      throw new BadRequestException('Estoque insuficiente.');
    let carrinho = await this.carrinhoModel
      .findOne({ usuario: new mongoose.Types.ObjectId(usuarioId) })
      .exec();
    if (!carrinho)
      carrinho = new this.carrinhoModel({ usuario: usuarioId } as any);
    const idx = carrinho.itens.findIndex(
      (i) => i.produto.toString() === produtoId
    );
    if (idx > -1) {
      carrinho.itens[idx].quantidade += quantidade;
      carrinho.itens[idx].subtotal =
        carrinho.itens[idx].quantidade * produto.preco;
    } else {
      carrinho.itens.push({
        produto: produto._id as Types.ObjectId,
        quantidade,
        subtotal: quantidade * produto.preco
      });
    }
    await carrinho.save(); // Aciona o pre('save') do valorTotal
    return this.buscarCarrinho(usuarioId);
  }
}
