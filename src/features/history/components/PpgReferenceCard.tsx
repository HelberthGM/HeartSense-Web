import ppgReference from '@/assets/senal-ppg.png';

export function PpgReferenceCard() {
  return (
    <section className="history-card history-reference">
      <h2>Señal de fotopletismografía</h2>
      <div className="history-reference__frame">
        <img
          src={ppgReference}
          width={1001}
          height={258}
          alt="Esquema de la señal PPG: pico sistólico, muesca dicrótica, pico diastólico, sístole y diástole"
        />
      </div>
    </section>
  );
}
