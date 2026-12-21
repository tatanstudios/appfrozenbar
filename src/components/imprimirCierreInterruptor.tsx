// Interruptor de Caja y turno: si al cerrar el turno se imprime el ticket de cierre (permiso caja.cerrar).
// El botón «Corte X» y la reimpresión desde el historial siguen funcionando igual.
import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { C, radio } from '@/constants/colores';
import { mensajeError } from '@/lib/api';
import { avisar } from '@/lib/aviso';
import * as op from '@/lib/operaciones';

export function ImprimirCierreInterruptor({ activo, onCambio }: { activo: boolean; onCambio: (activo: boolean) => void }) {
  const [guardando, setGuardando] = useState(false);

  const cambiar = async (v: boolean) => {
    setGuardando(true);
    try {
      const r = await op.guardarImprimirCierre(v);
      onCambio(r.activo);
    } catch (err) {
      avisar('No se pudo cambiar', mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <View style={e.caja}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={e.titulo}>Imprimir el cierre</Text>
        <Text style={e.suave}>
          {activo ? 'Al cerrar el turno se imprime el ticket de cierre.' : 'Al cerrar el turno no se imprime el ticket (se puede imprimir desde el historial de cierres).'}
        </Text>
      </View>
      <Switch value={activo} disabled={guardando} onValueChange={cambiar} trackColor={{ true: C.exito, false: '#D1D5DB' }} thumbColor="#fff" />
    </View>
  );
}

const e = StyleSheet.create({
  caja: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: '#fff', borderRadius: radio, borderWidth: 1, borderColor: C.borde },
  titulo: { fontSize: 16, fontWeight: '700', color: C.texto },
  suave: { fontSize: 13, color: C.suave },
});
