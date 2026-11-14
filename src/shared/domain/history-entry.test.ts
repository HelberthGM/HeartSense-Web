import { describe, expect, it } from 'vitest';

import { getRhythmStatus, supportsSpo2 } from './history-entry';

const NO_FINDINGS = { afDetected: false, tachycardiaDetected: false, hasAfInference: true };

describe('getRhythmStatus', () => {
  it('prioriza la fibrilación auricular sobre la taquicardia', () => {
    const status = getRhythmStatus({ ...NO_FINDINGS, afDetected: true, tachycardiaDetected: true });
    expect(status).toEqual({ label: 'Fibrilacion auricular detectada', tone: 'error' });
  });

  it('muestra taquicardia aunque no haya inferencia de FA', () => {
    const status = getRhythmStatus({
      afDetected: null,
      tachycardiaDetected: true,
      hasAfInference: false,
    });
    expect(status.label).toBe('Taquicardia detectada');
  });

  it('muestra ritmo normal solo si hubo inferencia de FA', () => {
    expect(getRhythmStatus(NO_FINDINGS).label).toBe('Ritmo sinusal normal');
    expect(getRhythmStatus({ ...NO_FINDINGS, afDetected: null, hasAfInference: false }).label).toBe(
      'Analisis AF no disponible',
    );
  });
});

describe('supportsSpo2', () => {
  it('descarta PineTime sin importar mayúsculas', () => {
    expect(supportsSpo2('Pinetime Dev Kit')).toBe(false);
    expect(supportsSpo2('Galaxy Watch')).toBe(true);
  });
});
