import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';
import { Produto } from '../../produtos/schema/produto.schema';
import { Usuario } from '../../usuarios/schemas/usuarios.schema';

@Schema({ timestamps: true })
export class Carrinho {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuarios',
    required: true,
    unique: true
  })
  usuario!: Usuario;

  @Prop([
    {
      produto: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Produto',
        required: true
      },
      quantidade: { type: Number, required: true, min: 1, default: 1 },
      subtotal: { type: Number, default: 0 }
    }
  ])
  itens!: { produto: Produto; quantidade: number; subtotal: number }[];

  @Prop({ default: 0 })
  totalValor!: number;
}

export type CarrinhoDocument = HydratedDocument<Carrinho>;
export const CarrinhoSchema = SchemaFactory.createForClass(Carrinho);

CarrinhoSchema.pre<CarrinhoDocument>('save', function (this: CarrinhoDocument) {
  this.totalValor = (this.itens || []).reduce(
    (acc, item) => acc + (item.subtotal || 0),
    0
  );
});
