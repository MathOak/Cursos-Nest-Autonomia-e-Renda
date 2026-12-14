import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { Role } from '../../auth/enums/role.enum';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const algorithm = 'aes-256-gcm';

// Converte a chave configurada no ambiente para o tamanho exigido pelo AES-256.
const getEncryptionKey = (): Buffer => {
  const secret = process.env.MONGO_ENC_KEY;
  if (!secret) return Buffer.alloc(32);
  return Buffer.from(secret.padEnd(32, '0').slice(0, 32), 'utf8');
};

// Criptografa um dado sensível e guarda IV, autenticação e conteúdo em uma única string.
const encryptField = (value: string): string => {
  const iv = randomBytes(12);
  const cipher = createCipheriv(algorithm, getEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(value, 'utf8'),
    cipher.final()
  ]);
  return `${iv.toString('hex')}:${cipher
    .getAuthTag()
    .toString('hex')}:${encrypted.toString('hex')}`;
};

// Separa IV, tag de autenticação e dados criptografados para restaurar o texto original.
const decryptField = (value: string): string => {
  try {
    const [ivHex, tagHex, encryptedHex] = value.split(':');
    const decipher = createDecipheriv(
      algorithm,
      getEncryptionKey(),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    return Buffer.concat([
      decipher.update(Buffer.from(encryptedHex, 'hex')),
      decipher.final()
    ]).toString('utf8');
  } catch {
    return '[indisponivel]';
  }
};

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
  @Prop({ select: false })
  refreshTokenHash?: string;
  @Prop()
  cpf?: string;
  @Prop()
  enderecoEntrega?: string;
  @Prop({ required: true, default: '1.0' })
  termoVersaoAceita!: string;
  @Prop()
  dataConsentimento?: Date;
  @Prop()
  dataExclusao?: Date;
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

// Hook executado antes de salvar: criptografa CPF e endereço somente quando são modificados.
UsuarioSchema.pre<UsuarioDocument>('save', function (this: UsuarioDocument) {
  if (this.isModified('cpf') && this.cpf && !this.cpf.includes(':')) {
    this.cpf = encryptField(this.cpf);
  }
  if (
    this.isModified('enderecoEntrega') &&
    this.enderecoEntrega &&
    !this.enderecoEntrega.includes(':')
  ) {
    this.enderecoEntrega = encryptField(this.enderecoEntrega);
  }
});

UsuarioSchema.set('toJSON', {
  transform: (_doc, ret) => {
    const safeRet = ret as unknown as Record<string, unknown>;
    if (typeof safeRet.cpf === 'string') {
      safeRet.cpf = decryptField(safeRet.cpf);
    }
    if (typeof safeRet.enderecoEntrega === 'string') {
      safeRet.enderecoEntrega = decryptField(safeRet.enderecoEntrega);
    }
    delete safeRet.senha;
    delete safeRet.refreshTokenHash;
    return safeRet;
  }
});
