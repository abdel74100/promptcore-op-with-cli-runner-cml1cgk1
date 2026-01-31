import { applyDecorators } from '@nestjs/common';
import { ApiBody, ApiConsumes } from '@nestjs/swagger';

export function ApiFileUpload(fieldName = 'file', required = true) {
  return applyDecorators(
    ApiConsumes('multipart/form-data'),
    ApiBody({
      required,
      schema: {
        type: 'object',
        properties: {
          [fieldName]: {
            type: 'string',
            format: 'binary',
          },
        },
      },
    }),
  );
}

export function ApiMultipleFileUpload(fieldName = 'files', required = true, maxCount = 10) {
  return applyDecorators(
    ApiConsumes('multipart/form-data'),
    ApiBody({
      required,
      schema: {
        type: 'object',
        properties: {
          [fieldName]: {
            type: 'array',
            items: {
              type: 'string',
              format: 'binary',
            },
            maxItems: maxCount,
          },
        },
      },
    }),
  );
}

export function ApiFileFields(...fields: Array<{ name: string; maxCount?: number }>) {
  const properties = fields.reduce((acc, field) => {
    acc[field.name] = {
      type: field.maxCount && field.maxCount > 1 ? 'array' : 'string',
      format: 'binary',
      ...(field.maxCount && field.maxCount > 1 ? { maxItems: field.maxCount } : {}),
    };
    return acc;
  }, {} as Record<string, any>);

  return applyDecorators(
    ApiConsumes('multipart/form-data'),
    ApiBody({
      schema: {
        type: 'object',
        properties,
      },
    }),
  );
}
