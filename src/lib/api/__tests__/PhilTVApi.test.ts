import { describe, expect, it } from 'vitest';
import { AmbilightApi } from '../AmbilightApi';
import { InputApi } from '../InputApi';
import { MenuApi } from '../MenuApi';
import { PhilTVApi } from '../PhilTVApi';
import { SystemApi } from '../SystemApi';

describe('PhilTVApi', () => {
  const params = { apiUrl: 'https://192.168.1.10:1926/6', user: 'user', password: 'pass' };

  it('should expose all sub-APIs', () => {
    const api = new PhilTVApi(params);

    expect(api.menu).toBeInstanceOf(MenuApi);
    expect(api.system).toBeInstanceOf(SystemApi);
    expect(api.input).toBeInstanceOf(InputApi);
    expect(api.ambilight).toBeInstanceOf(AmbilightApi);
    expect(api.digestClient.request).toBeTypeOf('function');
  });

  it('should share one digest client with the sub-APIs', () => {
    const api = new PhilTVApi(params);

    expect(api.ambilight.digestClient).toBe(api.digestClient);
  });

  it('should throw on invalid params', () => {
    expect(() => new PhilTVApi({ ...params, apiUrl: 'nope' })).toThrow();
    expect(() => new PhilTVApi({ ...params, user: '' })).toThrow();
  });
});
