import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength
} from 'class-validator';

export class CreateUsuarioDto {
  @IsString()
  @IsNotEmpty()
  nome!: string;
  @IsEmail()
  @IsNotEmpty()
  email!: string;
  @IsString()
  @MinLength(6)
  senha!: string;
  @IsOptional()
  @IsString()
  cpf?: string;
  @IsOptional()
  @IsString()
  enderecoEntrega?: string;
  @IsOptional()
  @IsString()
  termoVersaoAceita?: string;
}
