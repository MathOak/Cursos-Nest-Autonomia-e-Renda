import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { Role } from '../../auth/enums/role.enum';

@Schema({ timestamps: true })
export class Usuario {
  @Prop({ required: true, trim: true })
  nome!: string;
  @Prop({ required: true, unique: true, trim: true, lowercase: true })
  email!: string;
  @Prop({ required: true, select: false })
  senha!: string;
  @Prop({ default: true })
  ativo!: boolean;

  @Prop({ type: [String], enum: Role, default: [Role.USER] })
  roles!: Role[];
}

export type UsuarioDocument = HydratedDocument<Usuario>;
export const UsuarioSchema = SchemaFactory.createForClass(Usuario);

UsuarioSchema.pre<UsuarioDocument>(
  'save',
  async function (this: UsuarioDocument) {
    if (!this.isModified('senha')) {
      return;
    }
    const salt = await bcrypt.genSalt(10);
    this.senha = await bcrypt.hash(this.senha, salt);
  }
);
