import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AmbilightApi } from '../AmbilightApi';

describe('AmbilightApi', () => {
  let api: AmbilightApi;
  let client: { request: ReturnType<typeof vi.fn> };
  let menu: {
    getMenuStructureItem: ReturnType<typeof vi.fn>;
    getCurrentSetting: ReturnType<typeof vi.fn>;
    setMenuItemSetting: ReturnType<typeof vi.fn>;
  };

  const ok = (data: unknown) => ({ success: true, data });
  const ko = () => ({ success: false, error: new Error('boom') });

  beforeEach(() => {
    client = { request: vi.fn() };
    menu = {
      getMenuStructureItem: vi.fn().mockResolvedValue({ node_id: 42, type: 'NUMERIC' }),
      getCurrentSetting: vi.fn().mockResolvedValue([{ value: { data: { value: 5 } } }]),
      setMenuItemSetting: vi.fn().mockResolvedValue(undefined),
    };
    api = new AmbilightApi(client as any, menu as any);
  });

  describe('brightness', () => {
    it('should set brightness through the menu item', async () => {
      await api.setBrightness(7);

      expect(menu.getMenuStructureItem).toHaveBeenCalledWith('ambilight_brightness');
      expect(menu.setMenuItemSetting).toHaveBeenCalledWith({ node_id: 42, type: 'NUMERIC' }, 7);
    });

    it('should reject an invalid brightness', async () => {
      await expect(api.setBrightness(11 as any)).rejects.toThrow();
      expect(menu.setMenuItemSetting).not.toHaveBeenCalled();
    });

    it('should return brightness information', async () => {
      expect(await api.getBrightnessInformation()).toEqual({ data: { value: 5 } });
      expect(menu.getCurrentSetting).toHaveBeenCalledWith(42);
    });

    it('should return the brightness value', async () => {
      expect(await api.getBrightnessValue()).toBe(5);
    });

    it('should return 0 when brightness data is missing', async () => {
      menu.getCurrentSetting.mockResolvedValue([{ value: {} }]);
      expect(await api.getBrightnessValue()).toBe(0);
    });

    it('should increase brightness by one', async () => {
      await api.increaseBrightness();
      expect(menu.setMenuItemSetting).toHaveBeenCalledWith(expect.anything(), 6);
    });

    it('should cap brightness at 10', async () => {
      menu.getCurrentSetting.mockResolvedValue([{ value: { data: { value: 10 } } }]);
      await api.increaseBrightness();
      expect(menu.setMenuItemSetting).toHaveBeenCalledWith(expect.anything(), 10);
    });

    it('should decrease brightness by one', async () => {
      await api.decreaseBrightness();
      expect(menu.setMenuItemSetting).toHaveBeenCalledWith(expect.anything(), 4);
    });

    it('should floor brightness at 0', async () => {
      menu.getCurrentSetting.mockResolvedValue([{ value: { data: { value: 0 } } }]);
      await api.decreaseBrightness();
      expect(menu.setMenuItemSetting).toHaveBeenCalledWith(expect.anything(), 0);
    });
  });

  describe('mode', () => {
    it('should get the mode', async () => {
      client.request.mockResolvedValue(ok({ current: 'manual' }));
      expect(await api.getMode()).toEqual({ current: 'manual' });
      expect(client.request).toHaveBeenCalledWith('ambilight/mode');
    });

    it('should throw when getting the mode fails', async () => {
      client.request.mockResolvedValue(ko());
      await expect(api.getMode()).rejects.toThrow('boom');
    });

    it('should set the mode', async () => {
      client.request.mockResolvedValue(ok({}));
      await api.setMode('internal');
      expect(client.request).toHaveBeenCalledWith('ambilight/mode', { method: 'POST', data: { current: 'internal' } });
    });

    it('should reject an invalid mode', async () => {
      await expect(api.setMode('nope' as any)).rejects.toThrow();
      expect(client.request).not.toHaveBeenCalled();
    });
  });

  describe('current configuration', () => {
    it('should set follow video mode', async () => {
      client.request.mockResolvedValue(ok({}));
      await api.setFollowVideoMode('GAME');
      expect(client.request).toHaveBeenCalledWith('ambilight/currentconfiguration', {
        method: 'POST',
        data: { styleName: 'FOLLOW_VIDEO', isExpert: false, menuSetting: 'GAME' },
      });
    });

    it('should reject an invalid follow video mode', async () => {
      await expect(api.setFollowVideoMode('X' as any)).rejects.toThrow();
    });

    it('should set follow audio mode', async () => {
      client.request.mockResolvedValue(ok({}));
      await api.setFollowAudioMode('VU_METER');
      expect(client.request).toHaveBeenCalledWith('ambilight/currentconfiguration', {
        method: 'POST',
        data: { styleName: 'FOLLOW_AUDIO', isExpert: false, menuSetting: 'VU_METER' },
      });
    });

    it('should reject an invalid follow audio mode', async () => {
      await expect(api.setFollowAudioMode('X' as any)).rejects.toThrow();
    });

    it('should turn off', async () => {
      client.request.mockResolvedValue(ok({}));
      await api.turnOff();
      expect(client.request).toHaveBeenCalledWith('ambilight/currentconfiguration', {
        method: 'POST',
        data: { styleName: 'OFF', isExpert: false, menuSetting: undefined },
      });
    });

    it('should get the configuration', async () => {
      client.request.mockResolvedValue(ok({ styleName: 'OFF' }));
      expect(await api.getConfiguration()).toEqual({ styleName: 'OFF' });
    });

    it('should throw when getting the configuration fails', async () => {
      client.request.mockResolvedValue(ko());
      await expect(api.getConfiguration()).rejects.toThrow('boom');
    });
  });

  describe('colors', () => {
    it('should set a static color from hex', async () => {
      client.request.mockResolvedValue(ok({}));
      await api.setStaticColor('#FF8800');

      expect(client.request).toHaveBeenNthCalledWith(1, 'ambilight/mode', {
        method: 'POST',
        data: { current: 'manual' },
      });
      expect(client.request).toHaveBeenNthCalledWith(2, 'ambilight/cached', {
        method: 'POST',
        data: { r: 255, g: 136, b: 0 },
      });
      expect(menu.setMenuItemSetting).not.toHaveBeenCalled();
    });

    it('should apply brightness before the color when provided', async () => {
      client.request.mockResolvedValue(ok({}));
      await api.setStaticColor('00ff00', { brightness: 3 });

      expect(menu.setMenuItemSetting).toHaveBeenCalledWith(expect.anything(), 3);
      expect(client.request).toHaveBeenLastCalledWith('ambilight/cached', {
        method: 'POST',
        data: { r: 0, g: 255, b: 0 },
      });
    });

    it('should throw when setting the cached color fails', async () => {
      client.request.mockResolvedValue(ko());
      await expect(api.setCachedColor({ r: 1, g: 2, b: 3 })).rejects.toThrow('boom');
    });

    it('should get the cached state', async () => {
      client.request.mockResolvedValue(ok({ layer1: {} }));
      expect(await api.getCachedState()).toEqual({ layer1: {} });
      expect(client.request).toHaveBeenCalledWith('ambilight/cached');
    });

    it('should throw when getting the cached state fails', async () => {
      client.request.mockResolvedValue(ko());
      await expect(api.getCachedState()).rejects.toThrow('boom');
    });
  });

  describe('ambiHue', () => {
    it('should get the AmbiHue state', async () => {
      client.request.mockResolvedValue(ok({ power: 'On' }));
      expect(await api.getAmbiHue()).toEqual({ power: 'On' });
      expect(client.request).toHaveBeenCalledWith('HueLamp/power');
    });

    it('should throw when getting AmbiHue fails', async () => {
      client.request.mockResolvedValue(ko());
      await expect(api.getAmbiHue()).rejects.toThrow('boom');
    });
  });

  describe('getFullInformation', () => {
    it('should aggregate all ambilight information', async () => {
      client.request.mockImplementation(async (url: string) => {
        const map: Record<string, unknown> = {
          'ambilight/currentconfiguration': { styleName: 'OFF' },
          'ambilight/mode': { current: 'manual' },
          'ambilight/cached': { layer1: {} },
          'HueLamp/power': { power: 'On' },
        };
        return ok(map[url]);
      });

      expect(await api.getFullInformation()).toEqual({
        configuration: { styleName: 'OFF' },
        brightness: { data: { value: 5 } },
        currentBrightness: 5,
        mode: { current: 'manual' },
        cached: { layer1: {} },
        ambiHue: { power: 'On' },
      });
    });

    it('should reject when one call fails', async () => {
      client.request.mockResolvedValue(ko());
      await expect(api.getFullInformation()).rejects.toThrow('boom');
    });
  });

  describe('getFullInformation fallbacks', () => {
    it('should return null and 0 for missing data', async () => {
      client.request.mockResolvedValue(ok(undefined));
      menu.getCurrentSetting.mockResolvedValue([{ value: {} }]);

      expect(await api.getFullInformation()).toEqual({
        configuration: null,
        brightness: {},
        currentBrightness: 0,
        mode: null,
        cached: null,
        ambiHue: null,
      });
    });
  });
});
