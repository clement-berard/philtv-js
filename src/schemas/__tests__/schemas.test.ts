import { describe, expect, it } from 'vitest';
import {
  ambilightBrightnessChoicesSchema,
  ambilightFollowAudioModeSchema,
  ambilightFollowVideoModeSchema,
  ambilightModesSchema,
  inputKeysSchema,
} from '../jointspace.schema';
import { philTVApiParamsSchemas } from '../philtvApi.schema';

describe('philTVApiParamsSchemas', () => {
  const valid = { apiUrl: 'https://192.168.1.10:1926/6', user: 'u', password: 'p' };

  it('should accept valid params', () => {
    expect(philTVApiParamsSchemas.parse(valid)).toEqual(valid);
  });

  it('should reject an invalid url', () => {
    expect(() => philTVApiParamsSchemas.parse({ ...valid, apiUrl: 'not-a-url' })).toThrow();
  });

  it('should reject an empty user', () => {
    expect(() => philTVApiParamsSchemas.parse({ ...valid, user: '' })).toThrow();
  });

  it('should reject an empty password', () => {
    expect(() => philTVApiParamsSchemas.parse({ ...valid, password: '' })).toThrow();
  });
});

describe('jointspace schemas', () => {
  it('should validate input keys', () => {
    expect(inputKeysSchema.parse('Home')).toBe('Home');
    expect(() => inputKeysSchema.parse('Nope')).toThrow();
  });

  it('should validate follow video modes', () => {
    expect(ambilightFollowVideoModeSchema.parse('GAME')).toBe('GAME');
    expect(() => ambilightFollowVideoModeSchema.parse('Nope')).toThrow();
  });

  it('should validate follow audio modes', () => {
    expect(ambilightFollowAudioModeSchema.parse('VU_METER')).toBe('VU_METER');
    expect(() => ambilightFollowAudioModeSchema.parse('Nope')).toThrow();
  });

  it('should validate brightness choices from 0 to 10', () => {
    expect(ambilightBrightnessChoicesSchema.parse(0)).toBe(0);
    expect(ambilightBrightnessChoicesSchema.parse(10)).toBe(10);
    expect(() => ambilightBrightnessChoicesSchema.parse(11)).toThrow();
    expect(() => ambilightBrightnessChoicesSchema.parse(-1)).toThrow();
  });

  it('should validate ambilight modes', () => {
    expect(ambilightModesSchema.parse('manual')).toBe('manual');
    expect(() => ambilightModesSchema.parse('Nope')).toThrow();
  });
});
