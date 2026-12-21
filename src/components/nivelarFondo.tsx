// Nivelar el fondo: deja la caja con el fondo de Datos del negocio ($90 por defecto).
// Si sobra, dice cuánto sacar (egreso); si falta, cuánto meter (ingreso). Solo se cierra con la ✕ o Cancelar.
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Boton, Ventana } from '@/components/ui';
import { C, radio } from '@/constants/colores';
import { mensajeError } from '@/lib/api';
import { avisar } from '@/lib/aviso';
import { dinero, nuevoUuid } from '@/lib/formato';
import * as op from '@/lib/operaciones';

export function VentanaNivelarFondo({ turnoId, onCerrar, onNivelado }: {
  turnoId: number | null; // null = cerrada
  onCerrar: () => void;
  onNivelado: () => void; // recargar el turno: el movimiento ya cambió el efectivo
}) {
  const [datos, setDatos] = useState<op.Nivelacion | null>(null);
  const [hecho, setHecho] = useState<{ sacar: number; meter: number } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const uuid = useRef(nuevoUuid());
  // Cada vez que se abre empieza de cero
  const [abiertaPara, setAbiertaPara] = useState<number | null>(null);
  if (turnoId !== abiertaPara) {
    setAbiertaPara(turnoId);
    setDatos(null);
    setHecho(null);
  }

  useEffect(() => {
    if (!turnoId) return;
    uuid.current = nuevoUuid();
    op.verNivelacion(turnoId).then(setDatos).catch((err) => {
      avisar('No se pudo calcular la nivelación', mensajeError(err));
      onCerrar();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnoId]);

  const nivelar = async () => {
    if (!turnoId) return;
    setOcupado(true);
    try {
      const r = await op.nivelarFondo(turnoId, uuid.current);
      setHecho({ sacar: r.sacar, meter: r.meter ?? 0 });
      onNivelado();
    } catch (err) {
      avisar('No se pudo nivelar el fondo', mensajeError(err));
    } finally {
      setOcupado(false);
    }
  };

  const pie = datos && hecho === null ? (
    <>
      <Boton estilo={{ flex: 1 }} titulo="Cancelar" variante="contorno" deshabilitado={ocupado} onPress={onCerrar} />
      {(datos.sacar > 0 || datos.meter > 0) && <Boton estilo={{ flex: 1 }} titulo="Nivelar" cargando={ocupado} onPress={nivelar} />}
    </>
  ) : undefined;

  return (
    <Ventana visible={!!turnoId} titulo="Nivelar fondo" onCerrar={onCerrar} ancho={440} cerrarAfuera={false} pie={pie}>
      {!datos ? (
        <ActivityIndicator color={C.primario} style={{ paddingVertical: 24 }} />
      ) : hecho !== null ? (
        hecho.sacar > 0 ? (
          <View style={e.centro}>
            <Text style={e.texto}>Saca de la caja</Text>
            <Text style={e.grande}>{dinero(hecho.sacar)}</Text>
            <Text style={e.suave}>La caja queda con {dinero(datos.fondo)} de fondo. Quedó registrado como egreso.</Text>
          </View>
        ) : hecho.meter > 0 ? (
          <View style={e.centro}>
            <Text style={e.texto}>Mete a la caja</Text>
            <Text style={[e.grande, e.verde]}>{dinero(hecho.meter)}</Text>
            <Text style={e.suave}>La caja queda con {dinero(datos.fondo)} de fondo. Quedó registrado como ingreso.</Text>
          </View>
        ) : <Text style={e.texto}>La caja ya tenía el fondo exacto.</Text>
      ) : (
        <View style={{ gap: 12 }}>
          <Text style={e.texto}>Se nivelará el fondo de la caja a <Text style={{ fontWeight: '800' }}>{dinero(datos.fondo)}</Text>.</Text>
          <View style={e.caja}>
            <View style={e.linea}><Text style={e.suave}>Efectivo en caja</Text><Text style={e.texto}>{dinero(datos.efectivo)}</Text></View>
            <View style={e.linea}><Text style={e.suave}>Fondo</Text><Text style={e.texto}>{dinero(datos.fondo)}</Text></View>
          </View>
          {datos.sacar > 0 ? (
            <View style={e.centro}>
              <Text style={e.texto}>Sacarás de la caja</Text>
              <Text style={e.grande}>{dinero(datos.sacar)}</Text>
            </View>
          ) : datos.meter > 0 ? (
            <View style={e.centro}>
              <Text style={e.texto}>Faltan para el fondo. Meterás a la caja</Text>
              <Text style={[e.grande, e.verde]}>{dinero(datos.meter)}</Text>
            </View>
          ) : (
            <Text style={e.bien}>La caja ya tiene el fondo exacto: no hay nada que mover.</Text>
          )}
        </View>
      )}
    </Ventana>
  );
}

const e = StyleSheet.create({
  centro: { alignItems: 'center', gap: 6 },
  texto: { fontSize: 15, color: C.texto },
  suave: { fontSize: 14, color: C.suave, textAlign: 'center' },
  grande: { fontSize: 38, fontWeight: '800', color: C.peligro },
  verde: { color: C.exito },
  caja: { gap: 6, padding: 12, borderRadius: radio, backgroundColor: '#F9FAFB' },
  linea: { flexDirection: 'row', justifyContent: 'space-between' },
  bien: { padding: 12, borderRadius: radio, backgroundColor: '#DCFCE7', color: '#166534', fontSize: 14 },
});
