import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601, IsOptional, IsString, Matches, ValidateIf } from 'class-validator';
import { StrictInt } from '@/common/validation';
import { isSet } from './life-text';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** An optional day (`YYYY-MM-DD`), null to clear it. */
export function LifeDateProperty(description: string, required = false): PropertyDecorator {
  return applyDecorators(
    ApiProperty({ type: String, format: 'date', nullable: !required, required, example: '2019-03-01', description }),
    ...(required ? [] : [IsOptional(), ValidateIf(isSet)]),
    IsString(),
    Matches(DATE_PATTERN),
    IsISO8601({ strict: true }),
  );
}

/** The life era whose dates an area or a metric takes, null for dates of its own. */
export function LifeEraProperty(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({
      type: Number,
      nullable: true,
      required: false,
      example: 4,
      description: 'A life era of the writer’s: its first and last days become the dates, kept in step when the era changes; null for dates of its own',
    }),
    IsOptional(),
    ValidateIf(isSet),
    StrictInt(),
  );
}

/** The first day an area or a metric is tracked, as answered. */
export const StartsOnResponse = (): PropertyDecorator =>
  ApiProperty({ type: String, format: 'date', nullable: true, example: '2019-03-01', description: 'The first day it is tracked; null for no start' });

/** The last day an area or a metric is tracked, as answered. */
export const EndsOnResponse = (): PropertyDecorator =>
  ApiProperty({ type: String, format: 'date', nullable: true, example: null, description: 'The last day it is tracked; null while it goes on' });

/** The life era an area's or a metric's dates come from, as answered. */
export const EraIdResponse = (): PropertyDecorator =>
  ApiProperty({ type: Number, nullable: true, example: null, description: 'The life era its dates come from; null for dates of its own' });
