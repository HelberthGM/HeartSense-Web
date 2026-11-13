import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '@/shared/auth/use-auth';
import { AppHeader } from '@/shared/ui/layout/AppHeader';

import { authApi, crudApi } from '@/shared/api/clients';
import { setTokens } from '@/shared/auth/token-store';
import '../reports.css';

// const { data, error, response } = await crudApi.GET('/Measurements/', {
//   params: { query: { limit: 10} },
// });

  const { data, error, response } = await crudApi.GET('/history/', {
    params: { query: { limit: 10, include_samples: false} },
  });
//  
// 
// const { Mdata, Merror, Mresponse } = await crudApi.GET('/Measurements/{id_measurement}', {
//   params: { query: { id_measurement: 1} },
// });
// 
// const { tdata, terror, tresponse } = await crudApi.GET('/metric-types/{id_metric_type}`', {
//   params: { query: { id_metric_type: data[0].id_metric_type} },
// });


export default function ReportsPage() {
  
  const handlePrint = () => {
    window.print();
  };
  
  const { status, user, logout } = useAuth();

  useEffect(() => {
     document.title = 'Reporte #';
  }, []);

  if (status === 'loading') {
    return <p className="reports-status" role="status">Cargando tu sesión…</p>;
  }

  if (status !== 'authenticated' || !user) {
    return <Navigate to="/login" replace />;
  }

// data[0].recorded_at
  //  <div className="app-header">
  //      <article className="hs-card">
  //      <h4>Measurements</h4>
  //        <div>{data.map((data) => <p key={data.id_measurement}><b>Id: </b>{data.id_measurement} - <b>Date: </b>{data.recorded_at}, {data.value}</p>)}</div>
  //        </article>
  //      <p>{hresponse}</p>
  //    </div>

  return (
    <main className="reports-page">
      <AppHeader active="live" onLogout={() => void logout()} />

      <div className="app-header">
        <article className="hs-card">
          <h4>history</h4>
            <div>{data.map((data) =>
              <p key={data.id_session}>
                <b>Id: </b>{data.created_at}
                <ul>
                  {data.measurements.map((measurements) => 
                    <li key={data.measurements.id_measurement}>
                      <b>Id:</b> {measurements.recorded_at}
                    </li>)}
                </ul>
                <ul>
                  {data.alerts.map((alerts) => 
                    <li key={data.alerts.id_alert}>
                      <b>Descripción alerta:</b> {alerts.description}
                    </li>)}
                </ul>
                <b>wearable:</b> {data.wearable.id_wearable}
              </p>)}
            </div>
          <p><b>wearable brand:</b> {data[0].wearable.model.brand}</p>
          <p><b>wearable model:</b> {data[0].wearable.model.model}</p>
          <p><b>Id wearable Model:</b> {data[0].wearable.model.id_wearable_model}</p>
          <p><b>Id Measurements:</b> {data[0].measurements[0].id_measurement}</p>
          <p><b>Metric Type:</b> {data[0].measurements[0].id_metric_type}</p>
          <p><b>Metric Name:</b> {data[0].measurements[0].metric_name}</p>
          <p><b>Unit:</b> {data[0].measurements[0].unit}</p>
          <p><b>Compute status:</b> {data[0].compute_status}</p>
          <p><b>Value: </b>{data[0].measurements[0].value}</p> 
        </article>
      </div>
   
      
      <section className="reports-content" aria-labelledby="signal-title">
        <h1 id="signal-title">Monitoreo cardiovascular basado en Fotopletismografía</h1>
        <p className="reports-eyebrow">Reporte</p>

        <span className="reports-span">
          <aside className="hs-card"> 
            <p>Este reporte resume los datos obtenidos a partir de una señal de fotopletismografía (PPG) registrada mediante un dispositivo wearable.</p>
            <br></br>
            <p><b>Nombre: </b>{user.first_name} {user.last_name}</p>
            <p><b>Datos: </b>{user.birth_date}</p>
            <p><b>Fecha: </b>{data[0].measurements[0].recorded_at}</p> 
            <p><b>Dispositivo: </b>{data[0].wearable.model.brand}, {data[0].wearable.model.model}</p>
            <p><b>Duración total de la medición:</b> {user.first_name}</p>
            

          </aside>

          <aside className="hs-card">
            <h3>Condición de la medición</h3>
            <ul>
              <li>En Reposo / Actividad ligera (si aplica).</li>
              <li>En reposo y en un ambiente con poca iluminación para asegurar una señal adecuada.</li>
            </ul>
          </aside>
        </span>
        
        <article className="hs-card">
          <h3>Calidad de la señal</h3>
          <br></br>
          <p>Durante la sesión de medición, la señal de fotopletismografía (PPG) presentó una calidad <b>{user.first_name}</b> para su análisis.</p>
          <p>La estabilidad de la señal, así como la continuidad de los registros, posibilitó la extracción confiable de las métricas fisiológicas incluidas en este reporte. Los resultados no deben interpretarse como una evaluación clínica real ni como un diagnóstico medico.</p>
          <br></br>
          <small className="reports-eyebrow"><i>La calidad de la señal influye en la precisión de las métricas obtenidas.</i></small>
        </article>

        <br></br>
        <br></br>
        <h2>Señal PPG registrada</h2>
        <br></br>
        <article className="hs-card">
          <center>
            <figure>
              <img
              className="auth-brand-logo"
              src="/logo.png"
              alt="Auricular Sense"
              width="600"
              height="300"
               />
            <figcaption><i>Señal promedio, fragmento representativo</i></figcaption>
            </figure>
          </center>
        </article>

       <br></br> 
        <span>
          <aside className="hs-card">
            <p>Marcación de:</p>
            <ul>
            <li>Pulsos detectados:</li>
            <li>Intervalos entre pulsos (IBI)</li>
            </ul>
          </aside>

          <aside className="hs-card">
            <h3>Métrica Base</h3>
            <br></br>
            <p><b>Frecuencia Cardiaca promedio: </b>{data[0].measurements[0].value} {data[0].measurements[0].unit}</p>
            <p><b>Frecuencia mínima y máxima: </b>{user.first_name}</p>
            <p><b>Interpretación: </b>{user.first_name}</p>
            <br></br>
            <p><i>La frecuencia cardiaca representa el número de latidos del corazón por minuto estimado a partir de la señal PPG.</i></p>
          </aside>

          <aside className="hs-card">
            <h3>Variabilidad de la frecuencia cardiaca</h3>
            <br></br>
            <p><b>Métrica utilizada: </b>{user.first_name}</p>
            <p><b>Valor obtenido: </b>{user.first_name}</p>
            <p><b>Interpretación general: </b>{user.first_name}</p>
            <br></br>
            <p><i>La variabilidad cardiaca representa la variación temporal entre latidos consecutivos y se asocia al equilibrio del sistema nervioso autónomo a partir de la señal PPG.</i></p>
          </aside>
        </span>
       <br></br> 

      <span>
        <aside className="hs-card">
          <h3>Fibrilación Auricular</h3>
            <p>Respuestas predeterminadas</p>
        </aside>

        <aside className="hs-card">
          <h3>Ritmo Cardiaco</h3>
          <p><b>Alerta:</b> {data[0].alerts[0].description}</p>
          <p><b>Método:</b> Análisis de irregularidad de intervalos entre pulsos.</p>
          <p><b>Nivel de confianza:</b> {data[0].alerts[0].severity_name}</p>
          <br></br> 
          <small className="reports-eyebrow"><i>Este resultado no constituye un diagnóstico medición</i></small>
        </aside>

        <aside className="hs-card">
          <h3>Detección de taquicardia</h3>
          <p><b>Presencia o ausencia de taquicardia:</b> {user.first_name}</p>
          <p><b>Umbral usado:</b> {user.first_name}</p>
          <p><b>Duración estimada del episodio:</b></p>
        </aside>
      </span>

       <br></br> 
        <article className="hs-card">
        <h2>Resumen general</h2>
        <br></br>
          <p><b>Fibrilación Auricular:</b> {data[0].alerts[0].description}</p>
          <p><b>Frecuencia Cardiaca:</b> {data[0].measurements[0].value} {data[0].measurements[0].unit}</p>
          <p><b>Variabilidad Cardiaca:</b> {user.first_name}</p>
          <p><b>Taquicardia:</b> {user.first_name}</p>
        </article>

        <br></br>
        <p className="reports-eyebrow"><i>Recomendaciones generales</i></p>
        Si presenta síntomas como palpitaciones, mareo, fatiga, o dificultad respiratoria consulte a un profesional de la salud.

        <br></br>
        <br></br>
        <center><button className="hs-btn-primary" onClick={handlePrint}>Imprimir</button></center>
      </section>
    </main>
  );
}
