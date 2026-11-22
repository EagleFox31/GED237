import { test, expect } from '@playwright/test';
import {
  NOTIFICATIONS_SUBPROTOCOL,
  notificationsSocketProtocols,
  notificationsSocketUrl,
  openNotificationsSocket,
} from '../../lib/notificationsSocket';

test.describe('notificationsSocketUrl', () => {
  test('API relative (/api/v1) : adresse absolue sur l’hôte de la page', () => {
    expect(notificationsSocketUrl('/api/v1', 'http://ged.local/documents')).toBe('ws://ged.local/api/v1/notifications/ws');
  });
  test('basename /edossier de la page : absent de l’adresse de l’API', () => {
    expect(notificationsSocketUrl('/api/v1', 'http://ged.local/edossier/dashboard')).toBe(
      'ws://ged.local/api/v1/notifications/ws',
    );
  });
  test('page en https → wss, port gardé, paramètres de la page ignorés', () => {
    expect(notificationsSocketUrl('/api/v1/', 'https://ged.example.cm:8443/tasks?x=1')).toBe(
      'wss://ged.example.cm:8443/api/v1/notifications/ws',
    );
  });
  test('API absolue en http : son hôte et son port, pas ceux de la page', () => {
    expect(notificationsSocketUrl('http://localhost:8000/api/v1', 'http://localhost:5173/')).toBe(
      'ws://localhost:8000/api/v1/notifications/ws',
    );
  });
  test('API absolue en https → wss', () => {
    expect(notificationsSocketUrl('https://api.example.cm/api/v1', 'http://localhost:5173/')).toBe(
      'wss://api.example.cm/api/v1/notifications/ws',
    );
  });
});

test.describe('notificationsSocketProtocols', () => {
  test('sous-protocole ged.bearer puis le jeton, tel quel', () => {
    expect(NOTIFICATIONS_SUBPROTOCOL).toBe('ged.bearer');
    expect(notificationsSocketProtocols('eyJhbGciOi.eyJzdWIi.c2lnbmF0dXJl-_')).toEqual([
      'ged.bearer',
      'eyJhbGciOi.eyJzdWIi.c2lnbmF0dXJl-_',
    ]);
  });
});

test.describe('openNotificationsSocket', () => {
  test('le navigateur refuse : null, sans exception ni jeton dans la console', () => {
    const warnings: unknown[][] = [];
    const original = console.warn;
    console.warn = (...args: unknown[]) => {
      warnings.push(args);
    };
    try {
      const socket = openNotificationsSocket('/api/v1', 'http://ged.local/', 'secret-jeton', () => {
        throw new SyntaxError("Failed to construct 'WebSocket'");
      });
      expect(socket).toBeNull();
    } finally {
      console.warn = original;
    }
    expect(warnings).toHaveLength(1);
    expect(JSON.stringify(warnings)).not.toContain('secret-jeton');
  });

  test('le constructeur reçoit l’adresse sans jeton et les sous-protocoles', () => {
    const calls: { url: string; protocols: string[] }[] = [];
    const fake = {} as WebSocket;
    const socket = openNotificationsSocket('/api/v1', 'https://ged.local/', 'abc', (url, protocols) => {
      calls.push({ url, protocols });
      return fake;
    });
    expect(socket).toBe(fake);
    expect(calls).toEqual([{ url: 'wss://ged.local/api/v1/notifications/ws', protocols: ['ged.bearer', 'abc'] }]);
    expect(calls[0]?.url).not.toContain('abc');
    expect(calls[0]?.url).not.toContain('token');
  });
});
