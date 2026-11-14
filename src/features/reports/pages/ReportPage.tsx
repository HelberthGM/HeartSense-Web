import { useEffect, useRef } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';

import { useEntrySignal, useHistoryEntry } from '@/shared/api/queries/use-history';
import { useAuth } from '@/shared/auth/use-auth';
import { formatDayMonthYear, formatTime } from '@/shared/domain/dates';
import { supportsSpo2 } from '@/shared/domain/history-entry';
import { buildReportSummary } from '@/shared/domain/report';
import { fullName } from '@/shared/domain/user';
import { SignalChart } from '@/shared/ui/data/SignalChart';
import { formatHrv, formatNumber } from '@/shared/ui/data/format';
import { AppHeader } from '@/shared/ui/layout/AppHeader';

import '../reports.css';

/**
 * Reporte de una ventana del historial. Paridad: features/history/ui/ppg_report_page.dart.
 * No pide /history/ de nuevo: usa la entrada que el historial ya guardó en la caché
 * (shared/api/history-store.ts). Solo pide las muestras si aún no se habían cargado.
 * Con `?imprimir=1` abre el diálogo de impresión (Guardar como PDF) al tener la señal.
 */
export default function ReportPage() {
  const { status, user, logout } = useAuth();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const id = Number(params.id);
  const entry = useHistoryEntry(Number.isInteger(id) ? id : null);
  const signalStatus = useEntrySignal(entry);
  const printed = useRef(false);
  const autoPrint = searchParams.get('imprimir') === '1';

  useEffect(() => {
    document.title = `Reporte · Auricular Sense`;
  }, []);

  useEffect(() => {
    if (!autoPrint || printed.current || signalStatus === 'loading' || !entry) return;
    printed.current = true;
    window.print();
  }, [autoPrint, entry, signalStatus]);

  if (status === 'loading') {
    return (
      <p className="reports-status" role="status">
        Cargando tu sesión…
      </p>
    );
  }

  if (status !== 'authenticated' || !user) {
    return <Navigate to="/login" replace />;
  }

  if (!entry) {
    return (
      <main className="reports-page">
        <AppHeader active="history" onLogout={() => void logout()} />
        <section className="reports-content">
          <h1>Reporte</h1>
          <article className="hs-card reports-missing" role="alert">
            <p>
              Este reporte se arma con los datos que el historial ya descargó, y no están en esta
              pestaña (por ejemplo, si recargaste la página). Ábrelo de nuevo desde el historial.
            </p>
            <Link className="reports-button reports-button--primary" to="/history">
              Ir al historial
            </Link>
          </article>
        </section>
      </main>
    );
  }

  const summary = buildReportSummary(entry);
  const showSpo2 = supportsSpo2(entry.deviceName);
  const pulses = entry.signal?.peakIndexes.length ?? 0;
  const duration = entry.durationSeconds;

  return (
    <main className="reports-page">
      <AppHeader active="history" onLogout={() => void logout()} />

      <article className="reports-content" aria-labelledby="report-title">
        <header className="reports-heading">
          <p className="reports-eyebrow">Reporte</p>
          <h1 id="report-title">Reporte de monitoreo cardiovascular basado en Fotopletismografía</h1>
        </header>

        <div className="reports-grid">
          <section className="hs-card reports-card" aria-label="Datos de la medición">
            <p>
              Este reporte resume los datos obtenidos a partir de una señal de fotopletismografía
              (PPG) registrada mediante un dispositivo wearable.
            </p>
            <dl className="reports-facts">
              <div>
                <dt>Nombre</dt>
                <dd>{fullName(user.first_name, user.last_name)}</dd>
              </div>
              <div>
                <dt>Fecha</dt>
                <dd>
                  {formatDayMonthYear(entry.capturedAt)} · {formatTime(entry.capturedAt)}
                </dd>
              </div>
              <div>
                <dt>Dispositivo</dt>
                <dd>{entry.deviceName}</dd>
              </div>
              <div>
                <dt>Duración total de la medición</dt>
                <dd>{duration === null ? '—' : `${Math.round(duration)} s`}</dd>
              </div>
            </dl>
          </section>

          <section className="hs-card reports-card" aria-labelledby="report-condition">
            <h2 id="report-condition">Condición de la medición</h2>
            <ul>
              <li>En reposo / actividad ligera (si aplica)</li>
              <li>En Reposo y en un ambiente con poca iluminación para asegurar una señal adecuada.</li>
            </ul>
          </section>
        </div>

        <section className="hs-card reports-card" aria-labelledby="report-quality">
          <h2 id="report-quality">Calidad de la señal</h2>
          <p>
            Durante la sesión de medición, la señal de fotopletismografía (PPG) presentó una{' '}
            <strong>
              <em>{summary.signalQuality}</em>
            </strong>{' '}
            para su análisis.
          </p>
          <p>
            La estabilidad de la señal, así como la continuidad de los registros, posibilitó la
            extracción confiable de las métricas fisiológicas incluidas en este reporte. Cabe aclarar
            que los datos presentados corresponden a un escenario de simulación, utilizado con fines
            demostrativos y de validación del funcionamiento de la aplicación, por lo que los
            resultados no deben interpretarse como una evaluación clínica real ni como un diagnóstico
            médico.
          </p>
          <p className="reports-note">
            La calidad de la señal influye en la precisión de las métricas obtenidas.
          </p>
        </section>

        <section className="hs-card reports-card" aria-labelledby="report-signal">
          <h2 id="report-signal">Señal PPG registrada</h2>
          <p className="reports-note">Señal promedio o fragmento representativo:</p>
          <SignalChart
            signal={entry.signal}
            loading={signalStatus === 'loading'}
            emptyMessage={
              signalStatus === 'error'
                ? 'No fue posible cargar la señal de esta captura.'
                : 'Esta captura no tiene muestras de señal.'
            }
          />
          <p>Marcación de:</p>
          <ul>
            <li>Pulsos detectados: {pulses}</li>
            <li>Intervalos entre pulsos (IBI): {Math.max(pulses - 1, 0)}</li>
          </ul>
        </section>

        <div className="reports-grid">
          <section className="hs-card reports-card" aria-labelledby="report-af">
            <h2 id="report-af">Fibrilación Auricular</h2>
            {/* DIVERGENCIA: la app muestra este texto siempre, aunque haya FA. La web solo
                lo muestra con ritmo normal, para no contradecir el resultado. */}
            {summary.rhythmNormal && (
              <p>
                Se observó una periodicidad estable en la morfología del pulso, con amplitudes
                consistentes y una separación regular entre los intervalos de pulsos consecutivos.
                Estos hallazgos son indicativos de un ritmo cardíaco regular durante el período
                analizado, sin evidencias de alteraciones compatibles con fibrilación auricular a
                partir del análisis de la señal PPG. La evaluación se basa en la regularidad del
                pulso y la variabilidad cardíaca, sin intervención de señales electrocardiográficas.
              </p>
            )}
            <h3>Ritmo Cardiaco:</h3>
            <p>
              <strong>{summary.rhythmResult}</strong>
            </p>
            <p>Método: Análisis de irregularidad de intervalos entre pulsos</p>
            <p>
              <em>Nivel de confianza: </em>
              <strong>
                <em>{summary.confidence}</em>
              </strong>
            </p>
            <p>{summary.rhythmExplanation}</p>
            <p className="reports-note">Este resultado no constituye un diagnóstico médico.</p>
          </section>

          <section className="hs-card reports-card" aria-labelledby="report-bpm">
            <h2 id="report-bpm">Métrica base</h2>
            <p>Frecuencia cardíaca promedio (lpm): {formatNumber(summary.bpm)}</p>
            <p>
              Frecuencia mínima y máxima:{' '}
              {summary.minMax
                ? `${formatNumber(summary.minMax.min)} / ${formatNumber(summary.minMax.max)}`
                : '— / —'}
            </p>
            <p>
              Interpretación: <strong>{summary.bpmLevel}</strong>
            </p>
            <p className="reports-note">
              La frecuencia cardíaca representa el número de latidos del corazón por minuto estimado
              a partir de la señal PPG.
            </p>
          </section>

          <section className="hs-card reports-card" aria-labelledby="report-hrv">
            <h2 id="report-hrv">Variabilidad de la frecuencia cardíaca (HRV)</h2>
            <p>Valor obtenido: {formatHrv(summary.hrvMs)}</p>
            <p>
              Interpretación general: <strong>{summary.hrvLevel}</strong>
            </p>
            <p className="reports-note">
              La variabilidad cardíaca refleja la variación temporal entre latidos consecutivos y se
              asocia al equilibrio del sistema nervioso autónomo a partir de la señal PPG.
            </p>
          </section>

          <section className="hs-card reports-card" aria-labelledby="report-tachy">
            <h2 id="report-tachy">Detección de taquicardia</h2>
            <p>
              <strong>{summary.tachycardia ? 'Presencia de taquicardia' : 'Ausencia de taquicardia'}</strong>
            </p>
            <p>Umbral usado (&gt;100 lpm)</p>
            {summary.tachycardia && (
              <p>
                Se identificaron periodos con frecuencia cardíaca superior al umbral establecido para
                taquicardia.
              </p>
            )}
          </section>

          {showSpo2 && (
            <section className="hs-card reports-card" aria-labelledby="report-spo2">
              <h2 id="report-spo2">Oximetría de pulso (SpO₂)</h2>
              <p>SpO₂ promedio: {formatNumber(entry.spo2, ' %')}</p>
              <p className="reports-note">
                La saturación de oxígeno en sangre (SpO₂) se estima mediante análisis óptico de la
                señal PPG.
              </p>
            </section>
          )}
        </div>

        <section className="hs-card reports-card reports-summary" aria-labelledby="report-summary">
          <h2 id="report-summary">Resumen general</h2>
          <dl className="reports-facts">
            <div>
              <dt>Fibrilación auricular</dt>
              <dd>{summary.afSummary}</dd>
            </div>
            <div>
              <dt>Frecuencia cardíaca</dt>
              <dd>{formatNumber(summary.bpm)} lpm</dd>
            </div>
            <div>
              <dt>Variabilidad cardíaca</dt>
              <dd>{summary.hrvLevel}</dd>
            </div>
            <div>
              <dt>Taquicardia</dt>
              <dd>{summary.tachycardia ? 'Detectada' : 'No detectada'}</dd>
            </div>
            {showSpo2 && (
              <div>
                <dt>SpO₂</dt>
                <dd>{formatNumber(entry.spo2, ' %')}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="reports-card" aria-labelledby="report-advice">
          <h2 id="report-advice">Recomendaciones generales</h2>
          <p>
            Si presenta síntomas como palpitaciones, mareo, fatiga o dificultad respiratoria,
            consulte a un profesional de la salud.
          </p>
        </section>

        <div className="reports-actions no-print">
          <Link className="reports-button reports-button--outline" to="/history">
            Volver al historial
          </Link>
          <button
            type="button"
            className="reports-button reports-button--primary"
            onClick={() => window.print()}
          >
            Descargar PDF
          </button>
        </div>
      </article>
    </main>
  );
}
