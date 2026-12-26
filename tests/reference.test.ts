import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import reference from './reference-v006.json';

const sha256 = (contenu: string) => createHash('sha256').update(contenu).digest('hex');

test.each(Object.entries(reference.donnees))('données %s identiques à la V006', (table, hash) => {
  const contenu: unknown = JSON.parse(readFileSync(`data/${table}.json`, 'utf8'));
  expect(sha256(JSON.stringify(contenu))).toBe(hash);
});

test.each(Object.entries(reference.charte))('%s identique à la charte V006', (fichier, hash) => {
  expect(sha256(readFileSync(fichier, 'utf8').replace(/\r\n?/g, '\n'))).toBe(hash);
});
