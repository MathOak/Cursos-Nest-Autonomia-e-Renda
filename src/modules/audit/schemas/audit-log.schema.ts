import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true })
export class AuditLog {
  @Prop({ required: true })
  userId!: string;
  @Prop({ required: true })
  action!: string;
  @Prop()
  ip?: string;
  @Prop({ required: true, default: () => new Date() })
  timestamp!: Date;
}

export type AuditLogDocument = HydratedDocument<AuditLog>;
export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
